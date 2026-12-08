// Fonctions d'administration, deployees separement du codebase "default"
// (qui depend du secret GEMINI_API_KEY). Deploiement :
//   firebase deploy --only functions:admin
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore } = require('firebase-admin/firestore');

initializeApp();

const MIN_PASSWORD_LENGTH = 6;

/**
 * Permet a un administrateur de definir directement le mot de passe d'un utilisateur.
 * Necessaire car les adresses @edc.cm ne sont pas de vraies boites mail
 * (le lien de reinitialisation Firebase n'arriverait jamais).
 */
exports.adminSetUserPassword = onCall(
  {
    region: 'us-central1',
    timeoutSeconds: 30,
    memory: '256MiB',
    enforceAppCheck: false,
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Vous devez etre connecte.');
    }

    const db = getFirestore();
    const callerSnap = await db.collection('users').doc(request.auth.uid).get();
    if (!callerSnap.exists || callerSnap.get('permissions.isAdmin') !== true) {
      throw new HttpsError('permission-denied', 'Seul un administrateur peut changer un mot de passe.');
    }

    const { uid, password } = request.data || {};
    if (typeof uid !== 'string' || !uid.trim()) {
      throw new HttpsError('invalid-argument', 'Utilisateur cible manquant.');
    }
    if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
      throw new HttpsError('invalid-argument', `Le mot de passe doit contenir au moins ${MIN_PASSWORD_LENGTH} caracteres.`);
    }

    let target;
    try {
      target = await getAuth().updateUser(uid, { password });
    } catch (error) {
      console.error('Erreur updateUser:', error);
      if (error && error.code === 'auth/user-not-found') {
        throw new HttpsError('not-found', "Ce compte n'existe pas dans Firebase Auth.");
      }
      if (error && error.code === 'auth/invalid-password') {
        throw new HttpsError('invalid-argument', 'Mot de passe refuse par Firebase (trop faible).');
      }
      throw new HttpsError('internal', 'Impossible de modifier le mot de passe.');
    }

    // Trace d'audit (le mot de passe lui-meme n'est jamais journalise).
    await db.collection('logs').add({
      id: `${Date.now()}`,
      timestamp: Date.now(),
      userId: request.auth.uid,
      userEmail: callerSnap.get('email') || request.auth.token.email || '',
      action: 'UPDATE',
      description: `Mot de passe reinitialise pour ${target.email || uid}`,
    });

    return { ok: true };
  }
);
