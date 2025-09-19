# SocialTech - Arquitetura do Sistema

## Visão Geral
SocialTech é um site de notícias de tecnologia com sistema completo de autenticação e gerenciamento de usuários.

## Tecnologias Utilizadas

### Backend
- **Node.js** com Express.js
- **SQLite** para banco de dados
- **bcrypt** para hash de senhas
- **jsonwebtoken** para autenticação JWT
- **passport.js** para OAuth (Google, GitHub)
- **nodemailer** para envio de emails
- **twilio** para SMS (autenticação por celular)

### Frontend
- **HTML5** semântico
- **CSS3** com Flexbox/Grid
- **JavaScript ES6+** vanilla
- **Responsive Design**
- **Progressive Web App** features

### APIs Externas
- **Google OAuth 2.0** para login social
- **GitHub OAuth** para login social
- **NewsAPI** ou similar para notícias tech
- **Twilio SMS API** para autenticação por celular

## Estrutura de Arquivos
```
socialtech/
├── backend/
│   ├── server.js
│   ├── routes/
│   ├── models/
│   ├── middleware/
│   ├── config/
│   └── package.json
├── frontend/
│   ├── index.html
│   ├── login.html
│   ├── register.html
│   ├── profile.html
│   ├── css/
│   ├── js/
│   └── images/
└── docs/
```

## Funcionalidades Principais

### Autenticação
- Login/Cadastro por email e senha
- Login social (Google, GitHub)
- Autenticação por número de celular (SMS)
- Recuperação de senha (email/SMS)
- Alteração de senha
- Gerenciamento de sessões

### Notícias
- Exibição de notícias tech atualizadas
- Categorização de notícias
- Sistema de busca
- Interface responsiva

### Perfil do Usuário
- Edição de informações pessoais
- Histórico de atividades
- Preferências de notificação

