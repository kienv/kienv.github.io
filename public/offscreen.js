const AUTH_PAGE_URL = 'https://kienv.github.io/firebase-signin.html';
const authFrame = document.createElement('iframe');
authFrame.src = AUTH_PAGE_URL;
document.body.appendChild(authFrame);
const frameLoaded = new Promise((resolve, reject) => {
  authFrame.addEventListener('load', resolve, { once: true });
  window.setTimeout(() => reject(new Error('Google sign-in page did not load.')), 15000);
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!message || message.target !== 'offscreen' || message.type !== 'ONBOARD_GOOGLE_SIGN_IN') {
    return false;
  }

  (async () => {
    const authOrigin = new URL(AUTH_PAGE_URL).origin;
    await frameLoaded;
    const handleAuthResult = (event) => {
      if (event.source !== authFrame.contentWindow || event.origin !== authOrigin) return;
      if (event.data?.type !== 'ONBOARD_GOOGLE_SIGN_IN_RESULT') return;
      window.removeEventListener('message', handleAuthResult);
      sendResponse(event.data);
    };
    window.addEventListener('message', handleAuthResult);
    authFrame.contentWindow.postMessage({ type: 'ONBOARD_START_GOOGLE_SIGN_IN' }, authOrigin);
  })().catch((error) => {
    sendResponse({ error: error instanceof Error ? error.message : 'Google sign-in failed.' });
  });
  return true;
});
