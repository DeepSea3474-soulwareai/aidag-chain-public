import { useGetDagNodes } from "@workspace/api-client-react";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format } from "date-fns";

export function DagNodesFeed() {
  const { data: nodes, isLoading } = useGetDagNodes({ limit: 50 }, { query: { refetchInterval: 10000 } });

  if (isLoading) {
    return <Skeleton className="w-full h-full rounded-lg bg-muted/20" />;
  }

  return (
    <Card className="h-full flex flex-col border-border/50 bg-card/50 shadow-none">
      <CardHeader className="py-4 border-b border-border/50 flex flex-row items-center justify-between">
        <CardTitle className="text-sm font-mono uppercase tracking-widest text-muted-foreground">
          Live DAG Nodes Feed
        </CardTitle>
        <div className="text-[10px] font-mono text-primary animate-pulse">
          LISTENING FOR BLOCKS...
        </div>
      </CardHeader>
      <ScrollArea className="flex-1">
        <Table>
          <TableHeader className="bg-background/80 sticky top-0 z-10 backdrop-blur">
            <TableRow className="border-border/50 hover:bg-transparent">
              <TableHead className="font-mono text-xs uppercase tracking-wider text-muted-foreground">Block</TableHead>
              <TableHead className="font-mono text-xs uppercase tracking-wider text-muted-foreground">Layer</TableHead>
              <TableHead className="font-mono text-xs uppercase tracking-wider text-muted-foreground">Hash</TableHead>
              <TableHead className="font-mono text-xs uppercase tracking-wider text-muted-foreground text-right">TXs</TableHead>
              <TableHead className="font-mono text-xs uppercase tracking-wider text-muted-foreground text-right">Gas</TableHead>
              <TableHead className="font-mono text-xs uppercase tracking-wider text-muted-foreground text-right">Time</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {nodes?.map((node) => (
              <TableRow key={node.id} className="border-border/50 hover:bg-muted/30 transition-colors" data-testid={`row-node-${node.id}`}>
                <TableCell className="font-mono text-xs text-primary font-medium">
                  #{node.blockNumber.toLocaleString()}
                </TableCell>
                <TableCell className="font-mono text-xs text-muted-foreground">
                  Layer {node.dagLayer}
                </TableCell>
                <TableCell className="font-mono text-xs text-muted-foreground max-w-[120px] truncate" title={node.blockHash}>
                  {node.blockHash}
                </TableCell>
                <TableCell className="font-mono text-xs text-right text-foreground">
                  {node.txCount.toLocaleString()}
                </TableCell>
                <TableCell className="font-mono text-xs text-right text-muted-foreground">
                  {(Number(node.gasUsed) / 1000000).toFixed(1)}M
                </TableCell>
                <TableCell className="font-mono text-xs text-right text-muted-foreground">
                  {format(new Date(node.timestamp * 1000), 'HH:mm:ss')}
                </TableCell>
              </TableRow>
            ))}
            {(!nodes || nodes.length === 0) && (
              <TableRow>
                <TableCell colSpan={6} className="text-center h-32 text-muted-foreground font-mono text-sm">
                  Waiting for initial block sync...
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </ScrollArea>
    </Card>
  );
}
