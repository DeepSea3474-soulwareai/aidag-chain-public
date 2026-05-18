import { useGetDagStats } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Layers, Activity, Hexagon, Zap, Clock } from "lucide-react";

export function DagStatsCard() {
  const { data: stats, isLoading } = useGetDagStats({ query: { refetchInterval: 10000 } });

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-24 w-full rounded-lg bg-muted/20" />
        ))}
      </div>
    );
  }

  if (!stats) return null;

  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
      <StatBox 
        icon={<Hexagon className="h-4 w-4 text-primary" />}
        label="Total Nodes"
        value={stats.totalNodes.toLocaleString()}
      />
      <StatBox 
        icon={<Layers className="h-4 w-4 text-primary" />}
        label="Total Edges"
        value={stats.totalEdges.toLocaleString()}
      />
      <StatBox 
        icon={<Activity className="h-4 w-4 text-primary" />}
        label="Latest Block"
        value={`#${stats.latestBlock.toLocaleString()}`}
      />
      <StatBox 
        icon={<Zap className="h-4 w-4 text-primary" />}
        label="Live TPS"
        value={stats.liveTps.toFixed(1)}
      />
      <StatBox 
        icon={<Clock className="h-4 w-4 text-primary" />}
        label="Uptime"
        value={stats.uptimePercent}
      />
    </div>
  );
}

function StatBox({ icon, label, value }: { icon: React.ReactNode; label: string; value: string | number }) {
  return (
    <Card className="bg-card/50 border-border/50 shadow-none">
      <CardContent className="p-4 flex flex-col justify-center">
        <div className="flex items-center gap-2 text-muted-foreground mb-2">
          {icon}
          <span className="text-xs uppercase tracking-wider font-mono">{label}</span>
        </div>
        <div className="text-2xl font-bold font-mono text-foreground" data-testid={`text-stat-${label.replace(" ", "-").toLowerCase()}`}>
          {value}
        </div>
      </CardContent>
    </Card>
  );
}
