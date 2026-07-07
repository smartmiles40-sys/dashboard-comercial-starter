// Tipos do banco (Supabase).
// -----------------------------------------------------------------------------
// Este starter traz só a tabela `profiles` (usada pelo login para descobrir o
// papel do usuário: admin | membro). Quando você criar as suas tabelas no
// Supabase, gere os tipos reais com a CLI e substitua este arquivo:
//
//   npx supabase gen types typescript --project-id SEU_PROJECT_ID > src/integrations/supabase/types.ts
//
// (ou pelo dashboard: Project Settings → API → generate types)
// -----------------------------------------------------------------------------

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          nome: string | null;
          email: string | null;
          role: string;
          created_at: string;
        };
        Insert: {
          id: string;
          nome?: string | null;
          email?: string | null;
          role?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          nome?: string | null;
          email?: string | null;
          role?: string;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
