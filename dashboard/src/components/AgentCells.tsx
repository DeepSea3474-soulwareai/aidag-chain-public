import { useGetDagCells } from "@workspace/api-client-react";
import type { Cell } from "@workspace/api-client-react/src/generated/api.schemas";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useEffect, useRef } from "react";

export function AgentCells() {
  const { data: cells, isLoading } = useGetDagCells({ query: { refetchInterval: 5000 } });

  if (isLoading) {
    return <Skeleton className="w-full h-full rounded-lg bg-muted/20" />;
  }

  const activeCount = cells?.filter(c => c.status.toLowerCase() === 'active' || c.status.toLowerCase() === 'building').length || 0;

  return (
    <Card className="h-full flex flex-col border-border/50 bg-card/50 shadow-none">
      <CardHeader className="py-4 border-b border-border/50">
        <CardTitle className="text-sm font-mono uppercase tracking-widest text-muted-foreground flex items-center justify-between">
          Agent Cells
          <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 rounded-sm">
            {activeCount} ACTIVE
          </Badge>
        </CardTitle>
      </CardHeader>
      <ScrollArea className="flex-1">
        <div className="p-4 flex flex-col gap-4">
          {cells?.map(cell => (
            <CellCard key={cell.id} cell={cell} />
          ))}
        </div>
      </ScrollArea>
    </Card>
  );
}

function CellCard({ cell }: { cell: Cell }) {
  const getStatusColor = (status: string) => {
    switch(status.toLowerCase()) {
      case 'active': return 'text-primary bg-primary/10 border-primary/20';
      case 'building': return 'text-yellow-500 bg-yellow-500/10 border-yellow-500/20';
      case 'pending': return 'text-muted-foreground bg-muted border-border';
      default: return 'text-muted-foreground bg-muted border-border';
    }
  };

  const getStatusIndicator = (status: string) => {
    switch(status.toLowerCase()) {
      case 'active': return 'bg-primary shadow-[0_0_8px_rgba(34,197,94,0.6)]';
      case 'building': return 'bg-yellow-500 animate-pulse shadow-[0_0_8px_rgba(234,179,8,0.6)]';
      case 'pending': return 'bg-muted-foreground';
      default: return 'bg-muted-foreground';
    }
  };

  return (
    <div className="border border-border/50 rounded-lg bg-background/50 p-4 flex flex-col gap-3" data-testid={`card-cell-${cell.id}`}>
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className={`h-2 w-2 rounded-full ${getStatusIndicator(cell.status)}`} />
            <h3 className="font-mono font-bold text-sm text-foreground">{cell.name}</h3>
          </div>
          <p className="text-xs text-muted-foreground line-clamp-2 pr-4">{cell.description}</p>
        </div>
        <Badge variant="outline" className={`uppercase text-[10px] font-mono tracking-wider rounded-sm shrink-0 ${getStatusColor(cell.status)}`}>
          {cell.status}
        </Badge>
      </div>

      {cell.status.toLowerCase() === 'building' && (
        <div className="flex flex-col gap-1.5 mt-1">
          <div className="flex justify-between text-[10px] font-mono text-muted-foreground">
            <span>PROGRESS</span>
            <span className="text-yellow-500">{cell.progress}%</span>
          </div>
          <Progress value={cell.progress} className="h-1 bg-yellow-500/20" indicatorClassName="bg-yellow-500" />
        </div>
      )}

      {cell.activityLog && cell.activityLog.length > 0 && (
        <TerminalLog logs={cell.activityLog} />
      )}
    </div>
  );
}

function TerminalLog({ logs }: { logs: string[] }) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs]);

  return (
    <div className="mt-2 bg-black/80 rounded border border-border/50 p-3 h-32 overflow-y-auto font-mono text-[11px] leading-relaxed shadow-inner" ref={scrollRef}>
      {logs.map((log, i) => (
        <div key={i} className="text-muted-foreground break-all">
          <span className="text-primary/70 mr-2">{'>'}</span>
          {log}
        </div>
      ))}
    </div>
  );
}
