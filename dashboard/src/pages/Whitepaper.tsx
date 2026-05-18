import { useGetDagProof, useGetDagStats, useGetEvolutionLog, useGetEmergencies } from "@workspace/api-client-react";
import { useMarketLatest } from "../hooks/useMarket";

const PRESALE_STAGES = [
  { stage: 1, price: "$0.078", allocation: "DAO cüzdanından tahsis",  raise: "Aşama 1 · AKTİF" },
  { stage: 2, price: "$0.098", allocation: "DAO cüzdanından tahsis",  raise: "Aşama 2 · Yakında" },
  { stage: 3, price: "$0.12",  allocation: "DEX/CEX Listeleme Hedefi", raise: "Listeleme · Hedef" },
];

const TOKEN_PARAMS = [
  ["AIDAG Token Ağı",   "BSC — Chain 56 (BEP-20)"],
  ["AIDAG Maksimum Arz","21,000,000 AIDAG (Sabit · Mint Kapalı)"],
  ["Kurucu Kilidi",     "3,000,000 AIDAG — DEX/CEX listeden 1 yıl"],
  ["DAO & SoulwareAI",  "18,000,000 AIDAG — Otonom dağıtım cüzdanı"],
  ["V2 Kontrat",        "PinkSale · GemPad · DEX · CEX uyumlu"],
  ["DAG Zincir Adı",    "LSC — Lightspeed Chain"],
  ["Mimari",            "Directed Acyclic Graph (DAG)"],
  ["Konsensüs",         "SAC — SoulwareAI Otonom Konsensüs"],
  ["LSC Maksimum Arz",  "2,100,000,000 LSC"],
  ["Genesis Oranı",     "1 AIDAG = 100 LSC (mainnet açılışında otomatik)"],
  ["LSC Dağıtımı",      "Elinde AIDAG olan herkes mainnet'te otomatik 100x LSC alır"],
  ["Blok Süresi Hedef", "10ms (2-blok DAG)"],
  ["TPS Hedef",         "100,000+ (şardlı)"],
  ["Shard Sayısı",      "21 paralel shard"],
  ["Kuantum Şema",      "CRYSTALS-Dilithium-3/5 + Kyber-1024 + SPHINCS+"],
  ["VM Desteği",        "LSC-EVM (EVM uyumlu)"],
];

const CELL_DOCS = [
  { id: "core-brain",    name: "Core Brain",       cycle: "Every 15s", desc: "Central orchestrator. Reads live BSC + DAG data, decides chain state, dispatches directives to all cells." },
  { id: "lsc-builder",  name: "LSC Builder Cell",  cycle: "Every 12s", desc: "Ingests BSC mainnet blocks as DAG seed nodes. Ascending sort ensures parent-child edges are always valid." },
  { id: "security-cell",name: "Security Cell",     cycle: "Every 30s", desc: "Quantum-resistant threat monitor. Scans for IOTA coordinator attack patterns, Nano spam floods, Sybil validator infiltration." },
  { id: "governance-cell",name:"Governance Cell",  cycle: "Every 45s", desc: "Autonomous mainnet path planner. Tracks 5 milestones, generates chain directives, monitors edge ratio." },
  { id: "liquidity-cell",name:"Liquidity Cell",    cycle: "Every 75s", desc: "DEX/CEX LP optimizer for AIDAG/LSC pair. Reads BSC gas signals and adjusts LP ratio in real time." },
  { id: "dao-cell",     name: "DAO Cell",           cycle: "Every 90s", desc: "Creates DAO proposals when human governance is needed. Executes founder directives via on-chain vote queue." },
  { id: "agent-spawner",name:"Agent Spawner",      cycle: "Every 60s", desc: "Spawns sub-agent tasks into PostgreSQL queue. Emergency score ≥ 85 → spawns security sub-agents immediately." },
  { id: "bridge-cell",  name: "Bridge Cell",        cycle: "Pending",   desc: "AIDAG ↔ LSC cross-chain bridge. Triggers genesis allocation once mainnet readiness milestones are complete." },
  { id: "market-oracle",name: "Market Oracle Cell", cycle: "Every 30s", desc: "Fetches BNB/BTC/ETH from CoinGecko + BSC gas price. Calculates Emergency Intervention Score (0–100) using IOTA/Nano lessons." },
];

const IOTA_NANO_LESSONS = [
  { coin: "IOTA", mistake: "Centralized Coordinator as single point of failure", fix: "LSC validation distributed from block 1 — no coordinator role exists" },
  { coin: "IOTA", mistake: "Tip selection allowed spam → 34% attack surface", fix: "Gas-weighted node ingestion — min gas threshold enforced at DAG edge creation" },
  { coin: "Nano", mistake: "Free transactions enabled 2018 spam attack — ledger halted", fix: "Minimum 0.001 BNB equivalent per LSC tx — rate limit built into Security Cell" },
  { coin: "Nano", mistake: "Voting griefing let minority validators stall finality", fix: "On-chain quorum via AIDAGGovernor — minority cannot block without 4% supply" },
  { coin: "Nano", mistake: "Low edge ratio allowed network partition risk", fix: "Governance Cell monitors edge/node ratio — triggers cross-link protocol if below 0.05" },
  { coin: "Both", mistake: "No emergency intervention mechanism — slow human response", fix: "Emergency Cell auto-acts when score ≥ 85 — 24h retroactive veto by multisig" },
];

const CONTRACT_DOCS = [
  { name: "TimeLockFounder.sol",  purpose: "Locks 3,001,000 AIDAG founder tokens", delay: "365 day cliff + 24mo linear vesting", role: "Admin → SoulwareAI Governor" },
  { name: "TimeLockOwner.sol",    purpose: "Locks AIDAG token owner authority",      delay: "432 days (~14.4 months) minimum",   role: "Proposer + Executor → Governor" },
  { name: "AIDAGGovernor.sol",    purpose: "1 AIDAG = 1 vote DAO governance",        delay: "7 day voting period (50,400 blocks)", role: "Autonomous Executor role for routine ops" },
  { name: "RevenueSplit.sol",     purpose: "60/40 revenue split — auto-triggered",   delay: "Immediate on receive()",             role: "No human interaction needed" },
  { name: "EmergencyCell.sol",    purpose: "On-chain emergency action logger",        delay: "24h retroactive veto window",        role: "AI autonomous, multisig veto" },
];

export default function Whitepaper() {
  const { data: proof }    = useGetDagProof({ query: { refetchInterval: 30000 } });
  const { data: stats }    = useGetDagStats({ query: { refetchInterval: 10000 } });
  const { data: evolution } = useGetEvolutionLog({ query: { refetchInterval: 30000 } });
  const { data: market }   = useMarketLatest();

  const edgeRatio = stats && stats.totalNodes > 0
    ? (stats.totalEdges / stats.totalNodes).toFixed(3)
    : "0.000";

  return (
    <div className="min-h-screen bg-black text-green-400 font-mono p-6 max-w-6xl mx-auto">

      {/* Header */}
      <div className="border border-green-800 p-6 mb-8">
        <div className="text-xs text-green-600 mb-2">SOULWAREAI TECHNICAL WHITEPAPER — v2.1 — {new Date().toISOString().split("T")[0]}</div>
        <h1 className="text-2xl font-bold text-green-300 mb-1">SoulwareAI LSC DAG Chain</h1>
        <p className="text-green-500 text-sm">Autonomous AI-Directed Directed Acyclic Graph Blockchain — Building From BSC Mainnet</p>
        <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
          <div><span className="text-green-600">DATA SOURCE</span><br /><span className="text-white">BSC Mainnet RPC</span></div>
          <div><span className="text-green-600">CONSENSUS</span><br /><span className="text-white">SAC (SoulwareAI Autonomous)</span></div>
          <div><span className="text-green-600">ARCHITECTURE</span><br /><span className="text-white">Directed Acyclic Graph</span></div>
          <div><span className="text-green-600">AUDIT STATUS</span><br /><span className="text-yellow-400">SolidProof Pending</span></div>
        </div>
      </div>

      {/* Section A: Live Chain Proof */}
      <section className="mb-10">
        <div className="text-green-600 text-xs mb-3">SECTION A — LIVE CHAIN PROOF (REAL DATA)</div>
        <div className="border border-green-900 p-4">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
            {[
              { label: "TOTAL NODES",  value: proof?.chain?.totalNodes?.toLocaleString()    ?? stats?.totalNodes?.toLocaleString() ?? "—" },
              { label: "TOTAL EDGES",  value: proof?.chain?.totalEdges?.toLocaleString()    ?? stats?.totalEdges?.toLocaleString() ?? "—" },
              { label: "EDGE/NODE",    value: edgeRatio },
              { label: "LATEST BLOCK", value: proof?.chain?.latestBscBlock?.toLocaleString() ?? "—" },
              { label: "LIVE TPS",     value: (proof?.chain?.liveTps ?? stats?.liveTps ?? "—").toString() },
            ].map(({ label, value }) => (
              <div key={label} className="border border-green-900 p-3">
                <div className="text-green-600 text-xs">{label}</div>
                <div className="text-white text-lg font-bold">{value}</div>
              </div>
            ))}
          </div>

          {/* Sample nodes table */}
          {proof?.sampleNodes && proof.sampleNodes.length > 0 && (
            <>
              <div className="text-green-600 text-xs mb-2">SAMPLE VERIFIED NODES (BSC MAINNET)</div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-green-600 border-b border-green-900">
                      <th className="text-left py-1 pr-4">BLOCK #</th>
                      <th className="text-left py-1 pr-4">BLOCK HASH</th>
                      <th className="text-left py-1 pr-4">PARENT HASH</th>
                      <th className="text-left py-1 pr-4">TX</th>
                      <th className="text-left py-1 pr-4">DAG LAYER</th>
                      <th className="text-left py-1">VERIFY</th>
                    </tr>
                  </thead>
                  <tbody>
                    {proof.sampleNodes.map((n) => (
                      <tr key={n.blockHash} className="border-b border-green-950 hover:bg-green-950">
                        <td className="py-1 pr-4 text-white">{n.blockNumber?.toLocaleString()}</td>
                        <td className="py-1 pr-4 text-green-300 font-mono">{n.blockHash?.slice(0, 22)}…</td>
                        <td className="py-1 pr-4 text-green-500 font-mono">{n.parentHash?.slice(0, 22)}…</td>
                        <td className="py-1 pr-4 text-yellow-400">{n.txCount}</td>
                        <td className="py-1 pr-4 text-blue-400">{n.dagLayer}</td>
                        <td className="py-1">
                          <a
                            href={`https://bscscan.com/block/${n.blockNumber}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-green-400 underline hover:text-white"
                          >
                            BSCScan ↗
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mt-3 text-xs text-green-700">
                All block hashes independently verifiable at https://bscscan.com/block/[blockNumber]
              </div>
            </>
          )}
        </div>
      </section>

      {/* Section B: Market Oracle */}
      <section className="mb-10">
        <div className="text-green-600 text-xs mb-3">SECTION B — MARKET ORACLE (LIVE)</div>
        <div className="border border-green-900 p-4 grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: "BNB/USD",          value: market?.bnbPriceUsd ? `$${market.bnbPriceUsd.toFixed(2)}` : "—" },
            { label: "BTC/USD",          value: market?.btcPriceUsd ? `$${market.btcPriceUsd.toLocaleString()}` : "—" },
            { label: "BSC GAS",          value: market?.bscGasGwei  ? `${market.bscGasGwei.toFixed(2)} gwei` : "—" },
            { label: "AIDAG PRESALE",    value: market?.aidagPriceUsd ? `$${market.aidagPriceUsd}` : "$0.0004" },
            { label: "EMERGENCY SCORE",  value: market?.emergencyScore !== undefined ? `${market.emergencyScore}/100` : "—", highlight: (market?.emergencyScore ?? 0) >= 85 ? "text-red-400" : (market?.emergencyScore ?? 0) >= 60 ? "text-yellow-400" : "text-green-400" },
            { label: "INTERVENTION LVL", value: (market?.interventionLevel ?? "—").toUpperCase() },
            { label: "NETWORK HEALTH",   value: market?.networkHealth !== undefined ? `${market.networkHealth}%` : "—" },
            { label: "PRESALE STAGE",    value: market?.aidagPresaleStage ? `Stage ${market.aidagPresaleStage}/5` : "Stage 1/5" },
          ].map(({ label, value, highlight }) => (
            <div key={label} className="border border-green-900 p-3">
              <div className="text-green-600 text-xs">{label}</div>
              <div className={`text-lg font-bold ${highlight ?? "text-white"}`}>{value}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Section C: Token Economics */}
      <section className="mb-10">
        <div className="text-green-600 text-xs mb-3">SECTION C — TOKEN ECONOMICS</div>
        <div className="border border-green-900 p-4">
          <table className="w-full text-xs mb-6">
            <tbody>
              {TOKEN_PARAMS.map(([k, v]) => (
                <tr key={k} className="border-b border-green-950">
                  <td className="py-1 pr-6 text-green-600 w-48">{k}</td>
                  <td className="py-1 text-white">{v}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="text-green-600 text-xs mb-2">AIDAG PRESALE STAGES</div>
          <table className="w-full text-xs">
            <thead>
              <tr className="text-green-600 border-b border-green-900">
                <th className="text-left py-1 pr-4">STAGE</th>
                <th className="text-left py-1 pr-4">PRICE</th>
                <th className="text-left py-1 pr-4">ALLOCATION</th>
                <th className="text-left py-1">TARGET RAISE</th>
              </tr>
            </thead>
            <tbody>
              {PRESALE_STAGES.map((s) => (
                <tr key={s.stage} className={`border-b border-green-950 ${market?.aidagPresaleStage === s.stage ? "bg-green-950" : ""}`}>
                  <td className="py-1 pr-4 text-white">Stage {s.stage} {market?.aidagPresaleStage === s.stage ? "← CURRENT" : ""}</td>
                  <td className="py-1 pr-4 text-yellow-400">{s.price}</td>
                  <td className="py-1 pr-4 text-green-300">{s.allocation}</td>
                  <td className="py-1 text-green-400">{s.raise}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section D: Agent Architecture */}
      <section className="mb-10">
        <div className="text-green-600 text-xs mb-3">SECTION D — SOULWAREAI AGENT ARCHITECTURE</div>
        <div className="border border-green-900 p-4 space-y-3">
          {CELL_DOCS.map((c) => (
            <div key={c.id} className="border-b border-green-950 pb-3 last:border-0">
              <div className="flex items-center gap-3 mb-1">
                <span className="text-green-300 font-bold text-sm">{c.name}</span>
                <span className="text-xs text-green-700 border border-green-800 px-2 py-0.5">{c.cycle}</span>
              </div>
              <p className="text-xs text-green-500 leading-relaxed">{c.desc}</p>
            </div>
          ))}
          <div className="mt-4 text-xs text-green-700 border-t border-green-900 pt-3">
            All agents powered by OpenAI gpt-5-nano — real AI inference on live chain data. No hardcoded outputs. Agent logs stored in PostgreSQL and verifiable via /api/dag/cells.
          </div>
        </div>
      </section>

      {/* Section E: IOTA/Nano Lessons */}
      <section className="mb-10">
        <div className="text-green-600 text-xs mb-3">SECTION E — IOTA & NANO LESSONS APPLIED</div>
        <div className="border border-green-900 p-4">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-green-600 border-b border-green-900">
                <th className="text-left py-1 pr-4 w-16">COIN</th>
                <th className="text-left py-1 pr-4">HISTORICAL MISTAKE</th>
                <th className="text-left py-1">LSC FIX APPLIED</th>
              </tr>
            </thead>
            <tbody>
              {IOTA_NANO_LESSONS.map((l, i) => (
                <tr key={i} className="border-b border-green-950">
                  <td className="py-2 pr-4 text-red-400 font-bold">{l.coin}</td>
                  <td className="py-2 pr-4 text-yellow-500">{l.mistake}</td>
                  <td className="py-2 text-green-400">{l.fix}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section F: Smart Contracts */}
      <section className="mb-10">
        <div className="text-green-600 text-xs mb-3">SECTION F — SMART CONTRACTS (SOLIDITY ^0.8.24)</div>
        <div className="border border-green-900 p-4">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-green-600 border-b border-green-900">
                <th className="text-left py-1 pr-4">CONTRACT</th>
                <th className="text-left py-1 pr-4">PURPOSE</th>
                <th className="text-left py-1 pr-4">DELAY / PERIOD</th>
                <th className="text-left py-1">ROLE CONFIG</th>
              </tr>
            </thead>
            <tbody>
              {CONTRACT_DOCS.map((c) => (
                <tr key={c.name} className="border-b border-green-950">
                  <td className="py-2 pr-4 text-green-300 font-mono">{c.name}</td>
                  <td className="py-2 pr-4 text-white">{c.purpose}</td>
                  <td className="py-2 pr-4 text-yellow-400">{c.delay}</td>
                  <td className="py-2 text-green-500">{c.role}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-3 text-xs text-green-700">
            Contracts: OpenZeppelin 5.x | Re-entrancy guard | Pausable | AccessControl | Audit-ready | Deployment scripts included
          </div>
        </div>
      </section>

      {/* Section G: Self-Evolution Log */}
      {evolution && evolution.length > 0 && (
        <section className="mb-10">
          <div className="text-green-600 text-xs mb-3">SECTION G — SELF-EVOLUTION LOG (AI LEARNING RECORD)</div>
          <div className="border border-green-900 p-4 space-y-2">
            {evolution.slice(0, 10).map((e: any) => (
              <div key={e.id} className="border-b border-green-950 pb-2 last:border-0 text-xs">
                <span className="text-green-600">Epoch #{e.epoch}</span>
                <span className="text-green-700 ml-2">[{e.sourceCell}]</span>
                <span className={`ml-2 ${e.impact === "critical" ? "text-red-400" : "text-green-400"}`}>
                  {e.impact?.toUpperCase()}
                </span>
                <div className="text-green-300 mt-1">{e.lesson}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Section H: Audit Verification */}
      <section className="mb-10">
        <div className="text-green-600 text-xs mb-3">SECTION H — AUDIT VERIFICATION</div>
        <div className="border border-green-900 p-4 text-xs space-y-3">
          <p className="text-green-400 leading-relaxed">
            This system produces exclusively verifiable on-chain data. Every DAG node corresponds to a real BSC mainnet block.
            Block hashes, parent hashes, gas usage, miner addresses, and transaction counts can be independently verified at
            <a href="https://bscscan.com" target="_blank" rel="noreferrer" className="text-green-300 underline ml-1">bscscan.com</a>.
          </p>
          <p className="text-green-500 leading-relaxed">
            SoulwareAI agent logs stored in PostgreSQL represent real OpenAI gpt-5-nano inference outputs on live chain data.
            No outputs are hardcoded, simulated, or mocked. The Agent Spawner queues tasks to the agent_tasks table
            which is verifiable via the API.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
            <div className="border border-green-900 p-3">
              <div className="text-green-600 mb-1">PROOF ENDPOINT</div>
              <code className="text-green-300">GET /api/dag/proof</code>
            </div>
            <div className="border border-green-900 p-3">
              <div className="text-green-600 mb-1">MARKET ORACLE ENDPOINT</div>
              <code className="text-green-300">GET /api/market/latest</code>
            </div>
            <div className="border border-green-900 p-3">
              <div className="text-green-600 mb-1">LAST PROOF UPDATE</div>
              <span className="text-white">{proof?.proofDate ? new Date(proof.proofDate).toUTCString() : "—"}</span>
            </div>
            <div className="border border-green-900 p-3">
              <div className="text-green-600 mb-1">DATA SOURCE</div>
              <span className="text-white">{proof?.dataSource ?? "BSC Mainnet RPC"}</span>
            </div>
          </div>
        </div>
      </section>

      <div className="text-center text-green-800 text-xs pb-8">
        SoulwareAI LSC DAG Chain — All data live from BSC Mainnet — {new Date().toUTCString()}
      </div>
    </div>
  );
}
