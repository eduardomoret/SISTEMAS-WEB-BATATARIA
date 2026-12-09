// scripts/criar-admin.js
// Cria o PRIMEIRO usuário ADMIN (RF01/RNF04) — rode uma vez, localmente:
//   ADMIN_NOME="Eduardo" ADMIN_EMAIL="admin@batataria.com" ADMIN_SENHA="uma-senha-forte" node scripts/criar-admin.js
// A senha vem de variável de ambiente e NUNCA é escrita no código nem
// commitada. Depois de criar, apague a senha do histórico do terminal
// (ou troque-a pelo fluxo de login, se implementado).
// O perfil ADMIN só pode ser criado por aqui: o endpoint de cadastro
// sempre cria CLIENTE.
const bcrypt = require('bcryptjs');
const db = require('../src/config/database');

const nome = process.env.ADMIN_NOME || 'Administrador';
const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
const senha = process.env.ADMIN_SENHA || '';

if (!email || !senha) {
  console.error('Uso: ADMIN_EMAIL="..." ADMIN_SENHA="..." node scripts/criar-admin.js');
  process.exit(1);
}
if (senha.length < 8) {
  console.error('A senha do admin deve ter ao menos 8 caracteres.');
  process.exit(1);
}

bcrypt.hash(senha, 10, (errHash, senha_hash) => {
  if (errHash) {
    console.error('Erro ao gerar hash:', errHash.message);
    process.exit(1);
  }

  db.run(
    `INSERT INTO usuarios (nome, email, senha_hash, perfil) VALUES (?, ?, ?, 'ADMIN')`,
    [nome, email, senha_hash],
    function (err) {
      if (err) {
        if (err.message && err.message.includes('UNIQUE constraint failed')) {
          console.error('Já existe um usuário com este e-mail.');
        } else {
          console.error('Erro ao criar admin:', err.message);
        }
        process.exit(1);
      }
      console.log(`Admin criado com sucesso! id=${this.lastID} email=${email}`);
      console.log('Faça login em /login com este e-mail e senha.');
      process.exit(0);
    }
  );
});
