import { Particle, Shockwave, LightningBolt } from '../types';

// Recursively split a segment to generate realistic fractal lightning
export function generateLightningSegments(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  displace: number,
  minSize: number = 8
): { sx: number; sy: number; ex: number; ey: number }[] {
  const segments: { sx: number; sy: number; ex: number; ey: number }[] = [];
  
  function divide(x1: number, y1: number, x2: number, y2: number, disp: number) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    if (distance < minSize) {
      segments.push({ sx: x1, sy: y1, ex: x2, ey: y2 });
    } else {
      // Find midpoint and displace it perpendicular to the segment
      const midX = (x1 + x2) / 2;
      const midY = (y1 + y2) / 2;
      
      // Perpendicular vector
      let perpX = -dy / distance;
      let perpY = dx / distance;
      
      // Add random displacement
      const offset = (Math.random() - 0.5) * disp;
      const nx = midX + perpX * offset;
      const ny = midY + perpY * offset;
      
      // Subdivide recursively
      divide(x1, y1, nx, ny, disp / 2);
      divide(nx, ny, x2, y2, disp / 2);
    }
  }
  
  divide(x1, y1, x2, y2, displace);
  return segments;
}

// Color palettes for over-the-top arcade styles
export interface ColorPalette {
  primary: string;       // main glowing energy color
  secondary: string;     // vibrant accent sparks/lightning
  lightningCore: string; // core color (usually bright white)
  backgroundGrid: string;// retro grid floor and particles
  ambientGlow: string;   // alpha backing
  particleColors: string[];
}

export const COLOR_THEMES: Record<string, ColorPalette> = {
  'classic-fire': {
    primary: '#ff3d00', // deep orange-red
    secondary: '#ffea00', // bright electric gold
    lightningCore: '#ffffff',
    backgroundGrid: '#ff572225',
    ambientGlow: 'rgba(255, 61, 0, 0.08)',
    particleColors: ['#ff1744', '#ff3d00', '#ff9100', '#ffea00', '#ffffff'],
  },
  'plasma-neon': {
    primary: '#00e5ff', // electrical cyan
    secondary: '#d500f9', // vibrant purple plasma
    lightningCore: '#ffffff',
    backgroundGrid: '#00e5ff20',
    ambientGlow: 'rgba(0, 229, 255, 0.08)',
    particleColors: ['#00e5ff', '#00b0ff', '#d500f9', '#f50057', '#ffffff'],
  },
  'cyberpunk-pink': {
    primary: '#ff007f', // hot neon pink
    secondary: '#7000ff', // laser purple/blue
    lightningCore: '#ffffff',
    backgroundGrid: '#ff007f18',
    ambientGlow: 'rgba(255, 0, 127, 0.08)',
    particleColors: ['#ff007f', '#ff4081', '#7000ff', '#00e5ff', '#ffffff'],
  },
  'nuclear-green': {
    primary: '#10b981', // green radioactive
    secondary: '#a3e635', // neon lime
    lightningCore: '#ffffff',
    backgroundGrid: '#10b98115',
    ambientGlow: 'rgba(16, 185, 129, 0.08)',
    particleColors: ['#10b981', '#34d399', '#a3e635', '#f59e0b', '#ffffff'],
  }
};

/**
 * Creates a transparent copy of the boxing glove image by chroma-keying out the black.
 * Operates once when the image loads, creating an offscreen Canvas/Image source.
 */
export function processGloveImage(
  img: HTMLImageElement,
  onComplete: (transparentCanvas: HTMLCanvasElement) => void
) {
  const tempCanvas = document.createElement('canvas');
  tempCanvas.width = img.width;
  tempCanvas.height = img.height;
  const ctx = tempCanvas.getContext('2d');
  
  if (!ctx) return;
  
  ctx.drawImage(img, 0, 0);
  try {
    const imgData = ctx.getImageData(0, 0, img.width, img.height);
    const data = imgData.data;
    
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      
      // Calculate pixel brightness
      const brightness = (r + g + b) / 3;
      
      // Calculate distance to pure black
      // Since it's a high quality render, the pure black is (0,0,0) down to ~40
      if (brightness < 30) {
        data[i + 3] = 0; // fully transparent
      } else if (brightness < 60) {
        // Soft alpha-feathering for smooth non-jagged borders
        const alphaFraction = (brightness - 30) / 30;
        data[i + 3] = Math.floor(alphaFraction * 255);
      }
    }
    
    ctx.putImageData(imgData, 0, 0);
    onComplete(tempCanvas);
  } catch (e) {
    console.error('Failed to chroma-key image - likely cross origin. Falling back as-is.', e);
    // Draw unmodified if security issues arise (though standard local assets are fine)
    onComplete(tempCanvas);
  }
}

// Helper to draw a glowing perspective grid on the canvas background
export function drawPerspectiveGrid(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  gridOffset: number,
  theme: ColorPalette,
  shakeX: number = 0,
  shakeY: number = 0
) {
  ctx.save();
  ctx.translate(shakeX, shakeY);
  
  // Back grid wall / horizon line
  const horizon = height * 0.45;
  
  // Radial ambient gradient backplate centering on fighting action
  const radialGlow = ctx.createRadialGradient(
    width / 2, height / 2, 50,
    width / 2, height / 2, width * 0.8
  );
  radialGlow.addColorStop(0, 'rgba(10, 8, 20, 0.4)');
  radialGlow.addColorStop(1, 'rgba(2, 1, 8, 0.95)');
  ctx.fillStyle = radialGlow;
  ctx.fillRect(0, 0, width, height);
  
  // Soft ambient glow spot behind glove
  const spotGlow = ctx.createRadialGradient(
    width * 0.45, height * 0.5, 20,
    width * 0.45, height * 0.5, 300
  );
  spotGlow.addColorStop(0, theme.primary + '35');
  spotGlow.addColorStop(0.5, theme.secondary + '12');
  spotGlow.addColorStop(1, 'transparent');
  ctx.fillStyle = spotGlow;
  ctx.fillRect(0, 0, width, height);

  // Setup grid lines stroke
  ctx.strokeStyle = theme.backgroundGrid;
  ctx.lineWidth = 1.5;
  
  // Drawn vanishing point perspective grid below horizon
  const floorStart = horizon;
  const numVLines = 18;
  const numHLines = 12;
  
  // Draw depth horizontal lines scaling dynamically in density towards the horizon
  for (let i = 0; i < numHLines; i++) {
    // exponential spacing to mimic visual perspective
    const yRatio = Math.pow(i / (numHLines - 1), 2);
    const y = floorStart + yRatio * (height - floorStart) + (gridOffset % 30) * yRatio;
    
    if (y > height) continue;
    
    // Line fades as it goes deeper towards horizon
    ctx.globalAlpha = Math.min(1, yRatio + 0.1) * 0.6;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
  
  // Draw vanishing converging vertical lines
  ctx.globalAlpha = 0.5;
  const vpX = width / 2; // Vanishing point X
  const vpY = horizon - 50; // Vanishing point Y slightly above physical floor
  
  for (let i = -numVLines / 2; i <= numVLines / 2; i++) {
    const angleOffset = i * (width / (numVLines * 1.5));
    const startX = vpX + angleOffset * 4.5;
    
    ctx.beginPath();
    ctx.moveTo(vpX + angleOffset * 0.05, vpY);
    ctx.lineTo(startX, height);
    ctx.stroke();
  }
  
  ctx.restore();
}

// Generate speed lines for manga explosion effect focused on central point
export function drawSpeedlines(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  density: number,
  state: string,
  intensityMultiplier: number = 1
) {
  // Completely disabled to prune any aggressive cartoon stripes, lines, or speed frames.
  return;
}

/**
 * Creates organic jagged 3D spiderweb screen fractures radiating from impact point.
 */
export function createGlassCrack(
  cx: number,
  cy: number,
  baseRadius: number
): { sx: number; sy: number; ex: number; ey: number }[] {
  const lineSegments: { sx: number; sy: number; ex: number; ey: number }[] = [];
  
  const spokesCount = 8 + Math.floor(Math.random() * 8); // main cracks
  const ringCount = 3 + Math.floor(Math.random() * 3);  // concentric rings
  
  // 1. Generate radiating main fracture spokes
  const spokePoints: { x: number; y: number }[][] = [];
  
  for (let i = 0; i < spokesCount; i++) {
    const angle = (i / spokesCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
    const segmentsInSpoke = 3 + Math.floor(Math.random() * 3);
    const points: { x: number; y: number }[] = [{ x: cx, y: cy }];
    
    let currentX = cx;
    let currentY = cy;
    let currentDistance = 0;
    const totalLength = baseRadius * (0.6 + Math.random() * 0.8);
    
    for (let j = 1; j <= segmentsInSpoke; j++) {
      const stepDist = (totalLength / segmentsInSpoke) * (0.8 + Math.random() * 0.4);
      currentDistance += stepDist;
      
      // Jitter Perp Offset to get jagged crack look
      const jitterAngle = angle + (Math.random() - 0.5) * 0.25;
      const nx = cx + Math.cos(jitterAngle) * currentDistance;
      const ny = cy + Math.sin(jitterAngle) * currentDistance;
      
      lineSegments.push({ sx: currentX, sy: currentY, ex: nx, ey: ny });
      currentX = nx;
      currentY = ny;
      points.push({ x: nx, y: ny });
    }
    spokePoints.push(points);
  }
  
  // 2. Generate web connection ring fractures between spokes
  for (let r = 1; r <= ringCount; r++) {
    const ringRadius = baseRadius * (r / ringCount) * (0.5 + Math.random() * 0.3);
    
    for (let s = 0; s < spokesCount; s++) {
      const nextS = (s + 1) % spokesCount;
      
      // Find point along spoke s closest to ringRadius
      const p1 = findClosestPointOnSpoke(spokePoints[s], cx, cy, ringRadius);
      const p2 = findClosestPointOnSpoke(spokePoints[nextS], cx, cy, ringRadius);
      
      // Add jagged cross connection
      if (p1 && p2) {
        // Add single midpoint offset for curved look
        const midX = (p1.x + p2.x) / 2 + (Math.random() - 0.5) * (ringRadius * 0.15);
        const midY = (p1.y + p2.y) / 2 + (Math.random() - 0.5) * (ringRadius * 0.15);
        
        lineSegments.push({ sx: p1.x, sy: p1.y, ex: midX, ey: midY });
        lineSegments.push({ sx: midX, sy: midY, ex: p2.x, ey: p2.y });
      }
    }
  }
  
  return lineSegments;
}

function findClosestPointOnSpoke(
  points: { x: number; y: number }[],
  cx: number,
  cy: number,
  targetRadius: number
): { x: number; y: number } | null {
  if (points.length < 2) return null;
  // find segment closest to targetRadius
  let bestPoint = points[points.length - 1];
  let minDiff = Infinity;
  
  for (const pt of points) {
    const dx = pt.x - cx;
    const dy = pt.y - cy;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const diff = Math.abs(dist - targetRadius);
    if (diff < minDiff) {
      minDiff = diff;
      bestPoint = pt;
    }
  }
  return bestPoint;
}

