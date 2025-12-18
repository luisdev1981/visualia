import React, { useState, useEffect } from 'react';
import { 
  Box, 
  Button, 
  IconButton, 
  Paper, 
  Typography,
  Slider,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  Snackbar
} from '@mui/material';
import { 
  Mic, 
  MicOff, 
  VolumeUp,
  VolumeOff,
  Settings,
  Stop
} from '@mui/icons-material';
import { useSpeechSynthesis, useSpeechRecognition } from '../../hooks/useSpeech';
import './VoiceControl.css';

const VoiceControl = ({ 
  onVoiceCommand, 
  onSpeakText, 
  isListening: externalIsListening 
}) => {
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceSettings, setVoiceSettings] = useState({
    rate: 1.0,
    pitch: 1.0,
    volume: 1.0,
    voice: null
  });
  const [availableVoices, setAvailableVoices] = useState([]);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'info' });

  const { 
    speak, 
    cancel, 
    pause, 
    resume, 
    voices, 
    isSpeaking: isTtsSpeaking, 
    isPaused,
    supported: ttsSupported 
  } = useSpeechSynthesis();

  const { 
    start: startListening, 
    stop: stopListening, 
    transcript,
    isListening: isRecognitionListening,
    error: recognitionError,
    supported: recognitionSupported 
  } = useSpeechRecognition({
    onResult: (result) => {
      console.log('Comando de voz detectado:', result);
      handleVoiceCommand(result);
      setSnackbar({
        open: true,
        message: `Comando: "${result}"`,
        severity: 'success'
      });
    },
    onEnd: () => {
      setIsListening(false);
    }
  });

  useEffect(() => {
    if (voices.length > 0) {
      setAvailableVoices(voices);
      const spanishVoices = voices.filter(voice => 
        voice.lang.startsWith('es') || voice.lang.includes('Spanish')
      );
      if (spanishVoices.length > 0 && !voiceSettings.voice) {
        setVoiceSettings(prev => ({
          ...prev,
          voice: spanishVoices[0]
        }));
      }
    }
  }, [voices]);

  useEffect(() => {
    if (recognitionError) {
      setSnackbar({
        open: true,
        message: `Error de reconocimiento: ${recognitionError}`,
        severity: 'error'
      });
    }
  }, [recognitionError]);

  const handleVoiceCommand = (command) => {
    const normalizedCommand = command.toLowerCase().trim();
    
    if (normalizedCommand.includes('describir') || normalizedCommand.includes('capturar')) {
      onVoiceCommand('capture');
    } else if (normalizedCommand.includes('repetir')) {
      onVoiceCommand('repeat');
    } else if (normalizedCommand.includes('parar') || normalizedCommand.includes('detener')) {
      onVoiceCommand('stop');
    } else if (normalizedCommand.includes('ayuda')) {
      speakHelp();
    }
  };

  const toggleListening = () => {
    if (isListening) {
      stopListening();
      setIsListening(false);
    } else {
      startListening();
      setIsListening(true);
    }
  };

  const handleSpeak = (text) => {
    if (!ttsSupported || !voiceSettings.voice) {
      setSnackbar({
        open: true,
        message: 'Texto a voz no soportado en este navegador',
        severity: 'warning'
      });
      return;
    }

    if (isTtsSpeaking) {
      cancel();
      setIsSpeaking(false);
    } else if (text) {
      speak({
        text,
        voice: voiceSettings.voice,
        rate: voiceSettings.rate,
        pitch: voiceSettings.pitch,
        volume: voiceSettings.volume
      });
      setIsSpeaking(true);
    }
  };

  const speakHelp = () => {
    const helpText = 'Comandos disponibles: Describir, para capturar una imagen. Repetir, para repetir la última descripción. Parar, para detener la descripción. Ayuda, para esta ayuda.';
    handleSpeak(helpText);
  };

  const handleSettingsChange = (setting, value) => {
    setVoiceSettings(prev => ({
      ...prev,
      [setting]: value
    }));
  };

  const handleCloseSnackbar = () => {
    setSnackbar(prev => ({ ...prev, open: false }));
  };

  return (
    <>
      <Paper elevation={2} sx={{ p: 3, borderRadius: 2 }}>
        <Box sx={{ mb: 3 }}>
          <Typography variant="h6" gutterBottom>
            Control por Voz
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Usa comandos de voz o ajusta la voz de respuesta
          </Typography>
        </Box>

        <Box sx={{ mb: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
            {recognitionSupported ? (
              <Button
                variant={isListening ? "contained" : "outlined"}
                color={isListening ? "error" : "primary"}
                onClick={toggleListening}
                startIcon={isListening ? <MicOff /> : <Mic />}
                fullWidth
              >
                {isListening ? 'Escuchando...' : 'Iniciar Voz'}
              </Button>
            ) : (
              <Alert severity="warning" sx={{ width: '100%' }}>
                Reconocimiento de voz no soportado en este navegador
              </Alert>
            )}

            <IconButton
              color={isTtsSpeaking ? "error" : "primary"}
              onClick={() => {
                if (onSpeakText) {
                  onSpeakText();
                } else {
                  speakHelp();
                }
              }}
              disabled={!ttsSupported}
            >
              {isTtsSpeaking ? <VolumeOff /> : <VolumeUp />}
            </IconButton>

            {isTtsSpeaking && (
              <IconButton
                color="secondary"
                onClick={isPaused ? resume : pause}
              >
                {isPaused ? <VolumeUp /> : <Stop />}
              </IconButton>
            )}
          </Box>

          {transcript && (
            <Alert severity="info" sx={{ mb: 2 }}>
              <Typography variant="body2">
                Último comando: "{transcript}"
              </Typography>
            </Alert>
          )}

          <Alert severity="info" sx={{ mb: 2 }}>
            <Typography variant="body2">
              Comandos disponibles: "Describir", "Repetir", "Parar", "Ayuda"
            </Typography>
          </Alert>
        </Box>

        <Box sx={{ borderTop: 1, borderColor: 'divider', pt: 2 }}>
          <Typography variant="subtitle2" gutterBottom>
            <Settings sx={{ verticalAlign: 'middle', mr: 1 }} />
            Ajustes de Voz
          </Typography>

          {ttsSupported && availableVoices.length > 0 ? (
            <>
              <FormControl fullWidth sx={{ mb: 2 }}>
                <InputLabel>Voz</InputLabel>
                <Select
                  value={voiceSettings.voice?.name || ''}
                  label="Voz"
                  onChange={(e) => {
                    const voice = availableVoices.find(v => v.name === e.target.value);
                    handleSettingsChange('voice', voice);
                  }}
                >
                  {availableVoices.map((voice) => (
                    <MenuItem key={voice.name} value={voice.name}>
                      {voice.name} ({voice.lang})
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <Box sx={{ mb: 2 }}>
                <Typography gutterBottom>Velocidad: {voiceSettings.rate.toFixed(1)}x</Typography>
                <Slider
                  value={voiceSettings.rate}
                  min={0.5}
                  max={2}
                  step={0.1}
                  onChange={(e, value) => handleSettingsChange('rate', value)}
                  valueLabelDisplay="auto"
                />
              </Box>

              <Box sx={{ mb: 2 }}>
                <Typography gutterBottom>Volumen</Typography>
                <Slider
                  value={voiceSettings.volume}
                  min={0}
                  max={1}
                  step={0.1}
                  onChange={(e, value) => handleSettingsChange('volume', value)}
                  valueLabelDisplay="auto"
                />
              </Box>
            </>
          ) : (
            <Alert severity="warning">
              Texto a voz no disponible en este navegador
            </Alert>
          )}
        </Box>
      </Paper>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert 
          onClose={handleCloseSnackbar} 
          severity={snackbar.severity}
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </>
  );
};

export default VoiceControl;