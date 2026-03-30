const express = require('express');
const { auth } = require('../../shared');
const authController = require('../controllers/auth');
const usersController = require('../controllers/users');

const router = express.Router();

router.post('/api/login', authController.login);
router.get('/api/me', auth.authenticateToken, authController.getCurrentUser);

router.get('/api/users', auth.authenticateToken, auth.authorizeRole([1]), usersController.getUsers);
router.get('/api/users/:id', auth.authenticateToken, auth.authorizeRole([1]), usersController.getUserById);
router.post('/api/users', auth.authenticateToken, auth.authorizeRole([1]), usersController.createUser);
router.put('/api/users/:id', auth.authenticateToken, usersController.updateUser);
router.delete('/api/users/:id', auth.authenticateToken, auth.authorizeRole([1]), usersController.deleteUser);

router.get('/api/roles', usersController.getRoles);

module.exports = router;

