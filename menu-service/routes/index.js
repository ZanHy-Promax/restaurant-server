const express = require('express');
const { auth } = require('../../shared');
const categoriesController = require('../controllers/categories');
const foodsController = require('../controllers/foods');
const buffetController = require('../controllers/buffet');

const router = express.Router();

router.get('/api/buffet-packages', buffetController.getBuffetPackages);
router.get('/api/buffet-packages/:id', buffetController.getBuffetPackageById);

router.get('/api/categories', categoriesController.getCategories);
router.get('/api/categories/:id', categoriesController.getCategoryById);
router.post('/api/categories', auth.authenticateToken, auth.authorizeRole([1]), categoriesController.createCategory);
router.put('/api/categories/:id', auth.authenticateToken, auth.authorizeRole([1]), categoriesController.updateCategory);
router.delete('/api/categories/:id', auth.authenticateToken, auth.authorizeRole([1]), categoriesController.deleteCategory);

router.get('/api/foods', foodsController.getFoods);
router.get('/api/foods/:id', foodsController.getFoodById);
router.post('/api/foods', auth.authenticateToken, auth.authorizeRole([1, 2]), foodsController.createFood);
router.put('/api/foods/:id', auth.authenticateToken, auth.authorizeRole([1, 2]), foodsController.updateFood);
router.delete('/api/foods/:id', auth.authenticateToken, auth.authorizeRole([1]), foodsController.deleteFood);

module.exports = router;

