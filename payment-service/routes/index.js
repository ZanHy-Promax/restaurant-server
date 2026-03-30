const express = require('express');
const paymentsController = require('../controllers/payments');

const router = express.Router();

router.get('/api/payments/waiting', paymentsController.getWaitingPayments);
router.post('/api/payments/request', paymentsController.createPaymentRequest);
router.post('/api/payments/cash', paymentsController.processCashPayment);
router.get('/api/payments/history', paymentsController.getPaymentHistory);

module.exports = router;

