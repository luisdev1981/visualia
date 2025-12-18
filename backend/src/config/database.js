const mongoose = require('mongoose');
require('dotenv').config();

const connectDB = async () => {
  try {
    const mongoURI = process.env.MONGODB_URI;
    
    if (!mongoURI) {
      throw new Error('MONGODB_URI no está definida en las variables de entorno');
    }
    
    console.log('🔗 Conectando a MongoDB Atlas...');
    
    const conn = await mongoose.connect(mongoURI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    
    console.log(`✅ MongoDB conectado: ${conn.connection.host}`);
    console.log(`📊 Base de datos: ${conn.connection.name}`);
    
    return conn;
  } catch (error) {
    console.error('❌ Error al conectar con MongoDB:', error.message);
    
    if (error.name === 'MongoServerSelectionError') {
      console.error('\n💡 Soluciones posibles:');
      console.error('1. Verifica tu conexión a internet');
      console.error('2. Revisa las credenciales en .env');
      console.error('3. Agrega tu IP a la lista blanca de MongoDB Atlas');
      console.error('4. Verifica que el cluster esté activo');
    }
    
    process.exit(1);
  }
};

module.exports = { connectDB };