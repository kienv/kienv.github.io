let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

/**
 * Plays a gentle marimba-like note on user-initiated matches.
 * Never called unless sound is explicitly enabled by the user.
 */
export function playMatchNote(cascadeStep = 1): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    // Soft pentatonic scale ascending gently with cascade steps
    const scale = [392.0, 440.0, 493.88, 587.33, 659.25, 783.99];
    const freq = scale[Math.min(scale.length - 1, Math.max(0, cascadeStep - 1))];
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.055, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.26);
  } catch {
    // Ignore Web Audio errors in restricted environments
  }
}
