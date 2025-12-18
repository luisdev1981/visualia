const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const authMiddleware = require('../middleware/auth');

// Todas las rutas requieren autenticación
router.use(authMiddleware);

// Obtener todos los usuarios
router.get('/', userController.getAllUsers);

// Obtener usuario por ID
router.get('/:id', userController.getUserById);

// Actualizar usuario
router.put('/:id', userController.updateUser);

// Eliminar/desactivar usuario
router.delete('/:id', userController.deleteUser);

module.exports = router;