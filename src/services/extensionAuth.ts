interface ExtensionAuthResponse {
  idToken?: string;
  error?: string;
}

interface ChromeRuntimeApi {
  id?: string;
  lastError?: { message?: string };
  sendMessage(
    message: { type: 'ONBOARD_GOOGLE_SIGN_IN' },
    callback: (response?: ExtensionAuthResponse) => void,
  ): void;
}

function getChromeRuntime(): ChromeRuntimeApi | null {
  const chromeApi = (
    globalThis as typeof globalThis & {
      chrome?: { runtime?: ChromeRuntimeApi };
    }
  ).chrome;
  return chromeApi?.runtime?.id ? chromeApi.runtime : null;
}

export function isChromeExtensionRuntime(): boolean {
  return getChromeRuntime() !== null;
}

export function requestExtensionGoogleIdToken(): Promise<string> {
  const runtime = getChromeRuntime();
  if (!runtime) {
    return Promise.reject(new Error('Chrome extension sign-in is unavailable.'));
  }

  return new Promise((resolve, reject) => {
    runtime.sendMessage({ type: 'ONBOARD_GOOGLE_SIGN_IN' }, (response) => {
      if (runtime.lastError) {
        reject(new Error(runtime.lastError.message || 'Google sign-in failed.'));
      } else if (response?.idToken) {
        resolve(response.idToken);
      } else {
        reject(new Error(response?.error || 'Google sign-in did not return an ID token.'));
      }
    });
  });
}
