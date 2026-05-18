import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useTranslation } from "react-i18next";
import { useGetDagStats } from "@workspace/api-client-react";
import { useMarketLatest } from "../hooks/useMarket";
import WalletButton     from "./WalletButton";
import LanguageSwitcher from "./LanguageSwitcher";

export default function NavHeader() {
  const { t } = useTranslation();
  const [location]  = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const { data: stats }  = useGetDagStats({ query: { refetchInterval: 10000 } });
  const { data: market } = useMarketLatest();

  const aidagPrice = market?.aidagPriceUsd ?? 0.078;
  const bnbPrice   = market?.bnbPriceUsd ?? 642;
  const block      = stats?.latestBlock;

  const navLinks = [
    { href: "/",           label: t("nav.home")       },
    { href: "/presale",    label: t("nav.presale")    },
    { href: "/governance", label: t("nav.dao")        },
    { href: "/soulwareai", label: t("nav.soulwareai") },
    { href: "/explorer",   label: t("nav.explorer")   },
    { href: "/test-explorer", label: "LSC Chain" },
    { href: "/roadmap",    label: "Roadmap"       },
    { href: "/whitepaper", label: t("nav.whitepaper") },
    { href: "/chat",       label: t("nav.sovereign")  },
  ];

  return (
    <>
      {/* ─── Ticker Bar ───────────────────────────────────────────────────── */}
      <div className="bg-[#050a14] border-b border-cyan-900/30 px-4 py-1 flex items-center gap-6 text-xs font-mono overflow-x-auto whitespace-nowrap">
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse inline-block" />
          <span className="text-green-400 font-semibold">SoulwareAI {t("common.online")}</span>
        </div>
        <span className="text-gray-500 shrink-0">
          BSC Block <span className="text-cyan-400">#{block?.toLocaleString() ?? "—"}</span>
        </span>
        <span className="text-gray-500 shrink-0">
          AIDAG <span className="text-yellow-400">${aidagPrice}</span>
        </span>
        <span className="text-gray-500 shrink-0">
          {t("common.stage")} 1 · Listing <span className="text-green-400">$0.12</span>
        </span>
        <span className="text-gray-500 shrink-0 hidden md:inline">
          BNB <span className="text-white">${bnbPrice.toFixed(0)}</span>
        </span>
        <span className="text-gray-500 shrink-0 hidden lg:inline">
          Emergency{" "}
          <span className={market?.emergencyScore && market.emergencyScore >= 85 ? "text-red-400" : "text-green-400"}>
            {market?.emergencyScore ?? 0}/100
          </span>
        </span>
        <span className="text-cyan-700 shrink-0 hidden xl:inline ml-auto">
          21,000,000 AIDAG · 2,100,000,000 LSC
        </span>
      </div>

      {/* ─── Main Nav ─────────────────────────────────────────────────────── */}
      <nav className="bg-[#080e1a]/95 backdrop-blur border-b border-cyan-900/20 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between gap-3">

          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5 group shrink-0">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
              <svg viewBox="0 0 24 24" className="w-5 h-5 text-white fill-current">
                <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"
                      stroke="currentColor" strokeWidth="1.5" fill="none"/>
              </svg>
            </div>
            <div className="hidden sm:block">
              <div className="text-white font-bold text-sm leading-none">AIDAG CHAIN</div>
              <div className="text-cyan-500 text-[9px] tracking-widest leading-none mt-0.5">• SOULWAREAI AUTONOMOUS</div>
            </div>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden lg:flex items-center gap-0.5 flex-1 justify-center">
            {navLinks.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  location === href
                    ? "text-cyan-300 bg-cyan-900/30"
                    : "text-gray-400 hover:text-white hover:bg-white/5"
                }`}
              >
                {label}
              </Link>
            ))}
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2 shrink-0">
            <LanguageSwitcher />
            <WalletButton />
            <Link
              href="/presale"
              className="hidden sm:flex items-center gap-1.5 bg-yellow-500 hover:bg-yellow-400 text-black font-bold text-xs px-3 py-2 rounded-full transition-colors whitespace-nowrap"
            >
              ⬡ {t("nav.buyAidag")}
            </Link>
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="lg:hidden flex items-center border border-gray-700 text-gray-300 hover:text-white text-sm px-3 py-1.5 rounded transition-colors"
              aria-label="Menu"
            >
              ≡
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {menuOpen && (
          <div className="lg:hidden border-t border-gray-800 bg-[#080e1a] px-4 py-3 space-y-1">
            {navLinks.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                onClick={() => setMenuOpen(false)}
                className={`block px-3 py-2 text-sm rounded transition-colors ${
                  location === href
                    ? "text-cyan-300 bg-cyan-900/30"
                    : "text-gray-300 hover:text-white hover:bg-white/5"
                }`}
              >
                {label}
              </Link>
            ))}
            <div className="pt-3 border-t border-gray-800 space-y-2">
              <div className="flex justify-center"><WalletButton /></div>
              <Link
                href="/presale"
                onClick={() => setMenuOpen(false)}
                className="block text-center bg-yellow-500 text-black font-bold text-sm py-2 rounded-full"
              >
                ⬡ {t("nav.buyAidag")}
              </Link>
            </div>
          </div>
        )}
      </nav>
    </>
  );
}
