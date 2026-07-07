import { Construction } from "lucide-react";

/**
 * Bloco "a construir" — ocupa o lugar de um gráfico/tabela/KPI que ainda não
 * existe no esqueleto. Troque pelo seu conteúdo real (cards, gráficos Recharts,
 * tabelas etc.). Serve só para o starter não ficar com páginas em branco.
 */
export function SectionPlaceholder({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="flex min-h-[220px] flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border/30 bg-card/40 p-8 text-center backdrop-blur-xl">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/40">
        <Construction className="h-6 w-6 text-brand-lime" />
      </div>
      <div>
        <p className="font-display text-lg text-foreground">{title}</p>
        <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
          {hint ?? "TODO: construa esta seção — busque os dados via um hook e renderize aqui."}
        </p>
      </div>
    </div>
  );
}
