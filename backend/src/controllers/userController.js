const User = require('../models/User');

class UserController {
  async getAllUsers(req, res) {
    try {
      // Solo administradores deberían poder ver todos los usuarios
      const users = await User.findAll({
        attributes: { exclude: ['password'] },
        order: [['name', 'ASC']]
      });
      
      res.json({
        success: true,
        users,
        count: users.length
      });
      
    } catch (error) {
      console.error('Error en getAllUsers:', error);
      res.status(500).json({ error: 'Error en el servidor' });
    }
  }

  async getUserById(req, res) {
    try {
      const { id } = req.params;
      
      const user = await User.findByPk(id, {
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
      console.error('Error en getUserById:', error);
      res.status(500).json({ error: 'Error en el servidor' });
    }
  }

  async updateUser(req, res) {
    try {
      const { id } = req.params;
      const { name, voicePreference, speakingRate, isActive } = req.body;
      
      const user = await User.findByPk(id);
      if (!user) {
        return res.status(404).json({ error: 'Usuario no encontrado' });
      }
      
      // Actualizar campos
      if (name !== undefined) user.name = name;
      if (voicePreference !== undefined) user.voicePreference = voicePreference;
      if (speakingRate !== undefined) user.speakingRate = speakingRate;
      if (isActive !== undefined) user.isActive = isActive;
      
      await user.save();
      
      res.json({
        success: true,
        message: 'Usuario actualizado exitosamente',
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          voicePreference: user.voicePreference,
          speakingRate: user.speakingRate,
          isActive: user.isActive
        }
      });
      
    } catch (error) {
      console.error('Error en updateUser:', error);
      res.status(500).json({ error: 'Error en el servidor' });
    }
  }

  async deleteUser(req, res) {
    try {
      const { id } = req.params;
      
      const user = await User.findByPk(id);
      if (!user) {
        return res.status(404).json({ error: 'Usuario no encontrado' });
      }
      
      // En lugar de eliminar, desactivar el usuario
      user.isActive = false;
      await user.save();
      
      res.json({
        success: true,
        message: 'Usuario desactivado exitosamente'
      });
      
    } catch (error) {
      console.error('Error en deleteUser:', error);
      res.status(500).json({ error: 'Error en el servidor' });
    }
  }
}

module.exports = new UserController();