// All sound is synthesised live with WebAudio — gobbles, squawks, a corn pop, a shield
// chime and the caught/escaped stingers. No audio files, nothing to load.
export function createAudio() {
  let ctx = null;
  function ensure() {
    if (ctx === null) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = false; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx || null;
  }
  function tone(freq, seconds, type, volume, slideTo) {
    const ac = ensure(); if (!ac) return;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type; osc.frequency.value = freq;
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + seconds);
    gain.gain.setValueAtTime(volume, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + seconds);
    osc.connect(gain).connect(ac.destination);
    osc.start(); osc.stop(ac.currentTime + seconds);
  }
  return {
    unlock() { ensure(); },
    jump() { tone(320, 0.12, 'square', 0.05, 640); },
    corn() { tone(880, 0.09, 'sine', 0.08, 1320); },
    gravy() { tone(520, 0.2, 'triangle', 0.09, 780); },
    nearMiss(combo) { tone(500 + combo * 60, 0.07, 'sawtooth', 0.04); },
    hit() { tone(160, 0.25, 'sawtooth', 0.12, 60); },
    gobble() { for (let i = 0; i < 3; i += 1) setTimeout(() => tone(420 + i * 40, 0.08, 'square', 0.06, 300), i * 90); },
    caught() { tone(392, 0.18, 'triangle', 0.1); setTimeout(() => tone(330, 0.18, 'triangle', 0.1), 160); setTimeout(() => tone(262, 0.4, 'triangle', 0.12), 320); },
    escaped() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.16, 'triangle', 0.09), i * 110)); },
  };
}
