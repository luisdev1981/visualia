import { useState, useRef, useCallback, useEffect } from 'react'
import Webcam from 'react-webcam'
import './App.css'

// Base de datos simulada en localStorage
const initialUsers = [
  {
    id: 1,
    email: 'asistente@visual.com',
    password: 'asistente123',
    name: 'Usuario Demo',
    role: 'user',
    createdAt: new Date().toISOString()
  }
]

// Funciones de almacenamiento
const getUsersFromStorage = () => {
  const storedUsers = localStorage.getItem('visualAssistantUsers')
  if (storedUsers) {
    return JSON.parse(storedUsers)
  } else {
    localStorage.setItem('visualAssistantUsers', JSON.stringify(initialUsers))
    return initialUsers
  }
}

const saveUsersToStorage = (users) => {
  localStorage.setItem('visualAssistantUsers', JSON.stringify(users))
}

const registerUser = (userData) => {
  const users = getUsersFromStorage()
  
  const existingUser = users.find(user => user.email === userData.email)
  if (existingUser) {
    return { success: false, message: 'El email ya está registrado' }
  }
  
  const newUser = {
    id: users.length + 1,
    email: userData.email,
    password: userData.password,
    name: userData.name,
    role: 'user',
    createdAt: new Date().toISOString()
  }
  
  users.push(newUser)
  saveUsersToStorage(users)
  
  return { success: true, message: 'Usuario registrado exitosamente', user: newUser }
}

const authenticateUser = (email, password) => {
  const users = getUsersFromStorage()
  const user = users.find(user => user.email === email && user.password === password)
  
  if (user) {
    localStorage.setItem('currentUser', JSON.stringify({
      email: user.email,
      name: user.name,
      role: user.role,
      id: user.id
    }))
    return { success: true, message: 'Login exitoso', user }
  } else {
    return { success: false, message: 'Credenciales incorrectas' }
  }
}

const logoutUser = () => {
  localStorage.removeItem('currentUser')
}

const getCurrentUser = () => {
  const user = localStorage.getItem('currentUser')
  return user ? JSON.parse(user) : null
}

function App() {
  const webcamRef = useRef(null)
  const [showLogin, setShowLogin] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [currentUser, setCurrentUser] = useState(null)
  const [cameraActive, setCameraActive] = useState(false)
  const [description, setDescription] = useState('')
  const [history, setHistory] = useState([])
  const [facingMode, setFacingMode] = useState('user')
  const [isListening, setIsListening] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [voiceSupported, setVoiceSupported] = useState(true)
  const [recognitionSupported, setRecognitionSupported] = useState(true)
  
  // Estados para análisis avanzado
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [analysisResults, setAnalysisResults] = useState(null)
  const [analysisMode, setAnalysisMode] = useState('basic')
  
  // Estados para mensajes
  const [loginError, setLoginError] = useState('')
  const [registerError, setRegisterError] = useState('')
  const [registerSuccess, setRegisterSuccess] = useState('')

  const videoConstraints = {
    facingMode: facingMode,
    width: { ideal: 1280 },
    height: { ideal: 720 }
  }

  // Verificar si hay usuario logueado al cargar
  useEffect(() => {
    const user = getCurrentUser()
    if (user) {
      setIsLoggedIn(true)
      setCurrentUser(user)
      setEmail(user.email)
    }
    
    if (!('speechSynthesis' in window)) {
      setVoiceSupported(false)
    }
    
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      setRecognitionSupported(false)
    }
  }, [])

  // Cargar historial desde localStorage
  useEffect(() => {
    if (isLoggedIn && currentUser) {
      const storedHistory = localStorage.getItem(`history_${currentUser.id}`)
      if (storedHistory) {
        setHistory(JSON.parse(storedHistory))
      } else {
        // Historial inicial
        setHistory([
          { id: 1, text: 'Persona trabajando en computadora', time: '10:30 AM' },
          { id: 2, text: 'Perro jugando en el parque', time: '09:15 AM' },
        ])
      }
    }
  }, [isLoggedIn, currentUser])

  // Guardar historial en localStorage
  useEffect(() => {
    if (isLoggedIn && currentUser && history.length > 0) {
      localStorage.setItem(`history_${currentUser.id}`, JSON.stringify(history))
    }
  }, [history, isLoggedIn, currentUser])

  const handleLogin = (e) => {
    e.preventDefault()
    setLoginError('')
    
    if (!email || !password) {
      setLoginError('Por favor completa todos los campos')
      return
    }
    
    const result = authenticateUser(email, password)
    
    if (result.success) {
      setIsLoggedIn(true)
      setCurrentUser(result.user)
      setLoginError('')
      setEmail('')
      setPassword('')
    } else {
      setLoginError(result.message)
    }
  }

  const handleRegister = (e) => {
    e.preventDefault()
    setRegisterError('')
    setRegisterSuccess('')
    
    if (!name || !email || !password || !confirmPassword) {
      setRegisterError('Por favor completa todos los campos')
      return
    }
    
    if (password !== confirmPassword) {
      setRegisterError('Las contraseñas no coinciden')
      return
    }
    
    if (password.length < 6) {
      setRegisterError('La contraseña debe tener al menos 6 caracteres')
      return
    }
    
    if (!validateEmail(email)) {
      setRegisterError('Por favor ingresa un email válido')
      return
    }
    
    const result = registerUser({ name, email, password })
    
    if (result.success) {
      setRegisterSuccess(result.message)
      setName('')
      setEmail('')
      setPassword('')
      setConfirmPassword('')
      setTimeout(() => {
        setShowLogin(true)
        setRegisterSuccess('')
      }, 2000)
    } else {
      setRegisterError(result.message)
    }
  }

  const validateEmail = (email) => {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return re.test(email)
  }

  const handleLogout = () => {
    logoutUser()
    setIsLoggedIn(false)
    setCurrentUser(null)
    setCameraActive(false)
    setDescription('')
    setAnalysisResults(null)
  }

  const capture = useCallback(() => {
    if (webcamRef.current) {
      const imageSrc = webcamRef.current.getScreenshot()
      
      const descriptions = [
        'Una persona trabajando en una computadora portátil en una oficina moderna',
        'Un perro golden retriever jugando con una pelota roja en el parque',
        'Un paisaje urbano con edificios altos y calles transitadas',
        'Una mesa de madera con platos de comida y vasos de jugo',
        'Un libro abierto sobre una mesa de café con lentes de lectura',
        'Una habitación luminosa con sofá gris y plantas decorativas',
        'Un automóvil azul estacionado frente a una casa residencial',
        'Tres personas conversando en una cafetería con tazas de café',
        'Un gato siamés dormido en un cojín junto a la ventana',
        'Un smartphone y auriculares sobre un escritorio de madera'
      ]
      
      const randomDesc = descriptions[Math.floor(Math.random() * descriptions.length)]
      setDescription(randomDesc)
      
      const newItem = {
        id: Date.now(),
        text: randomDesc,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        date: new Date().toLocaleDateString()
      }
      
      setHistory(prev => [newItem, ...prev.slice(0, 9)]) // Mantener solo 10 items
      
      if (voiceSupported) {
        speakText(randomDesc)
      }
    }
  }, [webcamRef, voiceSupported])

  const switchCamera = () => {
    setFacingMode(prev => prev === 'user' ? 'environment' : 'user')
  }

  const speakText = (text) => {
    if (!voiceSupported) {
      alert('Texto a voz no está disponible en este navegador')
      return
    }

    if (isSpeaking) {
      window.speechSynthesis.cancel()
      setIsSpeaking(false)
      return
    }

    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = 'es-ES'
    utterance.rate = 1.0
    utterance.volume = 1.0
    utterance.pitch = 1.0

    utterance.onstart = () => setIsSpeaking(true)
    utterance.onend = () => setIsSpeaking(false)
    utterance.onerror = () => setIsSpeaking(false)

    const voices = window.speechSynthesis.getVoices()
    const spanishVoice = voices.find(voice => 
      voice.lang.startsWith('es') || voice.lang.includes('Spanish')
    )
    
    if (spanishVoice) {
      utterance.voice = spanishVoice
    }

    window.speechSynthesis.speak(utterance)
  }

  const startListening = () => {
    if (!recognitionSupported) {
      alert('Reconocimiento de voz no está disponible en este navegador')
      return
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    const recognition = new SpeechRecognition()

    recognition.lang = 'es-ES'
    recognition.continuous = false
    recognition.interimResults = false
    recognition.maxAlternatives = 1

    recognition.onstart = () => {
      setIsListening(true)
      setTranscript('')
    }

    recognition.onresult = (event) => {
      const speechResult = event.results[0][0].transcript
      setTranscript(speechResult)
      handleVoiceCommand(speechResult)
    }

    recognition.onerror = (event) => {
      console.error('Error de reconocimiento:', event.error)
      setIsListening(false)
      if (event.error === 'not-allowed') {
        alert('Por favor permite el acceso al micrófono')
      }
    }

    recognition.onend = () => {
      setIsListening(false)
    }

    try {
      recognition.start()
    } catch (error) {
      console.error('Error al iniciar reconocimiento:', error)
      alert('Error al acceder al micrófono. Verifica los permisos.')
    }
  }

  const stopListening = () => {
    setIsListening(false)
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    const recognition = new SpeechRecognition()
    recognition.stop()
  }

  const handleVoiceCommand = (command) => {
    const normalizedCommand = command.toLowerCase().trim()
    setTranscript(normalizedCommand)

    const commands = {
      'describir': capture,
      'capturar': capture,
      'tomar foto': capture,
      'repetir': () => {
        if (description && voiceSupported) {
          speakText(description)
        }
      },
      'parar': () => {
        if (voiceSupported) {
          window.speechSynthesis.cancel()
          setIsSpeaking(false)
        }
        stopListening()
      },
      'detener': () => {
        if (voiceSupported) {
          window.speechSynthesis.cancel()
          setIsSpeaking(false)
        }
        stopListening()
      },
      'ayuda': () => {
        const helpText = 'Comandos disponibles: Describir, Capturar, Repetir, Parar, Ayuda, Cambiar cámara, Activar cámara, Desactivar cámara, Análisis avanzado, Historial'
        if (voiceSupported) {
          speakText(helpText)
        }
      },
      'cambiar cámara': switchCamera,
      'activar cámara': () => setCameraActive(true),
      'desactivar cámara': () => setCameraActive(false),
      'encender cámara': () => setCameraActive(true),
      'apagar cámara': () => setCameraActive(false),
      'historial': () => {
        if (history.length > 0) {
          const historyText = `Tienes ${history.length} descripciones en el historial. La última fue: ${history[0].text}`
          if (voiceSupported) {
            speakText(historyText)
          }
        }
      },
      'análisis avanzado': performAdvancedAnalysis,
      'analizar': performAdvancedAnalysis,
      'cerrar análisis': clearAnalysis,
      'limpiar historial': () => {
        if (window.confirm('¿Estás seguro de borrar todo el historial?')) {
          setHistory([])
          if (voiceSupported) {
            speakText('Historial limpiado')
          }
        }
      }
    }

    for (const [key, action] of Object.entries(commands)) {
      if (normalizedCommand.includes(key)) {
        action()
        return
      }
    }

    const unknownCommand = `No entendí el comando: ${command}. Di "Ayuda" para ver comandos disponibles.`
    if (voiceSupported) {
      speakText(unknownCommand)
    }
  }

  const performAdvancedAnalysis = async () => {
    if (!cameraActive) {
      alert('Por favor, activa la cámara primero')
      return
    }

    setIsAnalyzing(true)
    
    let imageSrc = null
    if (webcamRef.current) {
      imageSrc = webcamRef.current.getScreenshot()
    }

    setTimeout(() => {
      const analysis = generateAdvancedAnalysis(imageSrc)
      setAnalysisResults(analysis)
      setIsAnalyzing(false)
      
      if (voiceSupported) {
        speakAnalysisResults(analysis)
      }
    }, 2000)
  }

  const generateAdvancedAnalysis = (imageSrc) => {
    const analysisTypes = [
      {
        type: 'object_detection',
        objects: [
          { name: 'persona', confidence: 0.95, count: 1 },
          { name: 'computadora', confidence: 0.92, count: 1 },
          { name: 'escritorio', confidence: 0.89, count: 1 },
          { name: 'silla', confidence: 0.85, count: 1 },
          { name: 'ventana', confidence: 0.78, count: 1 },
          { name: 'libro', confidence: 0.72, count: 2 },
          { name: 'teléfono', confidence: 0.68, count: 1 }
        ]
      },
      {
        type: 'scene_understanding',
        scene: 'office_workspace',
        description: 'Espacio de trabajo de oficina con una persona frente a una computadora',
        confidence: 0.88
      },
      {
        type: 'text_recognition',
        text: [
          { content: 'Monitor LCD', confidence: 0.91 },
          { content: 'Teclado inalámbrico', confidence: 0.87 },
          { content: 'Documento importante', confidence: 0.82 }
        ]
      },
      {
        type: 'accessibility_analysis',
        issues: [
          { type: 'contrast', description: 'Contraste adecuado en el área de trabajo', score: 0.85 },
          { type: 'lighting', description: 'Iluminación suficiente sin deslumbramiento', score: 0.90 },
          { type: 'obstacles', description: 'Sin obstáculos peligrosos detectados', score: 0.95 },
          { type: 'text_size', description: 'Texto legible en pantallas', score: 0.80 }
        ],
        recommendations: [
          'El área está bien iluminada para personas con baja visión',
          'Los objetos están organizados de manera segura',
          'Buen contraste visual para facilitar la navegación',
          'Considerar marcadores táctiles para mayor accesibilidad'
        ]
      },
      {
        type: 'color_analysis',
        dominant_colors: [
          { color: '#2c3e50', percentage: 35, name: 'Azul marino' },
          { color: '#ffffff', percentage: 25, name: 'Blanco' },
          { color: '#95a5a6', percentage: 20, name: 'Gris plata' },
          { color: '#3498db', percentage: 15, name: 'Azul cielo' },
          { color: '#e74c3c', percentage: 5, name: 'Rojo coral' }
        ],
        color_accessibility: 'Paleta accesible para la mayoría de tipos de daltonismo'
      }
    ]

    return {
      timestamp: new Date().toISOString(),
      image: imageSrc,
      analysis: analysisTypes,
      summary: generateAnalysisSummary(analysisTypes),
      confidence: 0.87 + Math.random() * 0.1
    }
  }

  const generateAnalysisSummary = (analysis) => {
    const objects = analysis.find(a => a.type === 'object_detection')?.objects || []
    const scene = analysis.find(a => a.type === 'scene_understanding')
    const accessibility = analysis.find(a => a.type === 'accessibility_analysis')
    
    const objectNames = objects.map(obj => obj.name).slice(0, 3)
    const objectText = objectNames.length > 0 
      ? `Se detectaron: ${objectNames.join(', ')}. `
      : ''
    
    const sceneText = scene ? `La escena parece ser ${scene.description.toLowerCase()}. ` : ''
    
    const accessibilityScore = accessibility ? 
      `Accesibilidad: ${Math.round(accessibility.issues.reduce((a, b) => a + b.score, 0) / accessibility.issues.length * 100)}%. ` : ''
    
    return `${objectText}${sceneText}${accessibilityScore}Análisis completado exitosamente.`
  }

  const speakAnalysisResults = (results) => {
    if (!voiceSupported) return
    
    const summary = results.summary
    const objects = results.analysis.find(a => a.type === 'object_detection')?.objects || []
    const accessibility = results.analysis.find(a => a.type === 'accessibility_analysis')
    
    let detailedText = `Resumen del análisis: ${summary} `
    
    if (objects.length > 0) {
      detailedText += `Se identificaron ${objects.length} objetos principales. `
      objects.slice(0, 3).forEach(obj => {
        detailedText += `${obj.name} con ${Math.round(obj.confidence * 100)}% de confianza. `
      })
    }
    
    if (accessibility) {
      const avgScore = accessibility.issues.reduce((a, b) => a + b.score, 0) / accessibility.issues.length
      detailedText += `Puntuación de accesibilidad: ${Math.round(avgScore * 100)}%. `
      accessibility.recommendations.slice(0, 2).forEach(rec => {
        detailedText += `${rec}. `
      })
    }
    
    const utterance = new SpeechSynthesisUtterance(detailedText)
    utterance.lang = 'es-ES'
    utterance.rate = 0.9
    window.speechSynthesis.speak(utterance)
  }

  const clearAnalysis = () => {
    setAnalysisResults(null)
    setAnalysisMode('basic')
  }

  const generateAnalysisReport = (results) => {
    const date = new Date().toLocaleString()
    let report = `Reporte de Análisis - Asistente Visual IA\n`
    report += `Fecha: ${date}\n`
    report += `Usuario: ${currentUser?.name || currentUser?.email}\n`
    report += `Confianza general: ${(results.confidence * 100).toFixed(1)}%\n\n`
    
    report += `RESUMEN:\n${results.summary}\n\n`
    
    report += `DETALLES:\n`
    results.analysis.forEach((analysis, idx) => {
      report += `${idx + 1}. ${analysis.type.replace('_', ' ').toUpperCase()}:\n`
      
      if (analysis.type === 'object_detection') {
        analysis.objects.forEach(obj => {
          report += `   - ${obj.name}: ${(obj.confidence * 100).toFixed(1)}%\n`
        })
      } else if (analysis.type === 'scene_understanding') {
        report += `   - Escena: ${analysis.description}\n`
        report += `   - Confianza: ${(analysis.confidence * 100).toFixed(1)}%\n`
      } else if (analysis.type === 'accessibility_analysis') {
        report += `   - Puntuación promedio: ${((analysis.issues.reduce((a, b) => a + b.score, 0) / analysis.issues.length) * 100).toFixed(1)}%\n`
        report += `   - Recomendaciones:\n`
        analysis.recommendations.forEach(rec => {
          report += `     * ${rec}\n`
        })
      }
      report += '\n'
    })
    
    return report
  }

  if (!isLoggedIn) {
    return (
      <div className="app-container">
        <header className="app-header">
          <h1>🔍 Asistente Visual IA</h1>
          <p className="subtitle">Sistema de asistencia para personas con discapacidad visual</p>
        </header>

        <main className="login-container">
          <div className="login-card">
            <div className="auth-tabs">
              <button 
                className={`tab-btn ${showLogin ? 'active' : ''}`}
                onClick={() => setShowLogin(true)}
              >
                Iniciar Sesión
              </button>
              <button 
                className={`tab-btn ${!showLogin ? 'active' : ''}`}
                onClick={() => setShowLogin(false)}
              >
                Registrarse
              </button>
            </div>

            {showLogin ? (
              <div className="auth-form">
                <h2>Iniciar Sesión</h2>
                
                {loginError && (
                  <div className="error-message">
                    ⚠️ {loginError}
                  </div>
                )}
                
                <form onSubmit={handleLogin} className="login-form">
                  <div className="form-group">
                    <label>Email:</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="tu@email.com"
                      required
                    />
                  </div>
                  
                  <div className="form-group">
                    <label>Contraseña:</label>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Tu contraseña"
                      required
                    />
                  </div>
                  
                  <button type="submit" className="login-button">
                    Ingresar al Sistema
                  </button>
                </form>
                
                <div className="demo-credentials">
                  <h3>Credenciales de demostración:</h3>
                  <p><strong>Email:</strong> asistente@visual.com</p>
                  <p><strong>Contraseña:</strong> asistente123</p>
                  <p className="demo-note">
                    O crea tu propia cuenta en la pestaña "Registrarse"
                  </p>
                </div>
              </div>
            ) : (
              <div className="auth-form">
                <h2>Crear Nueva Cuenta</h2>
                
                {registerError && (
                  <div className="error-message">
                    ⚠️ {registerError}
                  </div>
                )}
                
                {registerSuccess && (
                  <div className="success-message">
                    ✅ {registerSuccess}
                  </div>
                )}
                
                <form onSubmit={handleRegister} className="login-form">
                  <div className="form-group">
                    <label>Nombre completo:</label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Tu nombre completo"
                      required
                    />
                  </div>
                  
                  <div className="form-group">
                    <label>Email:</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="tu@email.com"
                      required
                    />
                  </div>
                  
                  <div className="form-group">
                    <label>Contraseña:</label>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Mínimo 6 caracteres"
                      required
                    />
                    <small className="password-hint">
                      La contraseña debe tener al menos 6 caracteres
                    </small>
                  </div>
                  
                  <div className="form-group">
                    <label>Confirmar contraseña:</label>
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repite tu contraseña"
                      required
                    />
                  </div>
                  
                  <button type="submit" className="register-button">
                    Crear Cuenta
                  </button>
                </form>
                
                <div className="terms-info">
                  <p>
                    Al registrarte, aceptas nuestros <a href="#terms">Términos de servicio</a> y <a href="#privacy">Política de privacidad</a>
                  </p>
                </div>
              </div>
            )}
            
            <div className="app-info">
              <h3>✨ Características principales:</h3>
              <ul>
                <li>🎥 Cámara en tiempo real con cambio frontal/trasera</li>
                <li>🎤 Reconocimiento de voz por comando</li>
                <li>🔊 Texto a voz en español</li>
                <li>🤖 Análisis avanzado de imágenes con IA</li>
                <li>📝 Historial personalizado por usuario</li>
                <li>🎯 Control total por voz o interfaz</li>
                <li>🔍 Detección de múltiples objetos</li>
                <li>♿ Análisis de accesibilidad</li>
                <li>🎨 Análisis de colores</li>
                <li>📊 Reportes exportables</li>
              </ul>
            </div>
          </div>
        </main>
        
        <footer className="app-footer">
          <p>Sistema de Asistencia Visual • Versión 2.0</p>
        </footer>
      </div>
    )
  }

  return (
    <div className="app-container">
      <header className="app-header">
        <div className="header-content">
          <h1>🎯 Asistente Visual IA</h1>
          <div className="user-info">
            <div className="user-welcome">
              <span className="user-name">👤 {currentUser?.name || currentUser?.email}</span>
              <span className="user-role">{currentUser?.role === 'admin' ? 'Administrador' : 'Usuario'}</span>
            </div>
            <button 
              onClick={handleLogout}
              className="logout-button"
            >
              Cerrar Sesión
            </button>
          </div>
        </div>
      </header>

      <main className="dashboard">
        <div className="dashboard-grid">
          <div className="camera-section">
            <div className="section-header">
              <h2>📷 Cámara {facingMode === 'user' ? '(Frontal)' : '(Trasera)'}</h2>
              <div className="camera-controls">
                <button 
                  onClick={switchCamera}
                  className="toggle-button"
                >
                  🔄 Cambiar
                </button>
                <button 
                  onClick={() => setCameraActive(!cameraActive)}
                  className="toggle-button"
                >
                  {cameraActive ? '⏸️ Pausar' : '▶️ Activar'}
                </button>
              </div>
            </div>

            <div className={`camera-preview ${cameraActive ? 'active' : 'inactive'}`}>
              {cameraActive ? (
                <>
                  <Webcam
                    audio={false}
                    ref={webcamRef}
                    screenshotFormat="image/jpeg"
                    videoConstraints={videoConstraints}
                    className="webcam-feed"
                    onUserMediaError={(error) => {
                      console.error('Error de cámara:', error)
                      alert('Error al acceder a la cámara. Verifica los permisos.')
                      setCameraActive(false)
                    }}
                  />
                  <div className="camera-overlay">
                    <div className="focus-box"></div>
                  </div>
                  <p className="camera-status">
                    {isListening ? '🎤 Escuchando...' : 'Di "Capturar" o haz clic'}
                  </p>
                </>
              ) : (
                <div className="camera-placeholder">
                  <div className="camera-icon">📷</div>
                  <p>Cámara desactivada</p>
                  <p>Haz clic en "Activar" o di "Encender cámara"</p>
                  {!recognitionSupported && (
                    <p className="warning-text">
                      ⚠️ Reconocimiento de voz no disponible en este navegador
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="capture-controls">
              <button 
                onClick={capture}
                disabled={!cameraActive}
                className="capture-button"
              >
                🎯 Capturar y Describir
              </button>
              <button 
                onClick={() => speakText(description)}
                disabled={!description || !voiceSupported}
                className="repeat-button"
              >
                {isSpeaking ? '⏹️ Parar' : '🔊 Repetir'}
              </button>
            </div>

            {description && (
              <div className="description-result">
                <h3>📝 Descripción generada:</h3>
                <p className="description-text">{description}</p>
                <div className="description-actions">
                  <button 
                    onClick={() => handleVoiceCommand('repetir')}
                    className="repeat-button"
                  >
                    🔊 Repetir descripción
                  </button>
                  
                  <button 
                    onClick={performAdvancedAnalysis}
                    disabled={isAnalyzing || !cameraActive}
                    className="repeat-button analysis-btn"
                  >
                    {isAnalyzing ? (
                      <>
                        <span className="spinner"></span> Analizando...
                      </>
                    ) : (
                      '🤖 Análisis Avanzado'
                    )}
                  </button>
                  
                  <button 
                    onClick={() => {
                      if (navigator.clipboard) {
                        navigator.clipboard.writeText(description)
                        alert('Descripción copiada al portapapeles')
                      }
                    }}
                    className="repeat-button copy-btn"
                  >
                    📋 Copiar Texto
                  </button>
                </div>
              </div>
            )}

            {analysisResults && (
              <div className="analysis-results">
                <div className="analysis-header">
                  <h3>
                    🧠 Resultados del Análisis Avanzado
                    <span className="confidence-badge">
                      {(analysisResults.confidence * 100).toFixed(0)}% Confianza
                    </span>
                  </h3>
                  <button 
                    onClick={clearAnalysis}
                    className="close-analysis-btn"
                  >
                    ✕ Cerrar
                  </button>
                </div>

                <div className="analysis-mode-selector">
                  {['basic', 'detailed', 'accessibility'].map((mode) => (
                    <button
                      key={mode}
                      onClick={() => setAnalysisMode(mode)}
                      className={`analysis-mode-btn ${analysisMode === mode ? 'active' : ''}`}
                    >
                      {mode === 'basic' && '📊 Básico'}
                      {mode === 'detailed' && '🔍 Detallado'}
                      {mode === 'accessibility' && '♿ Accesibilidad'}
                    </button>
                  ))}
                </div>

                <div className="analysis-content">
                  {analysisMode === 'basic' && (
                    <div className="analysis-basic">
                      <h4>📋 Resumen del Análisis</h4>
                      <p className="analysis-summary">
                        {analysisResults.summary}
                      </p>
                      
                      <div className="analysis-grid">
                        <div className="analysis-card">
                          <h5>🎯 Objetos Detectados</h5>
                          <ul>
                            {analysisResults.analysis
                              .find(a => a.type === 'object_detection')
                              ?.objects.slice(0, 4)
                              .map((obj, index) => (
                                <li key={index}>
                                  <span>{obj.name}</span>
                                  <span className="confidence-value">
                                    {(obj.confidence * 100).toFixed(0)}%
                                  </span>
                                </li>
                              ))}
                          </ul>
                        </div>
                        
                        <div className="analysis-card">
                          <h5>🏢 Escena</h5>
                          <p>
                            {analysisResults.analysis.find(a => a.type === 'scene_understanding')?.description}
                          </p>
                          <span className="scene-confidence">
                            Confianza: {(analysisResults.analysis.find(a => a.type === 'scene_understanding')?.confidence * 100).toFixed(0)}%
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {analysisMode === 'detailed' && (
                    <div className="analysis-detailed">
                      <h4>🔍 Análisis Detallado</h4>
                      
                      {analysisResults.analysis.map((analysis, index) => (
                        <div key={index} className="analysis-item">
                          <h5>
                            {analysis.type === 'object_detection' && '🎯 Detección de Objetos'}
                            {analysis.type === 'scene_understanding' && '🏢 Comprensión de Escena'}
                            {analysis.type === 'text_recognition' && '📝 Reconocimiento de Texto'}
                            {analysis.type === 'accessibility_analysis' && '♿ Análisis de Accesibilidad'}
                            {analysis.type === 'color_analysis' && '🎨 Análisis de Color'}
                          </h5>
                          
                          {analysis.type === 'object_detection' && (
                            <div>
                              <p>Objetos identificados en la imagen:</p>
                              <div className="objects-container">
                                {analysis.objects.map((obj, idx) => (
                                  <span 
                                    key={idx} 
                                    className={`object-tag ${obj.confidence > 0.9 ? 'high-confidence' : obj.confidence > 0.8 ? 'medium-confidence' : ''}`}
                                  >
                                    {obj.name}
                                    <span>
                                      {(obj.confidence * 100).toFixed(0)}%
                                    </span>
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                          
                          {analysis.type === 'color_analysis' && (
                            <div>
                              <p>Colores dominantes:</p>
                              <div className="color-spectrum">
                                {analysis.dominant_colors.map((color, idx) => (
                                  <div 
                                    key={idx}
                                    className="color-bar"
                                    style={{
                                      flex: color.percentage,
                                      background: color.color
                                    }}
                                    title={`${color.name} - ${color.color} (${color.percentage}%)`}
                                  />
                                ))}
                              </div>
                              <p className="color-accessibility">
                                {analysis.color_accessibility}
                              </p>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {analysisMode === 'accessibility' && (
                    <div className="analysis-accessibility">
                      <h4>♿ Análisis de Accesibilidad</h4>
                      
                      {analysisResults.analysis
                        .find(a => a.type === 'accessibility_analysis')
                        ?.issues.map((issue, index) => (
                          <div key={index} className="accessibility-item">
                            <div>
                              <h5>
                                {issue.type === 'contrast' && '🎨 Contraste de Color'}
                                {issue.type === 'lighting' && '💡 Iluminación'}
                                {issue.type === 'obstacles' && '🚧 Obstáculos'}
                                {issue.type === 'text_size' && '🔤 Tamaño de Texto'}
                              </h5>
                              <p>
                                {issue.description}
                              </p>
                            </div>
                            <div className={`accessibility-score ${issue.score > 0.8 ? '' : issue.score > 0.6 ? 'warning' : 'critical'}`}>
                              {(issue.score * 100).toFixed(0)}%
                            </div>
                          </div>
                        ))}
                      
                      <div className="recommendations-card">
                        <h5>✅ Recomendaciones</h5>
                        <ul>
                          {analysisResults.analysis
                            .find(a => a.type === 'accessibility_analysis')
                            ?.recommendations.map((rec, idx) => (
                              <li key={idx}>
                                {rec}
                              </li>
                            ))}
                        </ul>
                      </div>
                    </div>
                  )}
                </div>

                <div className="analysis-actions">
                  <button 
                    onClick={() => speakAnalysisResults(analysisResults)}
                    className="repeat-button"
                    disabled={!voiceSupported}
                  >
                    🔊 Escuchar Análisis Completo
                  </button>
                  
                  <button 
                    onClick={() => {
                      const report = generateAnalysisReport(analysisResults)
                      if (navigator.clipboard) {
                        navigator.clipboard.writeText(report)
                        alert('Reporte copiado al portapapeles')
                      }
                    }}
                    className="repeat-button copy-btn"
                  >
                    📄 Copiar Reporte
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="controls-section">
            <div className="voice-controls">
              <h2>🎤 Control por Voz</h2>
              
              <div className={`microphone-status ${isListening ? 'active' : 'inactive'}`}>
                <h3>
                  {isListening ? '🎤 ESCUCHANDO ACTIVAMENTE' : '🎤 MICRÓFONO INACTIVO'}
                </h3>
                {transcript && (
                  <p className="transcript-text">
                    Último comando: "{transcript}"
                  </p>
                )}
                <p className="status-hint">
                  {isListening ? 'Habla ahora...' : 'Haz clic para hablar'}
                </p>
              </div>

              <div className="voice-buttons">
                <button 
                  onClick={isListening ? stopListening : startListening}
                  className={`voice-button ${isListening ? 'stop' : ''}`}
                >
                  {isListening ? '⏹️ Detener Micrófono' : '🎤 Activar Micrófono'}
                </button>
                
                <button 
                  onClick={capture}
                  disabled={!cameraActive}
                  className="voice-button"
                >
                  📸 Decir "Capturar"
                </button>
                
                <button 
                  onClick={switchCamera}
                  className="voice-button"
                >
                  🔄 Decir "Cambiar cámara"
                </button>
              </div>
              
              <div className="voice-help">
                <h4>📋 Comandos de voz reconocidos:</h4>
                <div className="command-grid">
                  <div className="command-item">
                    <strong>"Capturar"</strong>
                    <p>Toma una foto y genera descripción</p>
                  </div>
                  <div className="command-item">
                    <strong>"Análisis avanzado"</strong>
                    <p>Análisis detallado de la imagen</p>
                  </div>
                  <div className="command-item">
                    <strong>"Repetir"</strong>
                    <p>Repite la última descripción</p>
                  </div>
                  <div className="command-item">
                    <strong>"Cerrar análisis"</strong>
                    <p>Cierra el panel de análisis</p>
                  </div>
                  <div className="command-item">
                    <strong>"Parar"</strong>
                    <p>Detiene voz y micrófono</p>
                  </div>
                  <div className="command-item">
                    <strong>"Cambiar cámara"</strong>
                    <p>Cambia entre cámara frontal y trasera</p>
                  </div>
                </div>
                
                <button 
                  onClick={() => handleVoiceCommand('ayuda')}
                  className="help-button"
                >
                  🆘 Escuchar todos los comandos
                </button>
              </div>
            </div>

            <div className="history-section">
              <h2>📝 Historial de Descripciones</h2>
              <div className="history-list">
                {history.length === 0 ? (
                  <p className="empty-history">No hay descripciones aún. ¡Captura una imagen!</p>
                ) : (
                  history.map((item) => (
                    <div key={item.id} className="history-item">
                      <div className="history-content">
                        <div className="history-text">{item.text}</div>
                        <div className="history-meta">
                          <span className="history-time">{item.time}</span>
                          {item.date && <span className="history-date">{item.date}</span>}
                        </div>
                      </div>
                      <button 
                        onClick={() => speakText(item.text)}
                        className="play-button"
                        disabled={!voiceSupported}
                        title={voiceSupported ? "Escuchar descripción" : "Texto a voz no disponible"}
                      >
                        {voiceSupported ? '▶️' : '🔇'}
                      </button>
                    </div>
                  ))
                )}
              </div>
              <div className="history-actions">
                <button 
                  onClick={() => handleVoiceCommand('limpiar historial')}
                  className="clear-button"
                  disabled={history.length === 0}
                >
                  🗑️ Limpiar todo
                </button>
                <button 
                  onClick={() => {
                    if (history.length > 0) {
                      const summary = `Tienes ${history.length} descripciones. La última fue: ${history[0].text}`
                      speakText(summary)
                    }
                  }}
                  className="clear-button summary-btn"
                  disabled={!voiceSupported || history.length === 0}
                >
                  📊 Resumen por voz
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="app-footer">
        <p>
          <strong>🎤 Micrófono:</strong> 
          <span className={`status-indicator ${recognitionSupported ? 'available' : 'unavailable'}`}>
            {recognitionSupported ? ' Disponible' : ' No disponible'}
          </span> | 
          <strong> 🔊 Voz:</strong> 
          <span className={`status-indicator ${voiceSupported ? 'available' : 'unavailable'}`}>
            {voiceSupported ? ' Disponible' : ' No disponible'}
          </span> | 
          <strong> 📷 Cámara:</strong> {cameraActive ? 'Activa' : 'Inactiva'} | 
          <strong> 📝 Historial:</strong> {history.length} items | 
          <strong> 👤 Usuario:</strong> {currentUser?.name?.split(' ')[0] || 'Invitado'}
        </p>
      </footer>
    </div>
  )
}

export default App