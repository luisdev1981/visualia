const app = require('./src/app');
const { connectDB } = require('./src/config/database');

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    console.log('🚀 Iniciando Asistente Visual IA Backend...\n');
    
    // Conectar a MongoDB
    await connectDB();
    
    // Iniciar servidor
    app.listen(PORT, () => {
      console.log(`✅ Servidor corriendo en http://localhost:${PORT}`);
      console.log(`📊 Entorno: ${process.env.NODE_ENV || 'development'}`);
      console.log(`🗄️  Base de datos: MongoDB Atlas`);
      console.log('\n🌐 Endpoints disponibles:');
      console.log(`   • http://localhost:${PORT}/api/health`);
      console.log(`   • http://localhost:${PORT}/api/auth/login`);
      console.log(`   • http://localhost:${PORT}/api/description/describe`);
      console.log('\n⚡ ¡Servidor listo para recibir peticiones!');
    });
    
  } catch (error) {
    console.error('❌ Error al iniciar el servidor:', error.message);
    console.error('\n💡 Posibles soluciones:');
    console.error('   1. Verifica la conexión a internet');
    console.error('   2. Revisa MONGODB_URI en .env');
    console.error('   3. Asegúrate de que MongoDB Atlas esté activo');
    process.exit(1);
  }
}

// Manejar cierre de la aplicación
process.on('SIGINT', () => {
  console.log('\n👋 Recibida señal de interrupción');
  console.log('🔒 Cerrando servidor...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n🔒 Cerrando servidor...');
  process.exit(0);
});

// Iniciar servidor
startServer();