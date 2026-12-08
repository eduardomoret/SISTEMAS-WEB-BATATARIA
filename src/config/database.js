const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, '../../database.sqlite');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Erro ao conectar ao SQLite:', err.message);
  } else {
    console.log('Conectado ao banco SQLite em:', dbPath);
  }
});

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS usuarios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    senha_hash TEXT NOT NULL,
    telefone TEXT,
    endereco_padrao TEXT,
    perfil TEXT NOT NULL DEFAULT 'CLIENTE'
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS produtos_base (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    descricao TEXT,
    preco_base REAL NOT NULL,
    categoria TEXT NOT NULL,
    limite_recheios INTEGER DEFAULT 0,
    ativo INTEGER DEFAULT 1
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS ingredientes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    tipo TEXT NOT NULL,
    preco_adicional REAL DEFAULT 0.0,
    ativo INTEGER DEFAULT 1
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS pedidos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    usuario_id INTEGER,
    nome_cliente TEXT NOT NULL,
    data_hora DATETIME DEFAULT CURRENT_TIMESTAMP,
    tipo_entrega TEXT NOT NULL,
    endereco_entrega TEXT,
    observacoes TEXT,
    valor_total REAL NOT NULL,
    status TEXT DEFAULT 'PENDENTE',
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS itens_pedido (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    pedido_id INTEGER NOT NULL,
    produto_base_id INTEGER NOT NULL,
    quantidade INTEGER NOT NULL,
    personalizacao_json TEXT,
    subtotal REAL NOT NULL,
    FOREIGN KEY (pedido_id) REFERENCES pedidos(id),
    FOREIGN KEY (produto_base_id) REFERENCES produtos_base(id)
  )`);

  db.get('SELECT COUNT(*) AS count FROM produtos_base', (err, row) => {
    if (err) {
      console.error('Erro ao verificar produtos_base:', err.message);
      return;
    }

    if (row && row.count === 0) {
      db.run(`INSERT INTO produtos_base (nome, descricao, preco_base, categoria, limite_recheios, ativo) VALUES
        ('Batata Pequena', 'Até 2 recheios principais', 18.00, 'TAMANHO_MONTAR', 2, 1),
        ('Batata Grande', 'Até 3 recheios principais', 26.00, 'TAMANHO_MONTAR', 3, 1),
        ('Batata Pronta Bolonhesa', 'Bolonhesa especial com muçarela', 25.00, 'BATATA_PRONTA', 0, 1),
        ('Refrigerante Lata 350ml', 'Coca-Cola ou Guaraná', 6.00, 'BEBIDA', 0, 1)`);
    }
  });

  db.get('SELECT COUNT(*) AS count FROM ingredientes', (err, row) => {
    if (err) {
      console.error('Erro ao verificar ingredientes:', err.message);
      return;
    }

    if (row && row.count === 0) {
      db.run(`INSERT INTO ingredientes (nome, tipo, preco_adicional, ativo) VALUES
        ('Strogonoff Bovino', 'RECHEIO_PRINCIPAL', 0.00, 1),
        ('Frango com Requeijão', 'RECHEIO_PRINCIPAL', 0.00, 1),
        ('Carne Seca', 'RECHEIO_PRINCIPAL', 0.00, 1),
        ('Bacon Crocante', 'ADICIONAL', 4.00, 1),
        ('Cheddar Extra', 'ADICIONAL', 3.50, 0),
        ('Batata Palha Caseira', 'ADICIONAL', 2.00, 1)`);
    }
  });
});

module.exports = db;