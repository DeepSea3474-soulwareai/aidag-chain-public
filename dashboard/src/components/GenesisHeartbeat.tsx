import { useRef, useEffect, useState } from "react";

interface Props {
  tps: number;
  blockNumber: number;
}

export default function GenesisHeartbeat({ tps, blockNumber }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dataRef   = useRef<number[]>([]);
  const frameRef  = useRef<number>(0);
  const [bpm, setBpm] = useState(20);

  // Build ECG data buffer
  useEffect(() => {
    const bpmVal = Math.max(10, Math.min(60, Math.round(tps * 0.8 + 15)));
    setBpm(bpmVal);
  }, [tps]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    let t = 0;

    // ECG waveform generator
    function ecgSample(phase: number): number {
      const p = phase % (Math.PI * 2);
      // P wave
      if (p < 0.5) return 0.1 * Math.sin(p * Math.PI / 0.5);
      // PR segment
      if (p < 0.8) return 0;
      // QRS complex
      if (p < 0.9) return -0.15 * Math.sin((p - 0.8) * Math.PI / 0.1);
      if (p < 1.0) return 0.9 * Math.sin((p - 0.9) * Math.PI / 0.1);
      if (p < 1.1) return -0.3 * Math.sin((p - 1.0) * Math.PI / 0.1);
      // ST segment + T wave
      if (p < 1.5) return 0;
      if (p < 2.0) return 0.2 * Math.sin((p - 1.5) * Math.PI / 0.5);
      return 0;
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "#0a1a0a";
      ctx.fillRect(0, 0, W, H);

      // Grid
      ctx.strokeStyle = "rgba(0,255,80,0.08)";
      ctx.lineWidth = 0.5;
      for (let x = 0; x < W; x += 30) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
      }
      for (let y = 0; y < H; y += 20) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      }

      // Generate ECG data
      const speed = 0.08 + tps * 0.002;
      t += speed;
      dataRef.current.push(ecgSample(t));
      if (dataRef.current.length > W) dataRef.current.shift();

      // Draw ECG line with glow
      const mid = H / 2;
      const amp = H * 0.35;

      // Glow layer
      ctx.shadowColor = "#00ff50";
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.strokeStyle = "rgba(0,255,80,0.4)";
      ctx.lineWidth = 3;
      dataRef.current.forEach((v, i) => {
        const x = i;
        const y = mid - v * amp;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();

      // Main line
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.strokeStyle = "#00ff50";
      ctx.lineWidth = 1.5;
      dataRef.current.forEach((v, i) => {
        const x = i;
        const y = mid - v * amp;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();

      // Scanning dot
      const last = dataRef.current[dataRef.current.length - 1] ?? 0;
      const dotX = dataRef.current.length - 1;
      const dotY = mid - last * amp;
      ctx.beginPath();
      ctx.arc(dotX, dotY, 3, 0, Math.PI * 2);
      ctx.fillStyle = "#00ff50";
      ctx.shadowColor = "#00ff50";
      ctx.shadowBlur = 10;
      ctx.fill();
      ctx.shadowBlur = 0;

      // Labels
      ctx.fillStyle = "rgba(0,255,80,0.5)";
      ctx.font = "9px monospace";
      ctx.fillText("AIDAG-LSC · LEAD II · 25mm/s · 10mm/mV", 8, 14);

      frameRef.current = requestAnimationFrame(draw);
    }

    draw();
    return () => cancelAnimationFrame(frameRef.current);
  }, [tps]);

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-2 px-1">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
          <span className="text-green-300 text-xs font-bold tracking-wider">GENESIS HEARTBEAT</span>
        </div>
        <div className="flex gap-4 text-xs font-mono">
          <span className="text-gray-500">BLOCK <span className="text-green-300">#{blockNumber?.toLocaleString()}</span></span>
          <span className="text-gray-500">BPM <span className="text-green-300">{bpm}</span></span>
        </div>
      </div>
      <canvas
        ref={canvasRef}
        width={440}
        height={140}
        className="w-full rounded border border-green-900/40"
        style={{ background: "#0a1a0a" }}
      />
      <div className="flex justify-between mt-2 text-xs text-gray-600">
        <span>AIDAG-LSC · Live Genesis Feed</span>
        <span className="text-green-700">100,000+ TPS · 2.1B supply · 1 AIDAG = 100 LSC</span>
      </div>
    </div>
  );
}
