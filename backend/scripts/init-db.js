const mongoose = require('mongoose');
require('dotenv').config();

console.log('🎯 INICIALIZANDO BASE DE DATOS - Asistente Visual IA');
console.log('=====================================================\n');

// Mostrar configuración
console.log('📋 Configuración cargada:');
console.log(`   Puerto: ${process.env.PORT || 5000}`);
console.log(`   Entorno: ${process.env.NODE_ENV}`);
console.log(`   Base de datos: instagram-clone-db\n`);

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  console.error('❌ ERROR: MONGODB_URI no está definida en .env');
  console.error('💡 Verifica que tu archivo .env tenga:');
  console.error('   MONGODB_URI=mongodb+srv://somositel:somositel123@instagram-clone.kwxtmqj.mongodb.net/instagram-clone-db?retryWrites=true&w=majority');
  process.exit(1);
}

// Mostrar URI segura (sin contraseña)
const safeURI = MONGODB_URI.replace(/:[^:@]+@/, ':***@');
console.log('🔗 URI de MongoDB Atlas:');
console.log(`   ${safeURI}\n`);

async function initializeDatabase() {
  let mongooseConnection = null;
  
  try {
    console.log('⏳ Conectando a MongoDB Atlas...');
    console.log('   (Esto puede tomar 10-30 segundos)\n');
    
    // Conectar a MongoDB
    mongooseConnection = await mongoose.connect(MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      serverSelectionTimeoutMS: 30000, // 30 segundos
      socketTimeoutMS: 45000 // 45 segundos
    });
    
    console.log('✅ ¡CONEXIÓN EXITOSA CON MONGODB ATLAS!');
    console.log(`📍 Host: ${mongooseConnection.connection.host}`);
    console.log(`📊 Base de datos: ${mongooseConnection.connection.name}\n`);
    
    // Verificar si se pasa el flag --force
    const forceMode = process.argv.includes('--force');
    
    if (forceMode) {
      console.log('🔄 Modo FORCE activado - Limpiando datos existentes...\n');
    }
    
    // Definir esquemas directamente (evita problemas de importación)
    console.log('📝 Definindo modelos...');
    
    // Esquema de Usuario
    const userSchema = new mongoose.Schema({
      name: {
        type: String,
        required: true,
        trim: true
      },
      email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
      },
      password: {
        type: String,
        required: true
      },
      voicePreference: {
        type: String,
        default: 'es-ES'
      },
      speakingRate: {
        type: Number,
        default: 1.0,
        min: 0.5,
        max: 2.0
      },
      isActive: {
        type: Boolean,
        default: true
      },
      createdAt: {
        type: Date,
        default: Date.now
      },
      updatedAt: {
        type: Date,
        default: Date.now
      }
    });
    
    // Esquema de Historial
    const historySchema = new mongoose.Schema({
      userId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true
      },
      imagePath: String,
      description: {
        type: String,
        required: true
      },
      confidence: Number,
      objects: [{
        name: String,
        score: Number
      }],
      tags: [{
        description: String,
        score: Number
      }],
      createdAt: {
        type: Date,
        default: Date.now
      }
    });
    
    // Crear modelos
    const User = mongoose.model('User', userSchema);
    const DescriptionHistory = mongoose.model('DescriptionHistory', historySchema);
    
    // Verificar datos existentes
    const existingUsers = await User.countDocuments();
    const existingHistory = await DescriptionHistory.countDocuments();
    
    console.log('📊 Datos existentes:');
    console.log(`   👥 Usuarios: ${existingUsers}`);
    console.log(`   📝 Registros de historial: ${existingHistory}\n`);
    
    if (existingUsers > 0 && !forceMode) {
      console.log('✅ La base de datos ya está inicializada.');
      console.log('💡 Usa "npm run db:init:force" para limpiar y recrear.\n');
      
      // Mostrar usuarios existentes
      const users = await User.find().select('name email').limit(5);
      console.log('👤 Usuarios existentes:');
      users.forEach(user => {
        console.log(`   - ${user.name} (${user.email})`);
      });
      
      await mongoose.disconnect();
      process.exit(0);
    }
    
    // Limpiar si es necesario
    if (forceMode) {
      console.log('🗑️  Eliminando datos existentes...');
      await User.deleteMany({});
      await DescriptionHistory.deleteMany({});
      console.log('✅ Datos eliminados.\n');
    }
    
    // Crear usuario de prueba
    console.log('👤 Creando usuario de prueba...');
    
    // Hashear la contraseña
    const bcrypt = require('bcryptjs');
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('password123', salt);
    
    const testUser = new User({
      name: 'Usuario de Prueba',
      email: 'test@example.com',
      password: hashedPassword,
      voicePreference: 'es-ES',
      speakingRate: 1.0,
      isActive: true
    });
    
    await testUser.save();
    
    console.log('✅ Usuario creado exitosamente:');
    console.log(`   📧 Email: test@example.com`);
    console.log(`   🔑 Contraseña: password123`);
    console.log(`   🆔 ID: ${testUser._id}\n`);
    
    // Crear datos de ejemplo para el historial
    console.log('📝 Creando historial de ejemplo...');
    
    const sampleHistory = [
      {
        userId: testUser._id,
        description: 'Una persona trabajando en una computadora portátil en una oficina moderna',
        confidence: 0.95,
        objects: [
          { name: 'person', score: 0.98 },
          { name: 'laptop', score: 0.92 },
          { name: 'desk', score: 0.89 }
        ],
        tags: [
          { description: 'office', score: 0.94 },
          { description: 'work', score: 0.88 },
          { description: 'technology', score: 0.85 }
        ]
      },
      {
        userId: testUser._id,
        description: 'Un perro golden retriever jugando con una pelota roja en el parque',
        confidence: 0.88,
        objects: [
          { name: 'dog', score: 0.96 },
          { name: 'ball', score: 0.85 },
          { name: 'grass', score: 0.78 }
        ],
        tags: [
          { description: 'park', score: 0.91 },
          { description: 'play', score: 0.87 },
          { description: 'pet', score: 0.82 }
        ]
      },
      {
        userId: testUser._id,
        description: 'Una mesa con un plato de comida, taza de café y un teléfono celular',
        confidence: 0.91,
        objects: [
          { name: 'table', score: 0.94 },
          { name: 'plate', score: 0.89 },
          { name: 'cup', score: 0.86 },
          { name: 'cell phone', score: 0.83 }
        ],
        tags: [
          { description: 'restaurant', score: 0.92 },
          { description: 'food', score: 0.88 },
          { description: 'coffee', score: 0.85 }
        ]
      }
    ];
    
    await DescriptionHistory.insertMany(sampleHistory);
    console.log(`✅ ${sampleHistory.length} registros creados en el historial\n`);
    
    // Estadísticas finales
    const finalUserCount = await User.countDocuments();
    const finalHistoryCount = await DescriptionHistory.countDocuments();
    
    console.log('🎉 ¡BASE DE DATOS INICIALIZADA EXITOSAMENTE!');
    console.log('=============================================\n');
    
    console.log('📊 RESUMEN FINAL:');
    console.log(`   👥 Total usuarios: ${finalUserCount}`);
    console.log(`   📝 Total registros en historial: ${finalHistoryCount}\n`);
    
    console.log('🔗 INFORMACIÓN DE CONEXIÓN:');
    console.log(`   Cluster: instagram-clone.kwxtmqj.mongodb.net`);
    console.log(`   Base de datos: ${mongooseConnection.connection.name}\n`);
    
    console.log('🚀 PARA COMENZAR:\n');
    console.log('   1. Iniciar el servidor backend:');
    console.log('      npm run dev\n');
    console.log('   2. En otra terminal, iniciar el frontend:');
    console.log('      cd ../frontend');
    console.log('      npm run dev\n');
    
    console.log('🌐 URLs DE LA APLICACIÓN:');
    console.log('   Backend API: http://localhost:5000');
    console.log('   Frontend: http://localhost:5173\n');
    
    console.log('🔑 CREDENCIALES DE PRUEBA:');
    console.log('   Email: test@example.com');
    console.log('   Contraseña: password123\n');
    
    console.log('✅ ¡Todo listo! Puedes comenzar a usar la aplicación.');
    
    // Desconectar
    await mongoose.disconnect();
    console.log('\n👋 Conexión cerrada. ¡Buena suerte!');
    
    process.exit(0);
    
  } catch (error) {
    console.error('\n❌ ERROR DURANTE LA INICIALIZACIÓN:');
    console.error('====================================\n');
    console.error(`Mensaje: ${error.message}`);
    console.error(`Tipo: ${error.name}`);
    
    if (error.code) {
      console.error(`Código: ${error.code}`);
    }
    
    // Mensajes de error específicos para MongoDB
    if (error.name === 'MongoServerSelectionError') {
      console.error('\n💡 ERROR DE CONEXIÓN - POSIBLES SOLUCIONES:');
      console.error('   1. Agrega tu IP actual a la lista blanca de MongoDB Atlas:');
      console.error('      - Ve a: https://cloud.mongodb.com');
      console.error('      - Network Access > Add IP Address');
      console.error('      - Usa "Add Current IP Address"');
      console.error('      - O permite: 0.0.0.0/0 (SOLO PARA DESARROLLO)\n');
      
      console.error('   2. Verifica tus credenciales:');
      console.error('      - Usuario: somositel');
      console.error('      - Contraseña: somositel123');
      console.error('      - Cluster: instagram-clone.kwxtmqj.mongodb.net\n');
      
      console.error('   3. Verifica tu conexión a internet');
      
    } else if (error.name === 'MongooseError') {
      console.error('\n💡 Error de Mongoose - Verifica la configuración');
    } else if (error.code === 'ETIMEDOUT') {
      console.error('\n💡 Timeout - El servidor no responde');
      console.error('   Verifica que el cluster esté activo en MongoDB Atlas');
    }
    
    // Cerrar conexión si está abierta
    if (mongooseConnection) {
      await mongooseConnection.disconnect();
    }
    
    process.exit(1);
  }
}

// Ejecutar la función principal
initializeDatabase();