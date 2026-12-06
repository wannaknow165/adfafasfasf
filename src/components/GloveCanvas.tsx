import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause, RotateCcw, Volume2, VolumeX, Eye, ShieldAlert, Sparkles, RefreshCw, Camera, Smartphone } from 'lucide-react';
import { ControlSettings, Particle, Shockwave, LightningBolt, GlassCrack } from '../types';
import {
  createGlassCrack,
  COLOR_THEMES,
  drawPerspectiveGrid,
  drawSpeedlines,
  processGloveImage
} from '../utils/particleEngine';
import {
  playChargeSound,
  playWindupSound,
  playExplosionSound,
  playGlassCrackSound,
  resumeAudio
} from '../utils/audioSynth';

// Custom lightning powered boxing glove we generated based on user input
// @ts-ignore
import lightningGloveSrc from '../assets/images/lightning_glove_1780940680470.png';

interface GloveCanvasProps {
  settings: ControlSettings;
  onChangeSettings: (settings: ControlSettings) => void;
}

// Simulated active TikTok live gift types for dynamic stream drops
interface GiftItem {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  emoji: string;
  name: string;
  scale: number;
  alpha: number;
  rotation: number;
  rotationSpeed: number;
  life: number;
  maxLife: number;
  glowingColor: string;
}

const TIKTOK_ARTWORK_GIFTS = [
  { emoji: '🌹', name: 'Rose', color: '#ef4444' },
  { emoji: '🪙', name: 'Coin', color: '#fbbf24' },
  { emoji: '💎', name: 'Diamond', color: '#06b6d4' },
  { emoji: '👑', name: 'Crown', color: '#d946ef' },
  { emoji: '❤️', name: 'Love Heart', color: '#ec4899' },
  { emoji: '🎁', name: 'Gift Box', color: '#10b981' },
  { emoji: '🔥', name: 'Fire Burn', color: '#f97316' },
  { emoji: '🍿', name: 'Popcorn', color: '#f43f5e' }
];

const STRENGTH_LEVELS = [
  { level: 1, label: '1 - סדק מינימלי 🔎', color: 'border-cyan-500/25 text-cyan-400 hover:bg-cyan-900/30' },
  { level: 2, label: '2 - שבר קליל 🔍', color: 'border-blue-500/25 text-blue-400 hover:bg-blue-900/30' },
  { level: 3, label: '3 - סדק שטחי 🪟', color: 'border-teal-500/25 text-teal-400 hover:bg-teal-900/30' },
  { level: 4, label: '4 - מכה מורגשת 🔨', color: 'border-emerald-500/25 text-emerald-400 hover:bg-emerald-900/30' },
  { level: 5, label: '5 - אגרוף קלאסי 🥊', color: 'border-yellow-500/25 text-yellow-500 hover:bg-yellow-900/30' },
  { level: 6, label: '6 - מכה עוצמתית 💪', color: 'border-orange-500/25 text-orange-400 hover:bg-orange-900/30' },
  { level: 7, label: '7 - שבר עמוק ⚡', color: 'border-red-500/30 text-red-400 hover:bg-red-900/30' },
  { level: 8, label: '8 - הדף כבד 🌋', color: 'border-pink-500/30 text-pink-400 hover:bg-pink-900/30' },
  { level: 9, label: '9 - ריסוק קשה 🔥', color: 'border-purple-500/40 text-purple-400 hover:bg-purple-900/30' },
  { level: 10, label: '💥 10 - פיצוץ טוטאלי! 💣', color: 'border-red-600/80 text-red-500 bg-red-950/20 hover:bg-red-900/60 font-black animate-pulse shadow-[0_0_8px_rgba(239,68,68,0.2)]' }
];

export default function GloveCanvas({ settings, onChangeSettings }: GloveCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Core clock states
  const isPlayingRef = useRef(true);
  const [isPlaying, setIsPlaying] = useState(true);
  const timelineTimeRef = useRef(0);

  // Damage progress values (0 to 12)
  const [glassDamageHits, setGlassDamageHits] = useState(0);
  const MAX_GLASS_DAMAGE = 12; // Matches 12 accumulated heavy punches before blown output screen explosion!
  const [isExplodingScreen, setIsExplodingScreen] = useState(false);

  // Webcam States
  const [cameraSessionActive, setCameraSessionActive] = useState(false);
  const [cameraPermissionError, setCameraPermissionError] = useState(false);

  // Active GIFTS lists
  const giftsRef = useRef<GiftItem[]>([]);

  // Automatic streamer animation frame timers
  const avatarTiltRef = useRef(0);
  const avatarBobRef = useRef(0);

  // Image assets
  const [gloveLoaded, setGloveLoaded] = useState(false);
  const gloveTransparentCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Physical particles & vectors
  const particlesRef = useRef<Particle[]>([]);
  const shockwavesRef = useRef<Shockwave[]>([]);
  const lightningBoltsRef = useRef<LightningBolt[]>([]);
  const glassCracksRef = useRef<GlassCrack[]>([]);

  // Support multiple parallel punches for super fast rapid-fire combos!
  interface SingleActivePunch {
    id: string;
    elapsed: number;
    phase: 'windup' | 'punching' | 'impact' | 'cooldown';
    x: number;
    y: number;
    scale: number;
    rotation: number;
    targetX: number;
    targetY: number;
    strength: number;
  }
  const activePunchesRef = useRef<SingleActivePunch[]>([]);

  // Auto punches simulation loops
  const [autoStriking, setAutoStriking] = useState(false);
  const [selectedStrength, setSelectedStrength] = useState<number>(5);
  const lastAutoPunchRef = useRef(0);

  // Background and timeline layout trackers
  const gridOffsetRef = useRef(0);
  const lastTimeRef = useRef<number | null>(null);
  const requestRef = useRef<number | null>(null);

  // Load custom boxing glove image model
  useEffect(() => {
    const imgL = new Image();
    imgL.crossOrigin = 'anonymous';
    imgL.src = lightningGloveSrc;
    imgL.onload = () => {
      processGloveImage(imgL, (transparentCanvas) => {
        gloveTransparentCanvasRef.current = transparentCanvas;
        setGloveLoaded(true);
      });
    };
    imgL.onerror = () => console.error('Failed to load custom cyber boxing glove image');
  }, []);

  // Sync Video source permissions safely
  useEffect(() => {
    if (settings.useWebcam) {
      setCameraPermissionError(false);
      navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 480, height: 645 } })
        .then((stream) => {
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current.play().catch(e => console.log('Video feed access warning', e));
            setCameraSessionActive(true);
          }
        })
        .catch((err) => {
          console.warn('Real webcam stream not supported or blocked, resorting to high fidelity simulated vector streamer caricature.', err);
          setCameraPermissionError(true);
          setCameraSessionActive(false);
          onChangeSettings({ ...settings, useWebcam: false });
        });
    } else {
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach(track => track.stop());
        videoRef.current.srcObject = null;
      }
      setCameraSessionActive(false);
    }

    return () => {
      if (videoRef.current && videoRef.current.srcObject) {
         const stream = videoRef.current.srcObject as MediaStream;
         stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [settings.useWebcam]);

  // Handle Resize dynamics
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const resizeMatrix = () => {
      const rect = container.getBoundingClientRect();
      canvas.width = rect.width;
      canvas.height = rect.height;
    };

    resizeMatrix();
    const observer = new ResizeObserver(resizeMatrix);
    observer.observe(container);

    return () => observer.disconnect();
  }, [settings.tiktokAspect]);

  // Global hotkeys mapping
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      
      if (key === 'escape') {
        onChangeSettings({ ...settings, immersiveHud: false });
        return;
      }

      if (key === ' ' || key === 'c') {
        handleClearFractures();
        return;
      }

      // Map keyboard numbers '1'-'9' to strength levels, '0' to level 10
      if (key >= '1' && key <= '9') {
        const level = parseInt(key);
        setSelectedStrength(level);
        triggerPunch(undefined, undefined, level);
        return;
      }
      if (key === '0') {
        setSelectedStrength(10);
        triggerPunch(undefined, undefined, 10);
        return;
      }

      // Any keyboard trigger mimics direct punches in user stream
      if (key === 'a' || key === 's' || key === 'k' || key === 'l') {
        triggerPunch(undefined, undefined, selectedStrength);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [settings, glassDamageHits, isExplodingScreen, selectedStrength]);

  // Core trigger for user punches (which can spawn multiple parallel instances for crazy fury mode!)
  const triggerPunch = (customX?: number, customY?: number, strengthToUse?: number) => {
    if (isExplodingScreen) return;

    const strength = strengthToUse ?? selectedStrength;

    if (settings.soundEnabled) {
      resumeAudio();
      playWindupSound();
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const width = canvas.width;
    const height = canvas.height;

    // Single glove triggers from the right/bottom corner of the screen
    // We add slight variations to coordinates for rapid fire
    const startX = width * 0.76 + (Math.random() - 0.5) * 40;
    const startY = height * 0.72 + (Math.random() - 0.5) * 40;

    const tX = customX ?? (width * 0.5 + (Math.random() - 0.5) * 140);
    const tY = customY ?? (height * 0.44 + (Math.random() - 0.5) * 140);

    activePunchesRef.current.push({
      id: `punch-${Date.now()}-${Math.random()}`,
      elapsed: 0,
      phase: 'windup',
      x: startX,
      y: startY,
      scale: 1.0,
      rotation: 0.16 + (Math.random() - 0.5) * 0.12,
      targetX: tX,
      targetY: tY,
      strength
    });
  };

  // Helper to trigger simulated TikTok live gifts with automatic punches
  const simulateGiftSend = (emoji: string, name: string, glowColor: string) => {
    if (isExplodingScreen) return;
    
    const canvas = canvasRef.current;
    if (!canvas) return;
    const width = canvas.width;
    const height = canvas.height;

    // Pick a randomized hit target on the screen
    const targetX = width * 0.3 + Math.random() * (width * 0.4);
    const targetY = height * 0.25 + Math.random() * (height * 0.38);

    // 1. Fire a glove punch towards this target!
    triggerPunch(targetX, targetY);

    // 2. Queue simulated gift emojis to float up right from the impact point
    setTimeout(() => {
      for (let i = 0; i < 7; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 4 + Math.random() * 6;
        giftsRef.current.push({
          id: `sim-gift-${Date.now()}-${Math.random()}`,
          x: targetX,
          y: targetY,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - (4 + Math.random() * 6), // upward float
          emoji: emoji,
          name: name,
          scale: 1.1 + Math.random() * 0.8,
          alpha: 1.0,
          rotation: Math.random() * Math.PI * 2,
          rotationSpeed: (Math.random() - 0.5) * 0.25,
          glowingColor: glowColor,
          life: 0,
          maxLife: 80 + Math.random() * 50
        });
      }
    }, 90); // sync with the glove's punch launch impact duration (90ms)
  };

  // Helper to trigger an extreme high-frequency rapid punch combo "FURY MODE / מכות ג'יורי"
  const triggerFuryCombo = () => {
    if (isExplodingScreen) return;
    
    let punchIndex = 0;
    const totalPunches = 15;
    
    const interval = setInterval(() => {
      const canvas = canvasRef.current;
      if (!canvas || punchIndex >= totalPunches) {
        clearInterval(interval);
        return;
      }

      const width = canvas.width;
      const height = canvas.height;
      
      const targetX = width * 0.2 + Math.random() * (width * 0.6);
      const targetY = height * 0.2 + Math.random() * (height * 0.5);

      // Trigger punch
      triggerPunch(targetX, targetY);

      // Spawn random gift on every single fury hit
      const randGift = TIKTOK_ARTWORK_GIFTS[Math.floor(Math.random() * TIKTOK_ARTWORK_GIFTS.length)];
      setTimeout(() => {
        giftsRef.current.push({
          id: `fury-gift-${Date.now()}-${Math.random()}`,
          x: targetX,
          y: targetY,
          vx: (Math.random() - 0.5) * 8,
          vy: -6 - Math.random() * 8,
          emoji: randGift.emoji,
          name: randGift.name,
          scale: 1.2 + Math.random() * 0.6,
          alpha: 1.0,
          rotation: Math.random() * Math.PI * 2,
          rotationSpeed: (Math.random() - 0.5) * 0.3,
          glowingColor: randGift.color,
          life: 0,
          maxLife: 70 + Math.random() * 40
        });
      }, 90); // sync with the glove's punch launch impact duration (90ms)

      punchIndex++;
    }, 90); // Extreme fury frequency! (90 milliseconds per strike!)
  };

  // Heavy glass screen impact physics
  const triggerGlassImpact = (x: number, y: number, strength: number = 5) => {
    // If maximum level 10 is chosen, trigger total blowout instantly!
    if (strength === 10) {
      if (settings.soundEnabled) {
        playExplosionSound();
      }
      triggerFullBlowoutExplosion(x, y);
      return;
    }

    // Accumulate destruction index!
    setGlassDamageHits(prev => {
      // Add damage points proportional to hit strength
      const damageAmt = strength <= 3 ? 1 : strength <= 6 ? 2 : 3;
      const nextDamage = prev + damageAmt;
      
      if (nextDamage >= MAX_GLASS_DAMAGE) {
        // Explode entirely! "המסך ממשיך להשבר עד שבסוף מתפוצץ"
        if (settings.soundEnabled) {
          playExplosionSound();
        }
        triggerFullBlowoutExplosion(x, y);
        return 0; // Reset cracks back to zero after explosion
      } else {
        if (settings.soundEnabled) {
          playGlassCrackSound(strength);
        }
      }
      return nextDamage;
    });

    const radiusMultiplier = strength === 1 ? 0.28 : 
                             strength === 2 ? 0.42 :
                             strength === 3 ? 0.62 :
                             strength === 4 ? 0.82 :
                             strength === 5 ? 1.05 : // Default classic level
                             strength === 6 ? 1.35 :
                             strength === 7 ? 1.70 :
                             strength === 8 ? 2.15 :
                             strength === 9 ? 2.80 : 1.05;
                             
    const crackRadius = 90 * radiusMultiplier;
    const lines = createGlassCrack(x, y, crackRadius);

    // Save permanent cracks until final blowout
    glassCracksRef.current.push({
      id: `crack-${Date.now()}-${Math.random()}`,
      x,
      y,
      lines,
      alpha: 1.0,
      strength: strength / 5.0,
      life: 0,
      maxLife: 999999999
    });

    // Spawn rich flying glass shards that falling down, scaled with strength
    const shardsCount = Math.min(60, Math.round(8 + strength * 4));
    for (let i = 0; i < shardsCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = (2 + strength * 0.7) + Math.random() * 8;
      particlesRef.current.push({
        id: `shattered-glass-${i}-${Date.now()}`,
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (1 + Math.random() * 4),
        size: 1.0 + Math.random() * (1.5 + strength * 0.5),
        color: 'rgba(230, 243, 255, 0.95)',
        alpha: 0.95,
        life: 0,
        maxLife: 45 + Math.random() * 40,
        type: 'glass-shard',
        angle: Math.random() * Math.PI * 2,
        spinSpeed: (Math.random() - 0.5) * 0.25
      });
    }

    // Spawn massive numbers of colorful TikTok streaming gifts popping on hits "הרבה מתנות הרבה מכות"
    const giftsToSpawn = Math.min(12, Math.round(1 + strength * 1.1));
    for (let i = 0; i < giftsToSpawn; i++) {
      const randomGift = TIKTOK_ARTWORK_GIFTS[Math.floor(Math.random() * TIKTOK_ARTWORK_GIFTS.length)];
      const ang = Math.random() * Math.PI * 2;
      const spd = 3 + Math.random() * 7;
      
      giftsRef.current.push({
        id: `gift-${Date.now()}-${Math.random()}`,
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (3 + Math.random() * 7), // throw fast upwards
        emoji: randomGift.emoji,
        name: randomGift.name,
        scale: 0.7 + Math.random() * 0.9,
        alpha: 1.0,
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 0.15,
        glowingColor: randomGift.color,
        life: 0,
        maxLife: 75 + Math.random() * 60
      });
    }

    // Expand bright shockwave ring
    const activeTheme = COLOR_THEMES[settings.colorTheme];
    shockwavesRef.current.push({
      id: `epic-sw-${Date.now()}`,
      x,
      y,
      radius: 10,
      maxRadius: 100 + strength * 45,
      width: 6 + strength * 2,
      color: activeTheme?.secondary || '#06b6d4',
      alpha: 0.6 + (strength * 0.04),
      speed: 6 + strength * 1.3
    });
  };

  // Final critical screen explosion sequence!
  const triggerFullBlowoutExplosion = (targetX: number, targetY: number) => {
    setIsExplodingScreen(true);
    if (settings.soundEnabled) {
      playExplosionSound();
      // Secondary echo sound
      setTimeout(() => playExplosionSound(), 150);
    }

    // 1. Blast hundreds of glasses
    const blowoutCount = 140;
    for (let i = 0; i < blowoutCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 7 + Math.random() * 18;
      particlesRef.current.push({
        id: `blowout-shard-${i}-${Date.now()}`,
        x: targetX + (Math.random() - 0.5) * 80,
        y: targetY + (Math.random() - 0.5) * 80,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (1 + Math.random() * 8),
        size: 2.5 + Math.random() * 7,
        color: 'rgba(235, 245, 255, 0.95)',
        alpha: 1.0,
        life: 0,
        maxLife: 60 + Math.random() * 60,
        type: 'glass-shard',
        angle: Math.random() * Math.PI * 2,
        spinSpeed: (Math.random() - 0.5) * 0.35
      });
    }

    // 2. Blast 35+ TikTok luxury gift items floating simultaneously
    for (let i = 0; i < 40; i++) {
      const randomGift = TIKTOK_ARTWORK_GIFTS[Math.floor(Math.random() * TIKTOK_ARTWORK_GIFTS.length)];
      const ang = Math.random() * Math.PI * 2;
      const spd = 4 + Math.random() * 12;

      giftsRef.current.push({
        id: `blast-gift-${i}-${Date.now()}`,
        x: targetX,
        y: targetY,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (4 + Math.random() * 9),
        emoji: randomGift.emoji,
        name: randomGift.name,
        scale: 1.0 + Math.random() * 1.5,
        alpha: 1.0,
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 0.2,
        glowingColor: randomGift.color,
        life: 0,
        maxLife: 90 + Math.random() * 50
      });
    }

    // 3. Clear all standard cracks since glass flew off "עד שעפה הזכוכית"
    glassCracksRef.current = [];

    // 4. Return screen to clean state in short period
    setTimeout(() => {
      setIsExplodingScreen(false);
    }, 1200);
  };

  const handleClearFractures = () => {
    glassCracksRef.current = [];
    particlesRef.current = [];
    shockwavesRef.current = [];
    giftsRef.current = [];
    setGlassDamageHits(0);
    setIsExplodingScreen(false);
  };

  const handleTogglePlay = () => {
    const prev = isPlayingRef.current;
    isPlayingRef.current = !prev;
    setIsPlaying(!prev);
    if (!prev && settings.soundEnabled) {
      resumeAudio();
    }
    lastTimeRef.current = null;
  };

  const handleReset = () => {
    handleClearFractures();
    timelineTimeRef.current = 0;
    activePunchesRef.current = [];
    if (settings.soundEnabled) {
      resumeAudio();
      playChargeSound();
    }
  };

  // Direct Screen click triggers a heavy punch or user tap heart sparkles
  const handleCanvasContainerClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    // Trigger instant single punch targeting the exact click layout coordinates!
    triggerPunch(clickX, clickY);

    // Spawn lovely double tap neon stream hearts on click
    const colors = ['#f43f5e', '#ec4899', '#df18e8', '#3b82f6', '#10b981'];
    const heartColor = colors[Math.floor(Math.random() * colors.length)];

    for (let i = 0; i < 6; i++) {
      particlesRef.current.push({
        id: `stream-heart-${i}-${Date.now()}`,
        x: clickX,
        y: clickY,
        vx: (Math.random() - 0.5) * 5,
        vy: -2 - Math.random() * 6,
        size: 3 + Math.random() * 5,
        color: heartColor,
        alpha: 1.0,
        life: 0,
        maxLife: 35 + Math.random() * 30,
        type: 'spark'
      });
    }
  };

  // Calculate cumulative glass breakage level.
  const glassBrokenPercent = Math.min(100, Math.round((glassDamageHits / MAX_GLASS_DAMAGE) * 100));
  // Streamer is proportionally less visible as cracks multiply: "ואותי רואים פחות"
  // Fades down to 4% opacity when max glass breakdown occurs!
  const currentStreamerOpacity = Math.max(0.04, 1.0 - (glassDamageHits / MAX_GLASS_DAMAGE) * 0.96);

  // Core Animation Tick Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const animate = (timestamp: number) => {
      if (!lastTimeRef.current) lastTimeRef.current = timestamp;
      let dt = timestamp - lastTimeRef.current;
      if (dt > 100) dt = 16.67;
      lastTimeRef.current = timestamp;

      const width = canvas.width;
      const height = canvas.height;

      // 1. CLEAR FRAME
      ctx.clearRect(0, 0, width, height);

      // Simple periodic values for streamer idle caricatures
      if (isPlayingRef.current) {
        avatarTiltRef.current = Math.sin(timestamp * 0.0016) * 0.08;
        avatarBobRef.current = Math.cos(timestamp * 0.0022) * 5;
        timelineTimeRef.current = (timelineTimeRef.current + dt) % 6000;
        gridOffsetRef.current = (gridOffsetRef.current + 1.6) % 1000;
      }

      // Auto sequence triggers punches
      if (autoStriking && isPlayingRef.current && timestamp - lastAutoPunchRef.current > 700 + Math.random() * 1100) {
        lastAutoPunchRef.current = timestamp;
        triggerPunch();
      }

      // 2. RENDER CAM FEED OR OPTIMIZED SIMULATED BACKSTORY AVATAR
      if (settings.useWebcam && cameraSessionActive && videoRef.current) {
        ctx.save();
        ctx.globalAlpha = currentStreamerOpacity; // "ואותי רואים פחות"

        const vWidth = videoRef.current.videoWidth || 640;
        const vHeight = videoRef.current.videoHeight || 480;
        const scale = Math.max(width / vWidth, height / vHeight);
        const dx = (width - vWidth * scale) / 2;
        const dy = (height - vHeight * scale) / 2;

        ctx.drawImage(videoRef.current, dx, dy, vWidth * scale, vHeight * scale);
        ctx.restore();

        // Overlay hazy frost fog depending on destruction levels
        if (glassDamageHits > 2) {
          ctx.save();
          ctx.fillStyle = `rgba(240, 246, 255, ${(glassDamageHits / MAX_GLASS_DAMAGE) * 0.5})`;
          ctx.fillRect(0, 0, width, height);
          ctx.restore();
        }
      } else {
        // Solid premium slate-black gradient (feels like heavy, high-end tempered glass)
        ctx.save();
        const grad = ctx.createLinearGradient(0, 0, width, height);
        grad.addColorStop(0, '#020204');
        grad.addColorStop(0.5, '#07070b');
        grad.addColorStop(1, '#0e0e14');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);

        // Sweeping glass diagonal glare gloss (extremely realistic and clean)
        ctx.save();
        ctx.globalAlpha = 0.08;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 140;
        ctx.beginPath();
        const sweep = (timestamp * 0.02) % (width * 2.5) - (width * 0.6);
        ctx.moveTo(sweep, -50);
        ctx.lineTo(sweep - width * 0.4, height + 50);
        ctx.stroke();

        ctx.lineWidth = 40;
        ctx.beginPath();
        ctx.moveTo(sweep + 180, -50);
        ctx.lineTo(sweep + 180 - width * 0.4, height + 50);
        ctx.stroke();
        ctx.restore();

        // Elegant static faint background microgrid (subtle dark structure)
        ctx.save();
        ctx.globalAlpha = 0.06;
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 0.5;
        const gridSize = 45;
        for (let x = 0; x < width; x += gridSize) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, height);
          ctx.stroke();
        }
        for (let y = 0; y < height; y += gridSize) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
          ctx.stroke();
        }
        ctx.restore();

        // Draw frosty screen impact overlay dust
        if (glassDamageHits > 0) {
          ctx.save();
          ctx.fillStyle = `rgba(242, 248, 255, ${(glassDamageHits / MAX_GLASS_DAMAGE) * 0.65})`;
          ctx.fillRect(0, 0, width, height);
          ctx.restore();
        }
      }

      // Draw streaming backdrop speedlines (only elegant and ultra-subtle trails on impact, no cartoon stripes)
      if (activePunchesRef.current.length > 0) {
        drawSpeedlines(ctx, width, height, Math.min(settings.speedlinesDensity, 10), 'punching', settings.particleIntensity * 0.25);
      }

      // 3. PHYSICAL TICK FOR FLYING GIFTS Particles "הרבה מתנות הרבה מכות"
      giftsRef.current = giftsRef.current.filter((g) => {
        if (isPlayingRef.current) {
          g.life += 1;
          g.x += g.vx;
          g.y += g.vy;
          g.vy += 0.2; // slight gravity pull or rise
          g.rotation += g.rotationSpeed;
        }

        if (g.life >= g.maxLife) return false;

        const ratio = g.life / g.maxLife;
        const currentAlpha = g.alpha * (1 - ratio);

        ctx.save();
        ctx.translate(g.x, g.y);
        ctx.rotate(g.rotation);
        ctx.scale(g.scale, g.scale);
        ctx.globalAlpha = currentAlpha;

        // Shadow glow on gift elements
        ctx.shadowBlur = 15;
        ctx.shadowColor = g.glowingColor;

        // Draw glowing background label
        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.beginPath();
        ctx.arc(0, 0, 16, 0, Math.PI * 2);
        ctx.fill();

        // Draw visual floating TikTok Emoji asset
        ctx.font = '24px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(g.emoji, 0, 0);

        ctx.restore();
        return true;
      });

      // Update and Draw floating glass shards and interactive tap hearts
      particlesRef.current = particlesRef.current.filter((p) => {
        if (isPlayingRef.current) {
          p.life += 1;
          p.x += p.vx;
          p.y += p.vy;
          
          if (p.type === 'glass-shard') {
            p.vy += 0.35; // direct fast gravity fall
            if (p.angle !== undefined && p.spinSpeed !== undefined) {
              p.angle += p.spinSpeed;
            }
          } else {
            p.vx *= 0.99;
            p.vy *= 0.97;
          }
        }
        
        if (p.life >= p.maxLife) return false;

        ctx.save();
        ctx.globalAlpha = p.alpha * (1.0 - p.life / p.maxLife);

        if (p.type === 'glass-shard') {
          ctx.translate(p.x, p.y);
          if (p.angle !== undefined) ctx.rotate(p.angle);
          ctx.fillStyle = p.color;
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
          ctx.lineWidth = 1;
          
          ctx.beginPath();
          ctx.moveTo(0, -p.size);
          ctx.lineTo(p.size, p.size);
          ctx.lineTo(-p.size, p.size);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else {
          // Glow hearts or sparkles
          ctx.fillStyle = p.color;
          ctx.shadowBlur = 12;
          ctx.shadowColor = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
        return true;
      });

      // Shockwave physical expansions
      shockwavesRef.current = shockwavesRef.current.filter((sw) => {
        if (isPlayingRef.current) {
          sw.radius += sw.speed;
        }
        if (sw.radius >= sw.maxRadius) return false;

        const ratio = sw.radius / sw.maxRadius;
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.globalAlpha = sw.alpha * (1.0 - ratio);
        ctx.strokeStyle = sw.color;
        ctx.lineWidth = sw.width * (1.0 - ratio * 0.75);
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        return true;
      });

      // Single active punch vector calculation (supports rapid parallel hands!)
      activePunchesRef.current = activePunchesRef.current.filter((p) => {
        p.elapsed += isPlayingRef.current ? dt : 0;
        const duration = 260; // Hyper-fast 260ms total stroke duration for instant response!

        if (p.elapsed < 35) {
          // Windup stance (snappy pull-back inside 35ms)
          p.phase = 'windup';
          const r = p.elapsed / 35;
          p.scale = 1.0 - 0.15 * r;
          p.x = width * 0.76 + 25 * r;
          p.y = height * 0.72 + 10 * r;
          p.rotation = 0.16 + 0.1 * r;
        } else if (p.elapsed < 90) {
          // Snap explosive launch towards custom target position (lightning speed 55ms travel time!)
          p.phase = 'punching';
          const r = (p.elapsed - 35) / 55;
          const ease = Math.pow(r, 3); // Sharp cubic speed curve

          const parentX = width * 0.76 + 15;
          const parentY = height * 0.72 + 5;

          p.x = parentX + (p.targetX - parentX) * ease;
          p.y = parentY + (p.targetY - parentY) * ease;
          p.scale = 0.85 + 5.75 * ease; // Massive high-fidelity 3D visual scale impact!
          p.rotation = 0.26 - 0.65 * ease;

          // Trail sparks
          if (Math.random() < 0.65 * settings.particleIntensity) {
            particlesRef.current.push({
              id: `glove-trail-${Date.now()}-${Math.random()}`,
              x: p.x + (Math.random() - 0.5) * 45,
              y: p.y + (Math.random() - 0.5) * 45,
              vx: (Math.random() - 0.5) * 6,
              vy: (Math.random() - 0.5) * 6,
              size: 2 + Math.random() * 4.5,
              color: '#06b6d4',
              alpha: 0.9,
              life: 0,
              maxLife: 12 + Math.random() * 10,
              type: 'energy'
            });
          }
        } else if (p.elapsed < 135) {
          // Glass smash collision instant (impact hold of 45ms)
          if (p.phase !== 'impact') {
            p.phase = 'impact';
            // Trigger permanent glass cracking, shards drop, and flying gift drops!
            triggerGlassImpact(p.targetX, p.targetY, p.strength);
          }
          p.x = p.targetX;
          p.y = p.targetY;
          p.scale = 6.6 + Math.sin(p.elapsed * 0.15) * 0.12;
          p.rotation = -0.39;
        } else {
          // Recovery retreat frame (smooth fast return over 125ms)
          p.phase = 'cooldown';
          const r = (p.elapsed - 135) / 125;
          const ease = Math.sin(r * Math.PI / 2);

          const startX = p.targetX;
          const startY = p.targetY;

          const targetX = width * 0.76;
          const targetY = height * 0.72;

          p.x = startX + (targetX - startX) * ease;
          p.y = startY + (targetY - startY) * ease;
          p.scale = 6.6 - 5.6 * ease;
          p.rotation = -0.39 + 0.55 * ease;
        }

        // Draw this active glove punch
        drawGloveInstance(p.x, p.y, p.scale, p.rotation);

        return p.elapsed < duration;
      });

      // 4. DRAW THE SINGLE GLOVE STANDBY STANCE AREA (always stays on screen and acts as the launcher base)
      if (!isExplodingScreen) {
        const driftX = Math.cos(timestamp * 0.0022) * 10;
        const driftY = Math.sin(timestamp * 0.0026) * 14;

        // Positioned beautifully in bottom right quadrant
        const gx = width * 0.76 + driftX;
        const gy = height * 0.72 + driftY;
        const gScale = 1.0;
        const gRotation = 0.16;

        // Visual standby shadow oval base
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.strokeStyle = 'rgba(6, 182, 212, 0.16)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(gx, gy + 80, 42, 10, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        drawGloveInstance(gx, gy, gScale, gRotation);
      }

      // Helper function to draw the custom cyber boxing glove
      function drawGloveInstance(x: number, y: number, scale: number, rotation: number) {
        const rawImg = gloveTransparentCanvasRef.current;
        const handOpacity = settings.gloveOpacity; // holographic translucent hand

        if (rawImg) {
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(rotation);
          ctx.scale(scale, scale);
          ctx.globalAlpha = handOpacity;

          // Glowing border shadows
          ctx.shadowBlur = 35;
          ctx.shadowColor = 'rgba(6, 182, 212, 0.9)';

          const renderW = 190;
          const renderH = 190;
          ctx.drawImage(rawImg, -renderW / 2, -renderH / 2, renderW, renderH);

          // Glowing cyan layout border
          ctx.globalCompositeOperation = 'screen';
          ctx.strokeStyle = 'rgba(6, 182, 212, 0.85)';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(0, 0, 60, 0, Math.PI * 2);
          ctx.stroke();

          ctx.restore();
        } else {
          // High fidelity Vector Fallback design
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(rotation);
          ctx.scale(scale, scale);
          ctx.globalAlpha = handOpacity;

          ctx.fillStyle = 'rgba(6, 182, 212, 0.55)';
          ctx.strokeStyle = '#00ffff';
          ctx.lineWidth = 4;
          ctx.shadowBlur = 24;
          ctx.shadowColor = '#00ffff';

          ctx.beginPath();
          ctx.arc(0, 0, 52, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }

      // 5. DRAW ACCUMULATED CRACKS DIRECTLY OVER THE SCREEN "שמסתכלים רואים שקוף שמסל נשבר"
      glassCracksRef.current.forEach((crack) => {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.lineWidth = 1.6;
        ctx.shadowBlur = 5;
        ctx.shadowColor = 'rgba(255, 255, 255, 0.6)';

        ctx.beginPath();
        crack.lines.forEach((line) => {
          ctx.moveTo(line.sx, line.sy);
          ctx.lineTo(line.ex, line.ey);
        });
        ctx.stroke();

        // Brightest impact origin core
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(crack.x, crack.y, 4.5, 0, Math.PI * 2);
        ctx.stroke();

        ctx.restore();
      });

      // Render full flash frame blowout during critical explosion sequence
      if (isExplodingScreen) {
        ctx.save();
        ctx.fillStyle = `rgba(255, 255, 255, ${Math.max(0, 0.9 - (timestamp % 200) / 200)})`;
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
      }

      requestRef.current = requestAnimationFrame(animate);
    };

    requestRef.current = requestAnimationFrame(animate);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [settings, gloveLoaded, autoStriking, glassDamageHits, isExplodingScreen, cameraSessionActive, currentStreamerOpacity]);

  return (
    <div className="relative w-full flex flex-col items-center">
      
      {/* Invisible HTML5 Video track */}
      <video
        ref={videoRef}
        className="hidden"
        playsInline
        muted
      />

      {/* Main Glass breaking stream container */}
      <div 
        className={`relative bg-black border border-white/10 shadow-3xl flex flex-col overflow-hidden transition-all duration-300 ${settings.tiktokAspect ? 'w-full max-w-[370px] h-[660px] rounded-3xl mx-auto ring-8 ring-zinc-900 shadow-zinc-950/80' : 'w-full h-[620px] rounded-2xl'}`}
      >
        
        {/* TikTok Live stream aesthetic Header overlay details */}
        {settings.tiktokAspect && (
          <div className="absolute top-3 left-3 right-3 z-40 flex justify-between items-center pointer-events-none select-none">
            {/* Stream avatar tags */}
            <div className="flex items-center gap-2 bg-black/60 p-1.5 rounded-full backdrop-blur-md border border-white/5">
              <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-pink-500 via-orange-500 to-yellow-400 p-0.5 flex items-center justify-center">
                <div className="w-full h-full rounded-full bg-zinc-900 flex items-center justify-center text-[8.5px] font-black text-rose-400">LIVE</div>
              </div>
              <div className="flex flex-col text-left pr-1">
                <span className="text-[10px] font-black text-white leading-none">SuperGlove_Live</span>
                <span className="text-[8px] font-bold text-cyan-400">Glass Smash Screen</span>
              </div>
            </div>

            {/* Viewers tag */}
            <div className="flex items-center gap-1.5 bg-black/70 px-2.5 py-1 rounded-full backdrop-blur-md border border-white/10 text-[9px] font-bold text-white">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
              <span>9.4K viewers</span>
            </div>
          </div>
        )}

        {/* Clean, interactive Glass Break Damage ratio alert (Drawn as miniature transparent badge) */}
        <div className={`absolute z-40 left-4 right-4 pointer-events-auto flex items-center justify-between p-2 bg-zinc-950/80 backdrop-blur-md rounded-xl border border-white/10 text-[10px] select-none transition-all duration-300 ${settings.tiktokAspect ? 'top-14' : 'top-4'}`}>
          <div className="flex items-center gap-2">
            <ShieldAlert className={`w-3.5 h-3.5 ${glassDamageHits > 8 ? 'text-red-500 animate-bounce' : 'text-cyan-400'}`} />
            <span className="font-mono text-[9px] font-black text-gray-300 uppercase">
              Glass Damage Level: <span className={glassDamageHits > 8 ? 'text-red-500 text-xs' : 'text-cyan-400'}>{glassDamageHits}/{MAX_GLASS_DAMAGE} ({glassBrokenPercent}%)</span>
            </span>
          </div>
          <div className="flex items-center gap-1.5 font-mono text-[8.5px] text-gray-400 uppercase">
            {isExplodingScreen ? (
              <span className="text-red-500 font-extrabold animate-pulse">Exploding! 💥</span>
            ) : (
              <span>Tap screen to break!</span>
            )}
          </div>
        </div>

        {/* Fully transparent interactive canvas body */}
        <div 
          ref={containerRef}
          onClick={handleCanvasContainerClick}
          className="relative flex-1 w-full bg-[#050505] cursor-crosshair overflow-hidden"
        >
          <canvas 
            ref={canvasRef} 
            className="absolute inset-0 block w-full h-full"
          />

          {/* Floating TikTok Live Stream interaction hints */}
          <div className="absolute bottom-2 left-3 right-3 flex justify-between items-center z-10 pointer-events-none select-none opacity-50">
            <span className="text-[7px] font-black font-mono text-center text-gray-400 uppercase w-full tracking-wider">
              double-tap / Click Anywhere To Punch and Spawn floating TikTok Gifts 🌹🪙💎
            </span>
          </div>

          {/* Floated quick controls button tray in stream window */}
          <div className="absolute bottom-12 right-2.5 z-40 flex flex-col gap-2 pointer-events-auto">
            
            {/* Real Webcam Stream Toggle */}
            <button
              onClick={() => onChangeSettings({ ...settings, useWebcam: !settings.useWebcam })}
              className={`p-2 rounded-full border shadow-xl flex items-center justify-center transition-all duration-150 cursor-pointer ${settings.useWebcam ? 'bg-cyan-500 border-cyan-400 text-white animate-pulse' : 'bg-zinc-950/80 border-white/15 text-white/70 hover:text-white'}`}
              title="Toggle Live Webcam View behind cracks"
            >
              <Camera className="w-3.5 h-3.5" />
            </button>

            {/* Vertical Aspect toggle */}
            <button
              onClick={() => onChangeSettings({ ...settings, tiktokAspect: !settings.tiktokAspect })}
              className={`p-2 rounded-full border shadow-xl flex items-center justify-center transition-all duration-150 cursor-pointer ${settings.tiktokAspect ? 'bg-pink-600 border-pink-400 text-white shadow-[0_0_10px_rgba(219,39,119,0.3)]' : 'bg-zinc-950/80 border-white/15 text-white/70 hover:text-white'}`}
              title="Toggle Portrait / Landscape Aspect format"
            >
              <Smartphone className="w-3.5 h-3.5" />
            </button>

            {/* Simulated Live Audio Switch */}
            <button
              onClick={() => onChangeSettings({ ...settings, soundEnabled: !settings.soundEnabled })}
              className={`p-2 rounded-full border shadow-xl flex items-center justify-center transition-all duration-150 cursor-pointer ${settings.soundEnabled ? 'bg-amber-500 border-amber-400 text-zinc-950' : 'bg-zinc-950/80 border-white/15 text-white/50'}`}
              title="Toggle sound effects output"
            >
              {settings.soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            </button>

          </div>

          {/* Camera Permission request loader alerts */}
          {settings.useWebcam && !cameraSessionActive && !cameraPermissionError && (
            <div className="absolute inset-x-4 top-[108px] z-40 p-2.5 bg-zinc-950/90 border border-cyan-500/20 rounded-xl text-center flex flex-col items-center gap-1.5 text-[9px] pointer-events-none select-none">
              <div className="w-2 h-2 bg-cyan-400 rounded-full animate-ping mb-0.5" />
              <span className="font-bold text-cyan-400">Requesting Real Camera Feed access...</span>
              <span className="text-gray-400">Please grant authorization popup in browser rail.</span>
            </div>
          )}

        </div>

        {/* Custom speed controllers panel */}
        <div className={`w-full bg-[#0a0a0c] border-t border-white/15 p-3.5 flex flex-col gap-3 z-30 relative overflow-hidden transition-all duration-300 ${settings.immersiveHud ? 'max-h-0 py-0 border-0 opacity-0 pointer-events-none' : 'max-h-[460px] opacity-100'}`}>
          
          {/* Row 1: The 10 Strength levels selection deck */}
          <div className="flex flex-col gap-2 pb-2.5 border-b border-white/5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] sm:text-[11px] font-black tracking-wider text-cyan-400 uppercase text-right">
                🥊 עוצמת מכה (1 חלש ביותר עד 10 פיצוץ טוטאלי):
              </span>
              <span className="font-mono text-[9px] text-gray-400">
                פעיל: <span className="text-cyan-400 font-bold">{selectedStrength}</span>
              </span>
            </div>
            
            <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-5 gap-1.5 justify-center">
              {STRENGTH_LEVELS.map((s) => (
                <button
                  key={s.level}
                  onClick={() => {
                    setSelectedStrength(s.level);
                    triggerPunch(undefined, undefined, s.level);
                  }}
                  className={`px-1.5 py-1.5 flex flex-col items-center justify-center rounded-lg border text-[9.5px] font-black cursor-pointer transition-all active:scale-95 duration-100 ${s.color} ${selectedStrength === s.level ? 'bg-cyan-500/20 border-cyan-400 text-white shadow-[0_0_8px_rgba(6,182,212,0.35)] ring-1 ring-cyan-500/50' : 'bg-zinc-950/40 border-white/5 hover:border-white/15'}`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 relative z-10">
            
            {/* Action buttons */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                onClick={() => triggerPunch()}
                className="px-3.5 py-1.5 bg-gradient-to-r from-cyan-600 to-cyan-500 hover:from-cyan-500 hover:to-cyan-400 border border-cyan-400/25 rounded-lg font-black text-[9.5px] tracking-wider uppercase text-white shadow-md active:scale-95 duration-100 cursor-pointer"
                title="שחרר אגרוף יחיד בעוצמה שנבחרה"
              >
                🥊 שחרר מכה בודדת
              </button>

              <button
                onClick={handleClearFractures}
                className="px-2.5 py-1.5 bg-zinc-900 hover:bg-zinc-800 border border-white/10 rounded-lg text-[9.5px] font-bold text-gray-300 hover:text-white uppercase cursor-pointer transition-all duration-100"
              >
                🧹 אפס שברים ועמידות
              </button>
            </div>

            {/* Clock timeline configurations */}
            <div className="flex items-center gap-1.5 text-[8.5px]">
              <button
                onClick={handleTogglePlay}
                className="p-1 px-2 border border-zinc-800 bg-zinc-950/80 hover:bg-zinc-900 text-gray-300 rounded-lg flex items-center gap-1 cursor-pointer transition-all"
                title="Pause simulation timeline"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5 text-cyan-400 fill-current" /> : <Play className="w-3.5 h-3.5 text-orange-400 fill-current ml-0.5" />}
                <span>{isPlaying ? 'תנועה פעילה' : 'הקפאה'}</span>
              </button>

              <button
                onClick={handleReset}
                className="p-1 px-2 border border-orange-500/20 bg-orange-950/10 hover:bg-orange-950/20 text-orange-400 rounded-lg flex items-center gap-1 cursor-pointer transition-all"
                title="Reset simulation completely"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>איפוס מלא</span>
              </button>
            </div>

            {/* Custom glove opacity tracker */}
            <div className="flex items-center gap-2 bg-zinc-900/50 p-1.5 border border-white/5 rounded-lg text-[9px]">
              <span className="font-bold text-gray-400 uppercase">שקיפות כפפה:</span>
              <input
                type="range"
                min="0.10"
                max="1.0"
                step="0.05"
                value={settings.gloveOpacity}
                onChange={(e) => onChangeSettings({ ...settings, gloveOpacity: parseFloat(e.target.value) })}
                className="w-16 accent-cyan-400 h-1 bg-white/10 rounded cursor-pointer outline-none"
              />
              <span className="font-mono text-cyan-400 font-extrabold">{Math.round(settings.gloveOpacity * 100)}%</span>
            </div>

          </div>
        </div>

      </div>

    </div>
  );
}
