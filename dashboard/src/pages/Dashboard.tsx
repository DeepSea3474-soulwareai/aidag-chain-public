import { useState, useEffect, useRef } from "react";
import { Link } from "wouter";
import { useGetDagStats, useGetDagCells, useGetDagNodes, useGetDagProof } from "@workspace/api-client-react";
import { useMarketLatest } from "../hooks/useMarket";
import GenesisHeartbeat from "../components/GenesisHeartbeat";
import BrainTopology from "../components/BrainTopology";

// ─── Constants ────────────────────────────────────────────────────────────────
const MAINNET_TARGET = new Date("2027-09-09T00:00:00Z");

const BUILD_MODULES = [
  { id: "genesis-spec",   name: "Genesis Block Specification",    cell: "LSC Builder Cell",    lang: "Specification", progress: 100, status: "complete" },
  { id: "dag-topology",   name: "DAG Topology Design",            cell: "LSC Builder Cell",    lang: "Architecture",  progress: 78,  status: "active"   },
  { id: "sac-consensus",  name: "SAC Consensus Protocol",         cell: "SoulwareAI Governor", lang: "Specification", progress: 45,  status: "active"   },
  { id: "dag-engine",     name: "DAG Engine Core (Rust)",         cell: "LSC Builder Cell",    lang: "Rust",          progress: 22,  status: "active"   },
  { id: "quantum-crypto", name: "Quantum-Resistant Cryptography", cell: "Security Cell",       lang: "Rust",          progress: 67,  status: "active"   },
  { id: "p2p-layer",      name: "P2P Network Layer (Go)",         cell: "LSC Builder Cell",    lang: "Go",            progress: 15,  status: "building" },
  { id: "validator-sys",  name: "Validator Node System",          cell: "Agent Spawner",       lang: "Rust/Go",       progress: 8,   status: "building" },
  { id: "on-chain-gov",   name: "SoulwareAI On-Chain Governor",   cell: "Governance Cell",     lang: "Python/Rust",   progress: 34,  status: "active"   },
  { id: "aidag-bridge",   name: "AIDAG ↔ LSC Bridge",            cell: "Bridge Cell",         lang: "Solidity/Rust", progress: 5,   status: "pending"  },
  { id: "testnet-alpha",  name: "Internal Testnet Alpha",         cell: "LSC Builder Cell",    lang: "DevOps",        progress: 0,   status: "pending"  },
  { id: "lsc-evm",        name: "LSC-EVM Compatibility Layer",    cell: "Core Brain",          lang: "Rust",          progress: 0,   status: "pending"  },
  { id: "dao-executor",   name: "Autonomous DAO Executor",        cell: "DAO Cell",            lang: "Solidity",      progress: 0,   status: "pending"  },
];

const CHAIN_PARAMS = [
  ["Total LSC Supply",   "2,100,000,000 LSC"],
  ["AIDAG:LSC Ratio",    "1 AIDAG = 100 LSC (genesis)"],
  ["Chain Name",         "LSC (Low Supply Chain)"],
  ["Architecture",       "Directed Acyclic Graph (DAG)"],
  ["Consensus",          "SAC (SoulwareAI Autonomous)"],
  ["Block Time Target",  "10ms"],
  ["Validator Count",    "2,100 nodes"],
  ["Shard Count",        "21 parallel shards"],
  ["TPS Target",         "100,000+ (sharded)"],
  ["Quantum Scheme",     "CRYSTALS-Dilithium-3"],
  ["Native Token",       "LSC Coin (21 decimal)"],
  ["AIDAG Total Supply", "21,000,000 (fixed forever)"],
  ["Mint Function",      "Disabled"],
  ["Decimals",           "18"],
];

const ROADMAP = [
  {
    q: "Q1 2025", title: "Genesis · AIDAG Token", color: "#22c55e", done: true,
    items: ["AIDAG BEP-20 token deployed on BSC", "SoulwareAI Core Brain initialized", "DAO governance portal activated", "Stage 1 presale opened at $0.078"],
  },
  {
    q: "Q2–Q3 2025", title: "Presale · DAO Expansion", color: "#22c55e", done: true,
    items: ["Stage 1 presale ongoing", "SoulwareAI module system online", "DAO Cell: community proposals live", "Liquidity Cell: autonomous pool seeded"],
  },
  {
    q: "Q4 2025–Q1 2026", title: "Listings · LSC Testnet", color: "#f59e0b", done: false,
    items: ["CEX listings (Tier-2+)", "ETH & Polygon bridge via Bridge Cell", "Stage 2 presale at $0.098", "LSC Chain testnet — DAG prototype"],
  },
  {
    q: "Q3 2026–2027", title: "LSC Mainnet · Full DAG Loop", color: "#6366f1", done: false,
    items: ["LSC DAG mainnet — 100,000+ TPS", "AIDAG → LSC coin bridge opens", "Agent Spawner creates DAG loop nodes", "Complete autonomous DAG chain loop"],
  },
];

const FAQS = [
  { q: "What is AIDAG Token?", a: "AIDAG is a BEP-20 token on BSC (21,000,000 fixed supply). Buying AIDAG now secures your LSC coin allocation at mainnet genesis — 1 AIDAG = 100 LSC." },
  { q: "What is SoulwareAI — is it OpenAI or GPT?", a: "SoulwareAI is not OpenAI. It is AIDAG Chain's own proprietary brain & cell system. It is Completely independent, no third-party AI, no external dependency. It governs AIDAG Chain and builds the LSC DAG chain." },
  { q: "How does the AIDAG → LSC ecosystem work?", a: "AIDAG Token (BSC) → presale funds development → LSC Chain mainnet launches 2027 → every AIDAG holder receives 100 LSC at genesis automatically via SoulwareAI bridge." },
  { q: "What is the AIDAG contract address?", a: "Contract: 0xe48B6fC63f4aC82979007ae19810F4E721041... — Verify on BSCScan at any time. Full transparency." },
  { q: "How do I participate in DAO governance?", a: "Hold AIDAG. 1 AIDAG = 1 Vote. Create proposals or vote on existing ones at the DAO page. SoulwareAI validates and autonomously executes approved decisions." },
  { q: "What are presale prices and listing price?", a: "Stage 1: $0.078 (LIVE) → Stage 2: $0.098 → Exchange Listing: $0.12. Each stage is 26% cheaper than listing." },
];

// ─── Countdown ────────────────────────────────────────────────────────────────
function useCountdown() {
  const calc = () => {
    const diff = MAINNET_TARGET.getTime() - Date.now();
    if (diff <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0 };
    return {
      days:    Math.floor(diff / 86400000),
      hours:   Math.floor((diff % 86400000) / 3600000),
      minutes: Math.floor((diff % 3600000) / 60000),
      seconds: Math.floor((diff % 60000) / 1000),
    };
  };
  const [time, setTime] = useState(calc());
  useEffect(() => {
    const id = setInterval(() => setTime(calc()), 1000);
    return () => clearInterval(id);
  }, []);
  return time;
}

// ─── BNB Calculator ───────────────────────────────────────────────────────────
function PresaleCalculator({ bnbPrice, aidagPrice }: { bnbPrice: number; aidagPrice: number }) {
  const [bnb, setBnb] = useState("0.1");
  const bnbVal = parseFloat(bnb) || 0;
  const aidagOut = bnbVal > 0 ? (bnbVal * bnbPrice / aidagPrice).toFixed(2) : "0";
  const usdVal   = (bnbVal * bnbPrice).toFixed(2);
  const listingVal = (parseFloat(aidagOut) * 0.12).toFixed(2);

  return (
    <div className="bg-[#111827] border border-gray-700/50 rounded-xl p-5">
      <div className="flex justify-between text-xs text-gray-400 mb-3">
        <span>QUICK CALCULATOR</span>
        <span className="text-yellow-400">BNB → AIDAG</span>
        <span className="text-gray-500">BNB Price <span className="text-white">${bnbPrice.toFixed(2)}</span></span>
      </div>
      <div className="flex items-center gap-3 mb-4">
        <div className="flex-1">
          <div className="text-xs text-gray-500 mb-1">You pay</div>
          <div className="flex items-center bg-[#0d1420] border border-gray-700 rounded-lg px-3 py-2 gap-2">
            <input
              type="number"
              value={bnb}
              onChange={e => setBnb(e.target.value)}
              className="flex-1 bg-transparent text-white text-sm font-mono outline-none w-20"
              step="0.1" min="0"
            />
            <span className="text-yellow-400 text-sm font-bold">BNB</span>
          </div>
          <div className="flex gap-2 mt-1">
            {["0.1", "0.25", "0.5", "1"].map(v => (
              <button key={v} onClick={() => setBnb(v)}
                className="text-xs text-gray-500 hover:text-cyan-400 px-1.5 py-0.5 rounded border border-gray-700 hover:border-cyan-600 transition-colors">
                {v}
              </button>
            ))}
          </div>
        </div>
        <div className="text-gray-600 text-xl">→</div>
        <div className="flex-1">
          <div className="text-xs text-gray-500 mb-1">You receive</div>
          <div className="flex items-center bg-[#0d1420] border border-gray-700 rounded-lg px-3 py-2 gap-2">
            <span className="text-white font-mono text-sm">{parseFloat(aidagOut).toLocaleString()}</span>
            <span className="text-cyan-400 text-sm font-bold ml-auto">AIDAG</span>
          </div>
          <div className="flex justify-between mt-1 text-xs text-gray-600">
            <span>USD value <span className="text-gray-400">${usdVal}</span></span>
            <span>Listing value <span className="text-green-400">${listingVal}</span></span>
          </div>
        </div>
      </div>
      <button className="w-full bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-3 rounded-xl transition-colors text-sm">
        Connect Wallet to Buy
      </button>
      <div className="mt-2 text-center text-xs text-gray-600">
        Minimum buy $50 · Real BSC transaction · BSCScan verifiable
      </div>
    </div>
  );
}

// ─── Main Dashboard ───────────────────────────────────────────────────────────
export default function Dashboard() {
  const countdown = useCountdown();
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const { data: stats }  = useGetDagStats({ query: { refetchInterval: 10000 } });
  const { data: cells }  = useGetDagCells({ query: { refetchInterval: 8000 } });
  const { data: nodes }  = useGetDagNodes({ limit: 5 }, { query: { refetchInterval: 8000 } });
  const { data: proof }  = useGetDagProof({ query: { refetchInterval: 30000 } });
  const { data: market } = useMarketLatest();

  const bnbPrice   = market?.bnbPriceUsd ?? 642;
  const aidagPrice = market?.aidagPriceUsd ?? 0.078;
  const tps        = stats?.liveTps ?? 0;
  const block      = stats?.latestBlock ?? 0;
  const totalNodes = stats?.totalNodes ?? 0;
  const totalEdges = stats?.totalEdges ?? 0;
  const dagHeight  = (stats as any)?.dagHeight ?? 0;
  const finalizedNodes = (stats as any)?.finalizedNodes ?? 0;

  const completedModules = BUILD_MODULES.filter(m => m.progress === 100).length;
  const paramsLocked = CHAIN_PARAMS.length;

  return (
    <div className="bg-[#070d18] text-white min-h-screen">

      {/* ── HERO ──────────────────────────────────────────────────────────── */}
      <section className="max-w-5xl mx-auto px-4 pt-10 pb-8 text-center">
        <div className="flex justify-center gap-3 mb-6">
          <span className="flex items-center gap-1.5 bg-yellow-900/40 border border-yellow-700/50 text-yellow-400 text-xs px-3 py-1 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-yellow-400 animate-pulse inline-block" />
            TESTNET IN DEVELOPMENT
          </span>
          <span className="bg-purple-900/40 border border-purple-700/50 text-purple-400 text-xs px-3 py-1 rounded-full">
            2027 TARGET
          </span>
        </div>
        <h1 className="text-3xl md:text-5xl font-extrabold mb-3 leading-tight">
          The World's First<br />Fully Autonomous AI Blockchain
        </h1>
        <p className="text-cyan-400 font-semibold mb-3">AIDAG Token on BSC · LSC Chain DAG 2027</p>
        <p className="text-gray-400 text-sm max-w-2xl mx-auto mb-6">
          SoulwareAI — AIDAG Chain's own brain & cell system — governs every decision.
          No external AI. No human override. Autonomous modules and agents form the DAG loop.
        </p>
        <div className="flex items-center justify-center gap-2 mb-6">
          <span className="text-gray-600 text-xs font-mono">Contract:</span>
          <span className="text-cyan-400 text-xs font-mono bg-black/40 px-3 py-1 rounded border border-gray-700">
            0xe48B6fC63f4aC82979007ae19810F4E721041...
          </span>
        </div>
        <div className="flex flex-wrap gap-3 justify-center mb-8">
          <a href="#presale" className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold px-6 py-3 rounded-full text-sm transition-colors">
            💰 Buy AIDAG — ${aidagPrice}
          </a>
          <button className="border border-cyan-500/40 text-cyan-400 hover:bg-cyan-900/20 px-6 py-3 rounded-full text-sm transition-colors">
            Connect Wallet
          </button>
          <Link href="/explorer" className="border border-purple-500/40 text-purple-400 hover:bg-purple-900/20 px-6 py-3 rounded-full text-sm transition-colors">
            ◎ LSC Chain Dashboard
          </Link>
        </div>
        <div className="flex justify-center gap-8 text-center">
          {[
            { label: "MAX SUPPLY",  value: "21,000,000", sub: "AIDAG · Fixed Forever" },
            { label: "STAGE 1",     value: `$${aidagPrice}`, sub: "Current Price" },
            { label: "NETWORK",     value: "BSC",        sub: "Chain 56" },
          ].map(({ label, value, sub }) => (
            <div key={label}>
              <div className="text-xs text-gray-500 mb-1">{label}</div>
              <div className="text-xl font-bold text-white">{value}</div>
              <div className="text-xs text-gray-600">{sub}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── LIVE ECOSYSTEM ─────────────────────────────────────────────────── */}
      <section className="max-w-6xl mx-auto px-4 py-8">
        <div className="text-center mb-6">
          <span className="text-xs text-gray-500 tracking-widest uppercase">Live Ecosystem</span>
          <h2 className="text-xl font-bold mt-1">See SoulwareAI & LSC Chain in motion</h2>
          <p className="text-gray-500 text-xs mt-1">Real data from BSC mainnet · Cell topology is live</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Brain Topology */}
          <div className="bg-[#0d1520] border border-cyan-900/30 rounded-2xl p-4">
            <div className="flex items-center justify-between mb-3 text-xs text-gray-500">
              <span className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse inline-block" />
                SoulwareAI · Live Cell
              </span>
              <span className="text-gray-600">#{block.toLocaleString()}</span>
            </div>
            {cells && cells.length > 0 ? (
              <BrainTopology cells={cells} blockNumber={block} />
            ) : (
              <div className="h-64 flex items-center justify-center text-gray-700 text-xs">Loading cells...</div>
            )}
            <div className="mt-3 text-center text-xs text-gray-600">
              SoulwareAI Cell Structure · {cells?.length ?? 8} active modules · autonomous chat & analysis
            </div>
          </div>

          {/* Genesis Heartbeat */}
          <div className="bg-[#0a1a0a] border border-green-900/30 rounded-2xl p-4">
            <div className="flex items-center justify-between mb-3 text-xs text-gray-500">
              <span className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse inline-block" />
                LSC Chain · Genesis Pulse
              </span>
              <span className="text-gray-600">2027 Target</span>
            </div>
            <GenesisHeartbeat tps={tps} blockNumber={block} />
            <div className="mt-4 text-center text-xs text-gray-600">
              Live Genesis Heartbeat · 100,000+ TPS · 2.1B supply · 1 AIDAG = 100 LSC
            </div>
          </div>
        </div>
      </section>

      {/* ── WHY AIDAG ──────────────────────────────────────────────────────── */}
      <section className="max-w-5xl mx-auto px-4 py-8 text-center">
        <div className="text-xs text-gray-500 tracking-widest uppercase mb-3">Why AIDAG Chain</div>
        <h2 className="text-2xl font-extrabold mb-2">Built Different. Governed by Its Own AI.</h2>
        <p className="text-gray-400 text-sm mb-8 max-w-2xl mx-auto">
          SoulwareAI is not external software — it is the living intelligence of AIDAG Chain,
          producing modules & agents that form a DAG loop between AIDAG Token and LSC Coin.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            { icon: "◉", title: "SoulwareAI — AIDAG's Own Brain", color: "cyan",
              desc: "Not OpenAI. Not GPT-4. Not any external AI. SoulwareAI is the proprietary autonomous brain & cell system built into AIDAG Chain. Owned solely by AIDAG Chain and its founder DeepSea3474. It spawns modules and agents forming the DAG loop." },
            { icon: "⬡", title: "Quantum-Resistant Security", color: "purple",
              desc: "QSaaS layer using CRYSTALS-Kyber, Dilithium, and SPHINCS+ post-quantum algorithms. The network is shielded against attacks from next-generation quantum computers." },
            { icon: "◈", title: "DAO Governance", color: "blue",
              desc: "1 AIDAG = 1 Vote. Holders create proposals on-chain. SoulwareAI evaluates them automatically. Community shapes the future." },
            { icon: "⬧", title: "BSC Native + Multi-Chain", color: "yellow",
              desc: "AIDAG Token deployed on Binance Smart Chain (BEP-20). Ethereum & Polygon bridge cells are operational. LSC Coin bridge opens at 2027 mainnet launch." },
          ].map(({ icon, title, desc, color }) => (
            <div key={title} className="bg-[#0d1520] border border-gray-800 rounded-xl p-5 text-left">
              <div className={`text-2xl mb-3 text-${color}-400`}>{icon}</div>
              <h3 className="font-bold text-sm mb-2">{title}</h3>
              <p className="text-gray-500 text-xs leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── SOULWAREAI SYSTEM STATUS ───────────────────────────────────────── */}
      <section className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-5">
          <div>
            <div className="text-xs text-gray-500 tracking-widest uppercase">SoulwareAI System Status</div>
            <div className="text-gray-400 text-xs mt-0.5">AIDAG Chain's autonomous brain — real-time module activity</div>
          </div>
          <div className="text-xs text-gray-600">Block #{block.toLocaleString()}</div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
          {[
            { label: "ACTIVE CELLS",   value: cells?.filter(c => c.status === "active").length ?? 0, color: "text-green-400" },
            { label: "BUILDING CELLS", value: cells?.filter(c => c.status === "building").length ?? 0, color: "text-yellow-400" },
            { label: "DAG NODES BUILT",value: totalNodes.toLocaleString(), color: "text-cyan-400" },
            { label: "LSC TEST TPS",   value: tps.toFixed(1),             color: "text-purple-400" },
          ].map(({ label, value, color }) => (
            <div key={label} className="bg-[#0d1520] border border-gray-800 rounded-xl p-4 text-center">
              <div className={`text-2xl font-bold ${color}`}>{value}</div>
              <div className="text-xs text-gray-500 mt-1">{label}</div>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {(cells ?? []).map((cell: any) => {
            const statusColor = cell.status === "active" ? "text-green-400" :
              cell.status === "building" ? "text-yellow-400" : "text-gray-600";
            const dotColor = cell.status === "active" ? "bg-green-400" :
              cell.status === "building" ? "bg-yellow-400 animate-pulse" : "bg-gray-600";
            return (
              <div key={cell.id} className="bg-[#0d1520] border border-gray-800 rounded-xl p-4">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-semibold text-white truncate pr-2">{cell.name}</span>
                  <span className={`text-[10px] font-bold ${statusColor} flex items-center gap-1`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${dotColor} inline-block`} />
                    {cell.status?.toUpperCase()}
                  </span>
                </div>
                <p className="text-[10px] text-gray-500 line-clamp-2 mb-2">{cell.description}</p>
                {cell.activityLog?.[0] && (
                  <div className="text-[9px] text-gray-600 font-mono truncate">
                    {cell.activityLog[0]}
                  </div>
                )}
                <div className="mt-2 bg-gray-800 rounded-full h-1">
                  <div
                    className={`h-1 rounded-full transition-all ${
                      cell.status === "active" ? "bg-cyan-500" :
                      cell.status === "building" ? "bg-yellow-500" : "bg-gray-600"
                    }`}
                    style={{ width: `${cell.progress ?? 0}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── DAG CHAIN STATS ────────────────────────────────────────────────── */}
      <section className="max-w-6xl mx-auto px-4 py-8">
        <div className="text-xs text-gray-500 tracking-widest uppercase mb-1">LSC Chain — DAG Build Progress</div>
        <div className="flex items-center justify-between mb-4">
          <div className="text-gray-400 text-xs">SoulwareAI LSC Chain — DAG chain construction active</div>
          <div className="text-yellow-400 text-xs font-bold">{((totalNodes / 100000) * 100).toFixed(1)}% Genesis</div>
        </div>
        <div className="grid grid-cols-3 md:grid-cols-6 gap-3 mb-4">
          {[
            { label: "TOTAL NODES",   value: totalNodes.toLocaleString() },
            { label: "TOTAL EDGES",   value: totalEdges.toLocaleString() },
            { label: "DAG HEIGHT",    value: dagHeight.toLocaleString() },
            { label: "FINALIZED",     value: finalizedNodes.toLocaleString() },
            { label: "LIVE TPS",      value: tps.toString() },
            { label: "TPS TARGET",    value: "100,000+" },
          ].map(({ label, value }) => (
            <div key={label} className="bg-[#0d1520] border border-gray-800 rounded-xl p-4 text-center">
              <div className="text-lg font-bold text-white">{value}</div>
              <div className="text-[10px] text-gray-500 mt-1">{label}</div>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-3 mb-4">
          {[
            { label: "DAG",  sub: "Architecture",         color: "bg-yellow-500" },
            { label: "SAC",  sub: "Consensus Protocol",   color: "bg-cyan-500"   },
            { label: "2027", sub: "Mainnet Target",       color: "bg-purple-500" },
          ].map(({ label, sub, color }) => (
            <div key={label} className="bg-[#0d1520] border border-gray-800 rounded-xl p-4 text-center">
              <div className={`text-2xl font-extrabold bg-clip-text text-transparent ${color === "bg-yellow-500" ? "text-yellow-400" : color === "bg-cyan-500" ? "text-cyan-400" : "text-purple-400"}`}>{label}</div>
              <div className="text-xs text-gray-500 mt-1">{sub}</div>
            </div>
          ))}
        </div>
        <div className="bg-[#0d1520] border border-gray-800 rounded-xl">
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800">
            <div className="text-xs text-gray-400">Confidence Progress</div>
            <div className="text-xs text-yellow-400">{((totalNodes / 100000) * 100).toFixed(1)}% Genesis Block</div>
          </div>
          <div className="p-4">
            <div className="bg-gray-800 rounded-full h-2">
              <div className="bg-yellow-500 h-2 rounded-full transition-all" style={{ width: `${Math.min(100, (totalNodes / 100000) * 100)}%` }} />
            </div>
          </div>
        </div>
      </section>

      {/* ── ON-CHAIN REALITY ───────────────────────────────────────────────── */}
      <section className="max-w-6xl mx-auto px-4 py-8">
        <div className="text-xs text-gray-500 tracking-widest uppercase mb-1">AIDAG Token · BSC Live</div>
        <h3 className="text-lg font-bold mb-4">On-Chain Reality</h3>
        <div className="bg-[#0d1520] border border-gray-800 rounded-2xl overflow-hidden">
          <table className="w-full text-xs">
            <tbody>
              {[
                ["TOTAL SUPPLY",       "21,000,000 AIDAG"],
                ["MAX SUPPLY (CAP)",   "21,000,000 AIDAG (Mint Kapalı)"],
                ["FOUNDER LOCK",       "3,000,000 AIDAG — 14.29% · DEX/CEX listeden 1 yıl kilitli"],
                ["DAO & SOULWAREAI",   "18,000,000 AIDAG — 85.71% · Otonom dağıtım"],
                ["STAGE 1 VALUATION",  `$${(21000000 * aidagPrice).toLocaleString(undefined, {maximumFractionDigits: 0})}`],
                ["V2 KONTRAT",         "BSC Chain 56 — PinkSale · GemPad uyumlu"],
                ["NETWORK",            "BSC — Chain 56 (BEP-20)"],
              ].map(([k, v]) => (
                <tr key={k} className="border-b border-gray-800">
                  <td className="px-4 py-3 text-gray-500">{k}</td>
                  <td className="px-4 py-3 text-white font-mono">{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* ── REAL BLOCKS → DAG NODES FEED ─────────────────────────────────── */}
      <section className="max-w-6xl mx-auto px-4 py-8">
        <div className="text-xs text-gray-500 tracking-widest uppercase mb-1">DAG System · BSC Live Feed</div>
        <h3 className="text-lg font-bold mb-1">Real Blocks → DAG Nodes</h3>
        <p className="text-gray-500 text-xs mb-4">BSC mainnet · feeds live LSC DAG builder cell</p>
        <div className="flex gap-6 mb-4 text-sm">
          <div className="text-center">
            <div className="text-2xl font-bold text-white">{nodes?.slice(0,5).reduce((s,n:any)=>s+(n.txCount||0),0)?.toLocaleString()}</div>
            <div className="text-[10px] text-gray-500">TX (LAST 5 BLK)</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-cyan-400">{tps}</div>
            <div className="text-[10px] text-gray-500">LIVE TPS</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-purple-400">{totalNodes}</div>
            <div className="text-[10px] text-gray-500">DAG NODES</div>
          </div>
        </div>
        <div className="bg-[#0d1520] border border-gray-800 rounded-2xl overflow-hidden">
          {(nodes ?? []).slice(0, 5).map((n: any) => (
            <div key={n.blockHash} className="flex items-center gap-4 px-4 py-3 border-b border-gray-800 text-xs font-mono hover:bg-white/2 transition-colors">
              <span className="text-green-400 font-bold">#{n.blockNumber?.toLocaleString()}</span>
              <span className="text-gray-600">{n.txCount} tx</span>
              <span className="text-gray-700">{n.gasUsed ? (Number(n.gasUsed)/1e6).toFixed(1)+"M gas" : ""}</span>
              <span className="text-gray-600 hidden md:inline truncate flex-1">{n.blockHash?.slice(0,22)}…</span>
              <span className="text-gray-500">DAG-{n.dagLayer}</span>
              <a href={`https://bscscan.com/block/${n.blockNumber}`} target="_blank" rel="noreferrer"
                className="text-cyan-600 hover:text-cyan-400 shrink-0">↗ BSCScan</a>
            </div>
          ))}
        </div>
        <p className="text-xs text-gray-700 mt-2 text-center">
          Each block = real BSC mainnet data via public RPC. SoulwareAI's LSC Builder Cell converts these into DAG seed nodes for the LSC DAG chain.
        </p>
      </section>

      {/* ── MAINNET COUNTDOWN ──────────────────────────────────────────────── */}
      <section className="max-w-5xl mx-auto px-4 py-10 text-center" id="countdown">
        <div className="bg-[#0d1520] border border-gray-800 rounded-2xl p-8">
          <div className="flex items-center justify-center gap-2 mb-4">
            <span className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse inline-block" />
            <span className="text-yellow-400 text-xs font-bold tracking-widest uppercase">Mainnet Countdown</span>
          </div>
          <div className="text-6xl md:text-8xl font-extrabold text-yellow-400 mb-2">
            {countdown.days.toLocaleString()}
          </div>
          <div className="text-gray-400 text-lg mb-1">Days</div>
          <div className="text-gray-600 text-sm mb-8">
            Until LSC Chain mainnet launch — {MAINNET_TARGET.toISOString().split("T")[0]}
          </div>
          <div className="flex justify-center gap-8 mb-8">
            {[
              { val: `${completedModules}/12`, label: "Modules Built" },
              { val: `${paramsLocked}`,         label: "Params Locked" },
              { val: "100x",                     label: "Your LSC/AIDAG" },
            ].map(({ val, label }) => (
              <div key={label} className="bg-[#111827] rounded-xl px-6 py-3 text-center border border-gray-700">
                <div className="text-xl font-bold text-white">{val}</div>
                <div className="text-xs text-gray-500 mt-1">{label}</div>
              </div>
            ))}
          </div>
          <a href="#presale" className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold px-8 py-4 rounded-full text-base transition-colors inline-block">
            Buy AIDAG Now → Secure 100 LSC
          </a>
          <div className="mt-3 text-xs text-gray-600">
            1 AIDAG (presale ${aidagPrice}) = 100 LSC coins at genesis · Bridge opens at mainnet
          </div>
        </div>
      </section>

      {/* ── JOIN THE NETWORK ─────────────────────────────────────────────── */}
      <section className="max-w-5xl mx-auto px-4 py-8 text-center">
        <div className="text-xs text-gray-500 tracking-widest uppercase mb-3">Join The Network</div>
        <h2 className="text-2xl font-bold mb-2">How do you want to join AIDAG Chain?</h2>
        <p className="text-gray-500 text-xs mb-8">Pick your path. Both go to the same secure presale flow on BSC.</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-[#0d1520] border border-cyan-700/40 rounded-2xl p-6 text-left">
            <div className="text-xs text-cyan-400 font-semibold mb-2 bg-cyan-900/30 px-2 py-0.5 rounded inline-block">RECOMMENDED</div>
            <h3 className="text-lg font-bold mb-1">Become a DAO Member</h3>
            <p className="text-xs text-gray-500 mb-4">Get full governance rights on every proposal, and join the SoulwareAI DAO Cell. One-time membership fee paid in BNB equivalent of $10.</p>
            <div className="flex gap-4 mb-4 text-xs">
              {[["$10", "Fee"], ["0.0156", "in BNB"], ["1+", "Vote Weight"]].map(([v, l]) => (
                <div key={l}><div className="font-bold text-white">{v}</div><div className="text-gray-500">{l}</div></div>
              ))}
            </div>
            <div className="space-y-1 mb-5 text-xs text-gray-400">
              {["✓ Governance rights on every proposal", "✓ Priority allocation on LSC Chain (2027)", "✓ DAO badge + on-chain member NFT (post-mainnet)"].map(p => (
                <div key={p}>{p}</div>
              ))}
            </div>
            <button className="w-full border border-cyan-500/40 text-cyan-400 hover:bg-cyan-900/20 py-3 rounded-xl text-sm font-semibold transition-colors">
              Continue as DAO Member →
            </button>
          </div>
          <div className="bg-[#0d1520] border border-gray-700 rounded-2xl p-6 text-left">
            <div className="text-xs text-gray-500 font-semibold mb-2 bg-gray-800 px-2 py-0.5 rounded inline-block">OPEN ACCESS</div>
            <h3 className="text-lg font-bold mb-1">Just Buy AIDAG Tokens</h3>
            <p className="text-xs text-gray-500 mb-4">No commitment, no membership. Choose any BNB amount and instantly receive AIDAG tokens at the live Stage 1 price of ${aidagPrice}.</p>
            <div className="flex gap-4 mb-4 text-xs">
              {[[`$${aidagPrice}`, "Stage 1"], ["$0.12", "Listing"], ["$50", "Min Buy"]].map(([v, l]) => (
                <div key={l}><div className="font-bold text-white">{v}</div><div className="text-gray-500">{l}</div></div>
              ))}
            </div>
            <div className="space-y-1 mb-5 text-xs text-gray-400">
              {["✓ Any amount from $50 upward, instantly", "✓ Real BSC transaction · BSCScan verifiable", "✓ Upgrade to DAO membership later anytime"].map(p => (
                <div key={p}>{p}</div>
              ))}
            </div>
            <button className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-bold py-3 rounded-xl text-sm transition-colors">
              Continue to Buy →
            </button>
          </div>
        </div>
      </section>

      {/* ── PRESALE ────────────────────────────────────────────────────────── */}
      <section className="max-w-5xl mx-auto px-4 py-8" id="presale">
        <div className="text-center mb-8">
          <div className="text-xs text-gray-500 tracking-widest uppercase mb-2">Token Presale</div>
          <h2 className="text-2xl font-bold">Buy AIDAG Token</h2>
          <p className="text-gray-500 text-xs mt-1">Stage 1 presale — ${aidagPrice} per AIDAG. Listing price: $0.12.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
          <div className="space-y-3">
            {[
              { stage: "Stage 1", price: `$${aidagPrice}`, status: "LIVE",      color: "border-yellow-500/50 bg-yellow-900/10" },
              { stage: "Stage 2", price: "$0.098",          status: "UPCOMING",  color: "border-gray-700 bg-transparent" },
              { stage: "Listing", price: "$0.12",           status: "TARGET",    color: "border-gray-700 bg-transparent" },
            ].map(({ stage, price, status, color }) => (
              <div key={stage} className={`border ${color} rounded-xl p-4 flex items-center justify-between`}>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-white">{stage}</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${status === "LIVE" ? "bg-green-900/50 text-green-400" : status === "UPCOMING" ? "bg-blue-900/30 text-blue-400" : "bg-gray-800 text-gray-400"}`}>{status}</span>
                  </div>
                  {status !== "LIVE" && <div className="text-xs text-gray-500 mt-0.5">{stage === "Stage 2" ? `From Stage 1: +26%` : "From Stage 1: +54%"}</div>}
                </div>
                <div className="text-xl font-bold text-white">{price}</div>
              </div>
            ))}
          </div>
          <PresaleCalculator bnbPrice={bnbPrice} aidagPrice={aidagPrice} />
        </div>
      </section>

      {/* ── TOKENOMICS ──────────────────────────────────────────────────────── */}
      <section className="max-w-5xl mx-auto px-4 py-8 text-center">
        <div className="text-xs text-gray-500 tracking-widest uppercase mb-2">Tokenomics</div>
        <h2 className="text-3xl font-extrabold mb-2">21,000,000 AIDAG — Fixed Forever.</h2>
        <p className="text-gray-500 text-xs mb-8">Mint devre dışı · Kurucu cüzdanı DEX/CEX listelemeden 1 yıl kilitli · DAO & SoulwareAI cüzdanı 18M AIDAG otonom yönetim · PinkSale · GemPad · DEX/CEX uyumlu</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
          <div className="space-y-3">
            {[
              { label: "DAO & SoulwareAI Cüzdanı", pct: "85.71%", val: "18,000,000", note: "Otonom dağıtım — presale, DEX/CEX likidite, stake, bonus", color: "bg-yellow-500" },
              { label: "Kurucu Kilidi",  pct: "14.29%", val: "3,000,000",  note: "DEX/CEX listelemeden itibaren 1 yıl kilitli · BSCScan'da doğrulanabilir", color: "bg-purple-500" },
            ].map(({ label, pct, val, note, color }) => (
              <div key={label} className="bg-[#0d1520] border border-gray-800 rounded-xl p-4 text-left">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className={`w-3 h-3 rounded-full ${color}`} />
                    <span className="text-sm font-semibold">{label}</span>
                  </div>
                  <span className="text-lg font-bold text-white">{pct}</span>
                </div>
                <div className="text-xs text-gray-500 mb-2">{note}</div>
                <div className="bg-gray-800 rounded-full h-1.5">
                  <div className={`${color} h-1.5 rounded-full`} style={{ width: pct }} />
                </div>
              </div>
            ))}
          </div>
          <div className="bg-[#0d1520] border border-gray-800 rounded-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-800 text-xs text-gray-400 text-left font-semibold">Complete Token Distribution</div>
            <table className="w-full text-xs text-left">
              <tbody>
                {[
                  ["Toplam Maksimum Arz",  "21,000,000 AIDAG (Sabit)"],
                  ["Kurucu Kilidi",        "3,000,000 AIDAG — 1 yıl (DEX/CEX listeden)"],
                  ["DAO & SoulwareAI",     "18,000,000 AIDAG — Otonom yönetim"],
                  ["LSC Coin Arzı",        "2,100,000,000 LSC (DAG zinciri)"],
                  ["Genesis Oranı",        "1 AIDAG = 100 LSC (mainnet açılışında otomatik)"],
                  ["Stage 1 Fiyat",        `$${aidagPrice}`],
                  ["Stage 2 Fiyat",        "$0.098"],
                  ["Listeleme Hedefi",     "$0.12"],
                  ["Mint Fonksiyonu",      "✕ Devre Dışı"],
                  ["Kontrat",              "V2 — PinkSale · GemPad · DEX/CEX uyumlu"],
                  ["Ağ",                   "BSC Chain 56 (BEP-20)"],
                ].map(([k, v]) => (
                  <tr key={k} className="border-b border-gray-800">
                    <td className="px-4 py-2.5 text-gray-500">{k}</td>
                    <td className="px-4 py-2.5 text-white">{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ── CHAIN PARAMETERS ───────────────────────────────────────────────── */}
      <section className="max-w-5xl mx-auto px-4 py-8">
        <div className="flex items-center gap-2 mb-4">
          <span className="text-yellow-400">🔒</span>
          <h3 className="text-base font-bold">Chain Parameters — Locked by SoulwareAI</h3>
        </div>
        <div className="bg-[#0d1520] border border-gray-800 rounded-2xl overflow-hidden">
          <table className="w-full text-xs">
            <tbody>
              {CHAIN_PARAMS.map(([k, v]) => (
                <tr key={k} className="border-b border-gray-800">
                  <td className="px-4 py-2.5 text-gray-500 w-44">{k}</td>
                  <td className="px-4 py-2.5 text-green-400 font-mono">{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* ── BUILD MODULES ──────────────────────────────────────────────────── */}
      <section className="max-w-5xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-gray-500 mb-1">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse inline-block" />
              <span className="tracking-widest uppercase">SoulwareAI Build Modules</span>
            </div>
            <div className="text-gray-600 text-xs">Genesis launch: 2026-04-17 · Progress is real-time</div>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {BUILD_MODULES.map((m) => (
            <div key={m.id} className="bg-[#0d1520] border border-gray-800 rounded-xl p-4">
              <div className="flex items-center justify-between mb-1">
                <div className="font-semibold text-sm text-white">{m.name}</div>
                <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                  m.status === "complete" ? "bg-green-900/50 text-green-400" :
                  m.status === "active"   ? "bg-cyan-900/30 text-cyan-400" :
                  m.status === "building" ? "bg-yellow-900/30 text-yellow-400" :
                  "bg-gray-800 text-gray-500"}`}>{m.status.toUpperCase()}</span>
              </div>
              <div className="text-[10px] text-gray-500 mb-2">{m.cell} · {m.lang}</div>
              <div className="bg-gray-800 rounded-full h-1.5">
                <div className={`h-1.5 rounded-full transition-all ${
                  m.status === "complete" ? "bg-green-500" :
                  m.status === "active"   ? "bg-cyan-500" :
                  m.status === "building" ? "bg-yellow-500" : "bg-gray-700"}`}
                  style={{ width: `${m.progress}%` }} />
              </div>
              <div className="text-right text-[10px] text-gray-600 mt-1">{m.progress}%</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── ROADMAP ────────────────────────────────────────────────────────── */}
      <section className="max-w-5xl mx-auto px-4 py-8">
        <div className="text-center mb-8">
          <div className="text-xs text-gray-500 tracking-widest uppercase mb-2">Roadmap</div>
          <h2 className="text-2xl font-extrabold">From BSC Token to Full DAG Blockchain</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {ROADMAP.map((phase) => (
            <div key={phase.q} className="bg-[#0d1520] border border-gray-800 rounded-xl p-5">
              <div className="text-xs font-semibold mb-1" style={{ color: phase.color }}>{phase.q}</div>
              <div className="font-bold text-sm mb-3">{phase.title}</div>
              <div className="space-y-1.5">
                {phase.items.map(item => (
                  <div key={item} className="flex items-start gap-2 text-xs">
                    <span style={{ color: phase.color }} className="mt-0.5 shrink-0">{phase.done ? "✓" : "○"}</span>
                    <span className={phase.done ? "text-gray-300" : "text-gray-500"}>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── FAQ ──────────────────────────────────────────────────────────────── */}
      <section className="max-w-3xl mx-auto px-4 py-8">
        <div className="text-center mb-6">
          <div className="text-xs text-gray-500 tracking-widest uppercase mb-2">FAQ</div>
          <h2 className="text-xl font-bold">Frequently Asked Questions</h2>
        </div>
        <div className="space-y-2">
          {FAQS.map((faq, i) => (
            <div key={i} className="bg-[#0d1520] border border-gray-800 rounded-xl overflow-hidden">
              <button
                onClick={() => setOpenFaq(openFaq === i ? null : i)}
                className="w-full flex items-center justify-between px-4 py-3 text-sm text-left hover:bg-white/2 transition-colors"
              >
                <span className="font-medium">{faq.q}</span>
                <span className="text-gray-500 ml-4">{openFaq === i ? "−" : "+"}</span>
              </button>
              {openFaq === i && (
                <div className="px-4 pb-4 text-xs text-gray-400 leading-relaxed border-t border-gray-800 pt-3">
                  {faq.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* ── CTA FOOTER ─────────────────────────────────────────────────────── */}
      <section className="max-w-5xl mx-auto px-4 py-12 text-center">
        <div className="text-xs text-gray-500 uppercase tracking-widest mb-4">◈</div>
        <h2 className="text-2xl md:text-3xl font-extrabold mb-3">Join the Autonomous Revolution</h2>
        <p className="text-gray-500 text-sm mb-8">
          AIDAG Token (BSC) + LSC Coin (DAG 2027) — one ecosystem, governed entirely by SoulwareAI, the chain's own intelligence.
        </p>
        <div className="flex flex-wrap gap-3 justify-center">
          <a href="#presale" className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold px-8 py-3 rounded-full text-sm transition-colors">
            💰 Buy AIDAG Now — ${aidagPrice}
          </a>
          <Link href="/governance" className="border border-cyan-500/40 text-cyan-400 hover:bg-cyan-900/20 px-8 py-3 rounded-full text-sm transition-colors">
            Join DAO Governance
          </Link>
          <Link href="/explorer" className="border border-purple-500/40 text-purple-400 hover:bg-purple-900/20 px-8 py-3 rounded-full text-sm transition-colors">
            ◎ LSC Chain 2027
          </Link>
        </div>
      </section>

      {/* ── SITE FOOTER ────────────────────────────────────────────────────── */}
      <footer className="border-t border-gray-800 py-10">
        <div className="max-w-6xl mx-auto px-4 grid grid-cols-2 md:grid-cols-4 gap-8 text-xs text-gray-500">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center text-white text-xs font-bold">A</div>
              <div>
                <div className="text-white text-xs font-bold">AIDAG DAO</div>
                <div className="text-[9px] text-gray-600">World's first fully autonomous chain ecosystem.</div>
              </div>
            </div>
            <div className="text-[10px]">SoulwareAI — AIDAG Chain Brain — Fully Autonomous</div>
          </div>
          <div>
            <div className="text-white font-semibold mb-2">Protocol</div>
            <div className="space-y-1.5">
              {["AIDAG Token (BSCScan ↗)", "DAO Governance", "Presale Platform", "LSC Chain Dashboard"].map(l => (
                <div key={l} className="hover:text-white cursor-pointer">{l}</div>
              ))}
            </div>
          </div>
          <div>
            <div className="text-white font-semibold mb-2">Resources</div>
            <div className="space-y-1.5">
              {["SoulwareAI Chat", "LSC Whitepaper", "GitHub Repository ↗", "BSCScan Contract ↗", "SoulwareAI Dev Log"].map(l => (
                <div key={l} className="hover:text-white cursor-pointer">{l}</div>
              ))}
            </div>
          </div>
          <div>
            <div className="text-white font-semibold mb-2">Community</div>
            <div className="space-y-1.5">
              {["Telegram Global ↗", "Twitter / X ↗", "GitHub Issues ↗", "10+ Languages"].map(l => (
                <div key={l} className="hover:text-white cursor-pointer">{l}</div>
              ))}
            </div>
          </div>
        </div>
        <div className="max-w-6xl mx-auto px-4 mt-8 pt-4 border-t border-gray-800 flex flex-wrap justify-between text-[10px] text-gray-700">
          <span>© 2025 AIDAG DAO · 0xe48B6...721041 · SoulwareAI — AIDAG Chain Brain — Fully Autonomous</span>
          <span className="flex gap-4">
            <span className="hover:text-gray-500 cursor-pointer">Privacy</span>
            <span className="hover:text-gray-500 cursor-pointer">Terms</span>
          </span>
        </div>
      </footer>
    </div>
  );
}
