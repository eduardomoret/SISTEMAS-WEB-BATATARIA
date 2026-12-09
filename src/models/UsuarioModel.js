// src/models/UsuarioModel.js
// Acesso à tabela `usuarios` (criada em src/config/database.js):
//   id, nome, email (UNIQUE), senha_hash, telefone, endereco_padrao,
//   perfil ('CLIENTE' por padrão, 'ADMIN' só via scripts/criar-admin.js).
// Segue o mesmo padrão de callbacks dos demais models do projeto.
// NUNCA devolve senha_hash para o controller: as consultas selecionam
// as colunas explicitamente, sem senha_hash.
const db = require('../config/database');

const UsuarioModel = {
  criar(dados, callback) {
    const { nome, email, senha_hash, telefone = null, endereco_padrao = null } = dados;
    db.run(
      `INSERT INTO usuarios (nome, email, senha_hash, telefone, endereco_padrao, perfil)
       VALUES (?, ?, ?, ?, ?, 'CLIENTE')`,
      [nome, email, senha_hash, telefone, endereco_padrao],
      function (err) {
        if (err) return callback(err);
        callback(null, { id: this.lastID });
      }
    );
  },

  // Usado no login: aqui a senha_hash É necessária para o bcrypt.compare.
  buscarPorEmailComSenha(email, callback) {
    db.get(
      'SELECT id, nome, email, senha_hash, telefone, endereco_padrao, perfil FROM usuarios WHERE email = ?',
      [email],
      callback
    );
  },

  buscarPorId(id, callback) {
    db.get(
      'SELECT id, nome, email, telefone, endereco_padrao, perfil FROM usuarios WHERE id = ?',
      [id],
      callback
    );
  },

  buscarPorEmail(email, callback) {
    db.get(
      'SELECT id, nome, email, telefone, endereco_padrao, perfil FROM usuarios WHERE email = ?',
      [email],
      callback
    );
  }
};

module.exports = UsuarioModel;
