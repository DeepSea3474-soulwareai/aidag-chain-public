import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

type Policy = {
  minStakeUsd: number;
  minAidagToPropose: number;
  quorumAidag: number;
  votePeriodHours: number;
  autonomousCategories: readonly string[];
  rules: string[];
};

export default function DaoRulesBanner() {
  const { t } = useTranslation();
  const [policy, setPolicy] = useState<Policy | null>(null);

  useEffect(() => {
    fetch(`${BASE}/api/wallet/dao-policy`)
      .then(r => r.ok ? r.json() : null)
      .then((p: Policy | null) => setPolicy(p))
      .catch(() => setPolicy(null));
  }, []);

  if (!policy) return null;

  return (
    <div className="border border-cyan-800/40 bg-gradient-to-br from-cyan-950/30 to-blue-950/20 p-4 mb-6 rounded">
      <div className="flex items-center gap-2 mb-3">
        <span className="text-cyan-400 text-xs font-mono uppercase tracking-widest">
          ⚙ {t("daoRules.title")}
        </span>
        <span className="ml-auto text-[10px] text-cyan-700 font-mono">SOULWARE AUTONOMOUS GOVERNANCE</span>
      </div>

      {/* 4 stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        <div className="border border-yellow-900/40 bg-yellow-950/10 p-2 rounded">
          <div className="text-[10px] text-yellow-700 uppercase">{t("daoRules.minStake")}</div>
          <div className="text-lg font-bold text-yellow-400">${policy.minStakeUsd}</div>
          <div className="text-[10px] text-yellow-800">BNB / USDT</div>
        </div>
        <div className="border border-green-900/40 bg-green-950/10 p-2 rounded">
          <div className="text-[10px] text-green-700 uppercase">{t("daoRules.minToPropose")}</div>
          <div className="text-lg font-bold text-green-400">{policy.minAidagToPropose.toLocaleString()}</div>
          <div className="text-[10px] text-green-800">AIDAG</div>
        </div>
        <div className="border border-blue-900/40 bg-blue-950/10 p-2 rounded">
          <div className="text-[10px] text-blue-700 uppercase">{t("daoRules.quorum")}</div>
          <div className="text-lg font-bold text-blue-400">{policy.quorumAidag.toLocaleString()}</div>
          <div className="text-[10px] text-blue-800">AIDAG turnout</div>
        </div>
        <div className="border border-purple-900/40 bg-purple-950/10 p-2 rounded">
          <div className="text-[10px] text-purple-700 uppercase">{t("daoRules.votePeriod")}</div>
          <div className="text-lg font-bold text-purple-400">{policy.votePeriodHours}h</div>
          <div className="text-[10px] text-purple-800">{t("daoRules.weightedVote")}</div>
        </div>
      </div>

      {/* Rules list */}
      <div className="space-y-1.5 text-xs">
        {policy.rules.map((rule, i) => (
          <div key={i} className="flex items-start gap-2 text-cyan-300/80">
            <span className="text-cyan-600 font-mono shrink-0">{(i + 1).toString().padStart(2, "0")}.</span>
            <span>{rule}</span>
          </div>
        ))}
      </div>

      {/* Autonomous categories */}
      <div className="mt-4 pt-3 border-t border-cyan-900/30">
        <div className="text-[10px] text-red-400 font-mono uppercase mb-2 tracking-widest">
          ⚡ {t("daoRules.autonomous")} — {t("daoRules.noVoteRequired")}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {policy.autonomousCategories.map(cat => (
            <span key={cat} className="px-2 py-0.5 text-[10px] border border-red-900/50 text-red-400 bg-red-950/20 rounded font-mono">
              {cat}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
