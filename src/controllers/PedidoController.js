const ProdutoModel = require('../models/ProdutoModel');
const PedidoModel = require('../models/PedidoModel');

const PedidoController = {
  criar(req, res) {
    const {
      nome_cliente,
      tipo_entrega,
      endereco_entrega,
      observacoes,
      itens
    } = req.body;

    // MUDANÇA (RF06/RNF04): o usuario_id NÃO vem mais do body.
    // Antes o cliente podia enviar qualquer usuario_id e o pedido era
    // atribuído a outra pessoa. Agora: logado -> id da sessão;
    // sem login (pedido como visitante) -> null. O checkout (public/js)
    // nunca enviava usuario_id mesmo, então nada muda no frontend.
    const usuario_id = req.session && req.session.usuario ? req.session.usuario.id : null;

    if (!nome_cliente || !nome_cliente.trim()) {
      return res.status(400).json({ erro: 'Nome do cliente é obrigatório.' });
    }

    const tipoNormalizado = (tipo_entrega || '').toUpperCase();
    if (!['DELIVERY', 'RETIRADA'].includes(tipoNormalizado)) {
      return res.status(400).json({ erro: 'Tipo de entrega inválido (DELIVERY ou RETIRADA).' });
    }

    if (tipoNormalizado === 'DELIVERY' && (!endereco_entrega || !endereco_entrega.trim())) {
      return res.status(400).json({
        erro: 'Endereço de entrega é obrigatório para pedidos via Delivery (RN03).'
      });
    }

    if (!Array.isArray(itens) || itens.length === 0) {
      return res.status(400).json({ erro: 'O pedido deve conter pelo menos um item.' });
    }

    const itensProcessados = [];
    let totalPedido = 0;
    let indice = 0;

    const processarProximoItem = () => {
      if (indice >= itens.length) {
        return PedidoModel.criarPedido(
          {
            usuario_id,
            nome_cliente: nome_cliente.trim(),
            tipo_entrega: tipoNormalizado,
            endereco_entrega: tipoNormalizado === 'DELIVERY' ? endereco_entrega.trim() : null,
            observacoes: observacoes ? observacoes.trim() : null,
            valor_total: Number(totalPedido.toFixed(2))
          },
          itensProcessados,
          (err, criado) => {
            if (err) {
              console.error('Erro ao salvar pedido:', err.message);
              return res.status(500).json({ erro: 'Erro ao registrar o pedido.' });
            }
            return res.status(201).json({
              mensagem: 'Pedido criado com sucesso!',
              pedido: criado
            });
          }
        );
      }

      const itemAtual = itens[indice++];
      const quantidade = Number(itemAtual.quantidade || 1);

      if (!itemAtual.produto_base_id || quantidade <= 0) {
        return res.status(400).json({ erro: 'Item inválido no carrinho.' });
      }

      ProdutoModel.buscarProdutoPorId(itemAtual.produto_base_id, (err, produto) => {
        if (err) {
          return res.status(500).json({ erro: 'Erro ao validar produto.' });
        }
        if (!produto || produto.ativo !== 1) {
          return res.status(400).json({ erro: 'Produto indisponível ou inexistente.' });
        }

        if (produto.categoria === 'TAMANHO_MONTAR') {
          const recheiosIds = Array.isArray(itemAtual.recheios_ids) ? itemAtual.recheios_ids : [];
          const adicionaisIds = Array.isArray(itemAtual.adicionais_ids) ? itemAtual.adicionais_ids : [];
          const todosIds = [...new Set([...recheiosIds, ...adicionaisIds])];

          ProdutoModel.buscarIngredientesPorIds(todosIds, (errIng, ingredientesDb) => {
            if (errIng) {
              return res.status(500).json({ erro: 'Erro ao validar ingredientes.' });
            }

            const mapaIng = new Map(ingredientesDb.map((ing) => [ing.id, ing]));

            const recheiosSelecionados = [];
            for (const rId of recheiosIds) {
              const ing = mapaIng.get(Number(rId));
              if (!ing || ing.ativo !== 1 || ing.tipo !== 'RECHEIO_PRINCIPAL') {
                return res.status(400).json({ erro: 'Recheio principal inválido ou esgotado.' });
              }
              recheiosSelecionados.push(ing);
            }

            if (recheiosSelecionados.length > produto.limite_recheios) {
              return res.status(400).json({
                erro: `A ${produto.nome} aceita no máximo ${produto.limite_recheios} recheios principais (RN01).`
              });
            }

            const adicionaisSelecionados = [];
            let precoAdicionais = 0;
            for (const aId of adicionaisIds) {
              const ing = mapaIng.get(Number(aId));
              if (!ing || ing.ativo !== 1 || ing.tipo !== 'ADICIONAL') {
                return res.status(400).json({ erro: 'Adicional inválido ou esgotado.' });
              }
              adicionaisSelecionados.push(ing);
              precoAdicionais += Number(ing.preco_adicional || 0);
            }

            const precoUnitario = Number(produto.preco_base) + precoAdicionais;
            const subtotal = Number((precoUnitario * quantidade).toFixed(2));
            totalPedido += subtotal;

            itensProcessados.push({
              produto_base_id: produto.id,
              quantidade,
              personalizacao_json: JSON.stringify({
                recheios: recheiosSelecionados.map((r) => r.nome),
                adicionais: adicionaisSelecionados.map((a) => a.nome)
              }),
              subtotal
            });

            processarProximoItem();
          });
        } else {
          // Produtos prontos e bebidas não possuem montagem personalizada
          const subtotal = Number((Number(produto.preco_base) * quantidade).toFixed(2));
          totalPedido += subtotal;

          itensProcessados.push({
            produto_base_id: produto.id,
            quantidade,
            personalizacao_json: null,
            subtotal
          });

          processarProximoItem();
        }
      });
    };

    processarProximoItem();
  },

  // NOVO (RF06): GET /api/meus-pedidos — histórico do usuário logado.
  // A rota já passa por requireLogin; o id vem da sessão, nunca da query/body.
  meusPedidos(req, res) {
    const usuarioId = req.session.usuario.id;
    PedidoModel.listarPedidosPorUsuario(usuarioId, (err, pedidos) => {
      if (err) {
        console.error('Erro ao listar meus pedidos:', err.message);
        return res.status(500).json({ erro: 'Erro ao carregar seu histórico de pedidos.' });
      }
      return res.json(pedidos);
    });
  }
};

module.exports = PedidoController;
