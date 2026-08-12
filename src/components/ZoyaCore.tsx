import React, { useEffect, useRef } from 'react';
import { SessionState, AssistantMood } from '../types';

interface ZoyaCoreProps {
  state: SessionState;
  mood: AssistantMood;
  volumeInputRef: React.MutableRefObject<number>;
  volumeOutputRef: React.MutableRefObject<number>;
  onClick: () => void;
}

export function ZoyaCore({
  state,
  mood,
  volumeInputRef,
  volumeOutputRef,
  onClick,
}: ZoyaCoreProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId: number;
    let phase = 0;

    // Set canvas resolution
    const resizeCanvas = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * window.devicePixelRatio;
      canvas.height = rect.height * window.devicePixelRatio;
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Wave drawing logic
    const render = () => {
      const width = canvas.width / window.devicePixelRatio;
      const height = canvas.height / window.devicePixelRatio;

      ctx.clearRect(0, 0, width, height);

      // Get real-time volume levels from refs (safely clamped)
      const inputVol = volumeInputRef.current || 0;
      const outputVol = volumeOutputRef.current || 0;

      // Determine wave properties based on connection state
      let numWaves = 3;
      let amplitude = 12;
      let speed = 0.08;
      let colors = ['rgba(14, 165, 233, 0.4)', 'rgba(56, 189, 248, 0.2)', 'rgba(125, 211, 252, 0.15)']; // Cyan default

      if (state === 'disconnected') {
        amplitude = 2;
        speed = 0.02;
        colors = ['rgba(100, 116, 139, 0.3)', 'rgba(148, 163, 184, 0.15)', 'rgba(203, 213, 225, 0.05)'];
      } else if (state === 'connecting') {
        amplitude = 8;
        speed = 0.12;
        colors = ['rgba(245, 158, 11, 0.5)', 'rgba(251, 191, 36, 0.3)', 'rgba(253, 230, 138, 0.15)']; // Amber
      } else if (state === 'speaking') {
        // Boost amplitude based on real output volume
        amplitude = 12 + Math.min(outputVol * 1.5, 70);
        speed = 0.15 + Math.min(outputVol * 0.005, 0.1);
        
        // Sassy/flirty magenta/purple colors when Zoya speaks
        if (mood === 'flirty' || mood === 'teasing') {
          colors = ['rgba(236, 72, 153, 0.6)', 'rgba(217, 70, 239, 0.4)', 'rgba(168, 85, 247, 0.2)']; // Pink-magenta
        } else {
          colors = ['rgba(168, 85, 247, 0.6)', 'rgba(139, 92, 246, 0.4)', 'rgba(99, 102, 241, 0.2)']; // Purple-violet
        }
      } else if (state === 'listening') {
        // Boost amplitude slightly based on input mic volume
        amplitude = 8 + Math.min(inputVol * 1.2, 50);
        speed = 0.07 + Math.min(inputVol * 0.003, 0.05);
        colors = ['rgba(20, 184, 166, 0.5)', 'rgba(45, 212, 191, 0.3)', 'rgba(153, 246, 228, 0.15)']; // Teal listening
      } else if (state === 'error') {
        amplitude = 15;
        speed = 0.2;
        colors = ['rgba(239, 68, 68, 0.6)', 'rgba(248, 113, 113, 0.4)', 'rgba(252, 165, 165, 0.2)']; // Crimson error
      }

      // Draw multiple overlapping sine waves for holographic look
      for (let i = 0; i < numWaves; i++) {
        ctx.beginPath();
        ctx.strokeStyle = colors[i];
        ctx.lineWidth = i === 0 ? 3 : 1.5;
        ctx.shadowBlur = i === 0 ? 15 : 0;
        ctx.shadowColor = colors[i];

        const waveOffset = i * Math.PI * 0.3;
        const waveScale = 1 - i * 0.2;

        for (let x = 0; x < width; x++) {
          // Normalize x coordinate [0, 1]
          const normalX = x / width;
          
          // Fade wave edges so it blends beautifully with container margins
          const edgeFade = Math.sin(normalX * Math.PI); 

          const y =
            height / 2 +
            Math.sin(normalX * Math.PI * 2.5 + phase + waveOffset) *
              amplitude *
              waveScale *
              edgeFade;

          if (x === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }
        ctx.stroke();
      }

      phase += speed;
      animationId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', resizeCanvas);
    };
  }, [state, mood, volumeInputRef, volumeOutputRef]);

  // Center core visual classes based on state
  let coreBgClass = 'bg-slate-800 shadow-slate-900/50';
  let pulseBorderClass = 'border-slate-700/30';
  let statusText = 'POWER OFF';
  let accentColorClass = 'text-slate-400';
  let glowColor = 'rgba(100, 116, 139, 0.1)';

  if (state === 'connecting') {
    coreBgClass = 'bg-gradient-to-tr from-amber-600 to-yellow-500 shadow-amber-500/40 animate-pulse';
    pulseBorderClass = 'border-amber-500/40 animate-ping';
    statusText = 'CONNECTING...';
    accentColorClass = 'text-amber-400';
    glowColor = 'rgba(245, 158, 11, 0.4)';
  } else if (state === 'connected') {
    coreBgClass = 'bg-gradient-to-tr from-cyan-600 to-sky-400 shadow-cyan-500/40';
    pulseBorderClass = 'border-cyan-400/40 animate-pulse';
    statusText = 'CONNECTED';
    accentColorClass = 'text-cyan-400';
    glowColor = 'rgba(14, 165, 233, 0.5)';
  } else if (state === 'listening') {
    coreBgClass = 'bg-gradient-to-tr from-teal-600 to-emerald-400 shadow-teal-500/40';
    pulseBorderClass = 'border-teal-400/40 animate-pulse';
    statusText = 'LISTENING';
    accentColorClass = 'text-teal-400';
    glowColor = 'rgba(20, 184, 166, 0.5)';
  } else if (state === 'speaking') {
    if (mood === 'flirty' || mood === 'teasing') {
      coreBgClass = 'bg-gradient-to-tr from-pink-600 to-fuchsia-400 shadow-pink-500/50 scale-105';
      pulseBorderClass = 'border-pink-400/50 animate-ping';
      glowColor = 'rgba(236, 72, 153, 0.6)';
    } else {
      coreBgClass = 'bg-gradient-to-tr from-purple-600 to-violet-400 shadow-purple-500/50 scale-105';
      pulseBorderClass = 'border-purple-400/50 animate-ping';
      glowColor = 'rgba(168, 85, 247, 0.6)';
    }
    statusText = `ZOYA: ${mood.toUpperCase()}`;
    accentColorClass = 'text-fuchsia-400 font-bold';
  } else if (state === 'error') {
    coreBgClass = 'bg-gradient-to-tr from-red-700 to-rose-500 shadow-red-500/50 animate-bounce';
    pulseBorderClass = 'border-red-500/50 animate-pulse';
    statusText = 'ERROR';
    accentColorClass = 'text-red-400';
    glowColor = 'rgba(239, 68, 68, 0.5)';
  }

  return (
    <div className="flex flex-col items-center justify-center relative w-full h-80 my-2 select-none" id="zoya-core-wrapper">
      {/* Background radial glow */}
      <div
        className="absolute w-72 h-72 rounded-full blur-3xl transition-all duration-1000 -z-10"
        style={{
          background: `radial-gradient(circle, ${glowColor} 0%, rgba(0,0,0,0) 70%)`,
        }}
      />

      {/* Pulsing ring */}
      <div className={`absolute w-44 h-44 rounded-full border-2 ${pulseBorderClass} transition-all duration-700 -z-10`} />
      <div className={`absolute w-52 h-52 rounded-full border border-dashed ${pulseBorderClass} opacity-40 transition-all duration-1000 -z-10`} />

      {/* Interactive Core Orb */}
      <button
        onClick={onClick}
        className={`w-36 h-36 rounded-full flex flex-col items-center justify-center relative transition-all duration-500 focus:outline-none cursor-pointer border border-white/10 ${coreBgClass}`}
        style={{
          boxShadow: `0 0 40px ${glowColor}`,
        }}
        id="zoya-orb-button"
      >
        {/* Futuristic orbit ring inside */}
        <div className="absolute inset-2 rounded-full border border-white/5 animate-spin duration-[10000ms]" />
        
        {/* Inner glass overlay */}
        <div className="absolute inset-0 rounded-full bg-gradient-to-b from-white/10 to-transparent pointer-events-none" />

        {/* Core Text */}
        <span className="text-[10px] font-mono tracking-widest text-white/50 uppercase">
          Zoya OS
        </span>
        <span className="text-sm font-semibold tracking-wide text-white mt-1">
          {state === 'disconnected' ? 'ACTIVATE' : 'TERMINATE'}
        </span>
      </button>

      {/* Holographic subtitle text */}
      <div className="mt-6 text-center z-10">
        <span className={`font-mono text-xs tracking-[0.25em] ${accentColorClass}`}>
          {statusText}
        </span>
      </div>

      {/* Floating Canvas Waveform */}
      <div className="absolute bottom-[-10px] left-0 right-0 h-24 pointer-events-none w-full" id="zoya-wave-container">
        <canvas ref={canvasRef} className="w-full h-full" />
      </div>
    </div>
  );
}
