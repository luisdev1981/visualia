const axios = require('axios');
const FormData = require('form-data');
require('dotenv').config();

class AIService {
  constructor() {
    this.googleVisionKey = process.env.GOOGLE_VISION_API_KEY;
    this.googleVisionEndpoint = `https://vision.googleapis.com/v1/images:annotate?key=${this.googleVisionKey}`;
  }

  async analyzeImage(imageBuffer) {
    try {
      // Convertir imagen a base64
      const base64Image = imageBuffer.toString('base64');
      
      const requestBody = {
        requests: [
          {
            image: {
              content: base64Image
            },
            features: [
              {
                type: 'LABEL_DETECTION',
                maxResults: 10
              },
              {
                type: 'OBJECT_LOCALIZATION',
                maxResults: 10
              },
              {
                type: 'TEXT_DETECTION',
                maxResults: 5
              },
              {
                type: 'FACE_DETECTION',
                maxResults: 5
              }
            ]
          }
        ]
      };

      const response = await axios.post(this.googleVisionEndpoint, requestBody);
      const result = this.processVisionResponse(response.data.responses[0]);
      
      return result;
    } catch (error) {
      console.error('Error en análisis de imagen:', error.message);
      throw new Error('Error al procesar la imagen');
    }
  }

  processVisionResponse(response) {
    // Procesar etiquetas
    const labels = response.labelAnnotations || [];
    const objects = response.localizedObjectAnnotations || [];
    const text = response.textAnnotations || [];
    const faces = response.faceAnnotations || [];

    // Construir descripción en lenguaje natural
    let description = '';
    
    // Descripción de objetos
    if (objects.length > 0) {
      const objectNames = objects.map(obj => obj.name.toLowerCase());
      description += `Veo ${this.joinList(objectNames)}. `;
    }
    
    // Descripción de etiquetas
    if (labels.length > 0) {
      const topLabels = labels.slice(0, 3).map(label => label.description.toLowerCase());
      description += `Parece ser ${this.joinList(topLabels)}. `;
    }
    
    // Detección de texto
    if (text.length > 0 && text[0].description) {
      description += `Hay texto que dice: "${text[0].description.substring(0, 100)}". `;
    }
    
    // Detección de caras
    if (faces.length > 0) {
      description += `Se detect${faces.length === 1 ? 'a' : 'an'} ${faces.length} persona${faces.length === 1 ? '' : 's'}. `;
    }
    
    if (description === '') {
      description = 'No se pudo identificar contenido específico en la imagen.';
    }

    return {
      description,
      detailed: {
        labels: labels.map(l => ({ description: l.description, score: l.score })),
        objects: objects.map(o => ({ name: o.name, score: o.score })),
        text: text.length > 0 ? text[0].description : null,
        faceCount: faces.length
      },
      confidence: this.calculateConfidence(response)
    };
  }

  joinList(items) {
    if (items.length === 0) return '';
    if (items.length === 1) return items[0];
    if (items.length === 2) return `${items[0]} y ${items[1]}`;
    
    const last = items.pop();
    return `${items.join(', ')} y ${last}`;
  }

  calculateConfidence(response) {
    const scores = [
      ...(response.labelAnnotations || []).map(l => l.score),
      ...(response.localizedObjectAnnotations || []).map(o => o.score)
    ];
    
    if (scores.length === 0) return 0;
    
    const average = scores.reduce((a, b) => a + b, 0) / scores.length;
    return Math.round(average * 100) / 100;
  }
}

module.exports = new AIService();