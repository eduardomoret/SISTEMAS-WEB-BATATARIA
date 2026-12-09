// src/middleware/auth.js
// Middleware de autenticação e autorização (RF01, RNF04, RN04).
// A sessão é criada em server.js (express-session) ANTES das rotas;
// sem ela, req.session é undefined e estes middlewares devolvem 500.

// Devolve o usuário logado a partir da sessão (ou null).
function usuarioDaSessao(req) {
  return req.session && req.session.usuario ? req.session.usuario : null;
}

// API: exige login. Sem sessão -> 401 JSON (o frontend redireciona para /login).
function requireLogin(req, res, next) {
  if (!req.session) {
    return res.status(500).json({ erro: 'Sessão não configurada no servidor.' });
  }
  if (!req.session.usuario) {
    return res.status(401).json({ erro: 'Login necessário para acessar este recurso.' });
  }
  return next();
}

// API: exige perfil ADMIN. Sem login -> 401; logado como CLIENTE -> 403 (RNF04).
function requireAdmin(req, res, next) {
  if (!req.session) {
    return res.status(500).json({ erro: 'Sessão não configurada no servidor.' });
  }
  if (!req.session.usuario) {
    return res.status(401).json({ erro: 'Login necessário para acessar este recurso.' });
  }
  if (req.session.usuario.perfil !== 'ADMIN') {
    return res.status(403).json({ erro: 'Acesso restrito ao administrador.' });
  }
  return next();
}

// Página HTML: exige login; sem sessão redireciona para /login.
function requireLoginPagina(req, res, next) {
  if (!usuarioDaSessao(req)) {
    return res.redirect('/login');
  }
  return next();
}

// Página HTML: exige perfil ADMIN (RN04).
// - Sem login -> /login
// - Logado como CLIENTE -> / (tela inicial, conforme RN04: "devem ser
//   redirecionados para a tela inicial")
function requireAdminPagina(req, res, next) {
  const usuario = usuarioDaSessao(req);
  if (!usuario) {
    return res.redirect('/login');
  }
  if (usuario.perfil !== 'ADMIN') {
    return res.redirect('/');
  }
  return next();
}

module.exports = {
  usuarioDaSessao,
  requireLogin,
  requireAdmin,
  requireLoginPagina,
  requireAdminPagina
};
