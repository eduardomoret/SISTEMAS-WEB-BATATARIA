const ProdutoModel = require('../models/ProdutoModel');

const CardapioController = {
  getCardapio(req, res) {
    ProdutoModel.listarCardapioAtivo((err, dados) => {
      if (err) {
        console.error('Erro ao buscar cardápio:', err.message);
        return res.status(500).json({ erro: 'Erro interno ao carregar o cardápio.' });
      }
      return res.json(dados);
    });
  }
};

module.exports = CardapioController;