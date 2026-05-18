/**
 * Chat Merkezi — İki Alan
 * ========================
 * Sol tab:  Genel AIDAG Asistanı (herkese açık, mavi/yeşil)
 * Sağ tab:  SoulwareAI Kurucu Terminali (şifreli, turuncu)
 */

import { useState, useRef, useEffect } from "react";
import { useGetDagStats, useGetDagCells } from "@workspace/api-client-react";
import { useMarketLatest } from "../hooks/useMarket";

const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") || "";

// ─── Tipler ────────────────────────────────────────────────────────────────────
interface Msg {
  role     : "user" | "ai" | "founder" | "brain";
  content  : string;
  ts       : string;
  stats?   : Record<string, number>;
}

// ─── Genel Sohbet ─────────────────────────────────────────────────────────────
function PublicChat() {
  const [msgs, setMsgs]   = useState<Msg[]>([{
    role: "ai", ts: new Date().toISOString(),
    content: "Merhaba! Ben AIDAG Chain yapay zeka asistanıyım. AIDAG token, LSC, DAG teknolojisi veya kripto hakkında her şeyi sorabilirsiniz.",
  }]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const { data: market } = useMarketLatest();
  const { data: stats }  = useGetDagStats({ query: { refetchInterval: 15000 } });

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs]);

  async function send(txt?: string) {
    const text = (txt ?? input).trim();
    if (!text || loading) return;
    setMsgs(p => [...p, { role: "user", content: text, ts: new Date().toISOString() }]);
    setInput("");
    setLoading(true);
    try {
      const r = await fetch(`${BASE}/api/public-chat/message`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text }),
      });
      const d = await r.json() as any;
      setMsgs(p => [...p, { role: "ai", content: d.reply, ts: d.timestamp, stats: d.liveData }]);
    } catch {
      setMsgs(p => [...p, { role: "ai", content: "Bağlantı hatası. Sunucu durumunu kontrol edin.", ts: new Date().toISOString() }]);
    } finally { setLoading(false); }
  }

  const QUESTIONS = [
    "AIDAG nedir ve neden değerli?",
    "LSC coin nasıl elde edilir?",
    "Presale fiyatı ve listeleme hedefi nedir?",
    "DAG teknolojisi Bitcoin'den nasıl farklı?",
    "1 AIDAG kaç LSC eder?",
    "SolidProof ve CertiK denetimi ne zaman?",
  ];

  return (
    <div className="flex flex-col h-full">
      {/* Üst bilgi */}
      <div className="px-4 py-3 border-b border-blue-900/40 bg-[#0a0f1e] flex items-center gap-3">
        <div className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
        <div>
          <div className="text-sm font-bold text-blue-300">AIDAG Chain Asistanı</div>
          <div className="text-xs text-slate-500">Herkese açık · gpt-5-nano · Canlı veri</div>
        </div>
        <div className="ml-auto flex gap-4 text-xs text-slate-500">
          <span>{stats?.totalNodes?.toLocaleString() ?? "—"} düğüm</span>
          <span className="text-blue-400 font-mono">${market?.aidagPriceUsd ?? "0.078"}</span>
        </div>
      </div>

      {/* Mesajlar */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3" style={{ minHeight: 0 }}>
        {msgs.map((m, i) => (
          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-xl rounded-lg px-4 py-2.5 text-sm leading-relaxed ${
              m.role === "user"
                ? "bg-blue-600/20 border border-blue-600/40 text-blue-100"
                : "bg-[#0d1628] border border-blue-900/30 text-slate-200"
            }`}>
              {m.role === "ai" && (
                <div className="text-xs text-blue-500 mb-1 font-mono">AIDAG Asistanı</div>
              )}
              {m.content}
              {m.stats && (
                <div className="flex gap-3 mt-2 text-xs text-slate-500">
                  <span>düğüm:{m.stats["nodes"]}</span>
                  <span>tps:{m.stats["tps"]}</span>
                  <span>${m.stats["price"]}</span>
                </div>
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-[#0d1628] border border-blue-900/30 rounded-lg px-4 py-2.5 text-sm text-blue-400 animate-pulse">
              Yanıt yazılıyor...
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Hızlı sorular */}
      <div className="px-4 pb-2 flex flex-wrap gap-1.5">
        {QUESTIONS.map(q => (
          <button key={q} onClick={() => send(q)} disabled={loading}
            className="text-xs px-2.5 py-1 rounded-full border border-blue-800/50 text-blue-400 hover:bg-blue-900/20 transition-colors disabled:opacity-40">
            {q}
          </button>
        ))}
      </div>

      {/* Giriş */}
      <div className="p-4 border-t border-blue-900/30">
        <div className="flex gap-2">
          <input
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
            placeholder="AIDAG, LSC veya kripto hakkında soru sorun..."
            disabled={loading}
            className="flex-1 bg-[#0a0f1e] border border-blue-900/40 text-slate-200 text-sm px-4 py-2.5 rounded-lg focus:outline-none focus:border-blue-600 disabled:opacity-40 placeholder:text-slate-600"
          />
          <button onClick={() => send()} disabled={!input.trim() || loading}
            className="bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white text-sm px-5 py-2.5 rounded-lg transition-colors font-semibold">
            Gönder
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Kurucu Terminali Login Ekranı ────────────────────────────────────────────
function FounderLogin({ onLogin }: { onLogin: (token: string) => void }) {
  const [id, setId]       = useState("");
  const [pw, setPw]       = useState("");
  const [err, setErr]     = useState("");
  const [loading, setLoading] = useState(false);

  async function login() {
    if (!id.trim() || !pw.trim()) { setErr("Kimlik ve şifre gerekli."); return; }
    setLoading(true); setErr("");
    try {
      const r = await fetch(`${BASE}/api/founder/auth`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identity: id.trim(), password: pw }),
      });
      const d = await r.json() as any;
      if (!r.ok) { setErr(d.error ?? "Giriş başarısız."); return; }
      sessionStorage.setItem("founder_token", d.token);
      onLogin(d.token);
    } catch {
      setErr("Sunucu bağlantısı kurulamadı.");
    } finally { setLoading(false); }
  }

  return (
    <div className="flex-1 flex items-center justify-center p-8">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-orange-500/10 border border-orange-500/40 flex items-center justify-center">
            <span className="text-3xl">⬡</span>
          </div>
          <div className="text-xl font-bold text-orange-400 tracking-wider">SOULWAREAI</div>
          <div className="text-xs text-slate-500 mt-1">Kurucu Güvenli Terminal</div>
          <div className="text-xs text-orange-700 mt-2 font-mono">DILITHIUM-5 KORUMAL · JWT 8H OTURUM</div>
        </div>

        {/* Form */}
        <div className="space-y-3">
          <div>
            <label className="text-xs text-orange-600 mb-1 block font-mono">KİMLİK</label>
            <input
              value={id}
              onChange={e => setId(e.target.value)}
              placeholder="DeepSea3474"
              className="w-full bg-black border border-orange-900/60 text-orange-200 text-sm px-4 py-3 rounded-lg focus:outline-none focus:border-orange-500 font-mono"
            />
          </div>
          <div>
            <label className="text-xs text-orange-600 mb-1 block font-mono">ŞİFRE</label>
            <input
              type="password"
              value={pw}
              onChange={e => setPw(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter") login(); }}
              placeholder="••••••••••••"
              className="w-full bg-black border border-orange-900/60 text-orange-200 text-sm px-4 py-3 rounded-lg focus:outline-none focus:border-orange-500 font-mono"
            />
          </div>

          {err && (
            <div className="bg-red-950/50 border border-red-800 text-red-400 text-xs px-3 py-2 rounded font-mono">
              ✗ {err}
            </div>
          )}

          <button onClick={login} disabled={loading}
            className="w-full bg-orange-500 hover:bg-orange-400 disabled:opacity-50 text-black font-bold py-3 rounded-lg transition-colors text-sm">
            {loading ? "DOĞRULANIYOR..." : "CORE BRAIN'E BAĞLAN"}
          </button>
        </div>

        <div className="mt-6 text-center text-xs text-slate-700 font-mono">
          bcrypt · JWT · Dilithium-5 · Sadece kurucu erişebilir
        </div>
      </div>
    </div>
  );
}

// ─── Kurucu Terminali (Giriş Sonrası) ────────────────────────────────────────
const DIRECTIVES = [
  "Zincir durumu nedir?",
  "Talimat: Kenar oluşturma hızını artır",
  "Talimat: Güvenlik hücresi — son 50 düğümü tara",
  "Mainnet hazırlık yüzdesi nedir?",
  "Talimat: Bridge Cell'i aktive et — AIDAG→LSC genesis hazırlığı",
  "Talimat: Governance Cell — DAG kenar oranını 0.05 üzerinde zorla",
  "Acil skor neden yükseldi?",
  "Talimat: Kuantum anahtarlarını hemen döndür",
];

function FounderTerminal({ token, onLogout }: { token: string; onLogout: () => void }) {
  const [msgs, setMsgs]   = useState<Msg[]>([{
    role: "brain", ts: new Date().toISOString(),
    content: "SoulwareAI Core Brain güvenli kanala bağlandı. Kurucu yetkilendirmesi onaylandı — Dilithium-5 imzası doğrulandı. Tüm hücreler aktif. Talimat ve sorularınızı iletebilirsiniz.",
  }]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus]   = useState<any>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const { data: dagStats } = useGetDagStats({ query: { refetchInterval: 8000 } });
  const { data: cells }    = useGetDagCells({ query: { refetchInterval: 15000 } });

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs]);

  useEffect(() => {
    fetch(`${BASE}/api/founder/status`, {
      headers: { "Authorization": `Bearer ${token}` },
    }).then(r => r.json()).then(d => setStatus(d)).catch(() => {});
  }, [token]);

  async function send(txt?: string) {
    const text = (txt ?? input).trim();
    if (!text || loading) return;
    setMsgs(p => [...p, { role: "founder", content: text, ts: new Date().toISOString() }]);
    setInput("");
    setLoading(true);
    try {
      const r = await fetch(`${BASE}/api/chat/message`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
        body: JSON.stringify({ message: text }),
      });
      if (r.status === 401) { onLogout(); return; }
      const d = await r.json() as any;
      setMsgs(p => [...p, { role: "brain", content: d.reply, ts: d.timestamp, stats: d.systemStats }]);
    } catch {
      setMsgs(p => [...p, { role: "brain", content: "Core Brain bağlantısı kesildi. Tekrar deneyin.", ts: new Date().toISOString() }]);
    } finally { setLoading(false); }
  }

  const nodes    = dagStats?.totalNodes ?? status?.dagChain?.totalNodes ?? 0;
  const finalized = dagStats?.finalizedNodes ?? status?.dagChain?.finalizedNodes ?? 0;
  const tps      = dagStats?.liveTps      ?? status?.dagChain?.liveTps      ?? 0;
  const block    = dagStats?.latestBlock  ?? status?.dagChain?.latestBlock  ?? 0;
  const dagH     = dagStats?.dagHeight    ?? status?.dagChain?.dagHeight    ?? 0;
  const tips     = dagStats?.tipCount     ?? status?.dagChain?.tipCount     ?? 0;
  const agents   = status?.agentWeb?.active ?? 0;
  const score    = status?.market?.emergencyScore ?? 0;
  const scoreClr = score >= 85 ? "text-red-400" : score >= 60 ? "text-yellow-400" : "text-green-400";

  return (
    <div className="flex flex-col h-full">
      {/* Üst bilgi — turuncu */}
      <div className="px-4 py-2.5 border-b border-orange-900/50 bg-[#0f0800] flex items-center gap-3">
        <div className="w-2 h-2 rounded-full bg-orange-400 animate-pulse" />
        <div>
          <div className="text-sm font-bold text-orange-400 font-mono">SOULWAREAI CORE BRAIN</div>
          <div className="text-xs text-orange-800 font-mono">Kurucu Kanalı — Dilithium-5 · JWT · bcrypt</div>
        </div>
        <div className="ml-auto flex items-center gap-3">
          <div className="text-xs text-orange-700 font-mono">DeepSea3474 ◆ SOVEREIGN</div>
          <button onClick={onLogout} className="text-xs text-orange-900 hover:text-orange-600 font-mono border border-orange-900/40 px-2 py-0.5 rounded">
            ÇIKIŞ
          </button>
        </div>
      </div>

      <div className="flex flex-1 min-h-0">
        {/* Sidebar — sistem durumu */}
        <div className="w-56 shrink-0 border-r border-orange-900/30 bg-[#0f0800] p-3 flex flex-col gap-4 overflow-y-auto">

          {/* Zincir istatistikleri */}
          <div>
            <div className="text-xs text-orange-700 font-mono mb-2">DAG ZİNCİRİ</div>
            <div className="space-y-1">
              {[
                ["DÜĞÜM",    nodes.toLocaleString()],
                ["FİNALİZE", finalized.toLocaleString()],
                ["TPS",      tps.toString()],
                ["BLOK",     `#${block.toLocaleString()}`],
                ["YÜKSEK.",  dagH.toString()],
                ["İPUCU",    tips.toString()],
                ["AJAN",     `${agents}/64`],
                ["ACİL",     `${score}/100`],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between text-xs font-mono">
                  <span className="text-orange-800">{k}</span>
                  <span className={k === "ACİL" ? scoreClr : "text-orange-300"}>{v}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Hücreler */}
          <div>
            <div className="text-xs text-orange-700 font-mono mb-2">HÜCRELER</div>
            <div className="space-y-1">
              {(cells ?? []).slice(0, 8).map((c: any) => (
                <div key={c.id} className="flex items-center justify-between text-xs font-mono">
                  <span className="text-orange-800 truncate pr-1">{c.name?.replace("-cell","").replace("-"," ") ?? c.id}</span>
                  <span className={c.status === "active" ? "text-orange-400" : c.status === "building" ? "text-yellow-600" : "text-gray-700"}>
                    ●
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Son talimatlar */}
          {status?.recentDirectives?.length > 0 && (
            <div>
              <div className="text-xs text-orange-700 font-mono mb-2">SON TALİMATLAR</div>
              <div className="space-y-1.5">
                {status.recentDirectives.slice(0, 4).map((d: any) => (
                  <div key={d.id} className="text-xs font-mono">
                    <div className="text-orange-900 truncate">{d.instruction?.slice(0, 30)}…</div>
                    <div className={`text-xs ${d.status === "executed" ? "text-green-700" : d.status === "pending" ? "text-yellow-700" : "text-red-800"}`}>
                      {d.status?.toUpperCase()}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Hızlı talimatlar */}
          <div>
            <div className="text-xs text-orange-700 font-mono mb-2">HIZLI TALİMATLAR</div>
            <div className="space-y-1">
              {DIRECTIVES.map(cmd => (
                <button key={cmd} onClick={() => send(cmd)} disabled={loading}
                  className="w-full text-left text-xs font-mono text-orange-900 hover:text-orange-500 border border-transparent hover:border-orange-900/40 px-1 py-0.5 transition-colors disabled:opacity-40 truncate">
                  › {cmd.length > 28 ? cmd.slice(0, 28) + "…" : cmd}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Chat paneli */}
        <div className="flex-1 flex flex-col min-h-0 bg-black">
          {/* Mesajlar */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3" style={{ minHeight: 0 }}>
            {msgs.map((m, i) => (
              <div key={i} className={`flex ${m.role === "founder" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-2xl ${m.role === "founder" ? "order-2" : "order-1"}`}>
                  <div className={`text-xs font-mono mb-1 ${m.role === "founder" ? "text-right text-orange-700" : "text-orange-600"}`}>
                    {m.role === "founder" ? "DEEPSA3474 — KURUCU" : "SOULWAREAI CORE BRAIN"} · {new Date(m.ts).toISOString().slice(11,19)} UTC
                  </div>
                  <div className={`border px-4 py-3 text-sm leading-relaxed font-mono ${
                    m.role === "founder"
                      ? "border-orange-700/60 bg-orange-950/20 text-orange-200"
                      : "border-orange-900/40 bg-[#0f0800] text-orange-300"
                  }`}>
                    {m.role === "brain" && <span className="text-orange-600 mr-2">⬡</span>}
                    {m.content}
                  </div>
                  {m.stats && Object.keys(m.stats).length > 0 && (
                    <div className="flex gap-4 mt-1 text-xs font-mono text-orange-900">
                      {Object.entries(m.stats).map(([k, v]) => (
                        <span key={k}>{k}:{String(v)}</span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="border border-orange-900/40 bg-[#0f0800] px-4 py-3 text-sm font-mono text-orange-600">
                  <span className="animate-pulse">⬡ Core Brain işliyor</span>
                  <span className="animate-ping ml-2 text-orange-400">▋</span>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Giriş — turuncu terminal */}
          <div className="border-t border-orange-900/40 p-4 bg-[#0a0500]">
            <div className="flex gap-2">
              <div className="flex-1 relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-orange-600 text-xs font-mono select-none">{">"}</span>
                <input
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
                  placeholder="Talimat veya sorgu ilet…"
                  disabled={loading}
                  className="w-full bg-black border border-orange-900/50 text-orange-200 text-sm font-mono pl-7 pr-4 py-2.5 focus:outline-none focus:border-orange-500 disabled:opacity-40"
                />
              </div>
              <button onClick={() => send()} disabled={!input.trim() || loading}
                className="bg-orange-500 hover:bg-orange-400 disabled:opacity-40 text-black font-bold px-5 py-2.5 text-sm transition-colors">
                İLET
              </button>
            </div>
            <div className="text-xs font-mono text-orange-900 mt-1.5">
              "Talimat:" ile başlayan mesajlar ajan hücre sistemine otomatik iletilir · ENTER
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Ana Sayfa ─────────────────────────────────────────────────────────────────
export default function FounderChat() {
  const [tab, setTab] = useState<"public" | "founder">("public");
  const [token, setToken] = useState<string | null>(() => sessionStorage.getItem("founder_token"));

  function handleLogin(t: string) { setToken(t); setTab("founder"); }
  function handleLogout() {
    sessionStorage.removeItem("founder_token");
    setToken(null);
    setTab("public");
  }

  return (
    <div className="min-h-screen bg-[#050a14] flex flex-col" style={{ height: "calc(100vh - 64px)" }}>

      {/* Tab başlıkları */}
      <div className="flex border-b border-slate-800 shrink-0">
        <button
          onClick={() => setTab("public")}
          className={`flex items-center gap-2 px-6 py-3.5 text-sm font-semibold transition-colors border-b-2 ${
            tab === "public"
              ? "border-blue-500 text-blue-400 bg-blue-950/10"
              : "border-transparent text-slate-500 hover:text-slate-300"
          }`}
        >
          <span className="text-base">💬</span>
          AIDAG Asistanı
          <span className="text-xs font-normal text-slate-600 ml-1">Herkese Açık</span>
        </button>

        <button
          onClick={() => setTab("founder")}
          className={`flex items-center gap-2 px-6 py-3.5 text-sm font-semibold transition-colors border-b-2 ${
            tab === "founder"
              ? "border-orange-500 text-orange-400 bg-orange-950/10"
              : "border-transparent text-slate-500 hover:text-slate-300"
          }`}
        >
          <span className="text-base">⬡</span>
          SoulwareAI Terminali
          {token
            ? <span className="text-xs bg-orange-500/20 text-orange-400 border border-orange-700/40 px-1.5 py-0.5 rounded font-mono">AKTİF</span>
            : <span className="text-xs bg-slate-900 text-slate-600 border border-slate-700 px-1.5 py-0.5 rounded font-mono">🔐 KORUMAL</span>
          }
        </button>
      </div>

      {/* İçerik */}
      <div className="flex-1 min-h-0">
        {tab === "public" && <PublicChat />}
        {tab === "founder" && !token && <FounderLogin onLogin={handleLogin} />}
        {tab === "founder" && token  && <FounderTerminal token={token} onLogout={handleLogout} />}
      </div>
    </div>
  );
}
