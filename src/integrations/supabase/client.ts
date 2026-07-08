import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const SUPABASE_PUBLISHABLE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

/**
 * `true` só quando o .env tem URL + chave REAIS (não os placeholders do
 * .env.example). Enquanto for `false`, o app roda com os dados de exemplo
 * (src/lib/sampleData.ts) — assim dá pra ver o dashboard antes de configurar
 * qualquer banco. Veja os hooks em src/hooks/useNegocios.ts.
 */
export const isSupabaseConfigured = Boolean(
  SUPABASE_URL &&
    SUPABASE_PUBLISHABLE_KEY &&
    !SUPABASE_URL.includes("SEU-PROJECT-ID") &&
    !SUPABASE_URL.includes("placeholder") &&
    SUPABASE_PUBLISHABLE_KEY !== "sua-anon-key-publica-aqui",
);

if (!isSupabaseConfigured) {
  console.info(
    "[Supabase] Sem credenciais reais no .env — usando DADOS DE EXEMPLO.\n" +
      "Preencha VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY (veja o .env.example) para ler do seu banco.",
  );
}

// Use assim:  import { supabase } from "@/integrations/supabase/client";
export const supabase = createClient<Database>(
  SUPABASE_URL || "https://placeholder.supabase.co",
  SUPABASE_PUBLISHABLE_KEY || "placeholder",
  {
    auth: {
      storage: localStorage,
      persistSession: true,
      autoRefreshToken: true,
    },
  },
);
