import { useRef, useEffect } from "react";

interface Cell {
  id: string;
  name: string;
  status: string;
}

interface Props {
  cells: Cell[];
  blockNumber?: number;
}

const CELL_COLORS: Record<string, string> = {
  "active":   "#00d4ff",
  "building": "#f59e0b",
  "pending":  "#4b5563",
  "scanning": "#a855f7",
};

export default function BrainTopology({ cells, blockNumber }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef  = useRef<number>(0);
  const tRef      = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    const cx = W / 2;
    const cy = H / 2;
    const orbitR = Math.min(W, H) * 0.33;
    const outerR = Math.min(W, H) * 0.28;

    // Place cells in orbital positions (skip core-brain which is center)
    const orbitCells = cells.filter(c => c.id !== "core-brain").slice(0, 7);
    const coreBrain  = cells.find(c => c.id === "core-brain");

    function draw() {
      tRef.current += 0.005;
      const t = tRef.current;

      ctx.clearRect(0, 0, W, H);

      // Background
      const bg = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) / 2);
      bg.addColorStop(0, "#0d1b2a");
      bg.addColorStop(1, "#070d14");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Orbit ring
      ctx.beginPath();
      ctx.arc(cx, cy, orbitR, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(0,212,255,0.08)";
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 8]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Compute orbital cell positions
      const positions: { x: number; y: number; cell: Cell }[] = orbitCells.map((cell, i) => {
        const angle = (i / orbitCells.length) * Math.PI * 2 + t * 0.3;
        return {
          x: cx + Math.cos(angle) * orbitR,
          y: cy + Math.sin(angle) * orbitR,
          cell,
        };
      });

      // Draw connections from center to each cell
      positions.forEach(({ x, y, cell }) => {
        const color = CELL_COLORS[cell.status] ?? "#4b5563";
        const pulse = 0.3 + 0.3 * Math.sin(t * 3 + positions.indexOf({ x, y, cell }) * 0.8);
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(x, y);
        ctx.strokeStyle = color.replace(")", `, ${pulse})`).replace("rgb", "rgba").replace("#", "rgba(").replace("0d", "13").replace("f5", "245");
        // Simpler approach:
        const hexToRgba = (hex: string, a: number) => {
          const r = parseInt(hex.slice(1, 3), 16);
          const g = parseInt(hex.slice(3, 5), 16);
          const b = parseInt(hex.slice(5, 7), 16);
          return `rgba(${r},${g},${b},${a})`;
        };
        ctx.strokeStyle = hexToRgba(color, pulse);
        ctx.lineWidth = 1;
        ctx.stroke();
      });

      // Cross-connections between adjacent cells
      for (let i = 0; i < positions.length; i++) {
        const a = positions[i];
        const b = positions[(i + 1) % positions.length];
        if (!a || !b) continue;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = "rgba(0,212,255,0.05)";
        ctx.lineWidth = 0.5;
        ctx.stroke();
      }

      // Draw orbital cells
      positions.forEach(({ x, y, cell }) => {
        const color = CELL_COLORS[cell.status] ?? "#4b5563";
        const r = 18;
        const hexToRgba = (hex: string, a: number) => {
          const rv = parseInt(hex.slice(1, 3), 16);
          const g  = parseInt(hex.slice(3, 5), 16);
          const b  = parseInt(hex.slice(5, 7), 16);
          return `rgba(${rv},${g},${b},${a})`;
        };

        // Glow
        if (cell.status === "active" || cell.status === "building") {
          ctx.beginPath();
          ctx.arc(x, y, r + 6, 0, Math.PI * 2);
          ctx.fillStyle = hexToRgba(color, 0.1 + 0.05 * Math.sin(t * 4));
          ctx.fill();
        }

        // Cell circle
        const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
        grad.addColorStop(0, hexToRgba(color, 0.6));
        grad.addColorStop(1, hexToRgba(color, 0.1));
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Cell label
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 8px monospace";
        ctx.textAlign = "center";
        const shortName = cell.name.replace(" Cell", "").replace(" Brain", "").slice(0, 7);
        ctx.fillText(shortName, x, y + 2);

        // Status dot
        ctx.beginPath();
        ctx.arc(x + r - 4, y - r + 4, 3, 0, Math.PI * 2);
        ctx.fillStyle = cell.status === "active" ? "#22c55e" : cell.status === "building" ? "#f59e0b" : "#6b7280";
        ctx.fill();
      });

      // Core Brain (center)
      const coreR = 32;
      const corePulse = 0.7 + 0.3 * Math.sin(t * 2);

      // Outer glow rings
      for (let ring = 3; ring > 0; ring--) {
        ctx.beginPath();
        ctx.arc(cx, cy, coreR + ring * 8, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(0,212,255,${0.05 * (4 - ring) * corePulse})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      const coreGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, coreR);
      coreGrad.addColorStop(0, `rgba(0,212,255,${0.8 * corePulse})`);
      coreGrad.addColorStop(0.5, `rgba(0,100,180,${0.5 * corePulse})`);
      coreGrad.addColorStop(1, "rgba(0,20,60,0.3)");
      ctx.beginPath();
      ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
      ctx.fillStyle = coreGrad;
      ctx.fill();
      ctx.strokeStyle = "#00d4ff";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Core Brain label
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 7px monospace";
      ctx.textAlign = "center";
      ctx.fillText("CORE", cx, cy - 3);
      ctx.fillText("BRAIN", cx, cy + 7);

      // Block ticker
      ctx.fillStyle = "rgba(0,212,255,0.4)";
      ctx.font = "8px monospace";
      ctx.textAlign = "center";
      if (blockNumber) ctx.fillText(`#${blockNumber.toLocaleString()}`, cx, H - 8);

      // Active cell count
      const activeCount = cells.filter(c => c.status === "active").length;
      ctx.fillStyle = "rgba(0,212,255,0.6)";
      ctx.font = "9px monospace";
      ctx.textAlign = "center";
      ctx.fillText(`SoulwareAI · ${coreBrain?.name ?? "Core Brain"}`, cx, 16);
      ctx.fillStyle = "rgba(34,197,94,0.7)";
      ctx.fillText(`${activeCount} Active · ${cells.filter(c => c.status === "building").length} Building`, cx, 28);

      frameRef.current = requestAnimationFrame(draw);
    }

    draw();
    return () => cancelAnimationFrame(frameRef.current);
  }, [cells, blockNumber]);

  return (
    <canvas
      ref={canvasRef}
      width={360}
      height={280}
      className="w-full rounded"
    />
  );
}
