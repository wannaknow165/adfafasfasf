import React, { useState } from 'react';
import { Sparkles, Zap, Trash2, ShieldAlert, Settings, Flame, Shield, Play, Camera, Smartphone } from 'lucide-react';
import GloveCanvas from './components/GloveCanvas';
import { ControlSettings } from './types';

export default function App() {
  const [settings, setSettings] = useState<ControlSettings>({
    duration: 6.0, // perfectly fits the 5 to 7 seconds range
    colorTheme: 'classic-fire',
    speedlinesDensity: 0.7,
    particleIntensity: 0.8,
    screenShake: true,
    soundEnabled: true,
    battleMode: true, // Auto Battle mode!
    backdropTheme: 'dark',
    immersiveHud: false,
    useWebcam: false,
    gloveOpacity: 0.35,
    tiktokAspect: true,
  });

  const [hoveredControl, setHoveredControl] = useState<string | null>(null);

  // Trigger sound context initialization on body action to avoid browser autoplayer restrictions
  const startAudioContext = () => {
    if (typeof window !== 'undefined' && 'AudioContext' in window) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') {
        ctx.resume();
      }
    }
  };

  return (
    <div 
      className={`min-h-screen text-white flex items-center justify-center p-3 sm:p-6 select-none overflow-x-hidden relative font-sans transition-colors duration-300 ${settings.backdropTheme === 'green-screen' ? 'bg-[#00ff20]' : settings.backdropTheme === 'blue-green-screen' ? 'bg-[#00d0ff]' : 'bg-[#050505]'}`}
      onClick={startAudioContext}
    >
      {/* Geometric Balance Background Radial Spot */}
      {!settings.immersiveHud && settings.backdropTheme === 'dark' && (
        <div className="absolute inset-0 opacity-25 bg-[radial-gradient(circle_at_center,_#ff4e00_0%,_transparent_70%)] pointer-events-none"></div>
      )}

      {/* Geometric Balance Concentric Circular Grid System */}
      {!settings.immersiveHud && settings.backdropTheme === 'dark' && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden">
          <div className="absolute w-[900px] h-[900px] rounded-full border border-orange-500/5 scale-150"></div>
          <div className="absolute w-[600px] h-[600px] rounded-full border border-orange-500/10 scale-125"></div>
          <div className="absolute w-[400px] h-[400px] rounded-full border border-orange-500/15"></div>
          <div className="absolute w-[200px] h-[200px] rounded-full border border-orange-500/20"></div>
        </div>
      )}

      {/* Technical Cartesian Grid Overlay Lines */}
      {!settings.immersiveHud && settings.backdropTheme === 'dark' && (
        <div className="absolute inset-0 z-0 pointer-events-none opacity-20">
          <svg className="w-full h-full" viewBox="0 0 1024 768" preserveAspectRatio="none">
            <path d="M0,384 L1024,384" stroke="white" strokeWidth="1" strokeDasharray="12,24" />
            <path d="M512,0 L512,768" stroke="white" strokeWidth="1" strokeDasharray="12,24" />
            <circle cx="512" cy="384" r="300" fill="none" stroke="orange" strokeWidth="1" strokeDasharray="4,8" />
          </svg>
        </div>
      )}

      {/* Main dashboard frame wrapper */}
      <div className="w-full max-w-4xl flex flex-col gap-6 relative z-10">
        
        {/* Top Geometric Layout Panel Headers */}
        <div className={`w-full flex justify-between items-start gap-3 md:gap-6 transition-all duration-300 ${settings.immersiveHud ? 'opacity-0 pointer-events-none max-h-0 overflow-hidden' : 'opacity-100 max-h-[100px]'}`}>
          {/* Left indicator box */}
          <div className="w-1/3 flex flex-col gap-3">
            <div className="w-full h-6 bg-zinc-900 border-l-4 border-red-500 relative overflow-hidden rounded-r">
              <div className="absolute inset-0 bg-gradient-to-r from-red-600 to-orange-400 w-[85%]"></div>
              <div className="absolute inset-0 bg-[linear-gradient(45deg,transparent_25%,rgba(255,255,255,0.15)_50%,transparent_75%)] bg-[length:15px_15px]"></div>
            </div>
            <div className="flex gap-2.5">
              <div className="w-3.5 h-3.5 bg-orange-500 rotate-45"></div>
              <div className="w-3.5 h-3.5 bg-orange-500 rotate-45"></div>
              <div className="w-3.5 h-3.5 border border-zinc-700 rotate-45"></div>
            </div>
          </div>

          {/* Central Spin Compass Radar */}
          <div className="relative -mt-2 w-16 h-16 sm:w-20 sm:h-20 rounded-full border-2 border-orange-500 flex items-center justify-center bg-zinc-900 shadow-[0_0_20px_rgba(249,115,22,0.3)]">
            <div className="w-12 h-12 rounded-full border border-orange-500/50 border-dotted animate-spin-slow"></div>
            <div className="absolute w-8 h-[1px] bg-orange-500"></div>
            <div className="absolute h-8 w-[1px] bg-orange-500"></div>
          </div>

          {/* Right indicator box */}
          <div className="w-1/3 flex flex-col gap-3 items-end">
            <div className="w-full h-6 bg-zinc-900 border-r-4 border-blue-500 relative overflow-hidden rounded-l">
              <div className="absolute inset-0 bg-gradient-to-l from-blue-600 to-cyan-400 w-[70%]"></div>
              <div className="absolute inset-0 bg-[linear-gradient(-45deg,transparent_25%,rgba(255,255,255,0.15)_50%,transparent_75%)] bg-[length:15px_15px]"></div>
            </div>
            <div className="flex gap-2.5">
              <div className="w-3.5 h-3.5 border border-zinc-700 rotate-45"></div>
              <div className="w-3.5 h-3.5 bg-blue-500 rotate-45"></div>
              <div className="w-3.5 h-3.5 bg-blue-500 rotate-45"></div>
            </div>
          </div>
        </div>

        {/* Dynamic canvas frame */}
        <GloveCanvas 
          settings={settings}
          onChangeSettings={setSettings}
        />

        {/* Sleek, ultra-minimalist HUD Settings panel configured entirely with sleek universal arcade icons */}
        <div className={`w-full bg-zinc-900/80 border border-white/5 p-4 rounded-xl backdrop-blur-md flex flex-col md:flex-row items-center justify-between gap-5 transition-all duration-300 ${settings.immersiveHud ? 'opacity-0 pointer-events-none max-h-0 p-0 overflow-hidden' : 'max-h-[200px]'}`}>
          <div className="flex items-center gap-5 w-full md:w-auto">
            {/* Visual configuration icon */}
            <div className="text-white/40 p-2.5 rounded-lg bg-white/5 border border-white/5 flex items-center justify-center">
              <Settings className="w-5 h-5 animate-spin-slow" />
            </div>

            {/* Slew of visual control inputs for particles, screen shaking, and speed lines */}
            <div className="flex flex-wrap items-center gap-4">
              {/* Speedlines slider */}
              <div 
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-black/40 border border-white/5 relative"
                onMouseEnter={() => setHoveredControl('speedlines')}
                onMouseLeave={() => setHoveredControl(null)}
              >
                <Zap className={`w-4 h-4 transition-colors duration-200 ${hoveredControl === 'speedlines' ? 'text-yellow-400' : 'text-white/40'}`} />
                <input 
                  type="range"
                  min="0.0"
                  max="1.5"
                  step="0.1"
                  value={settings.speedlinesDensity}
                  onChange={(e) => setSettings({ ...settings, speedlinesDensity: parseFloat(e.target.value) })}
                  className="w-20 sm:w-24 accent-yellow-400 h-1 rounded-full cursor-pointer focus:outline-none"
                />
              </div>

              {/* Spark density slider */}
              <div 
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-black/40 border border-white/5 relative"
                onMouseEnter={() => setHoveredControl('particles')}
                onMouseLeave={() => setHoveredControl(null)}
              >
                <Sparkles className={`w-4 h-4 transition-colors duration-200 ${hoveredControl === 'particles' ? 'text-red-400 font-bold' : 'text-white/40'}`} />
                <input 
                  type="range"
                  min="0.1"
                  max="2.0"
                  step="0.1"
                  value={settings.particleIntensity}
                  onChange={(e) => setSettings({ ...settings, particleIntensity: parseFloat(e.target.value) })}
                  className="w-20 sm:w-24 accent-red-400 h-1 rounded-full cursor-pointer focus:outline-none"
                />
              </div>

              {/* Screen Shake Toggle Button */}
              <button
                onClick={() => setSettings({ ...settings, screenShake: !settings.screenShake })}
                onMouseEnter={() => setHoveredControl('shake')}
                onMouseLeave={() => setHoveredControl(null)}
                className={`p-2.5 rounded-lg border flex items-center justify-center transition-all duration-150 active:scale-95 ${settings.screenShake ? 'bg-orange-600/10 border-orange-600/30 text-orange-500' : 'bg-black/40 border-white/5 text-white/30'}`}
                title="Screen Shake"
              >
                <Flame className={`w-4 h-4 ${settings.screenShake && 'animate-pulse'}`} />
              </button>

              {/* TikTok Vertical Layout Aspect Toggle */}
              <button
                onClick={() => setSettings({ ...settings, tiktokAspect: !settings.tiktokAspect })}
                className={`px-3.5 py-2 rounded-lg border flex items-center gap-1.5 transition-all duration-150 active:scale-95 text-[11px] font-black cursor-pointer uppercase ${settings.tiktokAspect ? 'bg-pink-600 border-pink-500 shadow-[0_0_12px_rgba(219,39,119,0.35)]' : 'bg-black/40 border-white/5 text-white/30'}`}
                title="Toggle TikTok Vertical Aspect (9:16)"
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>TikTok Layout</span>
              </button>

              {/* Live Web Camera stream toggle to draw behind glass breaking cracks */}
              <button
                onClick={() => setSettings({ ...settings, useWebcam: !settings.useWebcam })}
                className={`px-3.5 py-2 rounded-lg border flex items-center gap-1.5 transition-all duration-150 active:scale-95 text-[11px] font-black cursor-pointer uppercase ${settings.useWebcam ? 'bg-cyan-600 border-cyan-500 shadow-[0_0_12px_rgba(8,145,178,0.35)]' : 'bg-black/40 border-white/5 text-white/30'}`}
                title="Load live camera backing inside cracks"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Live Cam {settings.useWebcam ? 'ON' : 'OFF'}</span>
              </button>
            </div>
          </div>

          {/* Clean minimal indicator lights reflecting current options selected */}
          <div className="flex items-center gap-1.5 self-end md:self-auto">
            {/* Speedlight indicator light */}
            <div 
              className={`w-2.5 h-2.5 rounded-full transition-colors duration-300 ${settings.speedlinesDensity > 0 ? 'bg-yellow-400 shadow-[0_0_8px_rgba(250,204,21,0.6)]' : 'bg-white/10'}`} 
              onMouseEnter={() => setHoveredControl('speedlines')}
              onMouseLeave={() => setHoveredControl(null)}
            />
            {/* Spark Indicator light */}
            <div 
              className={`w-2.5 h-2.5 rounded-full transition-colors duration-300 ${settings.particleIntensity > 0.5 ? 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.6)]' : 'bg-white/10'}`} 
              onMouseEnter={() => setHoveredControl('particles')}
              onMouseLeave={() => setHoveredControl(null)}
            />
            {/* Shake Indicator light */}
            <div 
              className={`w-2.5 h-2.5 rounded-full transition-colors duration-300 ${settings.screenShake ? 'bg-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.6)]' : 'bg-white/10'}`} 
              onMouseEnter={() => setHoveredControl('shake')}
              onMouseLeave={() => setHoveredControl(null)}
            />
            {/* Sound Indicator light */}
            <div 
              className={`w-2.5 h-2.5 rounded-full transition-colors duration-300 ${settings.soundEnabled ? 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.6)]' : 'bg-white/10'}`} 
              onMouseEnter={() => setHoveredControl('sound')}
              onMouseLeave={() => setHoveredControl(null)}
            />
          </div>
        </div>

      </div>
    </div>
  );
}
