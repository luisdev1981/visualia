const AIService = require('../services/aiService');
const DescriptionHistory = require('../models/DescriptionHistory');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Configuración de multer para almacenamiento temporal
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = 'uploads/';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|bmp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Solo se permiten imágenes'));
    }
  }
}).single('image');

class DescriptionController {
  async describeImage(req, res) {
    upload(req, res, async (err) => {
      if (err) {
        return res.status(400).json({ error: err.message });
      }
      
      if (!req.file) {
        return res.status(400).json({ error: 'No se proporcionó ninguna imagen' });
      }
      
      try {
        // Leer la imagen
        const imageBuffer = fs.readFileSync(req.file.path);
        
        // Procesar con IA
        const analysisResult = await AIService.analyzeImage(imageBuffer);
        
        // Guardar en historial si hay usuario autenticado
        if (req.userId) {
          await DescriptionHistory.create({
            userId: req.userId,
            imagePath: req.file.path,
            description: analysisResult.description,
            confidence: analysisResult.confidence,
            objects: analysisResult.detailed.objects,
            tags: analysisResult.detailed.labels
          });
        }
        
        // Eliminar archivo temporal
        fs.unlinkSync(req.file.path);
        
        res.json({
          success: true,
          description: analysisResult.description,
          details: analysisResult.detailed,
          confidence: analysisResult.confidence,
          timestamp: new Date().toISOString()
        });
        
      } catch (error) {
        console.error('Error en describeImage:', error);
        
        // Limpiar archivo temporal en caso de error
        if (req.file && fs.existsSync(req.file.path)) {
          fs.unlinkSync(req.file.path);
        }
        
        res.status(500).json({ 
          error: 'Error al procesar la imagen',
          message: error.message 
        });
      }
    });
  }

  async getHistory(req, res) {
    try {
      const { userId } = req;
      const { limit = 20, offset = 0 } = req.query;
      
      const history = await DescriptionHistory.findAll({
        where: { userId },
        order: [['createdAt', 'DESC']],
        limit: parseInt(limit),
        offset: parseInt(offset)
      });
      
      res.json({
        success: true,
        history,
        count: history.length
      });
      
    } catch (error) {
      console.error('Error en getHistory:', error);
      res.status(500).json({ error: 'Error al obtener el historial' });
    }
  }

  async deleteFromHistory(req, res) {
    try {
      const { id } = req.params;
      const { userId } = req;
      
      const item = await DescriptionHistory.findOne({
        where: { id, userId }
      });
      
      if (!item) {
        return res.status(404).json({ error: 'Elemento no encontrado' });
      }
      
      // Eliminar imagen del sistema de archivos si existe
      if (item.imagePath && fs.existsSync(item.imagePath)) {
        fs.unlinkSync(item.imagePath);
      }
      
      await item.destroy();
      
      res.json({
        success: true,
        message: 'Elemento eliminado del historial'
      });
      
    } catch (error) {
      console.error('Error en deleteFromHistory:', error);
      res.status(500).json({ error: 'Error al eliminar del historial' });
    }
  }
}

module.exports = new DescriptionController();