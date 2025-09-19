const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const sqlite3 = require('sqlite3').verbose();
const passport = require('passport');
const LocalStrategy = require('passport-local').Strategy;
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const GitHubStrategy = require('passport-github2').Strategy;
const session = require('express-session');
const nodemailer = require('nodemailer');
const twilio = require('twilio');
const axios = require('axios');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Configurações de segurança
app.use(helmet());
app.use(cors({
    origin: true,
    credentials: true
}));

// Rate limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutos
    max: 100 // máximo 100 requests por IP
});
app.use(limiter);

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, '../frontend')));

// Configuração de sessão
app.use(session({
    secret: process.env.SESSION_SECRET || 'socialtech-secret-key-2024',
    resave: false,
    saveUninitialized: false,
    cookie: { 
        secure: false, // true para HTTPS
        maxAge: 24 * 60 * 60 * 1000 // 24 horas
    }
}));

app.use(passport.initialize());
app.use(passport.session());

// Configuração do banco de dados SQLite
const db = new sqlite3.Database('./socialtech.db');

// Criar tabelas
db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT UNIQUE,
        password TEXT,
        phone TEXT,
        name TEXT,
        google_id TEXT,
        github_id TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        email_verified BOOLEAN DEFAULT FALSE,
        phone_verified BOOLEAN DEFAULT FALSE
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS password_resets (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        token TEXT,
        expires_at DATETIME,
        used BOOLEAN DEFAULT FALSE,
        FOREIGN KEY (user_id) REFERENCES users (id)
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS phone_verifications (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        phone TEXT,
        code TEXT,
        expires_at DATETIME,
        verified BOOLEAN DEFAULT FALSE
    )`);
});

// Configuração do Passport Local Strategy
passport.use(new LocalStrategy({
    usernameField: 'email'
}, async (email, password, done) => {
    db.get('SELECT * FROM users WHERE email = ?', [email], async (err, user) => {
        if (err) return done(err);
        if (!user) return done(null, false, { message: 'Email não encontrado' });
        
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return done(null, false, { message: 'Senha incorreta' });
        
        return done(null, user);
    });
}));

// Configuração do Passport Google Strategy
passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID || 'your-google-client-id',
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || 'your-google-client-secret',
    callbackURL: "/auth/google/callback"
}, async (accessToken, refreshToken, profile, done) => {
    db.get('SELECT * FROM users WHERE google_id = ?', [profile.id], (err, user) => {
        if (err) return done(err);
        if (user) return done(null, user);
        
        // Criar novo usuário
        const newUser = {
            email: profile.emails[0].value,
            name: profile.displayName,
            google_id: profile.id,
            email_verified: true
        };
        
        db.run('INSERT INTO users (email, name, google_id, email_verified) VALUES (?, ?, ?, ?)',
            [newUser.email, newUser.name, newUser.google_id, newUser.email_verified],
            function(err) {
                if (err) return done(err);
                newUser.id = this.lastID;
                return done(null, newUser);
            });
    });
}));

// Configuração do Passport GitHub Strategy
passport.use(new GitHubStrategy({
    clientID: process.env.GITHUB_CLIENT_ID || 'your-github-client-id',
    clientSecret: process.env.GITHUB_CLIENT_SECRET || 'your-github-client-secret',
    callbackURL: "/auth/github/callback"
}, async (accessToken, refreshToken, profile, done) => {
    db.get('SELECT * FROM users WHERE github_id = ?', [profile.id], (err, user) => {
        if (err) return done(err);
        if (user) return done(null, user);
        
        // Criar novo usuário
        const newUser = {
            email: profile.emails ? profile.emails[0].value : null,
            name: profile.displayName || profile.username,
            github_id: profile.id,
            email_verified: true
        };
        
        db.run('INSERT INTO users (email, name, github_id, email_verified) VALUES (?, ?, ?, ?)',
            [newUser.email, newUser.name, newUser.github_id, newUser.email_verified],
            function(err) {
                if (err) return done(err);
                newUser.id = this.lastID;
                return done(null, newUser);
            });
    });
}));

passport.serializeUser((user, done) => {
    done(null, user.id);
});

passport.deserializeUser((id, done) => {
    db.get('SELECT * FROM users WHERE id = ?', [id], (err, user) => {
        done(err, user);
    });
});

// Configuração do Nodemailer
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER || 'your-email@gmail.com',
        pass: process.env.EMAIL_PASS || 'your-app-password'
    }
});

// Configuração do Twilio
let twilioClient = null;
const twilioSid = process.env.TWILIO_ACCOUNT_SID;
const twilioToken = process.env.TWILIO_AUTH_TOKEN;

if (twilioSid && twilioToken && twilioSid.startsWith('AC')) {
    twilioClient = twilio(twilioSid, twilioToken);
    console.log('Twilio configurado com sucesso');
} else {
    console.log('Twilio não configurado - usando modo de desenvolvimento');
}

// Middleware de autenticação
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    
    if (!token) {
        return res.status(401).json({ message: 'Token de acesso requerido' });
    }
    
    jwt.verify(token, process.env.JWT_SECRET || 'socialtech-jwt-secret', (err, user) => {
        if (err) return res.status(403).json({ message: 'Token inválido' });
        req.user = user;
        next();
    });
};

// Rotas de autenticação
app.post('/api/register', async (req, res) => {
    try {
        const { email, password, name, phone } = req.body;
        
        // Verificar se o usuário já existe
        db.get('SELECT * FROM users WHERE email = ?', [email], async (err, existingUser) => {
            if (err) return res.status(500).json({ message: 'Erro interno do servidor' });
            if (existingUser) return res.status(400).json({ message: 'Email já cadastrado' });
            
            // Hash da senha
            const hashedPassword = await bcrypt.hash(password, 12);
            
            // Inserir novo usuário
            db.run('INSERT INTO users (email, password, name, phone) VALUES (?, ?, ?, ?)',
                [email, hashedPassword, name, phone],
                function(err) {
                    if (err) return res.status(500).json({ message: 'Erro ao criar usuário' });
                    
                    const token = jwt.sign(
                        { id: this.lastID, email },
                        process.env.JWT_SECRET || 'socialtech-jwt-secret',
                        { expiresIn: '24h' }
                    );
                    
                    res.status(201).json({
                        message: 'Usuário criado com sucesso',
                        token,
                        user: { id: this.lastID, email, name, phone }
                    });
                });
        });
    } catch (error) {
        res.status(500).json({ message: 'Erro interno do servidor' });
    }
});

app.post('/api/login', (req, res, next) => {
    passport.authenticate('local', (err, user, info) => {
        if (err) return res.status(500).json({ message: 'Erro interno do servidor' });
        if (!user) return res.status(400).json({ message: info.message });
        
        const token = jwt.sign(
            { id: user.id, email: user.email },
            process.env.JWT_SECRET || 'socialtech-jwt-secret',
            { expiresIn: '24h' }
        );
        
        res.json({
            message: 'Login realizado com sucesso',
            token,
            user: { id: user.id, email: user.email, name: user.name, phone: user.phone }
        });
    })(req, res, next);
});

// Rotas OAuth
app.get('/auth/google', passport.authenticate('google', { scope: ['profile', 'email'] }));

app.get('/auth/google/callback',
    passport.authenticate('google', { failureRedirect: '/login.html' }),
    (req, res) => {
        const token = jwt.sign(
            { id: req.user.id, email: req.user.email },
            process.env.JWT_SECRET || 'socialtech-jwt-secret',
            { expiresIn: '24h' }
        );
        res.redirect(`/index.html?token=${token}`);
    });

app.get('/auth/github', passport.authenticate('github', { scope: ['user:email'] }));

app.get('/auth/github/callback',
    passport.authenticate('github', { failureRedirect: '/login.html' }),
    (req, res) => {
        const token = jwt.sign(
            { id: req.user.id, email: req.user.email },
            process.env.JWT_SECRET || 'socialtech-jwt-secret',
            { expiresIn: '24h' }
        );
        res.redirect(`/index.html?token=${token}`);
    });

// Rota para recuperação de senha
app.post('/api/forgot-password', async (req, res) => {
    try {
        const { email, method } = req.body; // method: 'email' ou 'sms'
        
        db.get('SELECT * FROM users WHERE email = ?', [email], async (err, user) => {
            if (err) return res.status(500).json({ message: 'Erro interno do servidor' });
            if (!user) return res.status(404).json({ message: 'Usuário não encontrado' });
            
            const resetToken = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
            const expiresAt = new Date(Date.now() + 3600000); // 1 hora
            
            db.run('INSERT INTO password_resets (user_id, token, expires_at) VALUES (?, ?, ?)',
                [user.id, resetToken, expiresAt],
                async function(err) {
                    if (err) return res.status(500).json({ message: 'Erro ao gerar token' });
                    
                    if (method === 'email') {
                        // Enviar email
                        const mailOptions = {
                            from: process.env.EMAIL_USER,
                            to: user.email,
                            subject: 'SocialTech - Recuperação de Senha',
                            html: `
                                <h2>Recuperação de Senha</h2>
                                <p>Clique no link abaixo para redefinir sua senha:</p>
                                <a href="http://localhost:3000/reset-password.html?token=${resetToken}">Redefinir Senha</a>
                                <p>Este link expira em 1 hora.</p>
                            `
                        };
                        
                        try {
                            await transporter.sendMail(mailOptions);
                            res.json({ message: 'Link de recuperação enviado para o email' });
                        } catch (error) {
                            res.status(500).json({ message: 'Erro ao enviar email' });
                        }
                    } else if (method === 'sms' && user.phone) {
                        // Enviar SMS
                        try {
                            if (twilioClient) {
                                await twilioClient.messages.create({
                                    body: `SocialTech: Seu código de recuperação é: ${resetToken.substring(0, 6).toUpperCase()}`,
                                    from: process.env.TWILIO_PHONE_NUMBER,
                                    to: user.phone
                                });
                                res.json({ message: 'Código de recuperação enviado por SMS' });
                            } else {
                                // Modo de desenvolvimento - simular envio
                                console.log(`SMS simulado para ${user.phone}: ${resetToken.substring(0, 6).toUpperCase()}`);
                                res.json({ message: 'Código de recuperação enviado por SMS (modo desenvolvimento)' });
                            }
                        } catch (error) {
                            res.status(500).json({ message: 'Erro ao enviar SMS' });
                        }
                    } else {
                        res.status(400).json({ message: 'Método de recuperação inválido' });
                    }
                });
        });
    } catch (error) {
        res.status(500).json({ message: 'Erro interno do servidor' });
    }
});

// Rota para redefinir senha
app.post('/api/reset-password', async (req, res) => {
    try {
        const { token, newPassword } = req.body;
        
        db.get('SELECT pr.*, u.id as user_id FROM password_resets pr JOIN users u ON pr.user_id = u.id WHERE pr.token = ? AND pr.used = FALSE AND pr.expires_at > datetime("now")',
            [token], async (err, reset) => {
                if (err) return res.status(500).json({ message: 'Erro interno do servidor' });
                if (!reset) return res.status(400).json({ message: 'Token inválido ou expirado' });
                
                const hashedPassword = await bcrypt.hash(newPassword, 12);
                
                db.run('UPDATE users SET password = ? WHERE id = ?', [hashedPassword, reset.user_id], (err) => {
                    if (err) return res.status(500).json({ message: 'Erro ao atualizar senha' });
                    
                    db.run('UPDATE password_resets SET used = TRUE WHERE id = ?', [reset.id], (err) => {
                        if (err) console.error('Erro ao marcar token como usado');
                        res.json({ message: 'Senha redefinida com sucesso' });
                    });
                });
            });
    } catch (error) {
        res.status(500).json({ message: 'Erro interno do servidor' });
    }
});

// Rota para buscar notícias
app.get('/api/news', async (req, res) => {
    try {
        // Simulação de API de notícias - em produção, usar NewsAPI ou similar
        const mockNews = [
            {
                id: 1,
                title: "Nova versão do JavaScript ES2024 é lançada",
                summary: "As principais novidades incluem melhorias na performance e novas funcionalidades para desenvolvimento web.",
                content: "O JavaScript ES2024 traz diversas melhorias...",
                author: "Tech News",
                publishedAt: new Date().toISOString(),
                imageUrl: "https://via.placeholder.com/400x200?text=JavaScript+ES2024",
                category: "JavaScript"
            },
            {
                id: 2,
                title: "Inteligência Artificial revoluciona o desenvolvimento",
                summary: "Ferramentas de IA estão transformando a forma como desenvolvemos software.",
                content: "A inteligência artificial está mudando...",
                author: "AI Weekly",
                publishedAt: new Date(Date.now() - 3600000).toISOString(),
                imageUrl: "https://via.placeholder.com/400x200?text=AI+Development",
                category: "IA"
            },
            {
                id: 3,
                title: "React 19 traz novidades para desenvolvimento frontend",
                summary: "A nova versão do React promete melhor performance e experiência do desenvolvedor.",
                content: "O React 19 introduz várias funcionalidades...",
                author: "React Team",
                publishedAt: new Date(Date.now() - 7200000).toISOString(),
                imageUrl: "https://via.placeholder.com/400x200?text=React+19",
                category: "React"
            }
        ];
        
        res.json(mockNews);
    } catch (error) {
        res.status(500).json({ message: 'Erro ao buscar notícias' });
    }
});

// Rota para perfil do usuário
app.get('/api/profile', authenticateToken, (req, res) => {
    db.get('SELECT id, email, name, phone, created_at, email_verified, phone_verified FROM users WHERE id = ?',
        [req.user.id], (err, user) => {
            if (err) return res.status(500).json({ message: 'Erro interno do servidor' });
            if (!user) return res.status(404).json({ message: 'Usuário não encontrado' });
            
            res.json(user);
        });
});

// Rota para atualizar perfil
app.put('/api/profile', authenticateToken, async (req, res) => {
    try {
        const { name, phone } = req.body;
        
        db.run('UPDATE users SET name = ?, phone = ? WHERE id = ?',
            [name, phone, req.user.id], function(err) {
                if (err) return res.status(500).json({ message: 'Erro ao atualizar perfil' });
                res.json({ message: 'Perfil atualizado com sucesso' });
            });
    } catch (error) {
        res.status(500).json({ message: 'Erro interno do servidor' });
    }
});

// Rota para logout
app.post('/api/logout', (req, res) => {
    req.logout((err) => {
        if (err) return res.status(500).json({ message: 'Erro ao fazer logout' });
        res.json({ message: 'Logout realizado com sucesso' });
    });
});

// Servir arquivos estáticos do frontend
app.use(express.static(path.join(__dirname, '../frontend')));

// Rota principal
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// Iniciar servidor
app.listen(PORT, '0.0.0.0', () => {
    console.log(`Servidor SocialTech rodando na porta 8080`);
    console.log(`Acesse: http://localhost:8080`);
});

module.exports = app;

