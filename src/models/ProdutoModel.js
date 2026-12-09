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

  listarTodosAdmin(callback) {
    db.all('SELECT * FROM produtos_base ORDER BY id ASC', [], (errProd, produtos) => {
      if (errProd) return callback(errProd);

      db.all('SELECT * FROM ingredientes ORDER BY tipo ASC, id ASC', [], (errIng, ingredientes) => {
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
  },

  criarProduto(dados, callback) {
    const { nome, descricao, preco_base, categoria, limite_recheios } = dados;
    const limite = categoria === 'TAMANHO_MONTAR' ? Number(limite_recheios || 0) : 0;

    db.run(
      `INSERT INTO produtos_base (nome, descricao, preco_base, categoria, limite_recheios, ativo)
       VALUES (?, ?, ?, ?, ?, 1)`,
      [nome, descricao || '', Number(preco_base), categoria, limite],
      function (err) {
        if (err) return callback(err);
        callback(null, { id: this.lastID });
      }
    );
  },

  // NOVO (RF07): edição completa do produto. O `ativo` NÃO é alterado aqui
  // (continua pelo PATCH /status, RN02).
  atualizarProduto(id, dados, callback) {
    const { nome, descricao, preco_base, categoria, limite_recheios } = dados;
    const limite = categoria === 'TAMANHO_MONTAR' ? Number(limite_recheios || 0) : 0;

    db.run(
      `UPDATE produtos_base
       SET nome = ?, descricao = ?, preco_base = ?, categoria = ?, limite_recheios = ?
       WHERE id = ?`,
      [nome, descricao || '', Number(preco_base), categoria, limite, id],
      function (err) {
        if (err) return callback(err);
        callback(null, { changes: this.changes });
      }
    );
  },

  // NOVO (RF07): exclusão do produto.
  // Trava de integridade: se o produto já aparece em algum item de pedido,
  // a exclusão é recusada (erro PRODUTO_EM_USO) para não apagar o histórico
  // — nesse caso o admin deve usar "Marcar Esgotado" (RN02).
  // Motivo técnico: listarPedidosComItens faz JOIN com produtos_base; sem o
  // produto, os itens antigos sumiriam da fila e do histórico.
  excluirProduto(id, callback) {
    db.get(
      'SELECT COUNT(*) AS total FROM itens_pedido WHERE produto_base_id = ?',
      [id],
      (err, row) => {
        if (err) return callback(err);
        if (row && row.total > 0) {
          return callback(new Error('PRODUTO_EM_USO'));
        }
        db.run('DELETE FROM produtos_base WHERE id = ?', [id], function (errDel) {
          if (errDel) return callback(errDel);
          callback(null, { changes: this.changes });
        });
      }
    );
  },

  alternarAtivoProduto(id, ativo, callback) {
    db.run(
      'UPDATE produtos_base SET ativo = ? WHERE id = ?',
      [ativo ? 1 : 0, id],
      function (err) {
        if (err) return callback(err);
        callback(null, { changes: this.changes });
      }
    );
  },

  criarIngrediente(dados, callback) {
    const { nome, tipo, preco_adicional } = dados;
    db.run(
      `INSERT INTO ingredientes (nome, tipo, preco_adicional, ativo)
       VALUES (?, ?, ?, 1)`,
      [nome, tipo, Number(preco_adicional || 0)],
      function (err) {
        if (err) return callback(err);
        callback(null, { id: this.lastID });
      }
    );
  },

  // NOVO (RF07): edição completa do ingrediente.
  atualizarIngrediente(id, dados, callback) {
    const { nome, tipo, preco_adicional } = dados;
    const preco = tipo === 'RECHEIO_PRINCIPAL' ? 0 : Number(preco_adicional || 0);
    db.run(
      `UPDATE ingredientes SET nome = ?, tipo = ?, preco_adicional = ? WHERE id = ?`,
      [nome, tipo, preco, id],
      function (err) {
        if (err) return callback(err);
        callback(null, { changes: this.changes });
      }
    );
  },

  // NOVO (RF07): exclusão do ingrediente. É segura: os pedidos guardam os
  // nomes dos ingredientes em personalizacao_json (texto), sem FK para
  // esta tabela — o histórico não é afetado.
  excluirIngrediente(id, callback) {
    db.run('DELETE FROM ingredientes WHERE id = ?', [id], function (err) {
      if (err) return callback(err);
      callback(null, { changes: this.changes });
    });
  },

  alternarAtivoIngrediente(id, ativo, callback) {
    db.run(
      'UPDATE ingredientes SET ativo = ? WHERE id = ?',
      [ativo ? 1 : 0, id],
      function (err) {
        if (err) return callback(err);
        callback(null, { changes: this.changes });
      }
    );
  }
};

module.exports = ProdutoModel;
