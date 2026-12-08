const db = require('../config/database');

const ProdutoModel = {
  listarCardapioAtivo(callback) {
    const sqlProdutos = `
      SELECT id, nome, descricao, preco_base, categoria, limite_recheios, ativo
      FROM produtos_base
      WHERE ativo = 1
      ORDER BY id ASC
    `;

    const sqlIngredientes = `
      SELECT id, nome, tipo, preco_adicional, ativo
      FROM ingredientes
      WHERE ativo = 1
      ORDER BY tipo ASC, id ASC
    `;

    db.all(sqlProdutos, [], (err, produtos) => {
      if (err) return callback(err);

      db.all(sqlIngredientes, [], (errIng, ingredientes) => {
        if (errIng) return callback(errIng);
        callback(null, { produtos, ingredientes });
      });
    });
  },

  buscarProdutoPorId(id, callback) {
    db.get(
      `SELECT id, nome, descricao, preco_base, categoria, limite_recheios, ativo
       FROM produtos_base WHERE id = ?`,
      [id],
      callback
    );
  },

  buscarIngredientesPorIds(ids, callback) {
    if (!Array.isArray(ids) || ids.length === 0) {
      return callback(null, []);
    }
    const placeholders = ids.map(() => '?').join(',');
    db.all(
      `SELECT id, nome, tipo, preco_adicional, ativo
       FROM ingredientes WHERE id IN (${placeholders})`,
      ids,
      callback
    );
  }
};

module.exports = ProdutoModel;