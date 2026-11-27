// Every sound is synthesised with WebAudio — no audio files, no network. A short gobble
// when the run starts, a chirp on jump, a chime on pickup, a thud and a farmer yell on a hit,
// and a little fanfare on escape. Mute silences the lot.
export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (!context) {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    }
    if (context.state === 'suspended') void context.resume();
    return context;
  }

  function tone(freq, at, dur, type, gain) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime + at);
    amp.gain.setValueAtTime(0.0001, ctx.currentTime + at);
    amp.gain.exponentialRampToValueAtTime(gain, ctx.currentTime + at + 0.015);
    amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + at + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(ctx.currentTime + at);
    osc.stop(ctx.currentTime + at + dur + 0.05);
  }

  function slide(freqFrom, freqTo, at, dur, type, gain) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, ctx.currentTime + at);
    osc.frequency.exponentialRampToValueAtTime(freqTo, ctx.currentTime + at + dur);
    amp.gain.setValueAtTime(gain, ctx.currentTime + at);
    amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + at + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(ctx.currentTime + at);
    osc.stop(ctx.currentTime + at + dur + 0.05);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    /** Two quick gobbles: the turkey announcing itself. */
    gobble() {
      tone(420, 0, 0.09, 'square', 0.12);
      tone(340, 0.1, 0.09, 'square', 0.12);
      tone(460, 0.2, 0.12, 'square', 0.12);
    },
    jump() {
      slide(280, 620, 0, 0.16, 'sine', 0.14);
    },
    pickup(points) {
      tone(880, 0, 0.1, 'sine', 0.14);
      tone(points >= 50 ? 1318 : 1174, 0.08, 0.14, 'sine', 0.14);
    },
    hit() {
      tone(140, 0, 0.22, 'sawtooth', 0.2);
      slide(300, 90, 0.05, 0.3, 'sawtooth', 0.14);
    },
    caught() {
      slide(220, 60, 0, 0.5, 'sawtooth', 0.18);
      tone(110, 0.4, 0.4, 'square', 0.1);
    },
    fanfare() {
      [523, 659, 784, 1046].forEach((freq, i) => tone(freq, i * 0.12, 0.22, 'triangle', 0.16));
    },
    click() {
      tone(660, 0, 0.06, 'sine', 0.1);
    },
  };
}
