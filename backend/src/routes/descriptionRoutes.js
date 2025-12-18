const express = require('express');
const router = express.Router();
const descriptionController = require('../controllers/descriptionController');
const authMiddleware = require('../middleware/auth');

// Ruta para describir imagen (requiere autenticación)
router.post('/describe', authMiddleware, descriptionController.describeImage);

// Ruta para obtener historial
router.get('/history', authMiddleware, descriptionController.getHistory);

// Ruta para eliminar del historial
router.delete('/history/:id', authMiddleware, descriptionController.deleteFromHistory);

module.exports = router;