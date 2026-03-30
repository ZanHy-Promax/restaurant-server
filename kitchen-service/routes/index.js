const express = require('express');
const { auth } = require('../../shared');
const queueController = require('../controllers/queue');

const router = express.Router();

router.get('/api/queue', auth.authenticateToken, auth.authorizeRole([1, 2, 3]), queueController.getQueue);
router.put('/api/queue/:id/status', auth.authenticateToken, auth.authorizeRole([1, 2, 3]), queueController.updateQueueItemStatus);
router.delete('/api/queue/:id', auth.authenticateToken, auth.authorizeRole([1, 2, 3]), queueController.deleteQueueItem);
router.delete('/api/queue/completed', auth.authenticateToken, auth.authorizeRole([1, 2, 3]), queueController.clearCompletedItems);
router.get('/api/stats', auth.authenticateToken, auth.authorizeRole([1, 2, 3]), queueController.getStats);
router.post('/api/notify', queueController.notifyNewOrder);

module.exports = router;

