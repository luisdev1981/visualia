const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

async function createAppUser() {
  console.log('🔧 Creando usuario para Asistente Visual IA\n');
  
  try {
    // Conectar a MongoDB
    console.log('⏳ Conectando a MongoDB Atlas...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Conectado a la base de datos\n');
    
    // Definir esquema de usuario
    const userSchema = new mongoose.Schema({
      name: String,
      email: { type: String, unique: true },
      password: String,
      voicePreference: String,
      speakingRate: Number,
      isActive: Boolean,
      createdAt: { type: Date, default: Date.now }
    });
    
    const User = mongoose.model('User', userSchema);
    
    // Credenciales para la app
    const appEmail = 'asistente@visual.com';
    const appPassword = 'asistente123';
    
    // Verificar si ya existe
    console.log(`🔍 Buscando usuario: ${appEmail}`);
    const existingUser = await User.findOne({ email: appEmail });
    
    if (existingUser) {
      console.log('✅ Usuario ya existe en la base de datos\n');
      console.log('📋 Información del usuario:');
      console.log(`   Nombre: ${existingUser.name || 'No definido'}`);
      console.log(`   Email: ${existingUser.email}`);
      console.log(`   Creado: ${existingUser.createdAt.toLocaleDateString()}`);
      console.log('\n💡 Puedes usar estas credenciales:');
      console.log(`   Email: ${appEmail}`);
      console.log('   Contraseña: (la que configuraste anteriormente)');
      console.log('\n🔑 Si no recuerdas la contraseña, intenta con: asistente123');
    } else {
      // Crear nuevo usuario
      console.log('👤 Creando nuevo usuario para la aplicación...');
      
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(appPassword, salt);
      
      const newUser = await User.create({
        name: 'Usuario Asistente Visual',
        email: appEmail,
        password: hashedPassword,
        voicePreference: 'es-ES',
        speakingRate: 1.0,
        isActive: true
      });
      
      console.log('\n🎉 NUEVO USUARIO CREADO EXITOSAMENTE!\n');
      console.log('📋 CREDENCIALES PARA LA APLICACIÓN:');
      console.log('====================================');
      console.log(`   📧 Email: ${newUser.email}`);
      console.log(`   🔑 Contraseña: ${appPassword}`);
      console.log(`   👤 Nombre: ${newUser.name}`);
      console.log(`   🆔 ID: ${newUser._id}`);
      console.log('\n💡 Guarda estas credenciales para iniciar sesión');
    }
    
    // Mostrar todos los usuarios (solo primeros 5)
    console.log('\n👥 LISTA DE USUARIOS EN LA BASE DE DATOS:');
    console.log('=========================================');
    
    const allUsers = await User.find().sort({createdAt: -1}).limit(5);
    allUsers.forEach((user, index) => {
      console.log(`${index + 1}. ${user.email} - ${user.name || 'Sin nombre'}`);
    });
    
    console.log(`\n📊 Total usuarios: ${await User.countDocuments()}`);
    
    // Cerrar conexión
    await mongoose.disconnect();
    console.log('\n✅ Proceso completado. Conexión cerrada.');
    
  } catch (error) {
    console.error('\n❌ ERROR:', error.message);
    
    if (error.code === 11000) {
      console.error('💡 El usuario ya existe (error de duplicado)');
    } else if (error.name === 'MongoServerSelectionError') {
      console.error('💡 Problema de conexión a MongoDB');
    }
  }
}

// Ejecutar la función
createAppUser();