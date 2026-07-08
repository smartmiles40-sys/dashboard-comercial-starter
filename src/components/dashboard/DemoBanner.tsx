import { FlaskConical } from "lucide-react";
import { isSupabaseConfigured } from "@/integrations/supabase/client";

/** Faixa que avisa quando o app está rodando com DADOS DE EXEMPLO (sem banco). */
export function DemoBanner() {
  if (isSupabaseConfigured) return null;
  return (
    <div className="flex items-center gap-2.5 rounded-lg border border-brand-lime/25 bg-brand-lime/8 px-4 py-2.5 text-sm">
      <FlaskConical className="h-4 w-4 shrink-0 text-brand-lime" />
      <span className="text-foreground">
        <span className="font-semibold">Modo demonstração</span> — números gerados de{" "}
        <code className="text-xs">src/lib/sampleData.ts</code>. Configure o <code className="text-xs">.env</code>{" "}
        com o seu Supabase para ver os dados reais.
      </span>
    </div>
  );
}
