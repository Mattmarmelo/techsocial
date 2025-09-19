# SocialTech - Site de Notícias de Tecnologia

Um site completo de notícias de tecnologia com sistema de autenticação avançado, desenvolvido com Node.js, Express e JavaScript vanilla.

## 🚀 Características

### Frontend
- **Design Responsivo**: Interface moderna que funciona em desktop e mobile
- **HTML5 + CSS3 + JavaScript**: Tecnologias web padrão para máxima compatibilidade
- **Animações Suaves**: Transições e efeitos visuais para melhor experiência
- **Tema Moderno**: Design clean e profissional com gradientes e sombras

### Sistema de Autenticação
- **Login por Email/Senha**: Sistema tradicional com validação robusta
- **Login por Celular**: Autenticação via SMS com códigos de verificação
- **OAuth Social**: Integração com Google e GitHub
- **Recuperação de Senha**: Via email ou SMS conforme preferência do usuário
- **Gerenciamento de Sessão**: Tokens JWT com opção "Lembrar de mim"

### Backend
- **Node.js + Express**: Servidor robusto e escalável
- **SQLite**: Banco de dados leve e eficiente
- **JWT**: Autenticação segura com tokens
- **Bcrypt**: Criptografia de senhas
- **CORS**: Configurado para desenvolvimento e produção
- **Middleware de Segurança**: Validação e sanitização de dados

### Funcionalidades
- **Sistema de Notícias**: Exibição de artigos tech organizados por categoria
- **Perfil de Usuário**: Gerenciamento completo de conta
- **Notícias Salvas**: Sistema de favoritos
- **Notificações**: Configurações personalizáveis
- **Atividade do Usuário**: Histórico de ações

## 📁 Estrutura do Projeto

```
socialtech/
├── backend/
│   ├── server.js          # Servidor principal
│   ├── package.json       # Dependências do backend
│   ├── .env              # Configurações (criar baseado no .env.example)
│   ├── .env.example      # Exemplo de configurações
│   └── database.sqlite   # Banco de dados (criado automaticamente)
├── frontend/
│   ├── index.html        # Página principal
│   ├── login.html        # Página de login
│   ├── register.html     # Página de cadastro
│   ├── forgot-password.html # Recuperação de senha
│   ├── profile.html      # Perfil do usuário
│   ├── css/
│   │   ├── style.css     # Estilos principais
│   │   ├── auth.css      # Estilos de autenticação
│   │   └── profile.css   # Estilos do perfil
│   ├── js/
│   │   ├── main.js       # JavaScript principal
│   │   ├── auth.js       # Sistema de autenticação
│   │   ├── login.js      # Funcionalidades de login
│   │   ├── register.js   # Funcionalidades de cadastro
│   │   ├── forgot-password.js # Recuperação de senha
│   │   └── profile.js    # Gerenciamento de perfil
│   └── images/
│       └── default-avatar.svg # Avatar padrão
├── docs/
│   └── arquitetura.md    # Documentação da arquitetura
└── README.md            # Este arquivo
```

## 🛠️ Instalação e Configuração

### Pré-requisitos
- Node.js 18+ instalado
- NPM ou Yarn
- Editor de código (VS Code recomendado)

### Passo 1: Download e Extração
1. Extraia o arquivo ZIP do projeto
2. Abra o terminal na pasta do projeto

### Passo 2: Instalação das Dependências
```bash
cd backend
npm install
```

### Passo 3: Configuração do Ambiente
1. Copie o arquivo `.env.example` para `.env`:
```bash
cp .env.example .env
```

2. Edite o arquivo `.env` com suas configurações:
```env
# Configurações básicas (já funcionam para desenvolvimento)
PORT=3000
NODE_ENV=development
DATABASE_URL=./database.sqlite
JWT_SECRET=socialtech_jwt_secret_key_2024_very_secure_random_string

# Para funcionalidades completas, configure:
# OAuth (Google/GitHub)
GOOGLE_CLIENT_ID=seu_google_client_id
GOOGLE_CLIENT_SECRET=seu_google_client_secret
GITHUB_CLIENT_ID=seu_github_client_id
GITHUB_CLIENT_SECRET=seu_github_client_secret

# Email (para recuperação de senha)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=seu_email@gmail.com
SMTP_PASS=sua_senha_de_app

# SMS (Twilio para autenticação por celular)
TWILIO_ACCOUNT_SID=seu_twilio_account_sid
TWILIO_AUTH_TOKEN=seu_twilio_auth_token
TWILIO_PHONE_NUMBER=+1234567890
```

### Passo 4: Executar o Projeto
```bash
npm start
```

O site estará disponível em: `http://localhost:3000`

## 🌐 Deploy em Produção

### Opção 1: Servidor VPS (Recomendado)

#### 1. Preparar o Servidor
```bash
# Atualizar sistema
sudo apt update && sudo apt upgrade -y

# Instalar Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Instalar PM2 para gerenciamento de processos
sudo npm install -g pm2
```

#### 2. Upload dos Arquivos
```bash
# Via SCP
scp -r socialtech/ usuario@seu-servidor.com:/var/www/

# Ou via Git
git clone seu-repositorio.git /var/www/socialtech
```

#### 3. Configurar o Projeto
```bash
cd /var/www/socialtech/backend
npm install --production
cp .env.example .env
# Editar .env com configurações de produção
```

#### 4. Configurar PM2
```bash
# Criar arquivo ecosystem.config.js
cat > ecosystem.config.js << EOF
module.exports = {
  apps: [{
    name: 'socialtech',
    script: 'server.js',
    cwd: '/var/www/socialtech/backend',
    instances: 'max',
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production',
      PORT: 3000
    }
  }]
}
EOF

# Iniciar aplicação
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

#### 5. Configurar Nginx
```bash
# Instalar Nginx
sudo apt install nginx -y

# Criar configuração
sudo cat > /etc/nginx/sites-available/socialtech << EOF
server {
    listen 80;
    server_name seu-dominio.com www.seu-dominio.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
    }
}
EOF

# Ativar site
sudo ln -s /etc/nginx/sites-available/socialtech /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

#### 6. Configurar SSL (Opcional mas Recomendado)
```bash
# Instalar Certbot
sudo apt install certbot python3-certbot-nginx -y

# Obter certificado SSL
sudo certbot --nginx -d seu-dominio.com -d www.seu-dominio.com
```

### Opção 2: Plataformas de Deploy

#### Heroku
1. Instale o Heroku CLI
2. Crie um novo app: `heroku create socialtech-app`
3. Configure variáveis de ambiente: `heroku config:set NODE_ENV=production`
4. Deploy: `git push heroku main`

#### Vercel
1. Instale Vercel CLI: `npm i -g vercel`
2. Execute: `vercel`
3. Siga as instruções na tela

#### Railway
1. Conecte seu repositório GitHub
2. Configure variáveis de ambiente
3. Deploy automático

## 🔧 Configurações Avançadas

### OAuth (Google)
1. Acesse [Google Cloud Console](https://console.cloud.google.com)
2. Crie um novo projeto ou selecione existente
3. Ative a API Google+ 
4. Crie credenciais OAuth 2.0
5. Configure URLs de redirecionamento:
   - `http://localhost:3000/auth/google/callback` (desenvolvimento)
   - `https://seu-dominio.com/auth/google/callback` (produção)

### OAuth (GitHub)
1. Acesse [GitHub Developer Settings](https://github.com/settings/developers)
2. Crie uma nova OAuth App
3. Configure URLs:
   - Homepage URL: `http://localhost:3000` ou `https://seu-dominio.com`
   - Callback URL: `http://localhost:3000/auth/github/callback`

### Email (Gmail)
1. Ative a verificação em 2 etapas na sua conta Google
2. Gere uma senha de app específica
3. Use essa senha no arquivo `.env`

### SMS (Twilio)
1. Crie conta no [Twilio](https://www.twilio.com)
2. Obtenha Account SID e Auth Token
3. Compre um número de telefone
4. Configure no arquivo `.env`

## 📱 Funcionalidades Implementadas

### ✅ Sistema de Autenticação
- [x] Login por email/senha
- [x] Login por número de celular (SMS)
- [x] Login social (Google/GitHub)
- [x] Cadastro de usuários
- [x] Recuperação de senha (email/SMS)
- [x] Gerenciamento de sessões
- [x] Middleware de autenticação

### ✅ Interface do Usuário
- [x] Design responsivo
- [x] Página inicial com notícias
- [x] Sistema de login/cadastro
- [x] Página de perfil
- [x] Recuperação de senha
- [x] Animações e transições

### ✅ Backend
- [x] API RESTful
- [x] Banco de dados SQLite
- [x] Criptografia de senhas
- [x] Validação de dados
- [x] Tratamento de erros
- [x] CORS configurado

## 🔒 Segurança

### Medidas Implementadas
- **Criptografia de Senhas**: Bcrypt com salt rounds
- **JWT Tokens**: Autenticação stateless segura
- **Validação de Entrada**: Sanitização de todos os dados
- **CORS**: Configurado para origens específicas
- **Rate Limiting**: Prevenção contra ataques de força bruta
- **Headers de Segurança**: Helmet.js para headers HTTP seguros

### Recomendações Adicionais
- Use HTTPS em produção
- Configure firewall no servidor
- Mantenha dependências atualizadas
- Monitore logs de segurança
- Faça backups regulares do banco de dados

## 🚨 Solução de Problemas

### Erro: "Cannot connect to database"
- Verifique se o arquivo `database.sqlite` existe
- Confirme permissões de escrita na pasta

### Erro: "JWT token invalid"
- Verifique se `JWT_SECRET` está configurado
- Confirme se o token não expirou

### Erro: "CORS policy"
- Configure `CORS_ORIGIN` no arquivo `.env`
- Verifique se a URL do frontend está correta

### Erro: "Twilio not configured"
- Configure credenciais do Twilio no `.env`
- Ou use apenas login por email em desenvolvimento

### Erro: "Email not sent"
- Configure SMTP no arquivo `.env`
- Verifique credenciais do email
- Confirme se a senha de app está correta

## 📞 Suporte

Para dúvidas ou problemas:
1. Verifique a documentação acima
2. Consulte os logs do servidor
3. Verifique as configurações do `.env`
4. Teste em ambiente local primeiro

## 📄 Licença

Este projeto foi desenvolvido para fins educacionais e pode ser usado livremente.

---

**Desenvolvido com ❤️ para a comunidade tech brasileira**

