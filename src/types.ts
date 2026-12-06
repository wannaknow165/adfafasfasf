export type AnimationState = 'charging' | 'windup' | 'punching' | 'impact' | 'cooldown';

export interface Particle {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  type: 'spark' | 'energy' | 'star' | 'dust' | 'lightning-shard' | 'glass-shard';
  trail?: { x: number; y: number }[];
  angle?: number;
  spinSpeed?: number;
}

export interface Shockwave {
  id: string;
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  width: number;
  color: string;
  alpha: number;
  speed: number;
}

export interface LightningBolt {
  id: string;
  segments: { sx: number; sy: number; ex: number; ey: number }[];
  alpha: number;
  width: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface GlassCrack {
  id: string;
  x: number;
  y: number;
  lines: { sx: number; sy: number; ex: number; ey: number }[];
  alpha: number;
  strength: number; // 0 to 1
  life: number;     // for temporary fades or persistence
  maxLife: number;
}

export interface CanvasDimensions {
  width: number;
  height: number;
}

export interface ControlSettings {
  duration: number; // 5 to 7 seconds
  colorTheme: 'classic-fire' | 'plasma-neon' | 'cyberpunk-pink' | 'nuclear-green';
  speedlinesDensity: number;
  particleIntensity: number;
  screenShake: boolean;
  soundEnabled: boolean;
  // TikTok & Streaming Extras
  battleMode: boolean; // Left vs Right Red vs Blue
  backdropTheme: 'dark' | 'green-screen' | 'blue-green-screen' | 'fully-transparent';
  immersiveHud: boolean; // true to auto-hide controls/panels
  // TikTok Camera & Translucency
  useWebcam: boolean;
  gloveOpacity: number; // 0.1 to 1.0 (controlling hand translucency)
  tiktokAspect: boolean; // Vertical layout toggle
}

