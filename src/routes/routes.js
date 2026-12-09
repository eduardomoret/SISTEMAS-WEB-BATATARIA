const express = require('express');
const router = express.Router();

const CardapioController = require('../controllers/CardapioController');
const PedidoController = require('../controllers/PedidoController');
const AdminController = require('../controllers/AdminController');
const AuthController = require('../controllers/AuthController');
const { requireLogin, requireAdmin } = require('../middleware/auth');

router.get('/health', (req, res) => {
  res.json({ status: 'ok', projeto: 'SISTEMAS-WEB-BATATARIA' });
});

// Autenticação (RF01/RNF04)
router.post('/auth/cadastro', AuthController.cadastro);
router.post('/auth/login', AuthController.login);
router.post('/auth/logout', AuthController.logout);
router.get('/auth/me', AuthController.me);

// Cliente
router.get('/cardapio', CardapioController.getCardapio);
router.post('/pedidos', PedidoController.criar);
// Histórico do cliente logado (RF06): o usuario_id vem da sessão,
// nunca do body — o cliente só vê os próprios pedidos.
router.get('/meus-pedidos', requireLogin, PedidoController.meusPedidos);

// Cozinha e Admin — todas protegidas: só perfil ADMIN (RNF04/RN04).
// Sem login -> 401; logado como CLIENTE -> 403.
router.get('/admin/catalogo', requireAdmin, AdminController.listarCatalogo);
router.post('/admin/produtos', requireAdmin, AdminController.criarProduto);
router.put('/admin/produtos/:id', requireAdmin, AdminController.editarProduto);
router.delete('/admin/produtos/:id', requireAdmin, AdminController.excluirProduto);
router.patch('/admin/produtos/:id/status', requireAdmin, AdminController.toggleProduto);
router.post('/admin/ingredientes', requireAdmin, AdminController.criarIngrediente);
router.put('/admin/ingredientes/:id', requireAdmin, AdminController.editarIngrediente);
router.delete('/admin/ingredientes/:id', requireAdmin, AdminController.excluirIngrediente);
router.patch('/admin/ingredientes/:id/status', requireAdmin, AdminController.toggleIngrediente);

router.get('/admin/pedidos', requireAdmin, AdminController.listarPedidos);
router.patch('/admin/pedidos/:id/status', requireAdmin, AdminController.atualizarStatusPedido);

module.exports = router;
