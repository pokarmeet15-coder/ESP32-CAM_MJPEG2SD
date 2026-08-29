import React, { useEffect, useRef } from 'react';
import { SessionState } from '../services/liveSession';

interface VisualizerProps {
  state: SessionState;
  inputVolume: number;
  outputVolume: number;
}

export const Visualizer: React.FC<VisualizerProps> = ({
  state,
  inputVolume,
  outputVolume,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let phase = 0;

    const render = () => {
      phase += 0.05;
      const width = canvas.width;
      const height = canvas.height;
      const centerY = height / 2;

      ctx.clearRect(0, 0, width, height);

      if (state === 'disconnected') {
        // Flat dim line
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(100, 116, 139, 0.2)';
        ctx.lineWidth = 2;
        ctx.moveTo(0, centerY);
        ctx.lineTo(width, centerY);
        ctx.stroke();
        return;
      }

      const activeVolume = state === 'speaking' ? outputVolume : inputVolume;
      const amplitude = Math.max(activeVolume * (height / 2.5), 8);

      const isSpeaking = state === 'speaking';
      const strokeColor = isSpeaking ? '#ff2a85' : '#00f0ff';
      const secondaryColor = isSpeaking ? '#8b5cf6' : '#3b82f6';

      // Wave 1
      ctx.beginPath();
      ctx.lineWidth = 3;
      ctx.strokeStyle = strokeColor;
      for (let x = 0; x < width; x++) {
        const y = centerY + Math.sin(x * 0.02 + phase) * amplitude * Math.sin((x / width) * Math.PI);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Wave 2
      ctx.beginPath();
      ctx.lineWidth = 2;
      ctx.strokeStyle = secondaryColor;
      for (let x = 0; x < width; x++) {
        const y = centerY + Math.sin(x * 0.025 - phase * 0.8) * (amplitude * 0.7) * Math.sin((x / width) * Math.PI);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      animId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animId);
    };
  }, [state, inputVolume, outputVolume]);

  return (
    <div className="w-full max-w-lg mx-auto px-4 my-2">
      <canvas
        ref={canvasRef}
        width={400}
        height={80}
        className="w-full h-16 rounded-xl bg-slate-900/30 border border-slate-800/50 backdrop-blur-sm"
      />
    </div>
  );
};
