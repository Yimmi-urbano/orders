const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const validateDomain = require('../middlewares/validateDomain');
const { createGuards } = require('../services/orderAccess');

const { requireOwner, requireOrderAccess } = createGuards();

// Crear un pedido es lo único abierto; todo lo que devuelve datos pide token.
router.post('/', validateDomain, orderController.createOrder);
router.get('/mine', validateDomain, orderController.getMyOrders);
router.get('/customers', validateDomain, requireOwner, orderController.getCustomers);
router.get('/list', validateDomain, requireOwner, orderController.getOrders);
router.put('/:orderId/payment-status', validateDomain, requireOrderAccess, orderController.updatePaymentStatus);
router.post('/:orderId/inventory-sync', validateDomain, requireOwner, orderController.syncInventory);
router.put('/:orderId/order-status', validateDomain, requireOwner, orderController.updateOrderStatus);
router.get('/id/:orderNumber', validateDomain, requireOrderAccess, orderController.getOrderByDomainAndOrderNumber);
router.get('/product/top-selling-product', validateDomain, requireOwner, orderController.getTopSellingProduct);
router.get('/sell/month', validateDomain, requireOwner, orderController.getDailySales);

module.exports = router;
