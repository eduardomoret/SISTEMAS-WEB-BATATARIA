const express = require('express');
const router = express.Router();

const CardapioController = require('../controllers/CardapioController');
const PedidoController = require('../controllers/PedidoController');

router.get('/health', (req, res) => {
  res.json({ status: 'ok', projeto: 'SISTEMAS-WEB-BATATARIA' });
});

router.get('/cardapio', CardapioController.getCardapio);
router.post('/pedidos', PedidoController.criar);

module.exports = router;