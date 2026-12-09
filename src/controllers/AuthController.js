// src/controllers/AuthController.js
// Cadastro e login (RF01, RNF04).
// - Senhas sempre com hash bcryptjs (nunca em texto claro no banco).
// - O cadastro SEMPRE cria perfil CLIENTE: o campo `perfil` nunca é lido
//   do body, então ninguém consegue se auto-promover a ADMIN.
// - O login guarda na sessão só { id, nome, email, perfil } (sem senha_hash).
const bcrypt = require('bcryptjs');
const UsuarioModel = require('../models/UsuarioModel');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const AuthController = {
  cadastro(req, res) {
    const { nome, email, senha, telefone, endereco_padrao } = req.body;

    if (!nome || !nome.trim()) {
      return res.status(400).json({ erro: 'Nome é obrigatório.' });
    }
    if (!email || !EMAIL_REGEX.test(String(email).trim())) {
      return res.status(400).json({ erro: 'Informe um e-mail válido.' });
    }
    if (!senha || senha.length < 6) {
      return res.status(400).json({ erro: 'A senha deve ter ao menos 6 caracteres.' });
    }

    const emailNormalizado = String(email).trim().toLowerCase();

    bcrypt.hash(senha, 10, (errHash, senha_hash) => {
      if (errHash) {
        console.error('Erro ao gerar hash da senha:', errHash.message);
        return res.status(500).json({ erro: 'Erro ao cadastrar usuário.' });
      }

      UsuarioModel.criar(
        {
          nome: nome.trim(),
          email: emailNormalizado,
          senha_hash,
          telefone: telefone ? telefone.trim() : null,
          endereco_padrao: endereco_padrao ? endereco_padrao.trim() : null
        },
        (err, criado) => {
          if (err) {
            // UNIQUE constraint do e-mail (tabela usuarios, database.js)
            if (err.message && err.message.includes('UNIQUE constraint failed')) {
              return res.status(409).json({ erro: 'Este e-mail já está cadastrado.' });
            }
            console.error('Erro ao criar usuário:', err.message);
            return res.status(500).json({ erro: 'Erro ao cadastrar usuário.' });
          }
          return res.status(201).json({
            mensagem: 'Cadastro realizado com sucesso! Faça login para continuar.',
            usuario: { id: criado.id, nome: nome.trim(), email: emailNormalizado, perfil: 'CLIENTE' }
          });
        }
      );
    });
  },

  login(req, res) {
    const { email, senha } = req.body;

    if (!email || !senha) {
      return res.status(400).json({ erro: 'Informe e-mail e senha.' });
    }

    UsuarioModel.buscarPorEmailComSenha(String(email).trim().toLowerCase(), (err, usuario) => {
      if (err) {
        console.error('Erro ao buscar usuário:', err.message);
        return res.status(500).json({ erro: 'Erro ao realizar login.' });
      }
      // Mensagem genérica de propósito: não revela se o e-mail existe ou não.
      if (!usuario) {
        return res.status(401).json({ erro: 'E-mail ou senha inválidos.' });
      }

      bcrypt.compare(senha, usuario.senha_hash, (errCompare, confere) => {
        if (errCompare) {
          console.error('Erro ao comparar senha:', errCompare.message);
          return res.status(500).json({ erro: 'Erro ao realizar login.' });
        }
        if (!confere) {
          return res.status(401).json({ erro: 'E-mail ou senha inválidos.' });
        }

        // Regenera o id da sessão no login (proteção contra fixação de sessão).
        req.session.regenerate((errRegen) => {
          if (errRegen) {
            console.error('Erro ao regenerar sessão:', errRegen.message);
            return res.status(500).json({ erro: 'Erro ao realizar login.' });
          }
          req.session.usuario = {
            id: usuario.id,
            nome: usuario.nome,
            email: usuario.email,
            perfil: usuario.perfil
          };
          return res.json({
            mensagem: 'Login realizado com sucesso!',
            usuario: req.session.usuario
          });
        });
      });
    });
  },

  logout(req, res) {
    if (!req.session) {
      return res.json({ mensagem: 'Sessão encerrada.' });
    }
    req.session.destroy((err) => {
      if (err) {
        console.error('Erro ao encerrar sessão:', err.message);
        return res.status(500).json({ erro: 'Erro ao encerrar sessão.' });
      }
      res.clearCookie('connect.sid');
      return res.json({ mensagem: 'Sessão encerrada.' });
    });
  },

  // GET /api/auth/me — usado pela navbar (public/js/auth-nav.js) e pelo
  // checkout (pré-preenchimento do nome/endereço). Sem login -> 401.
  me(req, res) {
    if (!req.session || !req.session.usuario) {
      return res.status(401).json({ erro: 'Não autenticado.' });
    }
    // Devolve também telefone/endereço padrão (útil no checkout).
    UsuarioModel.buscarPorId(req.session.usuario.id, (err, usuario) => {
      if (err || !usuario) {
        return res.json({ usuario: req.session.usuario });
      }
      return res.json({ usuario });
    });
  }
};

module.exports = AuthController;
