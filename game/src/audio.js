// Procedural sound: every tone is synthesised with WebAudio, so the game ships no
// audio files and makes no network request. Silent until the first gesture.
export function createAudio() {
  let context = null;
  let master = null;

  function ensure() {
    if (context !== null) {
      return true;
    }
    const maker = window.AudioContext || window.webkitAudioContext;
    if (maker === undefined) {
      return false;
    }
    try {
      context = new maker();
      master = context.createGain();
      master.gain.value = 0.12;
      master.connect(context.destination);
    } catch (err) {
      void err;
      return false;
    }
    return context !== null;
  }

  function tone(freq, dur, type, slide) {
    if (ensure() === false || context === null || master === null) {
      return;
    }
    if (context.state === 'suspended') {
      context.resume().catch(() => {});
    }
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, context.currentTime);
    if (slide !== 0) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), context.currentTime + dur);
    }
    gain.gain.setValueAtTime(0.9, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start();
    osc.stop(context.currentTime + dur);
  }

  return {
    unlock() {
      ensure();
    },
    scanDone() {
      tone(660, 0.16, 'sine', 220);
      tone(990, 0.22, 'sine', 0);
    },
    flareWarn() {
      tone(220, 0.3, 'square', -60);
    },
    flareFire() {
      tone(140, 0.5, 'sawtooth', -80);
    },
    warp() {
      tone(320, 0.6, 'sine', 640);
    },
    hit() {
      tone(110, 0.25, 'square', -40);
    },
    upgrade() {
      tone(520, 0.14, 'triangle', 180);
    },
  };
}
