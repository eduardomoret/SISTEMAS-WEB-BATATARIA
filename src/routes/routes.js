const express = require('express');
const router = express.Router();

const CardapioController = require('../controllers/CardapioController');
const PedidoController = require('../controllers/PedidoController');
const AdminController = require('../controllers/AdminController');

router.get('/health', (req, res) => {
  res.json({ status: 'ok', projeto: 'SISTEMAS-WEB-BATATARIA' });
});

// Cliente
router.get('/cardapio', CardapioController.getCardapio);
router.post('/pedidos', PedidoController.criar);

// Cozinha e Admin
router.get('/admin/catalogo', AdminController.listarCatalogo);
router.post('/admin/produtos', AdminController.criarProduto);
router.patch('/admin/produtos/:id/status', AdminController.toggleProduto);
router.post('/admin/ingredientes', AdminController.criarIngrediente);
router.patch('/admin/ingredientes/:id/status', AdminController.toggleIngrediente);

router.get('/admin/pedidos', AdminController.listarPedidos);
router.patch('/admin/pedidos/:id/status', AdminController.atualizarStatusPedido);

module.exports = router;