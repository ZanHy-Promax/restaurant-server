const express = require('express');
const { createServiceProxy, createImageServiceProxy } = require('../middleware/proxy');

const router = express.Router();

const tableServiceProxy = createServiceProxy('http://localhost:3011');

const menuFoodsProxy = createServiceProxy('http://localhost:3002', {
  '^/api/menu/foods$': '/api/foods',
  '^/api/menu/foods/(.*)$': '/api/foods/$1'
});

const menuCategoriesProxy = createServiceProxy('http://localhost:3002', {
  '^/api/menu/categories$': '/api/categories',
  '^/api/menu/categories/(.*)$': '/api/categories/$1'
});

const orderServiceProxy = createServiceProxy('http://localhost:3003');

const kitchenServiceProxy = createServiceProxy('http://localhost:3004', {
  '^/api/kitchen': '/api'
});

const userServiceProxy = createServiceProxy('http://localhost:3005', {
  '^/api/users/login': '/api/login',
  '^/api/users/me': '/api/me',
  '^/api/users': '/api/users'
});

const inventoryServiceProxy = createServiceProxy('http://localhost:3006', {
  '^/api/inventory/ingredients/low-stock/list': '/api/ingredients/low-stock/list',
  '^/api/inventory/low-stock/list': '/api/ingredients/low-stock/list',
  '^/api/inventory/ingredients': '/api/ingredients'
});

const paymentServiceProxy = createServiceProxy('http://localhost:3008');

const imageServiceProxy = createImageServiceProxy();

router.use('/api/tables', tableServiceProxy);
router.use('/api/customer', tableServiceProxy);
router.use('/order', tableServiceProxy);
router.use('/public', tableServiceProxy);
router.use('/api/menu/categories', menuCategoriesProxy);
router.use('/api/menu/foods', menuFoodsProxy);
router.use('/api/orders', orderServiceProxy);
router.use('/api/kitchen', kitchenServiceProxy);
router.use('/api/users', userServiceProxy);
router.use('/api/inventory', inventoryServiceProxy);
router.use('/api/images', imageServiceProxy);
router.use('/api/payments', paymentServiceProxy);
router.use('/api/momo', paymentServiceProxy);

router.get('/', (_req, res) => {
  res.json({ message: 'Restaurant API Gateway' });
});

module.exports = router;

