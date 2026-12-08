const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { defineSecret } = require('firebase-functions/params');
const { GoogleGenerativeAI } = require('@google/generative-ai');

// La cle vit dans Secret Manager, jamais dans le bundle client.
// Definition : firebase functions:secrets:set GEMINI_API_KEY
const GEMINI_API_KEY = defineSecret('GEMINI_API_KEY');

const MAX_PROMPT_LENGTH = 200000;

/**
 * Proxy authentifie vers Gemini pour l'assistant Panorama AI.
 * Le client envoie le prompt deja construit ; seule cette fonction voit la cle API.
 */
exports.askPanoramaAi = onCall(
  {
    region: 'us-central1',
    secrets: [GEMINI_API_KEY],
    timeoutSeconds: 120,
    memory: '256MiB',
    // App Check n'est pas encore operationnel sur ce projet (erreurs reCAPTCHA en
    // production). A repasser a true une fois la cle reCAPTCHA v3 corrigee.
    enforceAppCheck: false,
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Vous devez etre connecte pour utiliser Panorama AI.');
    }

    const prompt = request.data && request.data.prompt;
    if (typeof prompt !== 'string' || !prompt.trim()) {
      throw new HttpsError('invalid-argument', 'Le prompt est manquant ou invalide.');
    }
    if (prompt.length > MAX_PROMPT_LENGTH) {
      throw new HttpsError('invalid-argument', 'La requete est trop volumineuse.');
    }

    try {
      const genAI = new GoogleGenerativeAI(GEMINI_API_KEY.value());
      const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
      const result = await model.generateContent(prompt);
      return { text: result.response.text() };
    } catch (error) {
      console.error('Erreur Gemini:', error);
      const message = String(error && error.message);
      if (message.includes('429')) {
        throw new HttpsError('resource-exhausted', 'Quota atteint. Veuillez patienter une minute.');
      }
      throw new HttpsError('internal', "Le service d'IA est momentanement indisponible.");
    }
  }
);
