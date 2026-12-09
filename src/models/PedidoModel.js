const db = require('../config/database');

const STATUS_VALIDOS = ['PENDENTE', 'EM_PREPARO', 'SAIU_PARA_ENTREGA', 'FINALIZADO'];

const PedidoModel = {
  STATUS_VALIDOS,

  criarPedido(dadosPedido, itensCalculados, callback) {
    const {
      usuario_id = null,
      nome_cliente,
      tipo_entrega,
      endereco_entrega = null,
      observacoes = null,
      valor_total
    } = dadosPedido;

    db.serialize(() => {
      db.run('BEGIN TRANSACTION');

      const sqlPedido = `
        INSERT INTO pedidos (
          usuario_id, nome_cliente, tipo_entrega, endereco_entrega, observacoes, valor_total, status
        ) VALUES (?, ?, ?, ?, ?, ?, 'PENDENTE')
      `;

      db.run(
        sqlPedido,
        [
          usuario_id,
          nome_cliente,
          tipo_entrega,
          endereco_entrega,
          observacoes,
          valor_total
        ],
        function (err) {
          if (err) {
            return db.run('ROLLBACK', () => callback(err));
          }

          const pedidoId = this.lastID;
          const sqlItem = `
            INSERT INTO itens_pedido (
              pedido_id, produto_base_id, quantidade, personalizacao_json, subtotal
            ) VALUES (?, ?, ?, ?, ?)
          `;

          const stmt = db.prepare(sqlItem);
          let falhou = false;

          for (const item of itensCalculados) {
            stmt.run(
              [
                pedidoId,
                item.produto_base_id,
                item.quantidade,
                item.personalizacao_json,
                item.subtotal
              ],
              (errItem) => {
                if (errItem && !falhou) {
                  falhou = true;
                }
              }
            );
          }

          stmt.finalize((errFinalize) => {
            if (errFinalize || falhou) {
              return db.run('ROLLBACK', () =>
                callback(errFinalize || new Error('Erro ao inserir itens do pedido'))
              );
            }

            db.run('COMMIT', (errCommit) => {
              if (errCommit) return callback(errCommit);
              callback(null, { id: pedidoId, valor_total, status: 'PENDENTE' });
            });
          });
        }
      );
    });
  },

  listarPedidosComItens(callback) {
    const sqlPedidos = `
      SELECT id, usuario_id, nome_cliente, data_hora, tipo_entrega, endereco_entrega, observacoes, valor_total, status
      FROM pedidos
      ORDER BY id DESC
    `;

    db.all(sqlPedidos, [], (err, pedidos) => {
      if (err) return callback(err);
      if (!pedidos || pedidos.length === 0) return callback(null, []);

      const sqlItens = `
        SELECT ip.id, ip.pedido_id, ip.produto_base_id, ip.quantidade, ip.personalizacao_json, ip.subtotal,
               pb.nome AS produto_nome, pb.categoria
        FROM itens_pedido ip
        JOIN produtos_base pb ON pb.id = ip.produto_base_id
        ORDER BY ip.id ASC
      `;

      db.all(sqlItens, [], (errItens, itens) => {
        if (errItens) return callback(errItens);

        const mapaItens = new Map();
        for (const item of itens) {
          if (!mapaItens.has(item.pedido_id)) {
            mapaItens.set(item.pedido_id, []);
          }
          let personalizacao = null;
          if (item.personalizacao_json) {
            try {
              personalizacao = JSON.parse(item.personalizacao_json);
            } catch {
              personalizacao = null;
            }
          }
          mapaItens.get(item.pedido_id).push({
            ...item,
            personalizacao
          });
        }

        const resultado = pedidos.map((p) => ({
          ...p,
          itens: mapaItens.get(p.id) || []
        }));

        callback(null, resultado);
      });
    });
  },

  // NOVO (RF06): histórico de UM usuário — mesma estrutura de
  // listarPedidosComItens, filtrada por usuario_id. O controller passa o id
  // da sessão; o cliente nunca escolhe de quem é o histórico.
  // Pedidos antigos feitos sem login (usuario_id NULL) não aparecem aqui.
  listarPedidosPorUsuario(usuarioId, callback) {
    const sqlPedidos = `
      SELECT id, usuario_id, nome_cliente, data_hora, tipo_entrega, endereco_entrega, observacoes, valor_total, status
      FROM pedidos
      WHERE usuario_id = ?
      ORDER BY id DESC
    `;

    db.all(sqlPedidos, [usuarioId], (err, pedidos) => {
      if (err) return callback(err);
      if (!pedidos || pedidos.length === 0) return callback(null, []);

      const ids = pedidos.map((p) => p.id);
      const placeholders = ids.map(() => '?').join(',');
      const sqlItens = `
        SELECT ip.id, ip.pedido_id, ip.produto_base_id, ip.quantidade, ip.personalizacao_json, ip.subtotal,
               pb.nome AS produto_nome, pb.categoria
        FROM itens_pedido ip
        JOIN produtos_base pb ON pb.id = ip.produto_base_id
        WHERE ip.pedido_id IN (${placeholders})
        ORDER BY ip.id ASC
      `;

      db.all(sqlItens, ids, (errItens, itens) => {
        if (errItens) return callback(errItens);

        const mapaItens = new Map();
        for (const item of itens) {
          if (!mapaItens.has(item.pedido_id)) {
            mapaItens.set(item.pedido_id, []);
          }
          let personalizacao = null;
          if (item.personalizacao_json) {
            try {
              personalizacao = JSON.parse(item.personalizacao_json);
            } catch {
              personalizacao = null;
            }
          }
          mapaItens.get(item.pedido_id).push({
            ...item,
            personalizacao
          });
        }

        const resultado = pedidos.map((p) => ({
          ...p,
          itens: mapaItens.get(p.id) || []
        }));

        callback(null, resultado);
      });
    });
  },

  atualizarStatus(id, novoStatus, callback) {
    if (!STATUS_VALIDOS.includes(novoStatus)) {
      return callback(new Error('STATUS_INVALIDO'));
    }

    db.run(
      'UPDATE pedidos SET status = ? WHERE id = ?',
      [novoStatus, id],
      function (err) {
        if (err) return callback(err);
        callback(null, { changes: this.changes, status: novoStatus });
      }
    );
  }
};

module.exports = PedidoModel;
