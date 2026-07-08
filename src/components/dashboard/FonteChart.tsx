import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import type { PorFonte } from "@/lib/kpis";

// Paleta de exemplo (troque pela sua). Recharts precisa de cores concretas,
// não das classes do Tailwind.
const CORES = ["#D7F264", "#7FD1C1", "#14494E", "#C0E046", "#0F3A3F", "#9AE6B4"];

/** Donut de leads por origem — exemplo de gráfico com Recharts. */
export function FonteChart({ dados }: { dados: PorFonte[] }) {
  const total = dados.reduce((s, d) => s + d.leads, 0) || 1;
  return (
    <div className="rounded-lg border border-border/10 bg-card/55 p-4 backdrop-blur-xl md:p-5">
      <p className="eyebrow mb-3">Leads por origem</p>
      <div className="flex flex-col items-center gap-4 sm:flex-row">
        <div className="h-44 w-44 shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={dados} dataKey="leads" nameKey="fonte" innerRadius={45} outerRadius={80} paddingAngle={2} stroke="none">
                {dados.map((_, i) => (
                  <Cell key={i} fill={CORES[i % CORES.length]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  background: "hsl(185 50% 8%)",
                  border: "1px solid hsl(185 35% 20%)",
                  borderRadius: 8,
                  fontSize: 12,
                }}
                formatter={(v: number, n: string) => [`${v} leads`, n]}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <ul className="flex-1 space-y-1.5">
          {dados.map((d, i) => (
            <li key={d.fonte} className="flex items-center gap-2 text-sm">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: CORES[i % CORES.length] }} />
              <span className="flex-1 text-foreground">{d.fonte}</span>
              <span className="tabular-nums text-muted-foreground">{d.leads}</span>
              <span className="w-10 text-right tabular-nums text-muted-foreground">
                {((d.leads / total) * 100).toFixed(0)}%
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
