import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useSendTransaction } from "wagmi";
import { parseEther } from "viem";
import { useWalletAuth } from "../hooks/useWalletAuth";
import { useMarketLatest } from "../hooks/useMarket";
import WalletButton from "../components/WalletButton";

const STAGE1_PRICE = 0.078;
const STAGE2_PRICE = 0.098;
const LISTING_PRICE = 0.12;

const STAGES = [
  { key: "stage1", price: STAGE1_PRICE, supply: 3_000_000,  label: "Stage 1", active: true  },
  { key: "stage2", price: STAGE2_PRICE, supply: 5_000_000,  label: "Stage 2", active: false },
  { key: "listing",price: LISTING_PRICE,supply: 13_000_000, label: "Listing", active: false },
];

const FEATURES = [
  { icon: "⬡", title: "21,000,000 AIDAG", desc: "Fixed total supply — mint permanently disabled" },
  { icon: "🔒", title: "Founder Lock", desc: "3,000,000 AIDAG locked 1 year from DEX/CEX listing" },
  { icon: "🤝", title: "DAO & SoulwareAI", desc: "18,000,000 AIDAG for autonomous DAO governance" },
  { icon: "⚡", title: "1 AIDAG = 100 LSC", desc: "Automatic genesis ratio on mainnet launch" },
  { icon: "✅", title: "PinkSale + GemPad", desc: "Presale on both launchpads — KYC & audited" },
  { icon: "🛡️", title: "SolidProof Audit", desc: "Smart contract audited — results public" },
];

export default function Presale() {
  const { t } = useTranslation();
  const { isVerified, address } = useWalletAuth();
  const { data: market } = useMarketLatest();
  const { sendTransaction, isPending: isSending } = useSendTransaction();

  const [bnbAmount, setBnbAmount] = useState("");
  const [txHash, setTxHash] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const bnbPrice = market?.bnbPriceUsd ?? 642;
  const currentStagePrice = STAGE1_PRICE;
  const aidagAmount = bnbAmount
    ? ((parseFloat(bnbAmount) * bnbPrice) / currentStagePrice).toFixed(2)
    : "0";

  function handleBuy() {
    if (!isVerified || !address || !bnbAmount || parseFloat(bnbAmount) <= 0) return;
    setErr(null);
    const PRESALE_CONTRACT = import.meta.env.VITE_PRESALE_CONTRACT as string | undefined;
    if (!PRESALE_CONTRACT) {
      setErr("Presale contract not yet deployed. Check back soon or visit PinkSale / GemPad.");
      return;
    }
    sendTransaction(
      { to: PRESALE_CONTRACT as `0x${string}`, value: parseEther(bnbAmount), chainId: 56 },
      {
        onSuccess: (hash) => setTxHash(hash),
        onError:   (e)    => setErr(e.message),
      },
    );
  }

  return (
    <div className="min-h-screen bg-[#050a14] text-white">
      {/* Hero */}
      <div className="border-b border-cyan-900/20 bg-gradient-to-b from-[#080e1a] to-[#050a14]">
        <div className="max-w-6xl mx-auto px-4 py-16 text-center">
          <div className="inline-flex items-center gap-2 bg-yellow-500/10 border border-yellow-500/30 text-yellow-400 text-xs font-mono px-4 py-1.5 rounded-full mb-6">
            <span className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse" />
            {t("presale.stage1")} — {t("presale.stage1Price")} / AIDAG
          </div>
          <h1 className="text-4xl md:text-5xl font-bold mb-4 bg-gradient-to-r from-cyan-300 via-white to-yellow-300 bg-clip-text text-transparent">
            {t("presale.title")}
          </h1>
          <p className="text-gray-400 text-lg max-w-2xl mx-auto mb-8">
            {t("presale.totalSupply")} · {t("presale.lscRatio")}
          </p>

          {/* Stage Progress */}
          <div className="flex flex-col sm:flex-row items-stretch justify-center gap-4 max-w-2xl mx-auto">
            {STAGES.map((s) => (
              <div
                key={s.key}
                className={`flex-1 rounded-xl border p-4 text-center ${
                  s.active
                    ? "border-yellow-500/50 bg-yellow-900/10"
                    : "border-gray-700/50 bg-gray-900/30 opacity-50"
                }`}
              >
                {s.active && (
                  <div className="text-[10px] text-yellow-400 font-mono mb-1 uppercase tracking-widest">● Active</div>
                )}
                <div className="text-lg font-bold text-white">${s.price}</div>
                <div className="text-xs text-gray-400">{s.label}</div>
                <div className="text-[11px] text-gray-600 mt-1">{s.supply.toLocaleString()} AIDAG</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-12 grid grid-cols-1 lg:grid-cols-2 gap-8">

        {/* ─── Buy Panel ───────────────────────────────────────────────── */}
        <div className="bg-[#0a1628] border border-cyan-900/30 rounded-2xl p-6">
          <div className="text-xs font-mono text-cyan-500 mb-4 uppercase tracking-widest">
            {t("presale.buyWith")} · BSC Mainnet
          </div>

          {!isVerified ? (
            <div className="text-center py-8">
              <div className="text-4xl mb-4">⬡</div>
              <div className="text-white font-semibold mb-2">{t("presale.connectFirst")}</div>
              <div className="text-gray-400 text-sm mb-6">Connect and sign to participate in the AIDAG presale</div>
              <div className="flex justify-center">
                <WalletButton />
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="bg-green-900/20 border border-green-700/30 rounded-lg px-3 py-2 text-xs font-mono text-green-400 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-green-400" />
                {address?.slice(0, 8)}...{address?.slice(-6)} — {t("wallet.verified")}
              </div>

              {/* BNB Input */}
              <div>
                <label className="text-xs text-gray-400 block mb-1.5">{t("presale.amount")} (BNB)</label>
                <input
                  type="number"
                  value={bnbAmount}
                  onChange={e => setBnbAmount(e.target.value)}
                  placeholder="0.0"
                  min="0"
                  step="0.01"
                  className="w-full bg-[#050a14] border border-cyan-900/40 rounded-lg px-4 py-3 text-white text-lg font-mono focus:border-cyan-500/60 focus:outline-none"
                />
                <div className="text-xs text-gray-500 mt-1">≈ ${(parseFloat(bnbAmount || "0") * bnbPrice).toFixed(2)} USD</div>
              </div>

              {/* AIDAG Output */}
              <div className="bg-[#050a14] border border-yellow-900/30 rounded-lg px-4 py-3">
                <div className="text-xs text-gray-400 mb-1">{t("presale.youGet")}</div>
                <div className="text-2xl font-bold text-yellow-400 font-mono">{parseFloat(aidagAmount).toLocaleString()}</div>
                <div className="text-xs text-gray-500">AIDAG · Stage 1 @ $0.078</div>
                <div className="text-xs text-cyan-600 mt-1">
                  + {(parseFloat(aidagAmount) * 100).toLocaleString()} LSC at genesis
                </div>
              </div>

              {err && (
                <div className="bg-red-900/20 border border-red-700/30 rounded-lg px-3 py-2 text-xs text-red-400">
                  ⚠ {err}
                </div>
              )}

              {txHash && (
                <a
                  href={`https://bscscan.com/tx/${txHash}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block bg-green-900/20 border border-green-700/30 rounded-lg px-3 py-2 text-xs text-green-400 hover:text-green-300 text-center"
                >
                  ✓ TX: {txHash.slice(0, 12)}...{txHash.slice(-8)} — View on BSCScan ↗
                </a>
              )}

              <button
                onClick={handleBuy}
                disabled={buying || !bnbAmount || parseFloat(bnbAmount) <= 0}
                className="w-full bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-400 hover:to-orange-400 disabled:opacity-50 text-black font-bold py-3 rounded-xl text-sm transition-all"
              >
                {buying ? t("presale.buying") : t("presale.buy")}
              </button>

              <div className="text-[11px] text-gray-600 text-center">
                BSC Mainnet · {t("presale.contractVerified")}
              </div>
            </div>
          )}
        </div>

        {/* ─── Info Panel ──────────────────────────────────────────────── */}
        <div className="space-y-6">
          {/* Tokenomics */}
          <div className="bg-[#0a1628] border border-cyan-900/30 rounded-2xl p-6">
            <div className="text-xs font-mono text-cyan-500 mb-4 uppercase tracking-widest">Tokenomics</div>
            <div className="space-y-3">
              {[
                { label: "Total Supply",           value: "21,000,000 AIDAG", color: "text-white" },
                { label: "Founder Lock (1 year)",  value: "3,000,000 AIDAG",  color: "text-orange-400" },
                { label: "DAO & SoulwareAI",       value: "18,000,000 AIDAG", color: "text-cyan-400" },
                { label: "Stage 1 Price",           value: "$0.078",           color: "text-yellow-400" },
                { label: "Stage 2 Price",           value: "$0.098",           color: "text-yellow-300" },
                { label: "Listing Price",           value: "$0.12",            color: "text-green-400" },
                { label: "LSC Supply",              value: "2,100,000,000 LSC",color: "text-purple-400" },
                { label: "Genesis Ratio",           value: "1 AIDAG = 100 LSC",color: "text-pink-400" },
              ].map(row => (
                <div key={row.label} className="flex justify-between items-center text-sm border-b border-gray-800/50 pb-2">
                  <span className="text-gray-400">{row.label}</span>
                  <span className={`font-mono font-semibold ${row.color}`}>{row.value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Launchpads */}
          <div className="bg-[#0a1628] border border-cyan-900/30 rounded-2xl p-6">
            <div className="text-xs font-mono text-cyan-500 mb-4 uppercase tracking-widest">Launchpad Partners</div>
            <div className="grid grid-cols-2 gap-3">
              {[
                { name: "PinkSale", desc: "KYC Verified", color: "border-pink-700/40 text-pink-400", icon: "🌸" },
                { name: "GemPad",  desc: "Audit Ready",   color: "border-blue-700/40 text-blue-400",  icon: "💎" },
                { name: "BSCScan", desc: "Contract Verified", color: "border-yellow-700/40 text-yellow-400", icon: "🔍" },
                { name: "SolidProof", desc: "Security Audit", color: "border-green-700/40 text-green-400", icon: "🛡️" },
              ].map(p => (
                <div key={p.name} className={`border rounded-xl p-3 text-center ${p.color}`}>
                  <div className="text-2xl mb-1">{p.icon}</div>
                  <div className="font-bold text-xs">{p.name}</div>
                  <div className="text-[10px] opacity-70 mt-0.5">{p.desc}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Features Grid */}
      <div className="max-w-6xl mx-auto px-4 pb-16">
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {FEATURES.map(f => (
            <div key={f.title} className="bg-[#0a1628] border border-cyan-900/20 rounded-xl p-4">
              <div className="text-2xl mb-2">{f.icon}</div>
              <div className="text-sm font-bold text-white mb-1">{f.title}</div>
              <div className="text-xs text-gray-500">{f.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
