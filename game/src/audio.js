/**
 * Procedural WebAudio synthesizer for engine purr, drift hiss, mini-turbo chimes,
 * countdown beeps, item pickups, rocket launches, banana slips, and podium fanfare.
 */
export function createAudio() {
  let ctx = null;
  let master = null;
  let engineOsc = null;
  let engineGain = null;
  let muted = false;
  let unlocked = false;

  function ensureContext() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.26;
    master.connect(ctx.destination);

    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    engineOsc.connect(filter);
    filter.connect(engineGain);
    engineGain.connect(master);
    engineOsc.start();
    unlocked = true;
  }

  function tone(freq, endFreq, dur, type = 'triangle', vol = 0.28, delay = 0) {
    if (!ctx || muted) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  return {
    unlock: ensureContext,
    isMuted: () => muted,
    toggleMute() {
      muted = !muted;
      if (master && ctx) master.gain.setTargetAtTime(muted ? 0 : 0.26, ctx.currentTime, 0.03);
      return muted;
    },
    updateEngine(speedRatio, active, drifting, boosting) {
      if (!unlocked || !ctx || !engineOsc || !engineGain) return;
      const now = ctx.currentTime;
      const targetGain = active && !muted ? 0.065 + speedRatio * 0.06 + (boosting ? 0.04 : 0) : 0;
      const targetFreq = 68 + speedRatio * 140 + (drifting ? 28 : 0) + (boosting ? 56 : 0);
      engineGain.gain.setTargetAtTime(targetGain, now, 0.06);
      engineOsc.frequency.setTargetAtTime(targetFreq, now, 0.05);
    },
    playHop() { tone(190, 320, 0.10, 'triangle', 0.20); },
    playDriftTier(tier) {
      const notes = [440, 523, 659, 880];
      tone(notes[tier] || 523, (notes[tier] || 523) * 1.15, 0.14, 'sine', 0.24);
    },
    playBoost(tier = 2) {
      tone(240 + tier * 50, 740 + tier * 90, 0.28, 'sawtooth', 0.22);
      tone(520, 1040, 0.22, 'triangle', 0.16, 0.04);
    },
    playPickup() {
      tone(523, 659, 0.08, 'sine', 0.22, 0);
      tone(659, 784, 0.08, 'sine', 0.22, 0.06);
      tone(784, 1046, 0.14, 'triangle', 0.24, 0.12);
    },
    playItemUse(kind) {
      if (kind === 'rocket') tone(480, 160, 0.28, 'sawtooth', 0.26);
      else if (kind === 'banana') tone(320, 220, 0.12, 'triangle', 0.20);
      else if (kind === 'shield') tone(380, 760, 0.24, 'sine', 0.22);
    },
    playSpin() {
      tone(540, 160, 0.22, 'square', 0.16, 0);
      tone(340, 120, 0.26, 'sawtooth', 0.16, 0.12);
    },
    playCountdown(go) {
      if (go) {
        tone(523, 523, 0.35, 'triangle', 0.32, 0);
        tone(784, 784, 0.38, 'triangle', 0.28, 0.02);
      } else {
        tone(440, 440, 0.18, 'triangle', 0.24, 0);
      }
    },
    playLap() {
      tone(523, 523, 0.11, 'triangle', 0.24, 0);
      tone(659, 659, 0.11, 'triangle', 0.24, 0.09);
      tone(784, 784, 0.22, 'triangle', 0.26, 0.18);
    },
    playFinish(won) {
      const seq = won ? [523, 659, 784, 1046, 1318] : [392, 494, 587, 784];
      seq.forEach((f, idx) => tone(f, f, idx === seq.length - 1 ? 0.55 : 0.13, 'triangle', 0.26, idx * 0.1));
    },
    playBump() { tone(130, 82, 0.08, 'sine', 0.22); },
    playClick() { tone(580, 680, 0.06, 'sine', 0.16); },
  };
}
