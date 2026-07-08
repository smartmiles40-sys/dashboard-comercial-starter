export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          nome: string | null
          email: string | null
          role: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          nome?: string | null
          email?: string | null
          role?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          nome?: string | null
          email?: string | null
          role?: string
          updated_at?: string
        }
        Relationships: []
      }
      login_logs: {
        Row: {
          id:         string
          user_id:    string | null
          email:      string
          logged_at:  string
          ip:         string | null
          user_agent: string | null
          sucesso:    boolean
        }
        Insert: {
          id?:        string
          user_id?:   string | null
          email:      string
          logged_at?: string
          ip?:        string | null
          user_agent?: string | null
          sucesso?:   boolean
        }
        Update: {
          id?:        string
          user_id?:   string | null
          email?:     string
          logged_at?: string
          ip?:        string | null
          user_agent?: string | null
          sucesso?:   boolean
        }
        Relationships: []
      }
      metas_config: {
        Row: {
          periodo:    string
          tipo:       string
          nome:       string
          dados:      Json
          updated_at: string | null
        }
        Insert: {
          periodo:    string
          tipo:       string
          nome?:      string
          dados?:     Json
          updated_at?: string | null
        }
        Update: {
          periodo?:   string
          tipo?:      string
          nome?:      string
          dados?:     Json
          updated_at?: string | null
        }
        Relationships: []
      }
      metas_vendedor: {
        Row: {
          created_at: string
          id: string
          meta_faturamento: number
          meta_vendas: number
          periodo: string
          realizado_faturamento: number
          realizado_vendas: number
          updated_at: string
          vendedor: string
        }
        Insert: {
          created_at?: string
          id?: string
          meta_faturamento?: number
          meta_vendas?: number
          periodo: string
          realizado_faturamento?: number
          realizado_vendas?: number
          updated_at?: string
          vendedor: string
        }
        Update: {
          created_at?: string
          id?: string
          meta_faturamento?: number
          meta_vendas?: number
          periodo?: string
          realizado_faturamento?: number
          realizado_vendas?: number
          updated_at?: string
          vendedor?: string
        }
        Relationships: []
      }
      negocios: {
        Row: {
          bitrix_id: string | null
          contato_fonte: string | null
          created_at: string | null
          crm_id: string | null
          custo: number | null
          data_agendamento: string | null
          data_quando_agendou: string | null
          data_inicio: string | null
          data_movimentacao: string | null
          data_mql: string | null
          data_noshow: string | null
          data_prevista: string | null
          data_reuniao_realizada: string | null
          data_sql: string | null
          data_venda: string | null
          data_venda_realizada: string | null
          dia_agendamento: string | null
          fase: string | null
          fonte: string | null
          id: string
          info_etapa: string | null
          lead_fonte: string | null
          motivo_perda: string | null
          mql: boolean | null
          no_show: boolean | null
          nome: string | null
          nome_deal: string | null
          nome_expedicao: string | null
          origem_marketing: string | null
          pipeline: string | null
          primeiro_contato: string | null
          quem_vendeu: string | null
          responsavel_agendamento: string | null
          responsavel_reuniao: string | null
          reuniao_agendada: boolean | null
          reuniao_realizada: boolean | null
          sdr: string | null
          sql_qualificado: boolean | null
          tipo_venda: string | null
          total: number | null
          updated_at: string | null
          utm_campaign: string | null
          utm_content: string | null
          utm_medium: string | null
          utm_source: string | null
          utm_term: string | null
          venda_aprovada: boolean | null
          vendedor: string | null
        }
        Insert: {
          bitrix_id?: string | null
          contato_fonte?: string | null
          created_at?: string | null
          crm_id?: string | null
          custo?: number | null
          data_agendamento?: string | null
          data_quando_agendou?: string | null
          data_inicio?: string | null
          data_movimentacao?: string | null
          data_mql?: string | null
          data_noshow?: string | null
          data_prevista?: string | null
          data_reuniao_realizada?: string | null
          data_sql?: string | null
          data_venda?: string | null
          data_venda_realizada?: string | null
          dia_agendamento?: string | null
          fase?: string | null
          fonte?: string | null
          id?: string
          info_etapa?: string | null
          lead_fonte?: string | null
          motivo_perda?: string | null
          mql?: boolean | null
          no_show?: boolean | null
          nome?: string | null
          nome_deal?: string | null
          nome_expedicao?: string | null
          pipeline?: string | null
          primeiro_contato?: string | null
          quem_vendeu?: string | null
          responsavel_agendamento?: string | null
          responsavel_reuniao?: string | null
          reuniao_agendada?: boolean | null
          reuniao_realizada?: boolean | null
          sdr?: string | null
          sql_qualificado?: boolean | null
          tipo_venda?: string | null
          total?: number | null
          updated_at?: string | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
          venda_aprovada?: boolean | null
          vendedor?: string | null
        }
        Update: {
          bitrix_id?: string | null
          contato_fonte?: string | null
          created_at?: string | null
          crm_id?: string | null
          custo?: number | null
          data_agendamento?: string | null
          data_quando_agendou?: string | null
          data_inicio?: string | null
          data_movimentacao?: string | null
          data_mql?: string | null
          data_noshow?: string | null
          data_prevista?: string | null
          data_reuniao_realizada?: string | null
          data_sql?: string | null
          data_venda?: string | null
          data_venda_realizada?: string | null
          dia_agendamento?: string | null
          fase?: string | null
          fonte?: string | null
          id?: string
          info_etapa?: string | null
          lead_fonte?: string | null
          motivo_perda?: string | null
          mql?: boolean | null
          no_show?: boolean | null
          nome?: string | null
          nome_deal?: string | null
          nome_expedicao?: string | null
          pipeline?: string | null
          primeiro_contato?: string | null
          quem_vendeu?: string | null
          responsavel_agendamento?: string | null
          responsavel_reuniao?: string | null
          reuniao_agendada?: boolean | null
          reuniao_realizada?: boolean | null
          sdr?: string | null
          sql_qualificado?: boolean | null
          tipo_venda?: string | null
          total?: number | null
          updated_at?: string | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
          venda_aprovada?: boolean | null
          vendedor?: string | null
        }
        Relationships: []
      }
      settings: {
        Row: {
          id: string
          key: string
          updated_at: string | null
          value: Json | null
        }
        Insert: {
          id?: string
          key: string
          updated_at?: string | null
          value?: Json | null
        }
        Update: {
          id?: string
          key?: string
          updated_at?: string | null
          value?: Json | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      upsert_negocio_by_crm_id: {
        Args: { payload: Json }
        Returns: {
          bitrix_id: string | null
          contato_fonte: string | null
          created_at: string | null
          crm_id: string | null
          custo: number | null
          data_agendamento: string | null
          data_quando_agendou: string | null
          data_inicio: string | null
          data_movimentacao: string | null
          data_mql: string | null
          data_noshow: string | null
          data_prevista: string | null
          data_reuniao_realizada: string | null
          data_sql: string | null
          data_venda: string | null
          data_venda_realizada: string | null
          dia_agendamento: string | null
          fase: string | null
          fonte: string | null
          id: string
          info_etapa: string | null
          lead_fonte: string | null
          motivo_perda: string | null
          mql: boolean | null
          no_show: boolean | null
          nome: string | null
          nome_deal: string | null
          nome_expedicao: string | null
          origem_marketing: string | null
          pipeline: string | null
          primeiro_contato: string | null
          quem_vendeu: string | null
          responsavel_agendamento: string | null
          responsavel_reuniao: string | null
          reuniao_agendada: boolean | null
          reuniao_realizada: boolean | null
          sdr: string | null
          sql_qualificado: boolean | null
          tipo_venda: string | null
          total: number | null
          updated_at: string | null
          utm_campaign: string | null
          utm_content: string | null
          utm_medium: string | null
          utm_source: string | null
          utm_term: string | null
          venda_aprovada: boolean | null
          vendedor: string | null
        }
        SetofOptions: {
          from: "*"
          to: "negocios"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      upsert_negocios_batch: {
        Args: { payloads: Json }
        Returns: {
          crm_id: string
          status: string
        }[]
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
