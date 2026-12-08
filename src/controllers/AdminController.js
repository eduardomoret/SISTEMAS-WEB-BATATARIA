const ProdutoModel = require('../models/ProdutoModel');
const PedidoModel = require('../models/PedidoModel');

const CATEGORIAS_VALIDAS = ['TAMANHO_MONTAR', 'BATATA_PRONTA', 'BEBIDA'];
const TIPOS_ING_VALIDOS = ['RECHEIO_PRINCIPAL', 'ADICIONAL'];

const AdminController = {
  listarCatalogo(req, res) {
    ProdutoModel.listarTodosAdmin((err, dados) => {
      if (err) {
        console.error('Erro ao listar catálogo admin:', err.message);
        return res.status(500).json({ erro: 'Erro ao carregar catálogo administrativo.' });
      }
      return res.json(dados);
    });
  },

  criarProduto(req, res) {
    const { nome, descricao, preco_base, categoria, limite_recheios } = req.body;

    if (!nome || !nome.trim()) {
      return res.status(400).json({ erro: 'Nome do produto é obrigatório.' });
    }
    if (!CATEGORIAS_VALIDAS.includes(categoria)) {
      return res.status(400).json({ erro: 'Categoria inválida.' });
    }
    if (Number(preco_base) <= 0 || Number.isNaN(Number(preco_base))) {
      return res.status(400).json({ erro: 'Preço base deve ser maior que zero.' });
    }

    ProdutoModel.criarProduto(
      {
        nome: nome.trim(),
        descricao: descricao ? descricao.trim() : '',
        preco_base: Number(preco_base),
        categoria,
        limite_recheios: categoria === 'TAMANHO_MONTAR' ? Number(limite_recheios || 2) : 0
      },
      (err, criado) => {
        if (err) {
          console.error('Erro ao criar produto:', err.message);
          return res.status(500).json({ erro: 'Erro ao cadastrar produto.' });
        }
        return res.status(201).json({ mensagem: 'Produto criado com sucesso!', produto: criado });
      }
    );
  },

  toggleProduto(req, res) {
    const id = Number(req.params.id);
    const ativo = Boolean(req.body.ativo);

    ProdutoModel.alternarAtivoProduto(id, ativo, (err, result) => {
      if (err) {
        return res.status(500).json({ erro: 'Erro ao atualizar disponibilidade do produto.' });
      }
      if (result.changes === 0) {
        return res.status(404).json({ erro: 'Produto não encontrado.' });
      }
      return res.json({
        mensagem: ativo ? 'Produto marcado como Ativo.' : 'Produto marcado como Esgotado (RN02).',
        ativo
      });
    });
  },

  criarIngrediente(req, res) {
    const { nome, tipo, preco_adicional } = req.body;

    if (!nome || !nome.trim()) {
      return res.status(400).json({ erro: 'Nome do ingrediente é obrigatório.' });
    }
    if (!TIPOS_ING_VALIDOS.includes(tipo)) {
      return res.status(400).json({ erro: 'Tipo de ingrediente inválido.' });
    }

    const preco = tipo === 'RECHEIO_PRINCIPAL' ? 0 : Number(preco_adicional || 0);
    if (preco < 0 || Number.isNaN(preco)) {
      return res.status(400).json({ erro: 'Preço adicional inválido.' });
    }

    ProdutoModel.criarIngrediente(
      { nome: nome.trim(), tipo, preco_adicional: preco },
      (err, criado) => {
        if (err) {
          console.error('Erro ao criar ingrediente:', err.message);
          return res.status(500).json({ erro: 'Erro ao cadastrar ingrediente.' });
        }
        return res.status(201).json({ mensagem: 'Ingrediente criado com sucesso!', ingrediente: criado });
      }
    );
  },

  toggleIngrediente(req, res) {
    const id = Number(req.params.id);
    const ativo = Boolean(req.body.ativo);

    ProdutoModel.alternarAtivoIngrediente(id, ativo, (err, result) => {
      if (err) {
        return res.status(500).json({ erro: 'Erro ao atualizar disponibilidade do ingrediente.' });
      }
      if (result.changes === 0) {
        return res.status(404).json({ erro: 'Ingrediente não encontrado.' });
      }
      return res.json({
        mensagem: ativo ? 'Ingrediente marcado como Ativo.' : 'Ingrediente marcado como Esgotado (RN02).',
        ativo
      });
    });
  },

  listarPedidos(req, res) {
    PedidoModel.listarPedidosComItens((err, pedidos) => {
      if (err) {
        console.error('Erro ao listar pedidos:', err.message);
        return res.status(500).json({ erro: 'Erro ao carregar fila de pedidos.' });
      }
      return res.json(pedidos);
    });
  },

  atualizarStatusPedido(req, res) {
    const id = Number(req.params.id);
    const { status } = req.body;

    PedidoModel.atualizarStatus(id, status, (err, result) => {
      if (err && err.message === 'STATUS_INVALIDO') {
        return res.status(400).json({
          erro: 'Status inválido. Use PENDENTE, EM_PREPARO, SAIU_PARA_ENTREGA ou FINALIZADO.'
        });
      }
      if (err) {
        return res.status(500).json({ erro: 'Erro ao atualizar status do pedido.' });
      }
      if (result.changes === 0) {
        return res.status(404).json({ erro: 'Pedido não encontrado.' });
      }
      return res.json({ mensagem: 'Status atualizado!', status: result.status });
    });
  }
};

module.exports = AdminController;
