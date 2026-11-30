let creatingOffscreenDocument;

async function ensureOffscreenDocument() {
  const url = chrome.runtime.getURL('offscreen.html');
  const clientsList = await clients.matchAll();
  if (clientsList.some((client) => client.url === url)) return;
  if (!creatingOffscreenDocument) {
    creatingOffscreenDocument = chrome.offscreen.createDocument({
      url: 'offscreen.html',
      reasons: ['IFRAME_SCRIPTING'],
      justification: 'Complete Google sign-in in a browser page and return the user token.',
    });
  }
  await creatingOffscreenDocument;
  creatingOffscreenDocument = null;
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!message || message.target || message.type !== 'ONBOARD_GOOGLE_SIGN_IN') return false;

  (async () => {
    try {
      await ensureOffscreenDocument();
      chrome.runtime.sendMessage(
        { target: 'offscreen', type: 'ONBOARD_GOOGLE_SIGN_IN' },
        async (response) => {
          let error = chrome.runtime.lastError?.message;
          try {
            await chrome.offscreen.closeDocument();
          } catch (closeError) {
            error ||= closeError instanceof Error ? closeError.message : 'Unable to close sign-in.';
          }
          sendResponse(error ? { error } : response);
        },
      );
    } catch (error) {
      creatingOffscreenDocument = null;
      sendResponse({ error: error instanceof Error ? error.message : 'Google sign-in failed.' });
    }
  })();
  return true;
});
