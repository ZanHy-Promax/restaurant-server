const express = require('express');
const { auth } = require('../../shared');
const ingredientsController = require('../controllers/ingredients');

const router = express.Router();

router.get('/api/ingredients', auth.authenticateToken, auth.authorizeRole([1, 2, 3]), ingredientsController.getIngredients);
router.get('/api/ingredients/:id', auth.authenticateToken, auth.authorizeRole([1, 2, 3]), ingredientsController.getIngredientById);
router.post('/api/ingredients', auth.authenticateToken, auth.authorizeRole([1, 2]), ingredientsController.createIngredient);
router.put('/api/ingredients/:id', auth.authenticateToken, auth.authorizeRole([1, 2]), ingredientsController.updateIngredient);
router.delete('/api/ingredients/:id', auth.authenticateToken, auth.authorizeRole([1]), ingredientsController.deleteIngredient);
router.post('/api/ingredients/:id/update-quantity', auth.authenticateToken, auth.authorizeRole([1, 2]), ingredientsController.updateQuantity);
router.get('/api/ingredients/low-stock/list', auth.authenticateToken, auth.authorizeRole([1, 2, 3]), ingredientsController.getLowStockIngredients);

module.exports = router;

