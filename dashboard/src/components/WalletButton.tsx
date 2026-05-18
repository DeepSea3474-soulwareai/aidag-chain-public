import { useState, useRef, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useWalletAuth } from "../hooks/useWalletAuth";

const WALLETS = [
  { id: "injected",      name: "MetaMask / Injected", icon: "🦊" },
  { id: "coinbaseWallet",name: "Coinbase Wallet",     icon: "🔵" },
  { id: "walletConnect", name: "WalletConnect",        icon: "🔗" },
];

export default function WalletButton() {
  const { t } = useTranslation();
  const {
    address, shortAddress, isConnected, isOnBsc, isVerified,
    isConnecting, isSigning, step, error,
    connectors, connectWallet, disconnectWallet, switchToBsc, requestSignature,
  } = useWalletAuth();

  const [modal, setModal] = useState<"select" | "sign" | "menu" | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function h(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setModal(null);
    }
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  // After connecting, if not verified, show sign modal
  useEffect(() => {
    if (isConnected && !isVerified && step === "idle") setModal("sign");
    if (isVerified) setModal(null);
  }, [isConnected, isVerified, step]);

  function copyAddress() {
    if (address) navigator.clipboard.writeText(address);
  }

  // ─── Connected + Verified ───────────────────────────────────────────────────
  if (isConnected && isVerified) {
    return (
      <div ref={ref} className="relative">
        <button
          onClick={() => setModal(modal === "menu" ? null : "menu")}
          className="flex items-center gap-2 bg-green-900/30 border border-green-500/40 text-green-300 text-xs px-3 py-1.5 rounded-full font-mono hover:bg-green-900/50 transition-colors"
        >
          <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
          {shortAddress}
          {!isOnBsc && <span className="text-yellow-400 ml-1">⚠</span>}
        </button>

        {modal === "menu" && (
          <div className="absolute right-0 top-full mt-1 w-52 bg-[#0a1628] border border-green-900/40 rounded shadow-xl z-[200]">
            <div className="px-3 py-2 border-b border-green-900/30">
              <div className="text-xs text-green-600 font-mono">{t("wallet.verified")} ✓</div>
              <div className="text-xs text-white font-mono mt-0.5 break-all">{address}</div>
            </div>
            {!isOnBsc && (
              <button onClick={switchToBsc} className="w-full px-3 py-2 text-xs text-yellow-400 hover:bg-yellow-900/20 text-left border-b border-yellow-900/20">
                ⚠ {t("wallet.switchBsc")}
              </button>
            )}
            <button onClick={copyAddress} className="w-full px-3 py-2 text-xs text-gray-300 hover:bg-white/5 text-left">
              📋 {t("wallet.copyAddress")}
            </button>
            <button onClick={disconnectWallet} className="w-full px-3 py-2 text-xs text-red-400 hover:bg-red-900/20 text-left">
              ✕ {t("wallet.disconnect")}
            </button>
          </div>
        )}
      </div>
    );
  }

  // ─── Connected but needs signature ──────────────────────────────────────────
  if (isConnected && !isVerified) {
    return (
      <div ref={ref} className="relative">
        <button
          onClick={() => setModal("sign")}
          disabled={isSigning || step === "signing" || step === "verifying"}
          className="flex items-center gap-2 bg-yellow-900/30 border border-yellow-500/40 text-yellow-300 text-xs px-3 py-1.5 rounded-full font-mono hover:bg-yellow-900/50 disabled:opacity-60 transition-colors"
        >
          {isSigning || step === "signing" || step === "verifying"
            ? <><span className="animate-spin">⟳</span> {t("wallet.signing")}</>
            : <><span>✍</span> {t("wallet.sign")}</>
          }
        </button>

        {modal === "sign" && (
          <SignModal
            step={step}
            error={error}
            address={shortAddress ?? ""}
            onSign={() => requestSignature?.()}
            onCancel={() => { setModal(null); disconnectWallet(); }}
            t={t}
          />
        )}
      </div>
    );
  }

  // ─── Not connected ───────────────────────────────────────────────────────────
  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setModal(modal === "select" ? null : "select")}
        disabled={isConnecting}
        className="flex items-center gap-1.5 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-60 text-white font-bold text-xs px-4 py-2 rounded-full transition-colors"
      >
        {isConnecting
          ? <><span className="animate-spin">⟳</span> {t("wallet.connecting")}</>
          : <><span>⬡</span> {t("wallet.connect")}</>
        }
      </button>

      {modal === "select" && (
        <div className="absolute right-0 top-full mt-2 w-64 bg-[#0a1628] border border-cyan-900/40 rounded-xl shadow-2xl shadow-black/60 z-[200] overflow-hidden">
          <div className="px-4 py-3 border-b border-cyan-900/30">
            <div className="text-xs font-bold text-white">{t("wallet.connect")}</div>
            <div className="text-[10px] text-gray-500 mt-0.5">{t("wallet.signPrompt")}</div>
          </div>

          {error && (
            <div className="px-4 py-2 bg-red-900/20 text-red-400 text-xs border-b border-red-900/30">
              ⚠ {error}
            </div>
          )}

          <div className="p-2">
            {WALLETS.filter(w => {
              if (w.id === "walletConnect") return connectors.some(c => c.id === "walletConnect");
              return true;
            }).map(w => (
              <button
                key={w.id}
                onClick={() => { setModal(null); connectWallet(w.id); }}
                className="w-full flex items-center gap-3 px-3 py-2.5 text-xs text-gray-300 hover:text-white hover:bg-cyan-900/20 rounded-lg transition-colors text-left"
              >
                <span className="text-xl">{w.icon}</span>
                <span className="font-medium">{w.name}</span>
                <svg className="w-3 h-3 ml-auto opacity-40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            ))}
          </div>

          <div className="px-4 py-2 border-t border-gray-800 text-[10px] text-gray-600">
            BSC Mainnet · Signature required · No gas fee
          </div>
        </div>
      )}
    </div>
  );
}

function SignModal({ step, error, address, onSign, onCancel, t }: {
  step: string; error: string | null; address: string;
  onSign: () => void; onCancel: () => void; t: (k: string) => string;
}) {
  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="bg-[#080e1a] border border-cyan-900/50 rounded-2xl p-6 w-80 shadow-2xl">
        <div className="text-center mb-4">
          <div className="w-14 h-14 rounded-full bg-yellow-900/30 border border-yellow-500/30 flex items-center justify-center mx-auto mb-3 text-2xl">✍</div>
          <div className="text-white font-bold text-sm">{t("wallet.sign")}</div>
          <div className="text-gray-400 text-xs mt-1">{address}</div>
        </div>

        <div className="bg-[#0d1825] rounded-lg p-3 mb-4 text-xs text-gray-400 leading-relaxed">
          {t("wallet.signPrompt")}
        </div>

        {error && (
          <div className="bg-red-900/20 border border-red-900/40 rounded p-2 mb-3 text-xs text-red-400">
            {error}
          </div>
        )}

        <div className="flex gap-2">
          <button
            onClick={onCancel}
            className="flex-1 border border-gray-700 text-gray-400 text-xs py-2 rounded-lg hover:bg-white/5"
          >
            {t("common.close")}
          </button>
          <button
            onClick={onSign}
            disabled={step === "signing" || step === "verifying"}
            className="flex-1 bg-cyan-600 hover:bg-cyan-500 text-white text-xs py-2 rounded-lg font-bold disabled:opacity-60 transition-colors"
          >
            {step === "signing" || step === "verifying"
              ? `${t("wallet.signing")}`
              : t("wallet.sign")
            }
          </button>
        </div>
      </div>
    </div>
  );
}
