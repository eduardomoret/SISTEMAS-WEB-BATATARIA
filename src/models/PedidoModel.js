const db = require('../config/database');

const PedidoModel = {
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
  }
};

module.exports = PedidoModel;