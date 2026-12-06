/**
 * Web Audio API Synth for high-energy arcade fight animations.
 * Generates sound procedurally with zero external asset dependencies.
 */
let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    // Standard AudioContext initialization
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  return audioCtx;
}

export function playChargeSound() {
  const ctx = getAudioContext();
  if (!ctx || ctx.state === 'suspended') return;

  const now = ctx.currentTime;
  
  // Create a low sweeping sub-oscillator building tension
  const subOsc = ctx.createOscillator();
  const subGain = ctx.createGain();
  subOsc.type = 'sawtooth';
  subOsc.frequency.setValueAtTime(45, now);
  subOsc.frequency.exponentialRampToValueAtTime(140, now + 3.0);
  
  // Custom bandpass filter to create laser sweep sound
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.setValueAtTime(5, now);
  filter.frequency.setValueAtTime(100, now);
  filter.frequency.exponentialRampToValueAtTime(1800, now + 3.0);
  
  // Low frequency oscillator (LFO) to add rapid vibration/crackling feel
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.frequency.setValueAtTime(25, now); // 25Hz vibration
  lfoGain.gain.setValueAtTime(15, now);
  
  // Modulate subOsc frequency
  lfo.connect(lfoGain);
  lfoGain.connect(subOsc.frequency);
  
  // Volume ramp up
  subGain.gain.setValueAtTime(0.001, now);
  subGain.gain.linearRampToValueAtTime(0.25, now + 2.5);
  subGain.gain.exponentialRampToValueAtTime(0.001, now + 3.2); // drop before punch windup
  
  // Connections
  subOsc.connect(filter);
  filter.connect(subGain);
  subGain.connect(ctx.destination);
  
  // Start
  lfo.start(now);
  subOsc.start(now);
  
  // Stop
  lfo.stop(now + 3.2);
  subOsc.stop(now + 3.2);
}

export function playLightningCrackle() {
  const ctx = getAudioContext();
  if (!ctx || ctx.state === 'suspended') return;
  
  const now = ctx.currentTime;
  
  // Generate quick retro crackle beeps (electric surges)
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(800 + Math.random() * 400, now);
  osc.frequency.setValueAtTime(150 + Math.random() * 100, now + 0.08);
  
  gain.gain.setValueAtTime(0.12, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
  
  osc.connect(gain);
  gain.connect(ctx.destination);
  
  osc.start(now);
  osc.stop(now + 0.15);
}

export function playWindupSound() {
  const ctx = getAudioContext();
  if (!ctx || ctx.state === 'suspended') return;
  
  const now = ctx.currentTime;
  
  // High quality organic brief air "whoosh" by filtering white noise
  const bufferSize = ctx.sampleRate * 0.35; // very quick 350ms whoosh
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  
  // Use a sweeping lowband filter to mimic air displacement whoosh
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(140, now);
  filter.frequency.exponentialRampToValueAtTime(380, now + 0.22);
  filter.Q.setValueAtTime(1.8, now);
  
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.35, now + 0.08); // quick swelling ramp
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.33);
  
  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  
  noise.start(now);
  noise.stop(now + 0.35);
}

export function playExplosionSound() {
  const ctx = getAudioContext();
  if (!ctx || ctx.state === 'suspended') return;
  
  const now = ctx.currentTime;
  
  // 1. MASSIVE POWER DEEP SUB-Acoustic GLASS BOOM
  const boom = ctx.createOscillator();
  const boomGain = ctx.createGain();
  boom.type = 'sine';
  boom.frequency.setValueAtTime(95, now);
  boom.frequency.linearRampToValueAtTime(30, now + 0.22);
  boom.frequency.exponentialRampToValueAtTime(10, now + 2.2);
  
  boomGain.gain.setValueAtTime(1.2, now);
  boomGain.gain.exponentialRampToValueAtTime(0.001, now + 2.5);
  
  boom.connect(boomGain);
  boomGain.connect(ctx.destination);
  boom.start(now);
  boom.stop(now + 2.5);
  
  // 2. PRIMARY HEAVY DRY STRUCTURAL SHATTER CRUSH
  const bufferSize = ctx.sampleRate * 2.8; // long rumble decay of glass shards
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const output = buffer.getChannelData(0);
  
  for (let i = 0; i < bufferSize; i++) {
    output[i] = Math.random() * 2 - 1;
  }
  
  const noiseSource = ctx.createBufferSource();
  noiseSource.buffer = buffer;
  
  const shardHighpass = ctx.createBiquadFilter();
  shardHighpass.type = 'highpass';
  shardHighpass.frequency.setValueAtTime(2500, now);
  shardHighpass.frequency.exponentialRampToValueAtTime(4500, now + 1.2);
  shardHighpass.Q.setValueAtTime(2, now);
  
  const debrisBandpass = ctx.createBiquadFilter();
  debrisBandpass.type = 'bandpass';
  debrisBandpass.frequency.setValueAtTime(3200, now);
  debrisBandpass.frequency.exponentialRampToValueAtTime(700, now + 2.4);
  debrisBandpass.Q.setValueAtTime(1.5, now);
  
  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(1.1, now);
  noiseGain.gain.setValueAtTime(0.75, now + 0.08); // quick envelope dip
  noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 2.7);
  
  noiseSource.connect(shardHighpass);
  shardHighpass.connect(debrisBandpass);
  debrisBandpass.connect(noiseGain);
  noiseGain.connect(ctx.destination);
  
  noiseSource.start(now);
  noiseSource.stop(now + 2.7);
  
  // 3. SEVERAL METAL-GLASS RESONATING TINKS
  const tinks = [4100, 2900, 4800, 6200, 2200, 7100, 1800, 3600];
  const decays = [0.5, 0.8, 1.1, 0.4, 1.4, 0.6, 1.8, 0.9];
  const volumes = [0.25, 0.28, 0.2, 0.15, 0.3, 0.12, 0.18, 0.22];
  
  tinks.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + (idx * 0.012));
    osc.frequency.exponentialRampToValueAtTime(freq * 0.78, now + decays[idx]);
    
    gainNode.gain.setValueAtTime(0.001, now);
    gainNode.gain.linearRampToValueAtTime(volumes[idx], now + 0.01);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + decays[idx]);
    
    osc.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    osc.start(now);
    osc.stop(now + decays[idx] + 0.08);
  });
}

/**
 * Procedural synthesis of a highly realistic, heavy glass crack impact.
 * Not childish retro beeps, but a visceral, dry, and sharp structural fracture.
 */
export function playGlassCrackSound(strength: number = 5) {
  const ctx = getAudioContext();
  if (!ctx || ctx.state === 'suspended') return;
  
  const now = ctx.currentTime;
  const volMult = Math.min(1.5, Math.max(0.12, strength / 5.0));
  
  // 1. Solid mid-low punching fist thud (Heavy object meeting heavy glass)
  const thud = ctx.createOscillator();
  const thudGain = ctx.createGain();
  thud.type = 'triangle';
  
  // Deep bass thud at high strength, crisper wood-like thuck at low strength
  const startFreq = 160 - (strength * 8);
  thud.frequency.setValueAtTime(startFreq, now);
  thud.frequency.exponentialRampToValueAtTime(35, now + 0.15);
  
  thudGain.gain.setValueAtTime(0.42 * volMult, now);
  thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
  
  thud.connect(thudGain);
  thudGain.connect(ctx.destination);
  thud.start(now);
  thud.stop(now + 0.2);
  
  // 2. High frequency sharp glass snap tension crack
  const snap = ctx.createOscillator();
  const snapGain = ctx.createGain();
  snap.type = 'sine';
  
  const snapFreq = 4200 - (strength * 120);
  snap.frequency.setValueAtTime(snapFreq, now);
  snap.frequency.exponentialRampToValueAtTime(1500, now + 0.1);
  
  snapGain.gain.setValueAtTime(0.24 * volMult, now);
  snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
  
  snap.connect(snapGain);
  snapGain.connect(ctx.destination);
  snap.start(now);
  snap.stop(now + 0.15);
  
  // 3. Dry, crisp, razor-sharp noise fracture crunch
  const crackLength = ctx.sampleRate * (0.15 + strength * 0.03); 
  const crackBuffer = ctx.createBuffer(1, crackLength, ctx.sampleRate);
  const data = crackBuffer.getChannelData(0);
  for (let i = 0; i < crackLength; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  
  const crackSource = ctx.createBufferSource();
  crackSource.buffer = crackBuffer;
  
  const hpFilter = ctx.createBiquadFilter();
  hpFilter.type = 'highpass';
  hpFilter.frequency.setValueAtTime(3200 + (10 - strength) * 200, now);
  hpFilter.frequency.exponentialRampToValueAtTime(2200, now + 0.2);
  hpFilter.Q.setValueAtTime(3.5, now);
  
  const crackGain = ctx.createGain();
  crackGain.gain.setValueAtTime(0.35 * volMult, now);
  crackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
  
  crackSource.connect(hpFilter);
  hpFilter.connect(crackGain);
  crackGain.connect(ctx.destination);
  
  crackSource.start(now);
  crackSource.stop(now + 0.3);
}

export function resumeAudio() {
  const ctx = getAudioContext();
  if (ctx && ctx.state === 'suspended') {
    ctx.resume();
  }
}
