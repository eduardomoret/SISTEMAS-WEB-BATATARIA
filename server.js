const express = require('express');
const path = require('path');
const session = require('express-session');
require('./src/config/database');

const routes = require('./src/routes/routes');
const { requireLoginPagina, requireAdminPagina } = require('./src/middleware/auth');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Sessão (RF01/RNF04): bcryptjs + express-session já estavam instalados.
// O middleware DEVE vir antes das rotas — sem ele, req.session é undefined.
// Em produção, defina SESSION_SECRET no ambiente (ver .env.example).
// O MemoryStore padrão é suficiente para o projeto da disciplina; não usar
// em produção com vários processos (ver README-IMPLEMENTACAO.md).
if (!process.env.SESSION_SECRET) {
  console.warn('AVISO: SESSION_SECRET não definido. Usando segredo padrão de desenvolvimento.');
}
app.use(
  session({
    secret: process.env.SESSION_SECRET || 'batataria-dev-secret-trocar-em-producao',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: false, // true só com HTTPS (produção)
      maxAge: 1000 * 60 * 60 * 8 // 8 horas
    }
  })
);

app.use(express.static(path.join(__dirname, 'public')));
app.use('/views', express.static(path.join(__dirname, 'src/views')));

app.use('/api', routes);

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'src/views/index.html'));
});

app.get('/checkout', (req, res) => {
  res.sendFile(path.join(__dirname, 'src/views/checkout.html'));
});

// Páginas de autenticação (RF01)
app.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, 'src/views/login.html'));
});

app.get('/cadastro', (req, res) => {
  res.sendFile(path.join(__dirname, 'src/views/cadastro.html'));
});

// Histórico do cliente logado (RF06)
app.get('/meus-pedidos', requireLoginPagina, (req, res) => {
  res.sendFile(path.join(__dirname, 'src/views/meus-pedidos.html'));
});

// Painel restrito ao ADMIN (RNF04/RN04): cliente comum é redirecionado
// para a tela inicial; sem login, para /login.
app.get('/admin', requireAdminPagina, (req, res) => {
  res.sendFile(path.join(__dirname, 'src/views/admin.html'));
});

app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});
