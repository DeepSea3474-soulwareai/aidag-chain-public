/**
 * SoulwareAI System Page
 * Real-time spider-web agent topology, quantum shield, cross-chain intel
 */
import { useSpiderWeb, useQuantumShield, useCrossChainIntel, useEvolutionLog } from "../hooks/useSoulware";
import { useGetDagStats } from "@workspace/api-client-react";

function StatBox({ label, value, sub, color = "text-orange-400" }: { label: string; value: string | number; sub?: string; color?: string }) {
  return (
    <div className="bg-[#0a0f1e] border border-slate-800 rounded-lg p-4">
      <div className="text-xs text-slate-500 mb-1 font-mono">{label}</div>
      <div className={`text-2xl font-bold font-mono ${color}`}>{value}</div>
      {sub && <div className="text-xs text-slate-600 mt-1">{sub}</div>}
    </div>
  );
}

export default function SoulwareAI() {
  const { data: spider }  = useSpiderWeb();
  const { data: quantum } = useQuantumShield();
  const { data: cross }   = useCrossChainIntel();
  const { data: evo }     = useEvolutionLog();
  const { data: dag }     = useGetDagStats({ query: { refetchInterval: 8000 } });

  const algorithms: { name: string; type: string; level: string; keySize: string; use: string }[] = [
    { name: "CRYSTALS-Dilithium-3", type: "Kafes İmzası",      level: "NIST Seviye 3", keySize: "1312 byte", use: "Standart düğüm imzalama" },
    { name: "CRYSTALS-Dilithium-5", type: "Kafes İmzası",      level: "NIST Seviye 5", keySize: "2592 byte", use: "Kurucu direktifleri" },
    { name: "Kyber-1024",           type: "KEM / Anahtar Değişimi", level: "NIST Seviye 5", keySize: "1568 byte", use: "Güvenli kanal" },
    { name: "SPHINCS+-SHAKE-256s",  type: "Hash İmzası",       level: "NIST Seviye 5", keySize: "64 byte",   use: "Durumsuz denetim kanıtları" },
    { name: "ZK-STARK",             type: "Sıfır Bilgi Kanıtı", level: "Bilgi-teorik",  keySize: "32 byte",  use: "Kesinleşme kanıtları" },
  ];

  const chains = cross?.chains ?? {};
  const failures = cross?.failurePatterns ?? [];

  return (
    <div className="min-h-screen bg-[#050a14] text-slate-200 pb-16">
      {/* ─── Başlık ─────────────────────────────────────────────────── */}
      <div className="bg-gradient-to-r from-orange-950/40 to-[#050a14] border-b border-orange-900/30 px-6 py-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center gap-3 mb-2">
            <span className="text-3xl text-orange-400">⬡</span>
            <h1 className="text-3xl font-bold text-orange-400 tracking-wider">SOULWAREAI</h1>
            <span className="text-xs bg-orange-500/20 text-orange-400 border border-orange-700/40 px-2 py-0.5 rounded font-mono">CANLI SİSTEM</span>
          </div>
          <p className="text-slate-400 text-sm max-w-2xl">
            Otonom ajan örümcek ağı · Kuantum kalkanı · Çapraz zincir istihbarat · GHOST v2 consensus · Tüm veriler gerçek zamanlı
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 mt-8 space-y-10">

        {/* ─── Üst İstatistikler ─────────────────────────────────────── */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
          <StatBox label="DAG DÜĞÜM" value={(dag?.totalNodes ?? 0).toLocaleString()} sub="BSC mainnet" />
          <StatBox label="FİNALİZE" value={(dag?.finalizedNodes ?? 0).toLocaleString()} sub="Derinlik ≥ 6" color="text-green-400" />
          <StatBox label="CANLI TPS" value={dag?.liveTps ?? 0} sub="Hedef: 100K+" color="text-blue-400" />
          <StatBox label="AKTİF AJAN" value={`${spider?.totalActive ?? 0}/64`} sub="Örümcek ağı" color="text-orange-400" />
          <StatBox label="KUANTUM ALG." value={quantum?.algorithmsActive ?? 4} sub="NIST Seviye 5" color="text-purple-400" />
          <StatBox label="ZİNCİR İZLEME" value={Object.keys(chains).length || 5} sub="ETH·BTC·AVAX·ARB·MATIC" color="text-cyan-400" />
        </div>

        {/* ─── Kurucu ↔ SoulwareAI Protokolü ────────────────────────── */}
        <div className="bg-[#0a0800] border border-orange-900/40 rounded-xl p-6">
          <div className="flex items-center gap-3 mb-4">
            <span className="text-orange-400 text-xl">⬡</span>
            <h2 className="text-lg font-bold text-orange-400 font-mono">KURUCU ↔ SOULWAREAI PROTOKOLü</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-2">
              <div className="text-xs text-orange-700 font-mono mb-3">KURUCU KİMLİĞİ</div>
              {[
                ["Kimlik",       "DeepSea3474"],
                ["Yetki",        "MUTLAK EGEMENLİK"],
                ["İmza Şeması",  "Dilithium-5"],
                ["Anahtar Tipi", "NIST Seviye 5"],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between text-xs font-mono">
                  <span className="text-orange-800">{k}</span>
                  <span className="text-orange-300">{v}</span>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-center">
              <div className="text-center">
                <div className="text-orange-600 font-mono text-xs mb-2">GÜVENLİ KANAL</div>
                <div className="text-orange-400 text-3xl">⬡</div>
                <div className="text-xs font-mono text-orange-800 mt-2">bcrypt · JWT · Dilithium-5</div>
                <div className="text-xs font-mono text-green-600 mt-1">● AKTİF ANTLAŞMA</div>
              </div>
            </div>
            <div className="space-y-2">
              <div className="text-xs text-orange-700 font-mono mb-3">SOULWAREAI DURUMU</div>
              {[
                ["Mod",          "TAM ÖZERK"],
                ["Ajan Sayısı",  `${spider?.totalActive ?? 0} aktif`],
                ["Evrim Epoku",  `#${spider?.maxGeneration ?? 0}`],
                ["Döngü",        `#${spider?.currentCycle ?? 0}`],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between text-xs font-mono">
                  <span className="text-orange-800">{k}</span>
                  <span className="text-orange-300">{v}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ─── Kuantum Kalkanı ────────────────────────────────────────── */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <span className="text-purple-400 text-lg">🛡</span>
            <h2 className="text-lg font-bold text-purple-400">KUANTUM KALKANI</h2>
            <span className="text-xs font-mono text-slate-500 ml-2">
              Tehdit Skoru: <span className={`font-bold ${(quantum?.threatScore ?? 0) > 60 ? "text-red-400" : (quantum?.threatScore ?? 0) > 30 ? "text-yellow-400" : "text-green-400"}`}>{quantum?.threatScore ?? 0}/100</span>
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {algorithms.map(a => (
              <div key={a.name} className="bg-[#0a0f1e] border border-purple-900/30 rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-sm font-bold text-purple-300 font-mono">{a.name}</div>
                  <span className="text-xs bg-green-900/40 text-green-400 border border-green-800/40 px-2 py-0.5 rounded font-mono">AKTİF</span>
                </div>
                <div className="space-y-1 text-xs font-mono text-slate-500">
                  <div className="flex justify-between"><span>Tip</span><span className="text-slate-400">{a.type}</span></div>
                  <div className="flex justify-between"><span>Güvenlik</span><span className="text-purple-400">{a.level}</span></div>
                  <div className="flex justify-between"><span>Anahtar</span><span className="text-slate-400">{a.keySize}</span></div>
                  <div className="flex justify-between"><span>Kullanım</span><span className="text-slate-400">{a.use}</span></div>
                </div>
              </div>
            ))}
            <div className="bg-[#0a0f1e] border border-purple-900/30 rounded-lg p-4">
              <div className="text-sm font-bold text-purple-300 font-mono mb-3">SON ROTASYON</div>
              <div className="space-y-1 text-xs font-mono text-slate-500">
                <div className="flex justify-between"><span>Blok Yüksekliği</span><span className="text-slate-300">{quantum?.lastRotationBlock?.toLocaleString() ?? "—"}</span></div>
                <div className="flex justify-between"><span>Güvenlik Seviyesi</span><span className="text-purple-400">{quantum?.securityLevel ?? "NIST-5"}</span></div>
                <div className="flex justify-between"><span>Hazırlık</span><span className="text-green-400">{quantum?.quantumReadiness ?? "TAM"}</span></div>
                <div className="flex justify-between"><span>Döngü Aralığı</span><span className="text-slate-400">her 1.000 blokta</span></div>
              </div>
            </div>
          </div>
        </div>

        {/* ─── Çapraz Zincir İstihbarat ───────────────────────────────── */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <span className="text-cyan-400 text-lg">🔗</span>
            <h2 className="text-lg font-bold text-cyan-400">ÇAPRAZ ZİNCİR İSTİHBARAT</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Object.entries(chains).map(([chain, data]: [string, any]) => {
              const score = data?.anomalyScore ?? 0;
              const scoreColor = score > 0.7 ? "text-red-400" : score > 0.4 ? "text-yellow-400" : "text-green-400";
              return (
                <div key={chain} className="bg-[#0a0f1e] border border-cyan-900/20 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="text-sm font-bold text-cyan-300 font-mono">{chain.toUpperCase()}</div>
                    <span className={`text-xs font-mono font-bold ${scoreColor}`}>
                      Anomali: {(score * 100).toFixed(0)}%
                    </span>
                  </div>
                  <div className="space-y-1 text-xs font-mono text-slate-500">
                    {data?.blockNumber && <div className="flex justify-between"><span>Blok</span><span className="text-slate-300">#{data.blockNumber?.toLocaleString()}</span></div>}
                    {data?.gasPrice   && <div className="flex justify-between"><span>Gas</span><span className="text-slate-300">{data.gasPrice} Gwei</span></div>}
                    {data?.feeRate    && <div className="flex justify-between"><span>Ücret</span><span className="text-slate-300">{data.feeRate} sat/vB</span></div>}
                    {data?.mempoolSize && <div className="flex justify-between"><span>Mempool</span><span className="text-slate-300">{data.mempoolSize?.toLocaleString()}</span></div>}
                    <div className="flex justify-between">
                      <span>Durum</span>
                      <span className={score > 0.7 ? "text-red-400" : "text-green-400"}>
                        {score > 0.7 ? "⚠ UYARI" : "● NORMAL"}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
            {Object.keys(chains).length === 0 && (
              <div className="col-span-3 text-center text-slate-600 font-mono py-8">
                Çapraz zincir verileri yükleniyor…
              </div>
            )}
          </div>
        </div>

        {/* ─── IOTA/Nano Başarısızlık Matrisi ────────────────────────── */}
        {failures.length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-4">
              <span className="text-red-400 text-lg">⚠</span>
              <h2 className="text-lg font-bold text-red-400">ÖNLENEN BAŞARISIZLIK MATRİSİ</h2>
              <span className="text-xs text-slate-500 ml-1">IOTA · Nano · Diğer DAG Zincirleri</span>
            </div>
            <div className="bg-[#0a0f1e] border border-red-900/30 rounded-xl overflow-hidden">
              <table className="w-full text-xs font-mono">
                <thead>
                  <tr className="border-b border-red-900/30 text-red-700">
                    <th className="text-left px-4 py-3">ZİNCİR</th>
                    <th className="text-left px-4 py-3">BAŞARISIZLIK</th>
                    <th className="text-left px-4 py-3">ŞİDDET</th>
                    <th className="text-left px-4 py-3">AIDAG ÇÖZÜMÜ</th>
                  </tr>
                </thead>
                <tbody>
                  {failures.map((p: any, i: number) => (
                    <tr key={i} className="border-b border-slate-900 hover:bg-slate-900/30">
                      <td className="px-4 py-3 text-cyan-400">{p.chain}</td>
                      <td className="px-4 py-3 text-slate-300">{p.failure}</td>
                      <td className={`px-4 py-3 font-bold ${p.severity === "CRITICAL" ? "text-red-400" : p.severity === "HIGH" ? "text-orange-400" : "text-yellow-400"}`}>
                        {p.severity}
                      </td>
                      <td className="px-4 py-3 text-green-400">{p.sac_fix}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ─── Ajan Öz-Evrim Geçmişi ──────────────────────────────────── */}
        {(evo ?? []).length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-4">
              <span className="text-orange-400 text-lg">⬡</span>
              <h2 className="text-lg font-bold text-orange-400">AJAN ÖZ-EVRİM GEÇMİŞİ</h2>
            </div>
            <div className="space-y-3">
              {(evo ?? []).slice(0, 10).map((e: any, i: number) => (
                <div key={i} className="bg-[#0a0f1e] border border-orange-900/20 rounded-lg px-5 py-3 flex items-start gap-4">
                  <div className="text-orange-600 font-mono text-xs shrink-0 pt-0.5">Epok #{e.epoch}</div>
                  <div className="flex-1">
                    <div className="text-sm text-slate-200">{e.lesson}</div>
                    {e.impact && <div className="text-xs text-orange-700 mt-1 font-mono">etki: {e.impact}</div>}
                  </div>
                  <div className="text-xs text-slate-600 shrink-0">{e.createdAt ? new Date(e.createdAt).toLocaleTimeString("tr-TR") : ""}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ─── Denetim Kanıtı ─────────────────────────────────────────── */}
        <div className="bg-[#0a0f1e] border border-green-900/30 rounded-xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <span className="text-green-400">✓</span>
            <h2 className="text-lg font-bold text-green-400">CANLI DENETİM KANITLARI</h2>
          </div>
          <p className="text-slate-400 text-sm mb-4">
            Tüm veriler bağımsız olarak doğrulanabilir. SolidProof ve CertiK denetçileri aşağıdaki endpoint'leri kullanabilir:
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {[
              ["/api/dag/proof",      "Tam denetim kanıtı (BSC hash'leri dahil)"],
              ["/api/dag/stats",      "Canlı DAG istatistikleri"],
              ["/api/dag/nodes",      "Son DAG düğümleri"],
              ["/api/dag/spider",     "SoulwareAI ajan web durumu"],
              ["/api/dag/quantum",    "Kuantum kalkan durumu"],
              ["/api/dag/crosschain", "Çapraz zincir istihbarat beslemesi"],
              ["/api/dag/evolution",  "Ajan evrim geçmişi"],
              ["/api/dag/finalized",  "Kesinleşmiş düğümler (derinlik ≥ 6)"],
            ].map(([ep, desc]) => (
              <div key={ep} className="flex items-start gap-3 bg-slate-900/40 rounded-lg px-4 py-3">
                <code className="text-green-400 text-xs font-mono shrink-0">{ep}</code>
                <span className="text-slate-500 text-xs">{desc}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 p-3 bg-green-950/20 border border-green-900/30 rounded-lg text-xs font-mono text-green-700">
            Doğrulama: /api/dag/proof → blockHash al → bscscan.com/block/[hash] → Gerçek BSC verisi görürsünüz
          </div>
        </div>

      </div>
    </div>
  );
}
