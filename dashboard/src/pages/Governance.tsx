import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useSignMessage } from "wagmi";
import { useWalletAuth } from "../hooks/useWalletAuth";
import WalletButton from "../components/WalletButton";
import DaoRulesBanner from "../components/DaoRulesBanner";
import {
  useGetFounderDirectives, useGetDaoProposals, useGetEvolutionLog,
  useGetEmergencies, useCreateFounderDirective, useCreateDaoProposal,
} from "@workspace/api-client-react";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

export default function Governance() {
  const { t } = useTranslation();
  const { isVerified, address } = useWalletAuth();
  const { signMessage } = useSignMessage();

  const [directive, setDirective] = useState("");
  const [dirCell,   setDirCell]   = useState("core-brain");
  const [propTitle, setPropTitle] = useState("");
  const [propDesc,  setPropDesc]  = useState("");
  const [voting,     setVoting]     = useState<Record<string, boolean>>({});
  const [voteResult, setVoteResult] = useState<Record<string, string>>({});

  const { data: directives, refetch: refetchDir }  = useGetFounderDirectives();
  const { data: proposals,  refetch: refetchProp } = useGetDaoProposals();
  const { data: evolution }                         = useGetEvolutionLog();
  const { data: emergencies }                       = useGetEmergencies();

  const createDir  = useCreateFounderDirective();
  const createProp = useCreateDaoProposal();

  async function submitDirective() {
    if (!directive.trim()) return;
    await createDir.mutateAsync({ data: { instruction: directive.trim(), targetCell: dirCell, priority: "high" } });
    setDirective("");
    refetchDir();
  }

  async function submitProposal() {
    if (!propTitle.trim() || !propDesc.trim() || !address) return;
    await createProp.mutateAsync({ data: { title: propTitle.trim(), description: propDesc.trim(), createdBy: address } });
    setPropTitle(""); setPropDesc("");
    refetchProp();
  }

  function castVote(proposalId: string, vote: "for" | "against" | "abstain") {
    if (!address || !isVerified) return;
    setVoting(v => ({ ...v, [proposalId]: true }));
    const voteMessage = `AIDAG DAO Vote\nProposal: ${proposalId}\nVote: ${vote}\nVoter: ${address}`;
    signMessage(
      { message: voteMessage },
      {
        onSuccess: async (sig) => {
          try {
            const res  = await fetch(`${BASE}/api/wallet/vote`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ address, proposalId, vote, signature: sig }),
            });
            const data = await res.json() as { error?: string };
            if (!res.ok) setVoteResult(v => ({ ...v, [proposalId]: `⚠ ${data.error ?? "Error"}` }));
            else { setVoteResult(v => ({ ...v, [proposalId]: `✓ Voted ${vote}` })); refetchProp(); }
          } finally { setVoting(v => ({ ...v, [proposalId]: false })); }
        },
        onError: (e) => {
          setVoteResult(v => ({ ...v, [proposalId]: `⚠ ${e.message}` }));
          setVoting(v => ({ ...v, [proposalId]: false }));
        },
      },
    );
  }

  const statusColor: Record<string, string> = {
    pending: "text-yellow-400", executed: "text-green-400",
    failed:  "text-red-400",   active:   "text-blue-400",
    passed:  "text-green-300", rejected: "text-red-400",
  };

  const emergencyColor = (score: number) =>
    score >= 85 ? "text-red-400 border-red-900" :
    score >= 60 ? "text-yellow-400 border-yellow-900" :
    "text-green-400 border-green-900";

  return (
    <div className="min-h-screen bg-black text-green-400 font-mono p-4 md:p-6 max-w-6xl mx-auto">

      {/* Header */}
      <div className="border border-green-800 p-4 mb-6">
        <div className="text-xs text-green-600 mb-1">SOULWAREAI — {t("dao.title").toUpperCase()}</div>
        <h1 className="text-xl font-bold text-green-300">{t("dao.title")}</h1>
        <p className="text-xs text-green-600 mt-1">{t("dao.subtitle")} · {t("dao.proposals")} · {t("dao.evolution")}</p>
      </div>

      {/* DAO Rules Banner — $10 entry, AIDAG-weighted voting, autonomous categories */}
      <DaoRulesBanner />

      {/* Wallet Banner */}
      {!isVerified ? (
        <div className="border border-yellow-800 bg-yellow-950/20 p-4 mb-6 flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <div className="flex-1">
            <div className="text-yellow-400 text-sm font-bold mb-1">⚠ {t("dao.connectToVote")}</div>
            <div className="text-yellow-700 text-xs">Connect wallet to submit proposals and cast signed on-chain votes.</div>
          </div>
          <WalletButton />
        </div>
      ) : (
        <div className="border border-green-800 bg-green-950/10 p-3 mb-6 text-xs flex items-center gap-3">
          <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
          <span className="text-green-400">{address?.slice(0, 8)}...{address?.slice(-6)}</span>
          <span className="text-green-700">— {t("wallet.verified")} · {t("dao.subtitle")}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Founder Directive */}
        <div className="border border-green-800 p-4">
          <div className="text-xs text-green-600 mb-3">FOUNDER DIRECTIVE TERMINAL</div>
          <label className="text-xs text-green-600 block mb-1">TARGET CELL</label>
          <select
            value={dirCell}
            onChange={e => setDirCell(e.target.value)}
            className="w-full bg-black border border-green-800 text-green-300 text-xs p-2 font-mono mb-3"
          >
            {["core-brain","security-cell","governance-cell","liquidity-cell","dao-cell","agent-spawner","lsc-builder","bridge-cell"].map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <textarea
            value={directive}
            onChange={e => setDirective(e.target.value)}
            placeholder="Enter founder directive..."
            className="w-full bg-black border border-green-800 text-green-300 text-xs p-2 font-mono h-24 resize-none mb-3"
          />
          <button
            onClick={submitDirective}
            disabled={!directive.trim() || createDir.isPending}
            className="w-full border border-green-600 text-green-400 py-2 text-xs hover:bg-green-950 disabled:opacity-40 transition-colors"
          >
            {createDir.isPending ? "TRANSMITTING..." : `${t("dao.transmit").toUpperCase()} → AI AGENTS`}
          </button>
        </div>

        {/* DAO Proposal Creator */}
        <div className="border border-green-800 p-4">
          <div className="text-xs text-green-600 mb-3">{t("dao.createProposal").toUpperCase()}</div>
          {!isVerified ? (
            <div className="text-xs text-green-800 py-8 text-center">{t("dao.connectToVote")}</div>
          ) : (
            <>
              <input
                value={propTitle}
                onChange={e => setPropTitle(e.target.value)}
                placeholder={`${t("dao.propTitle")}...`}
                className="w-full bg-black border border-green-800 text-green-300 text-xs p-2 font-mono mb-2"
              />
              <textarea
                value={propDesc}
                onChange={e => setPropDesc(e.target.value)}
                placeholder={`${t("dao.propDesc")}...`}
                className="w-full bg-black border border-green-800 text-green-300 text-xs p-2 font-mono h-24 resize-none mb-3"
              />
              <button
                onClick={submitProposal}
                disabled={!propTitle.trim() || !propDesc.trim() || createProp.isPending}
                className="w-full border border-blue-600 text-blue-400 py-2 text-xs hover:bg-blue-950 disabled:opacity-40 transition-colors"
              >
                {createProp.isPending ? "SUBMITTING..." : `${t("dao.submit").toUpperCase()} → DAO QUEUE`}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Active Directives */}
      <div className="border border-green-900 p-4 mb-6">
        <div className="text-xs text-green-600 mb-3">{t("dao.directives").toUpperCase()}</div>
        {(!directives || directives.length === 0) ? (
          <div className="text-xs text-green-800">No directives yet.</div>
        ) : (
          <div className="space-y-2">
            {directives.slice(0, 10).map((d: any) => (
              <div key={d.id} className="border-b border-green-950 pb-2 text-xs flex items-start gap-3">
                <span className={`${statusColor[d.status] ?? "text-white"} uppercase text-xs w-20 shrink-0`}>{d.status}</span>
                <div className="flex-1">
                  <span className="text-green-600">[{d.targetCell ?? "all"}]</span>
                  <span className="text-white ml-2">{d.instruction}</span>
                  {d.agentResponse && (
                    <div className="text-green-500 mt-1 pl-2 border-l border-green-900">↳ {d.agentResponse}</div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* DAO Proposals with Real On-Chain Voting */}
      <div className="border border-green-900 p-4 mb-6">
        <div className="text-xs text-green-600 mb-3">{t("dao.proposals").toUpperCase()} — {t("dao.subtitle")}</div>
        {(!proposals || proposals.length === 0) ? (
          <div className="text-xs text-green-800">No proposals yet.</div>
        ) : (
          <div className="space-y-4">
            {proposals.slice(0, 10).map((p: any) => (
              <div key={p.id} className="border border-green-900 p-3 text-xs">
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <span className={`${statusColor[p.status] ?? "text-white"} uppercase`}>{p.status}</span>
                  <span className="text-green-600">#{String(p.id).slice(-8)}</span>
                  <span className="text-white font-bold">{p.title}</span>
                </div>
                <p className="text-green-500 mb-2">{p.description}</p>
                <div className="flex gap-4 mb-3">
                  <span className="text-green-400">{t("dao.votesFor")}: {p.votesFor ?? 0}</span>
                  <span className="text-red-400">{t("dao.votesAgainst")}: {p.votesAgainst ?? 0}</span>
                  <span className="text-green-700">{t("dao.quorum")}: {p.quorumRequired}</span>
                </div>

                {isVerified ? (
                  <div className="flex gap-2 flex-wrap">
                    {(["for", "against", "abstain"] as const).map(v => (
                      <button
                        key={v}
                        onClick={() => castVote(String(p.id), v)}
                        disabled={!!voting[String(p.id)]}
                        className={`px-3 py-1 text-xs border rounded transition-colors disabled:opacity-40 ${
                          v === "for"     ? "border-green-700 text-green-400 hover:bg-green-950" :
                          v === "against" ? "border-red-700   text-red-400   hover:bg-red-950"   :
                                            "border-gray-700  text-gray-400  hover:bg-gray-900"
                        }`}
                      >
                        {voting[String(p.id)] ? "..." :
                          v === "for" ? t("dao.voteFor") :
                          v === "against" ? t("dao.voteAgainst") : t("dao.abstain")}
                      </button>
                    ))}
                    {voteResult[String(p.id)] && (
                      <span className={`px-2 py-1 text-xs ${voteResult[String(p.id)]?.startsWith("✓") ? "text-green-400" : "text-red-400"}`}>
                        {voteResult[String(p.id)]}
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="text-green-800">{t("dao.connectToVote")}</div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Emergency Interventions */}
      {emergencies && emergencies.length > 0 && (
        <div className="border border-red-900 p-4 mb-6">
          <div className="text-xs text-red-600 mb-3">{t("dao.emergencies").toUpperCase()}</div>
          <div className="space-y-2">
            {emergencies.slice(0, 5).map((e: any) => (
              <div key={e.id} className={`border p-3 text-xs ${emergencyColor(e.score)}`}>
                <div className="flex items-center gap-3 mb-1 flex-wrap">
                  <span className="font-bold">SCORE: {e.score}/100</span>
                  <span className="text-white">{e.action}</span>
                </div>
                <div className="opacity-70">{e.reason}</div>
                <div className="opacity-50 mt-1">{new Date(e.triggeredAt).toUTCString()}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Evolution Log */}
      {evolution && evolution.length > 0 && (
        <div className="border border-green-900 p-4">
          <div className="text-xs text-green-600 mb-3">{t("dao.evolution").toUpperCase()}</div>
          <div className="space-y-2">
            {evolution.slice(0, 8).map((e: any) => (
              <div key={e.id} className="border-b border-green-950 pb-2 text-xs">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-green-600">Epoch #{e.epoch}</span>
                  <span className="text-green-700">[{e.sourceCell}]</span>
                  <span className={e.impact === "critical" ? "text-red-400" : "text-blue-400"}>{String(e.impact ?? "").toUpperCase()}</span>
                </div>
                <div className="text-green-300 mt-1">{e.lesson}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
