const mongoose = require('mongoose');
require('dotenv').config();

console.log('🎯 Inicializando base de datos para Asistente Visual IA');
console.log('========================================================\n');

// Definir modelos directamente aquí para evitar problemas
const userSchema = new mongoose.Schema({
  name: String,
  email: { type: String, unique: true },
  password: String,
  voicePreference: { type: String, default: 'es-ES' },
  speakingRate: { type: Number, default: 1.0 },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

const historySchema = new mongoose.Schema({
  userId: mongoose.Schema.Types.ObjectId,
  description: String,
  confidence: Number,
  objects: Array,
  tags: Array
}, { timestamps: true });

const User = mongoose.models.User || mongoose.model('User', userSchema);
const DescriptionHistory = mongoose.models.DescriptionHistory || mongoose.model('DescriptionHistory', historySchema);

async function initializeDatabase() {
  try {
    // Obtener URI de MongoDB
    const mongoURI = process.env.MONGODB_URI;
    
    if (!mongoURI) {
      console.error('❌ Error: MONGODB_URI no está definida en .env');
      console.error('💡 Ejemplo de .env:');
      console.error('MONGODB_URI=mongodb+srv://usuario:contraseña@cluster.mongodb.net/nombre_db');
      process.exit(1);
    }
    
    console.log('🔗 Conectando a MongoDB...');
    
    // Conectar a MongoDB
    await mongoose.connect(mongoURI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      serverSelectionTimeoutMS: 5000
    });
    
    console.log('✅ Conectado exitosamente a MongoDB\n');
    
    // Verificar si ya existen datos
    const existingUsers = await User.countDocuments();
    
    if (existingUsers > 0) {
      console.log(`✅ Ya existen ${existingUsers} usuario(s) en la base de datos`);
      console.log('💡 Usa "npm run db:init:force" para limpiar y recrear\n');
      process.exit(0);
    }
    
    // Crear usuario de prueba
    console.log('👤 Creando usuario de prueba...');
    const testUser = await User.create({
      name: 'Usuario de Prueba',
      email: 'test@example.com',
      password: 'password123',
      voicePreference: 'es-ES',
      speakingRate: 1.0
    });
    
    console.log('✅ Usuario creado: test@example.com / password123\n');
    
    // Crear historial de ejemplo
    console.log('📝 Creando historial de ejemplo...');
    
    const sampleHistory = [
      {
        userId: testUser._id,
        description: 'Una persona trabajando en una computadora en una oficina',
        confidence: 0.95,
        objects: [
          { name: 'person', score: 0.98 },
          { name: 'computer', score: 0.92 }
        ],
        tags: [
          { description: 'office', score: 0.94 },
          { description: 'work', score: 0.88 }
        ]
      },
      {
        userId: testUser._id,
        description: 'Un perro jugando con una pelota en el parque',
        confidence: 0.88,
        objects: [
          { name: 'dog', score: 0.96 },
          { name: 'ball', score: 0.85 }
        ],
        tags: [
          { description: 'park', score: 0.91 },
          { description: 'play', score: 0.87 }
        ]
      }
    ];
    
    await DescriptionHistory.insertMany(sampleHistory);
    console.log(`✅ ${sampleHistory.length} registros creados\n`);
    
    console.log('🎉 BASE DE DATOS INICIALIZADA EXITOSAMENTE!\n');
    console.log('🚀 Para iniciar: npm run dev');
    console.log('🌐 Frontend: http://localhost:5173');
    console.log('🔑 Credenciales: test@example.com / password123');
    
    process.exit(0);
    
  } catch (error) {
    console.error('\n❌ ERROR:', error.message);
    
    if (error.name === 'MongoServerSelectionError') {
      console.error('\n💡 Posibles soluciones:');
      console.error('1. Verifica MONGODB_URI en .env');
      console.error('2. Verifica tu conexión a internet');
      console.error('3. Agrega tu IP a MongoDB Atlas');
    }
    
    process.exit(1);
  }
}

initializeDatabase();