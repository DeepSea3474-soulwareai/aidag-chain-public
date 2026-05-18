import { useQuery } from "@tanstack/react-query";

const API = import.meta.env.BASE_URL.replace(/\/$/, "");

type Block = {
  blockNumber: number; blockHash: string; prevHash: string; merkleRoot: string;
  validator: string; bscAnchorBlock: number; bscAnchorHash: string;
  txCount: number; totalValueLsc: string; status: string; timestamp: number;
  signature: string | null; signatureAlgo: string;
};
type Stats = {
  chainName: string; chainId: number; symbol: string;
  genesisHash?: string; latestBlock: number; latestHash?: string;
  totalBlocks: number; totalTxs: number; pendingTxs: number;
  finalizedBlocks: number; activeValidators: number; mainnetTarget: string;
};
type Audit = {
  total: number; passed: number; failed: number;
  results: Array<{
    blockNumber: number; blockHash: string;
    tests: Array<{ testName: string; passed: boolean; detail: string }>;
  }>;
};

export default function TestExplorer() {
  const stats = useQuery<Stats>({
    queryKey: ["lsc-stats"],
    queryFn: () => fetch(`${API}/api/lsc/stats`).then(r => r.json()),
    refetchInterval: 5000,
  });
  const blocks = useQuery<Block[]>({
    queryKey: ["lsc-blocks"],
    queryFn: () => fetch(`${API}/api/lsc/blocks?limit=15`).then(r => r.json()),
    refetchInterval: 5000,
  });
  const audit = useQuery<Audit>({
    queryKey: ["lsc-audit"],
    queryFn: () => fetch(`${API}/api/lsc/audit?limit=10`).then(r => r.json()),
    refetchInterval: 8000,
  });

  const s = stats.data;
  const a = audit.data;

  return (
    <div className="min-h-screen bg-[#050a14] text-gray-100 font-mono">
      <div className="max-w-6xl mx-auto p-6 space-y-6">
        <div className="border border-cyan-700/40 rounded-lg p-5 bg-gradient-to-br from-cyan-950/30 to-transparent">
          <div className="flex items-center gap-3 mb-2">
            <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
            <h1 className="text-2xl font-bold text-cyan-300">LSC Chain · Test Explorer</h1>
            <span className="ml-auto text-xs text-gray-400">Mainnet hedef: {s?.mainnetTarget ?? "2027-Q1"}</span>
          </div>
          <p className="text-sm text-gray-400">
            Bağımsız doğrulanabilir DAG zinciri. Her blok BSC mainnet'e çapalı, Dilithium-5 (NIST L5)
            kuantum imzalı, ve üretilirken kendi kendini test eder. Herhangi bir mühendis aşağıdaki
            verileri direkt API'den çekebilir: <code className="text-cyan-400">/api/lsc/blocks</code>,
            <code className="text-cyan-400"> /api/lsc/audit</code>, <code className="text-cyan-400">/api/lsc/genesis</code>.
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            ["Chain",            s?.chainName ?? "—"],
            ["Symbol",           s?.symbol ?? "LSC"],
            ["Latest block",     s?.latestBlock?.toLocaleString() ?? "—"],
            ["Total blocks",     s?.totalBlocks?.toLocaleString() ?? "—"],
            ["Finalized",        s?.finalizedBlocks?.toLocaleString() ?? "—"],
            ["Total tx",         s?.totalTxs?.toLocaleString() ?? "—"],
            ["Pending tx",       s?.pendingTxs?.toLocaleString() ?? "—"],
            ["Active validators", s?.activeValidators ?? "—"],
          ].map(([k, v]) => (
            <div key={String(k)} className="border border-gray-800 rounded p-3 bg-gray-900/40">
              <div className="text-[10px] text-gray-500 uppercase tracking-wider">{k}</div>
              <div className="text-lg text-cyan-300 mt-1">{v}</div>
            </div>
          ))}
        </div>

        {/* Self-test audit */}
        <div className="border border-gray-800 rounded-lg bg-gray-900/40">
          <div className="p-4 border-b border-gray-800 flex items-center gap-3">
            <h2 className="text-lg font-bold text-cyan-300">Self-Test Audit (son 10 blok)</h2>
            {a && (
              <>
                <span className="text-xs px-2 py-0.5 rounded bg-green-900/40 text-green-300 border border-green-700/40">
                  ✓ {a.passed} passed
                </span>
                {a.failed > 0 && (
                  <span className="text-xs px-2 py-0.5 rounded bg-red-900/40 text-red-300 border border-red-700/40">
                    ✗ {a.failed} failed
                  </span>
                )}
              </>
            )}
          </div>
          <div className="divide-y divide-gray-800 max-h-[480px] overflow-y-auto">
            {a?.results.slice().reverse().map(r => {
              const allOk = r.tests.every(t => t.passed);
              return (
                <div key={r.blockHash} className="p-3 hover:bg-gray-800/30">
                  <div className="flex items-center gap-3 mb-2">
                    <span className={allOk ? "text-green-400" : "text-red-400"}>{allOk ? "✓" : "✗"}</span>
                    <span className="text-cyan-300">Block #{r.blockNumber}</span>
                    <span className="text-xs text-gray-500 truncate">{r.blockHash}</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-5 gap-1 pl-6 text-[11px]">
                    {r.tests.map(t => (
                      <div key={t.testName} className={`px-2 py-1 rounded border ${t.passed ? "border-green-800/50 text-green-400 bg-green-950/20" : "border-red-700 text-red-300 bg-red-950/30"}`}>
                        {t.passed ? "✓" : "✗"} {t.testName}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
            {!a?.results.length && <div className="p-6 text-gray-500 text-sm">Zincir başlatılıyor…</div>}
          </div>
        </div>

        {/* Latest blocks */}
        <div className="border border-gray-800 rounded-lg bg-gray-900/40">
          <h2 className="p-4 border-b border-gray-800 text-lg font-bold text-cyan-300">Son LSC blokları</h2>
          <div className="divide-y divide-gray-800 max-h-[480px] overflow-y-auto text-[12px]">
            {blocks.data?.map(b => (
              <div key={b.blockHash} className="p-3 grid grid-cols-1 md:grid-cols-6 gap-2">
                <div className="text-cyan-300 font-bold">#{b.blockNumber}</div>
                <div className="text-gray-400 truncate" title={b.blockHash}>{b.blockHash.slice(0, 22)}…</div>
                <div className="text-gray-400 truncate" title={b.validator}>val: {b.validator.slice(0, 12)}…</div>
                <div className="text-gray-400">{b.txCount} tx</div>
                <div className="text-gray-400">BSC #{b.bscAnchorBlock}</div>
                <div className={b.status === "finalized" ? "text-green-400" : "text-yellow-400"}>
                  {b.status} {b.signature ? "🔐D5" : ""}
                </div>
              </div>
            ))}
            {!blocks.data?.length && <div className="p-6 text-gray-500 text-sm">Bloklar yükleniyor…</div>}
          </div>
        </div>

        <div className="text-[11px] text-gray-500 pb-8 leading-relaxed">
          <strong className="text-cyan-400">Doğrulama:</strong> Her blok header'ı
          <code className="text-cyan-300"> sha256(prevHash + merkleRoot + validator + bscAnchor + ts)</code>
          ile hash'lenir; Dilithium-5 (4595 byte, NIST L5, AES-256 eşdeğeri) ile imzalanır.
          Üretim öncesi 5 self-test çalışır: prev-hash bağlantısı, merkle kökü, BSC çapa varlığı,
          monoton timestamp, validator aktiflik. Başarısız bloklar DB'ye yazılmaz.
        </div>
      </div>
    </div>
  );
}
