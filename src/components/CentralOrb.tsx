import React from 'react';
import { Mic, Loader2, Power } from 'lucide-react';
import { SessionState } from '../services/liveSession';

interface CentralOrbProps {
  state: SessionState;
  onToggleConnect: () => void;
  inputVolume: number;
  outputVolume: number;
}

export const CentralOrb: React.FC<CentralOrbProps> = ({
  state,
  onToggleConnect,
  inputVolume,
  outputVolume,
}) => {
  const isConnected = state === 'listening' || state === 'speaking';
  const isConnecting = state === 'connecting';

  // Calculate dynamic scale and pulse based on real-time volume
  const activeVolume = state === 'speaking' ? outputVolume : inputVolume;
  const orbScale = 1 + Math.min(activeVolume * 0.45, 0.5);

  return (
    <div className="relative flex flex-col items-center justify-center my-auto py-10 select-none">
      {/* Outer Pulse Rings */}
      {isConnected && (
        <>
          <div
            className={`absolute rounded-full transition-all duration-300 pointer-events-none ${
              state === 'speaking'
                ? 'bg-gradient-to-r from-pink-500/20 to-purple-500/30 animate-pulse'
                : 'bg-gradient-to-r from-cyan-500/20 to-pink-500/20'
            }`}
            style={{
              width: `${240 * orbScale}px`,
              height: `${240 * orbScale}px`,
              filter: 'blur(20px)',
            }}
          />
          <div
            className="absolute border border-pink-500/30 rounded-full animate-ping pointer-events-none"
            style={{
              width: `${190 * orbScale}px`,
              height: `${190 * orbScale}px`,
              animationDuration: state === 'speaking' ? '1.2s' : '2.5s',
            }}
          />
        </>
      )}

      {/* Main Orb Button */}
      <button
        onClick={onToggleConnect}
        disabled={isConnecting}
        className={`relative z-10 group flex items-center justify-center rounded-full transition-all duration-500 transform active:scale-95 focus:outline-none ${
          state === 'disconnected'
            ? 'w-36 h-36 bg-slate-900/80 border-2 border-slate-700 hover:border-pink-500/80 shadow-[0_0_30px_rgba(0,0,0,0.8)] hover:shadow-[0_0_30px_rgba(255,42,133,0.4)]'
            : isConnecting
            ? 'w-40 h-40 bg-gradient-to-tr from-purple-900/60 to-pink-900/60 border-2 border-pink-400 animate-pulse'
            : state === 'speaking'
            ? 'w-44 h-44 bg-gradient-to-tr from-pink-600 to-purple-600 border-2 border-pink-300 shadow-[0_0_50px_rgba(255,42,133,0.8)]'
            : 'w-40 h-40 bg-gradient-to-tr from-cyan-900/80 via-slate-900 to-pink-900/80 border-2 border-cyan-400/80 shadow-[0_0_40px_rgba(0,240,255,0.4)]'
        }`}
        style={{
          transform: isConnected ? `scale(${orbScale})` : 'scale(1)',
        }}
      >
        {/* Glow backdrop inside orb */}
        <div className="absolute inset-2 rounded-full bg-slate-950/40 backdrop-blur-md flex items-center justify-center">
          {isConnecting ? (
            <Loader2 className="w-12 h-12 text-pink-400 animate-spin" />
          ) : state === 'disconnected' ? (
            <Power className="w-12 h-12 text-slate-400 group-hover:text-pink-400 transition-colors" />
          ) : state === 'speaking' ? (
            <div className="flex items-center space-x-1.5">
              <span className="w-1.5 h-8 bg-pink-300 rounded-full animate-bounce [animation-delay:-0.3s]" />
              <span className="w-1.5 h-12 bg-white rounded-full animate-bounce [animation-delay:-0.15s]" />
              <span className="w-1.5 h-10 bg-pink-200 rounded-full animate-bounce" />
            </div>
          ) : (
            <Mic className="w-12 h-12 text-cyan-300 animate-pulse" />
          )}
        </div>
      </button>

      {/* State Badge Label */}
      <div className="mt-8 flex flex-col items-center">
        <span
          className={`px-4 py-1.5 rounded-full text-xs font-semibold tracking-wider uppercase border backdrop-blur-md transition-all duration-300 ${
            state === 'disconnected'
              ? 'bg-slate-900/60 text-slate-400 border-slate-800'
              : state === 'connecting'
              ? 'bg-purple-950/60 text-purple-300 border-purple-800 animate-pulse'
              : state === 'speaking'
              ? 'bg-pink-950/80 text-pink-200 border-pink-500/50 shadow-[0_0_15px_rgba(255,42,133,0.3)]'
              : 'bg-cyan-950/80 text-cyan-200 border-cyan-500/50 shadow-[0_0_15px_rgba(0,240,255,0.3)]'
          }`}
        >
          {state === 'disconnected' && 'Tap to connect'}
          {state === 'connecting' && 'Connecting to Zoya...'}
          {state === 'listening' && 'Zoya is Listening...'}
          {state === 'speaking' && 'Zoya is Speaking...'}
        </span>

        {/* Subtitle instructions */}
        <p className="mt-2 text-xs text-slate-400 max-w-xs text-center font-light">
          {state === 'disconnected' && 'Start a live voice conversation with Zoya'}
          {state === 'listening' && 'Speak naturally. Interrupt anytime!'}
          {state === 'speaking' && 'Listen or speak to interrupt Zoya'}
        </p>
      </div>
    </div>
  );
};
