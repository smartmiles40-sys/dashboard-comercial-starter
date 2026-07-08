// Tipos do banco (Supabase) — este starter traz o "contrato de dados" que o
// dashboard espera: as tabelas `negocios`, `investimentos` e `profiles`.
// -----------------------------------------------------------------------------
// Depois de criar as SUAS tabelas no Supabase, regenere este arquivo com a CLI
// para ficar 100% fiel ao seu banco:
//
//   npx supabase gen types typescript --project-id SEU_PROJECT_ID > src/integrations/supabase/types.ts
//
// A estrutura destas tabelas está em supabase/schema.sql.
// -----------------------------------------------------------------------------

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type Timestamps = { created_at: string };

export type Database = {
  public: {
    Tables: {
      // Cada linha = um negócio/lead percorrendo o funil comercial.
      negocios: {
        Row: {
          id: string;
          nome: string | null;
          fonte: string | null;
          pipeline: string | null;
          fase: string | null;
          vendedor: string | null;
          sdr: string | null;
          valor: number | null;
          data_lead: string | null;
          mql: boolean | null;
          data_mql: string | null;
          sql_qualificado: boolean | null;
          data_sql: string | null;
          reuniao_agendada: boolean | null;
          data_reuniao: string | null;
          reuniao_realizada: boolean | null;
          no_show: boolean | null;
          venda: boolean | null;
          data_venda: string | null;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["negocios"]["Row"]> & { id: string };
        Update: Partial<Database["public"]["Tables"]["negocios"]["Row"]>;
        Relationships: [];
      };
      // Investimento em mídia por mês e canal (para ROAS/CAC).
      investimentos: {
        Row: {
          id: string;
          mes: string; // 'YYYY-MM'
          canal: string;
          valor: number;
          leads_gerados: number | null;
        };
        Insert: { id: string; mes: string; canal: string; valor: number; leads_gerados?: number | null };
        Update: Partial<Database["public"]["Tables"]["investimentos"]["Row"]>;
        Relationships: [];
      };
      // Perfil do usuário (papel admin/membro) — ligado ao Supabase Auth.
      profiles: {
        Row: { id: string; nome: string | null; email: string | null; role: string } & Timestamps;
        Insert: { id: string; nome?: string | null; email?: string | null; role?: string; created_at?: string };
        Update: Partial<Database["public"]["Tables"]["profiles"]["Row"]>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
