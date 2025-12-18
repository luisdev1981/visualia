const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
require('dotenv').config();

class AuthController {
  async register(req, res) {
    try {
      const { name, email, password } = req.body;
      
      // Verificar si el usuario ya existe
      const existingUser = await User.findOne({ where: { email } });
      if (existingUser) {
        return res.status(400).json({ error: 'El usuario ya existe' });
      }
      
      // Hashear la contraseña
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);
      
      // Crear usuario
      const user = await User.create({
        name,
        email,
        password: hashedPassword
      });
      
      // Crear token JWT
      const token = jwt.sign(
        { userId: user.id, email: user.email },
        process.env.JWT_SECRET,
        { expiresIn: '7d' }
      );
      
      res.status(201).json({
        success: true,
        message: 'Usuario registrado exitosamente',
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          voicePreference: user.voicePreference
        },
        token
      });
      
    } catch (error) {
      console.error('Error en registro:', error);
      res.status(500).json({ error: 'Error en el servidor' });
    }
  }

  async login(req, res) {
    try {
      const { email, password } = req.body;
      
      // Verificar si el usuario existe
      const user = await User.findOne({ where: { email } });
      if (!user) {
        return res.status(401).json({ error: 'Credenciales inválidas' });
      }
      
      // Verificar contraseña
      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        return res.status(401).json({ error: 'Credenciales inválidas' });
      }
      
      // Verificar si el usuario está activo
      if (!user.isActive) {
        return res.status(403).json({ error: 'Usuario desactivado' });
      }
      
      // Crear token JWT
      const token = jwt.sign(
        { userId: user.id, email: user.email },
        process.env.JWT_SECRET,
        { expiresIn: '7d' }
      );
      
      res.json({
        success: true,
        message: 'Inicio de sesión exitoso',
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          voicePreference: user.voicePreference,
          speakingRate: user.speakingRate
        },
        token
      });
      
    } catch (error) {
      console.error('Error en login:', error);
      res.status(500).json({ error: 'Error en el servidor' });
    }
  }

  async getProfile(req, res) {
    try {
      const user = await User.findByPk(req.userId, {
        attributes: { exclude: ['password'] }
      });
      
      if (!user) {
        return res.status(404).json({ error: 'Usuario no encontrado' });
      }
      
      res.json({
        success: true,
        user
      });
      
    } catch (error) {
      console.error('Error en getProfile:', error);
      res.status(500).json({ error: 'Error en el servidor' });
    }
  }

  async updateProfile(req, res) {
    try {
      const { name, voicePreference, speakingRate } = req.body;
      const userId = req.userId;
      
      const user = await User.findByPk(userId);
      if (!user) {
        return res.status(404).json({ error: 'Usuario no encontrado' });
      }
      
      // Actualizar campos
      if (name !== undefined) user.name = name;
      if (voicePreference !== undefined) user.voicePreference = voicePreference;
      if (speakingRate !== undefined) user.speakingRate = speakingRate;
      
      await user.save();
      
      res.json({
        success: true,
        message: 'Perfil actualizado exitosamente',
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          voicePreference: user.voicePreference,
          speakingRate: user.speakingRate
        }
      });
      
    } catch (error) {
      console.error('Error en updateProfile:', error);
      res.status(500).json({ error: 'Error en el servidor' });
    }
  }

  async changePassword(req, res) {
    try {
      const { currentPassword, newPassword } = req.body;
      const userId = req.userId;
      
      const user = await User.findByPk(userId);
      if (!user) {
        return res.status(404).json({ error: 'Usuario no encontrado' });
      }
      
      // Verificar contraseña actual
      const isPasswordValid = await bcrypt.compare(currentPassword, user.password);
      if (!isPasswordValid) {
        return res.status(401).json({ error: 'Contraseña actual incorrecta' });
      }
      
      // Hashear nueva contraseña
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(newPassword, salt);
      
      user.password = hashedPassword;
      await user.save();
      
      res.json({
        success: true,
        message: 'Contraseña cambiada exitosamente'
      });
      
    } catch (error) {
      console.error('Error en changePassword:', error);
      res.status(500).json({ error: 'Error en el servidor' });
    }
  }
}

module.exports = new AuthController();