const express = require('express');
const { auth } = require('../../shared');
const ordersController = require('../controllers/orders');
const buffetController = require('../controllers/buffet');

const router = express.Router();

router.get('/api/buffet-price', buffetController.getBuffetPrice);
router.post('/api/buffet-orders', buffetController.createBuffetOrder);

router.post('/api/orders', ordersController.createOrder);
router.get('/api/orders', auth.authenticateToken, ordersController.getAllOrders);
router.get('/api/orders/:id', auth.authenticateToken, ordersController.getOrderById);
router.put('/api/orders/:id/status', ordersController.updateOrderStatus);
router.post('/api/orders/:id/request-payment', ordersController.requestPayment);
router.post('/api/orders/payments/complete', ordersController.completePayment);
router.post('/api/orders/:id/confirm', auth.authenticateToken, auth.authorizeRole([1,2]), ordersController.confirmOrder);

module.exports = router;

