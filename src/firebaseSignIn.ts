import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { firebaseConfig, isFirebaseConfigured } from '@/services/firebaseConfig';

const status = document.querySelector<HTMLElement>('#status');
const app = isFirebaseConfigured
  ? getApps().length > 0
    ? getApp()
    : initializeApp(firebaseConfig)
  : null;
const extensionOrigin = import.meta.env.VITE_CHROME_EXTENSION_ID
  ? `chrome-extension://${import.meta.env.VITE_CHROME_EXTENSION_ID}`
  : '';

window.addEventListener('message', async (event: MessageEvent<{ type?: string }>) => {
  if (event.source !== window.parent || !event.origin.startsWith('chrome-extension://')) {
    return;
  }

  if (!extensionOrigin || event.origin !== extensionOrigin) {
    window.parent.postMessage(
      { type: 'ONBOARD_GOOGLE_SIGN_IN_RESULT', error: 'Chrome extension ID is not configured.' },
      event.origin,
    );
    return;
  }
  if (event.data?.type !== 'ONBOARD_START_GOOGLE_SIGN_IN') return;

  try {
    if (!isFirebaseConfigured) throw new Error('Firebase is not configured.');
    if (!app) throw new Error('Firebase is not configured.');
    const result = await signInWithPopup(getAuth(app), new GoogleAuthProvider());
    const idToken = await result.user.getIdToken();
    window.parent.postMessage({ type: 'ONBOARD_GOOGLE_SIGN_IN_RESULT', idToken }, event.origin);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Google sign-in failed.';
    if (status) status.textContent = message;
    window.parent.postMessage(
      { type: 'ONBOARD_GOOGLE_SIGN_IN_RESULT', error: message },
      event.origin,
    );
  }
});
