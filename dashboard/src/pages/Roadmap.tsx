import { useQuery } from "@tanstack/react-query";

const API = import.meta.env.BASE_URL.replace(/\/$/, "");

type Phase = {
  id: string; year: number; quarter: number; title: string; description: string;
  owner: "founder" | "soulwareai" | "dao" | "joint";
  status: "planned" | "in_progress" | "delivered" | "blocked";
  milestones: string[]; agentRoles: string[];
  progress: number; isMainnet: boolean;
};

const OWNER_COLOR = {
  founder:    "border-amber-700/50 bg-amber-950/20 text-amber-300",
  soulwareai: "border-cyan-700/50 bg-cyan-950/20 text-cyan-300",
  dao:        "border-purple-700/50 bg-purple-950/20 text-purple-300",
  joint:      "border-emerald-700/50 bg-emerald-950/20 text-emerald-300",
};
const STATUS_COLOR = {
  planned:     "bg-gray-700",
  in_progress: "bg-yellow-500",
  delivered:   "bg-green-500",
  blocked:     "bg-red-500",
};

export default function Roadmap() {
  const { data } = useQuery<Phase[]>({
    queryKey: ["roadmap"],
    queryFn: () => fetch(`${API}/api/roadmap`).then(r => r.json()),
    refetchInterval: 60_000,
  });

  const grouped: Record<number, Phase[]> = {};
  data?.forEach(p => { (grouped[p.year] ??= []).push(p); });

  return (
    <div className="min-h-screen bg-[#050a14] text-gray-100">
      <div className="max-w-5xl mx-auto p-6 space-y-6">
        <div className="border border-cyan-700/40 rounded-lg p-6 bg-gradient-to-br from-cyan-950/30 via-transparent to-purple-950/20">
          <h1 className="text-3xl font-bold text-cyan-300 mb-2">SoulwareAI · 10 Yıllık Yol Haritası</h1>
          <p className="text-sm text-gray-400 max-w-3xl">
            2025 → 2035. Dünyanın <strong className="text-cyan-300">en güvenli</strong> (post-quantum Dilithium-5),
            <strong className="text-cyan-300"> en hızlı</strong> (hedef <strong className="text-yellow-300">100.000+ TPS</strong> 2028'de, 1M TPS 2033'te)
            ve <strong className="text-cyan-300">en otonom</strong> DAG zincirini inşa ediyoruz.
            SoulwareAI kendi yapay zeka ajanlarını kodluyor, görevlendiriyor ve denetliyor.
          </p>
          <div className="flex gap-3 mt-4 text-xs">
            {Object.entries(OWNER_COLOR).map(([k, c]) => (
              <span key={k} className={`px-2 py-1 rounded border ${c}`}>{k}</span>
            ))}
          </div>
        </div>

        {Object.keys(grouped).sort().map(yr => (
          <div key={yr} className="relative pl-8 border-l-2 border-cyan-900/40">
            <div className="absolute -left-3 top-0 w-6 h-6 rounded-full bg-cyan-700 border-2 border-cyan-300 flex items-center justify-center text-[10px] font-bold">
              {yr.slice(2)}
            </div>
            <h2 className="text-xl font-bold text-cyan-200 mb-3">{yr}</h2>
            <div className="space-y-3">
              {grouped[Number(yr)]!.map(p => (
                <div key={p.id} className={`border rounded-lg p-4 ${OWNER_COLOR[p.owner]} ${p.isMainnet ? "ring-2 ring-yellow-500/50" : ""}`}>
                  <div className="flex items-center gap-3 mb-2">
                    <span className="text-[10px] uppercase opacity-70">Q{p.quarter}</span>
                    <h3 className="font-bold text-base flex-1">{p.title}</h3>
                    {p.isMainnet && <span className="text-[10px] bg-yellow-500 text-black px-2 py-0.5 rounded-full font-bold">MAINNET</span>}
                    <span className={`w-2 h-2 rounded-full ${STATUS_COLOR[p.status]}`} title={p.status} />
                  </div>
                  <p className="text-sm text-gray-300 mb-3">{p.description}</p>
                  <div className="text-[11px] mb-2">
                    <span className="opacity-60">Milestones: </span>
                    {p.milestones.map((m, i) => (
                      <span key={i} className="inline-block mr-2 mb-1 px-2 py-0.5 rounded bg-black/40 border border-gray-700/50">
                        ✓ {m}
                      </span>
                    ))}
                  </div>
                  <div className="text-[11px]">
                    <span className="opacity-60">Agents: </span>
                    {p.agentRoles.map((r, i) => (
                      <span key={i} className="inline-block mr-1 mb-1 px-1.5 py-0.5 rounded bg-cyan-950/40 text-cyan-200 text-[10px]">
                        {r}
                      </span>
                    ))}
                  </div>
                  {p.progress > 0 && (
                    <div className="mt-2 w-full bg-gray-800 rounded-full h-1.5">
                      <div className="bg-cyan-400 h-1.5 rounded-full transition-all" style={{ width: `${p.progress}%` }} />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}

        {!data && <div className="text-gray-500 text-sm">Yol haritası yükleniyor…</div>}
      </div>
    </div>
  );
}
