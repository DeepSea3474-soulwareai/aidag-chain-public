import { useRef, useEffect, useState, useCallback } from "react";
import { useGetDagNodes, useGetDagStats, useGetDagProof } from "@workspace/api-client-react";
import { useMarketLatest } from "../hooks/useMarket";

interface CanvasNode {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  blockNumber: number;
  txCount: number;
  dagLayer: number;
  hash: string;
}

interface CanvasEdge {
  from: string;
  to: string;
}

function DagTopology({ nodes: rawNodes }: { nodes: any[] }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef   = useRef<number>(0);
  const nodesRef  = useRef<CanvasNode[]>([]);
  const edgesRef  = useRef<CanvasEdge[]>([]);

  useEffect(() => {
    if (!rawNodes || rawNodes.length === 0) return;
    const W = canvasRef.current?.width  ?? 900;
    const H = canvasRef.current?.height ?? 460;

    // Build node positions — layer-based horizontal layout
    const layerCount: Record<number, number> = {};
    rawNodes.forEach(n => { layerCount[n.dagLayer] = (layerCount[n.dagLayer] || 0) + 1; });
    const layerIdx: Record<number, number> = {};

    nodesRef.current = rawNodes.map((n) => {
      const layer  = n.dagLayer ?? 0;
      const total  = layerCount[layer] ?? 1;
      const idx    = (layerIdx[layer] = (layerIdx[layer] ?? 0) + 1);
      const maxLayer = Math.max(...rawNodes.map(r => r.dagLayer ?? 0), 1);
      return {
        id: n.blockHash,
        x: 60 + ((layer) / maxLayer) * (W - 120) + (Math.random() - 0.5) * 20,
        y: 40 + (idx / (total + 1)) * (H - 80),
        vx: 0, vy: 0,
        blockNumber: n.blockNumber,
        txCount: n.txCount,
        dagLayer: layer,
        hash: n.blockHash,
      };
    });

    // Build edges from parent-child hash chains
    edgesRef.current = [];
    for (let i = 1; i < rawNodes.length; i++) {
      const child  = rawNodes[i - 1];
      const parent = rawNodes.find(n => n.blockHash === child.parentHash);
      if (parent) {
        edgesRef.current.push({ from: parent.blockHash, to: child.blockHash });
      }
    }
  }, [rawNodes]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const draw = () => {
      const W = canvas.width;
      const H = canvas.height;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "#050d05";
      ctx.fillRect(0, 0, W, H);

      const nmap: Record<string, CanvasNode> = {};
      nodesRef.current.forEach(n => { nmap[n.id] = n; });

      // Draw edges
      edgesRef.current.forEach(e => {
        const a = nmap[e.from];
        const b = nmap[e.to];
        if (!a || !b) return;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = "rgba(0,255,80,0.2)";
        ctx.lineWidth = 1;
        ctx.stroke();
        // Arrow head
        const angle = Math.atan2(b.y - a.y, b.x - a.x);
        ctx.beginPath();
        ctx.moveTo(b.x, b.y);
        ctx.lineTo(b.x - 8 * Math.cos(angle - 0.4), b.y - 8 * Math.sin(angle - 0.4));
        ctx.lineTo(b.x - 8 * Math.cos(angle + 0.4), b.y - 8 * Math.sin(angle + 0.4));
        ctx.fillStyle = "rgba(0,255,80,0.4)";
        ctx.fill();
      });

      // Draw nodes
      nodesRef.current.forEach(n => {
        const r = Math.max(4, Math.min(10, 4 + n.txCount / 20));
        ctx.beginPath();
        ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
        const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, r);
        g.addColorStop(0, "#00ff50");
        g.addColorStop(1, "#003310");
        ctx.fillStyle = g;
        ctx.fill();
        ctx.strokeStyle = "#00cc40";
        ctx.lineWidth = 1;
        ctx.stroke();

        // Label
        ctx.fillStyle = "rgba(0,255,80,0.7)";
        ctx.font = "8px monospace";
        ctx.fillText(`#${n.blockNumber}`, n.x + r + 2, n.y + 3);
      });

      // Grid lines
      ctx.strokeStyle = "rgba(0,80,20,0.15)";
      ctx.lineWidth = 0.5;
      for (let x = 0; x < W; x += 60) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
      }
      for (let y = 0; y < H; y += 40) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      }

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={880}
      height={460}
      className="w-full border border-green-900 block"
      style={{ background: "#050d05" }}
    />
  );
}

export default function Explorer() {
  const [selectedNode, setSelectedNode] = useState<any>(null);

  const { data: nodes }  = useGetDagNodes({ limit: 60 }, { query: { refetchInterval: 8000 } });
  const { data: stats }  = useGetDagStats({ query: { refetchInterval: 8000 } });
  const { data: proof }  = useGetDagProof({ query: { refetchInterval: 30000 } });
  const { data: market } = useMarketLatest();

  return (
    <div className="min-h-screen bg-black text-green-400 font-mono p-4 max-w-7xl mx-auto">

      {/* Header */}
      <div className="border border-green-800 p-4 mb-6">
        <div className="text-xs text-green-600 mb-1">AIDAG CHAIN — LSC DAG EXPLORER</div>
        <div className="flex flex-wrap items-center gap-6">
          <h1 className="text-lg font-bold text-green-300">LSC DAG Block Explorer</h1>
          <div className="flex gap-4 text-xs">
            {[
              { label: "NODES",       value: stats?.totalNodes?.toLocaleString()    ?? "—" },
              { label: "EDGES",       value: stats?.totalEdges?.toLocaleString()    ?? "—" },
              { label: "BLOCK",       value: `#${stats?.latestBlock?.toLocaleString() ?? "—"}` },
              { label: "TPS",         value: stats?.liveTps?.toString() ?? "—" },
              { label: "AIDAG PRICE", value: market?.aidagPriceUsd ? `$${market.aidagPriceUsd}` : "$0.0004" },
              { label: "EMRG SCORE",  value: `${market?.emergencyScore ?? 0}/100`,
                color: (market?.emergencyScore ?? 0) >= 85 ? "text-red-400" : "text-green-400" },
            ].map(({ label, value, color }) => (
              <div key={label}>
                <span className="text-green-700">{label} </span>
                <span className={color ?? "text-white"}>{value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* DAG Topology Canvas */}
      <div className="border border-green-900 p-4 mb-6">
        <div className="text-xs text-green-600 mb-3 flex items-center gap-3">
          DAG TOPOLOGY VISUALIZER
          <span className="text-green-800">— nodes sized by tx count, edges show parent→child DAG links</span>
          <span className="text-green-800 animate-pulse ml-auto">● LIVE</span>
        </div>
        {nodes && nodes.length > 0 ? (
          <DagTopology nodes={nodes} />
        ) : (
          <div className="h-40 flex items-center justify-center text-green-800 text-xs">
            Loading DAG topology...
          </div>
        )}
        <div className="mt-2 flex gap-6 text-xs text-green-700">
          <span>● Node size = transaction count</span>
          <span>→ Arrow = DAG parent edge (parentHash verified)</span>
          <span>Layer = BSC ingestion order</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">

        {/* Presale Pool Ledger */}
        <div className="border border-green-900 p-4">
          <div className="text-xs text-green-600 mb-3">PRESALE POOL LEDGER</div>
          <div className="space-y-2 text-xs">
            {[
              { label: "PRESALE STAGE",    value: `${market?.aidagPresaleStage ?? 1} / 5` },
              { label: "AIDAG PRICE",      value: `$${market?.aidagPriceUsd ?? "0.0004"}` },
              { label: "GENESIS RATE",     value: "1 AIDAG = 100 LSC" },
              { label: "TOTAL AIDAG",      value: "2,100,000,000" },
              { label: "FOUNDER LOCK",     value: "3,001,000 AIDAG" },
              { label: "LOCK CLIFF",       value: "365 days" },
              { label: "VESTING",          value: "24 months linear" },
              { label: "REVENUE SPLIT",    value: "60% founder / 40% pool" },
              { label: "DAO QUORUM",       value: "4% of supply" },
              { label: "TIMELOCK DELAY",   value: "432 days (owner)" },
            ].map(({ label, value }) => (
              <div key={label} className="flex justify-between border-b border-green-950 pb-1">
                <span className="text-green-600">{label}</span>
                <span className="text-white">{value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Autonomous Pool Status */}
        <div className="border border-green-900 p-4">
          <div className="text-xs text-green-600 mb-3">AUTONOMOUS POOL STATUS</div>
          <div className="space-y-2 text-xs">
            {[
              { label: "POOL TYPE",      value: "SoulwareAI Liquidity & Dev Pool" },
              { label: "ALLOCATION",     value: "40% of all revenue" },
              { label: "CONTROLLER",     value: "RevenueSplit.sol (autonomous)" },
              { label: "HUMAN OVERRIDE", value: "NONE — contract-only" },
              { label: "LIQUIDITY PAIR", value: "AIDAG/BNB on PancakeSwap" },
              { label: "BRIDGE STATUS",  value: "AIDAG → LSC pending" },
              { label: "LSC MAINNET",    value: "Path in progress (Governance)" },
              { label: "VALIDATOR POOL", value: "2,100 target nodes" },
            ].map(({ label, value }) => (
              <div key={label} className="flex justify-between border-b border-green-950 pb-1">
                <span className="text-green-600">{label}</span>
                <span className="text-white text-right">{value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Market Oracle */}
        <div className="border border-green-900 p-4">
          <div className="text-xs text-green-600 mb-3">MARKET ORACLE LIVE</div>
          <div className="space-y-2 text-xs">
            {[
              { label: "BNB/USD",    value: market?.bnbPriceUsd   ? `$${market.bnbPriceUsd.toFixed(2)}`   : "—" },
              { label: "BTC/USD",    value: market?.btcPriceUsd   ? `$${market.btcPriceUsd.toLocaleString()}` : "—" },
              { label: "ETH/USD",    value: market?.ethPriceUsd   ? `$${market.ethPriceUsd.toFixed(2)}`   : "—" },
              { label: "BSC GAS",    value: market?.bscGasGwei    ? `${market.bscGasGwei.toFixed(2)} gwei` : "—" },
              { label: "NET HEALTH", value: market?.networkHealth ? `${market.networkHealth}%`  : "—" },
              { label: "EMRG SCORE", value: `${market?.emergencyScore ?? 0}/100` },
              { label: "INTERV LVL", value: (market?.interventionLevel ?? "clear").toUpperCase() },
              { label: "LAST SNAP",  value: market?.capturedAt ? new Date(market.capturedAt).toISOString().substr(11,8) + " UTC" : "—" },
            ].map(({ label, value }) => (
              <div key={label} className="flex justify-between border-b border-green-950 pb-1">
                <span className="text-green-600">{label}</span>
                <span className="text-white">{value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Block Ledger Table */}
      <div className="border border-green-900 p-4 mb-6">
        <div className="text-xs text-green-600 mb-3 flex items-center gap-3">
          LIVE BLOCK LEDGER
          <span className="text-green-800 ml-auto text-xs animate-pulse">● streaming</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-green-700 border-b border-green-900">
                <th className="text-left py-1 pr-4">BLOCK #</th>
                <th className="text-left py-1 pr-4">BLOCK HASH</th>
                <th className="text-left py-1 pr-4">PARENT HASH</th>
                <th className="text-left py-1 pr-4">MINER</th>
                <th className="text-left py-1 pr-4">TXS</th>
                <th className="text-left py-1 pr-4">GAS USED</th>
                <th className="text-left py-1 pr-4">LAYER</th>
                <th className="text-left py-1 pr-4">STATUS</th>
                <th className="text-left py-1">VERIFY</th>
              </tr>
            </thead>
            <tbody>
              {(nodes ?? []).slice(0, 30).map((n: any) => (
                <tr
                  key={n.blockHash}
                  className="border-b border-green-950 hover:bg-green-950 cursor-pointer"
                  onClick={() => setSelectedNode(selectedNode?.blockHash === n.blockHash ? null : n)}
                >
                  <td className="py-1 pr-4 text-green-300">{n.blockNumber?.toLocaleString()}</td>
                  <td className="py-1 pr-4 text-green-400 font-mono">{n.blockHash?.slice(0, 18)}…</td>
                  <td className="py-1 pr-4 text-green-700 font-mono">{n.parentHash?.slice(0, 18)}…</td>
                  <td className="py-1 pr-4 text-blue-400 font-mono">{n.miner?.slice(0, 10)}…</td>
                  <td className="py-1 pr-4 text-yellow-400">{n.txCount}</td>
                  <td className="py-1 pr-4 text-green-600">{(Number(n.gasUsed)/1e6).toFixed(1)}M</td>
                  <td className="py-1 pr-4 text-purple-400">{n.dagLayer}</td>
                  <td className="py-1 pr-4">
                    <span className={`${n.status === "confirmed" ? "text-green-400" : "text-yellow-400"}`}>
                      {n.status?.toUpperCase()}
                    </span>
                  </td>
                  <td className="py-1">
                    <a
                      href={`https://bscscan.com/block/${n.blockNumber}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-green-500 underline hover:text-white"
                      onClick={e => e.stopPropagation()}
                    >
                      BSCScan ↗
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Node detail panel */}
      {selectedNode && (
        <div className="border border-green-600 p-4 mb-6 bg-green-950">
          <div className="text-xs text-green-400 mb-2">NODE DETAIL — #{selectedNode.blockNumber}</div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
            {[
              ["Block Hash",   selectedNode.blockHash],
              ["Parent Hash",  selectedNode.parentHash],
              ["Miner",        selectedNode.miner],
              ["Timestamp",    new Date(selectedNode.timestamp * 1000).toUTCString()],
              ["Tx Count",     selectedNode.txCount],
              ["Gas Used",     Number(selectedNode.gasUsed).toLocaleString()],
              ["Gas Limit",    Number(selectedNode.gasLimit).toLocaleString()],
              ["DAG Layer",    selectedNode.dagLayer],
              ["Status",       selectedNode.status?.toUpperCase()],
              ["Confirmed At", new Date(selectedNode.createdAt).toUTCString()],
            ].map(([k, v]) => (
              <div key={k as string}>
                <div className="text-green-600">{k as string}</div>
                <div className="text-white text-xs break-all">{v as string}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Proof footer */}
      <div className="border border-green-900 p-3 text-xs text-green-700 flex flex-wrap gap-4">
        <span>Data Source: {proof?.dataSource ?? "BSC Mainnet RPC"}</span>
        <span>Last Proof: {proof?.proofDate ? new Date(proof.proofDate).toUTCString() : "—"}</span>
        <span>Verify: <a href="https://bscscan.com" target="_blank" rel="noreferrer" className="text-green-500 underline">bscscan.com</a></span>
        <span className="ml-auto text-green-800">GET /api/dag/proof</span>
      </div>
    </div>
  );
}
