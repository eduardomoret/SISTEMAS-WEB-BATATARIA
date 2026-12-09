const ProdutoModel = require('../models/ProdutoModel');
const PedidoModel = require('../models/PedidoModel');

const CATEGORIAS_VALIDAS = ['TAMANHO_MONTAR', 'BATATA_PRONTA', 'BEBIDA'];
const TIPOS_ING_VALIDOS = ['RECHEIO_PRINCIPAL', 'ADICIONAL'];

function validarProduto(body) {
  const { nome, preco_base, categoria } = body;
  if (!nome || !nome.trim()) return 'Nome do produto é obrigatório.';
  if (!CATEGORIAS_VALIDAS.includes(categoria)) return 'Categoria inválida.';
  if (Number(preco_base) <= 0 || Number.isNaN(Number(preco_base))) {
    return 'Preço base deve ser maior que zero.';
  }
  return null;
}

function validarIngrediente(body) {
  const { nome, tipo, preco_adicional } = body;
  if (!nome || !nome.trim()) return 'Nome do ingrediente é obrigatório.';
  if (!TIPOS_ING_VALIDOS.includes(tipo)) return 'Tipo de ingrediente inválido.';
  const preco = tipo === 'RECHEIO_PRINCIPAL' ? 0 : Number(preco_adicional || 0);
  if (preco < 0 || Number.isNaN(preco)) return 'Preço adicional inválido.';
  return null;
}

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
    const erroValidacao = validarProduto(req.body);
    if (erroValidacao) return res.status(400).json({ erro: erroValidacao });

    const { nome, descricao, preco_base, categoria, limite_recheios } = req.body;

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

  // NOVO (RF07): PUT /api/admin/produtos/:id
  editarProduto(req, res) {
    const id = Number(req.params.id);
    const erroValidacao = validarProduto(req.body);
    if (erroValidacao) return res.status(400).json({ erro: erroValidacao });

    const { nome, descricao, preco_base, categoria, limite_recheios } = req.body;

    ProdutoModel.atualizarProduto(
      id,
      {
        nome: nome.trim(),
        descricao: descricao ? descricao.trim() : '',
        preco_base: Number(preco_base),
        categoria,
        limite_recheios: categoria === 'TAMANHO_MONTAR' ? Number(limite_recheios || 2) : 0
      },
      (err, result) => {
        if (err) {
          console.error('Erro ao editar produto:', err.message);
          return res.status(500).json({ erro: 'Erro ao editar produto.' });
        }
        if (result.changes === 0) {
          return res.status(404).json({ erro: 'Produto não encontrado.' });
        }
        return res.json({ mensagem: 'Produto atualizado com sucesso!' });
      }
    );
  },

  // NOVO (RF07): DELETE /api/admin/produtos/:id
  excluirProduto(req, res) {
    const id = Number(req.params.id);

    ProdutoModel.excluirProduto(id, (err, result) => {
      if (err && err.message === 'PRODUTO_EM_USO') {
        return res.status(409).json({
          erro: 'Este produto já foi usado em pedidos e não pode ser excluído (o histórico seria afetado). Use "Marcar Esgotado" para retirá-lo do cardápio.'
        });
      }
      if (err) {
        console.error('Erro ao excluir produto:', err.message);
        return res.status(500).json({ erro: 'Erro ao excluir produto.' });
      }
      if (result.changes === 0) {
        return res.status(404).json({ erro: 'Produto não encontrado.' });
      }
      return res.json({ mensagem: 'Produto excluído com sucesso!' });
    });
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
    const erroValidacao = validarIngrediente(req.body);
    if (erroValidacao) return res.status(400).json({ erro: erroValidacao });

    const { nome, tipo, preco_adicional } = req.body;

    ProdutoModel.criarIngrediente(
      { nome: nome.trim(), tipo, preco_adicional: tipo === 'RECHEIO_PRINCIPAL' ? 0 : Number(preco_adicional || 0) },
      (err, criado) => {
        if (err) {
          console.error('Erro ao criar ingrediente:', err.message);
          return res.status(500).json({ erro: 'Erro ao cadastrar ingrediente.' });
        }
        return res.status(201).json({ mensagem: 'Ingrediente criado com sucesso!', ingrediente: criado });
      }
    );
  },

  // NOVO (RF07): PUT /api/admin/ingredientes/:id
  editarIngrediente(req, res) {
    const id = Number(req.params.id);
    const erroValidacao = validarIngrediente(req.body);
    if (erroValidacao) return res.status(400).json({ erro: erroValidacao });

    const { nome, tipo, preco_adicional } = req.body;

    ProdutoModel.atualizarIngrediente(
      id,
      { nome: nome.trim(), tipo, preco_adicional: Number(preco_adicional || 0) },
      (err, result) => {
        if (err) {
          console.error('Erro ao editar ingrediente:', err.message);
          return res.status(500).json({ erro: 'Erro ao editar ingrediente.' });
        }
        if (result.changes === 0) {
          return res.status(404).json({ erro: 'Ingrediente não encontrado.' });
        }
        return res.json({ mensagem: 'Ingrediente atualizado com sucesso!' });
      }
    );
  },

  // NOVO (RF07): DELETE /api/admin/ingredientes/:id
  excluirIngrediente(req, res) {
    const id = Number(req.params.id);

    ProdutoModel.excluirIngrediente(id, (err, result) => {
      if (err) {
        console.error('Erro ao excluir ingrediente:', err.message);
        return res.status(500).json({ erro: 'Erro ao excluir ingrediente.' });
      }
      if (result.changes === 0) {
        return res.status(404).json({ erro: 'Ingrediente não encontrado.' });
      }
      return res.json({ mensagem: 'Ingrediente excluído com sucesso!' });
    });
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
