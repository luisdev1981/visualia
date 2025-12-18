const { connectDB } = require('../src/config/database');
const User = require('../src/models/User');
const DescriptionHistory = require('../src/models/DescriptionHistory');

async function checkDatabaseStatus() {
  try {
    console.log('🔍 Verificando estado de la base de datos...\n');
    
    // Conectar a MongoDB
    const connection = await connectDB();
    
    // Obtener estadísticas
    const db = connection.connection.db;
    const stats = await db.stats();
    
    console.log('📊 ESTADÍSTICAS DE LA BASE DE DATOS:');
    console.log('====================================');
    console.log(`Base de datos: ${stats.db}`);
    console.log(`Colecciones: ${stats.collections}`);
    console.log(`Documentos: ${stats.objects}`);
    console.log(`Tamaño en disco: ${(stats.storageSize / 1024 / 1024).toFixed(2)} MB`);
    console.log(`Tamaño de datos: ${(stats.dataSize / 1024 / 1024).toFixed(2)} MB\n`);
    
    // Contar usuarios
    const userCount = await User.countDocuments();
    console.log(`👥 USUARIOS: ${userCount}`);
    
    if (userCount > 0) {
      const users = await User.find().select('name email createdAt').limit(5);
      users.forEach(user => {
        console.log(`   - ${user.name} (${user.email}) - ${user.createdAt.toLocaleDateString()}`);
      });
      if (userCount > 5) console.log(`   ... y ${userCount - 5} más`);
    }
    
    // Contar historial
    const historyCount = await DescriptionHistory.countDocuments();
    console.log(`\n📝 HISTORIAL: ${historyCount} registros`);
    
    if (historyCount > 0) {
      const recentHistory = await DescriptionHistory.find()
        .sort({ createdAt: -1 })
        .limit(3)
        .select('description confidence createdAt');
      
      recentHistory.forEach(item => {
        console.log(`   - ${item.description.substring(0, 50)}... (${item.confidence.toFixed(2)})`);
      });
    }
    
    // Verificar conexión
    console.log('\n✅ Conexión estable con MongoDB Atlas');
    console.log(`   Host: ${connection.connection.host}`);
    console.log(`   Estado: ${connection.connection.readyState === 1 ? 'Conectado' : 'Desconectado'}`);
    
    process.exit(0);
    
  } catch (error) {
    console.error('❌ Error al verificar estado:', error.message);
    process.exit(1);
  }
}

checkDatabaseStatus();