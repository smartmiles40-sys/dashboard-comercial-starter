import { Card, CardContent } from "@/components/ui/card";
import { LucideIcon, TrendingUp, XCircle, Eye, BarChart3 } from "lucide-react";

interface PercentKPICardProps {
  label: string;
  percentage: string;
  ratio: string;
  meta: string;
  extra?: string;
  icon: LucideIcon;
}

export function PercentKPICard({ label, percentage, ratio, meta, extra, icon: Icon }: PercentKPICardProps) {
  return (
    <Card className="border-border/30 bg-card">
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <p className="text-[11px] uppercase tracking-wider text-muted-foreground">{label}</p>
          <Icon className="h-4 w-4 text-muted-foreground" />
        </div>
        <p className="mt-2 text-2xl font-bold text-primary">{percentage}</p>
        <p className="text-xs text-muted-foreground">{ratio}</p>
        {extra && <p className="text-xs text-primary">{extra}</p>}
        <p className="mt-1 text-[10px] text-muted-foreground">Meta: {meta}</p>
      </CardContent>
    </Card>
  );
}
