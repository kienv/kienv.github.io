import { getApp, getApps, initializeApp } from 'firebase/app';
import * as extensionAuth from 'firebase/auth/web-extension';
import * as webAuth from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import type { Auth, User } from 'firebase/auth';
import { isChromeExtensionRuntime, requestExtensionGoogleIdToken } from '@/services/extensionAuth';
import { firebaseConfig, isFirebaseConfigured } from '@/services/firebaseConfig';

export { isFirebaseConfigured };

export const isChromeExtension = isChromeExtensionRuntime();

const app = isFirebaseConfigured
  ? getApps().length > 0
    ? getApp()
    : initializeApp(firebaseConfig)
  : null;

export const firebaseAuth: Auth | null = app
  ? isChromeExtension
    ? extensionAuth.getAuth(app)
    : webAuth.getAuth(app)
  : null;
export const firebaseDb = app ? getFirestore(app) : null;

export function observeFirebaseAuth(auth: Auth, callback: (user: User | null) => void): () => void {
  const observe = isChromeExtension ? extensionAuth.onAuthStateChanged : webAuth.onAuthStateChanged;
  return observe(auth, callback);
}

export async function signInWithGoogle(auth: Auth): Promise<void> {
  if (isChromeExtension) {
    const idToken = await requestExtensionGoogleIdToken();
    const credential = extensionAuth.GoogleAuthProvider.credential(idToken);
    await extensionAuth.signInWithCredential(auth, credential);
    return;
  }
  await webAuth.signInWithPopup(auth, new webAuth.GoogleAuthProvider());
}

export function signOutFirebase(auth: Auth): Promise<void> {
  return isChromeExtension ? extensionAuth.signOut(auth) : webAuth.signOut(auth);
}
