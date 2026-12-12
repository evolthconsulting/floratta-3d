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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      categories: {
        Row: {
          created_at: string
          id: string
          image_url: string | null
          name: string
          position: number
        }
        Insert: {
          created_at?: string
          id?: string
          image_url?: string | null
          name: string
          position?: number
        }
        Update: {
          created_at?: string
          id?: string
          image_url?: string | null
          name?: string
          position?: number
        }
        Relationships: []
      }
      orders: {
        Row: {
          address: string | null
          cep: string | null
          cpf: string | null
          created_at: string
          customer_name: string
          delivery_type: string
          id: string
          items: Json
          lote: string | null
          mp_payment_id: string | null
          neighborhood: string | null
          notes: string | null
          order_mode: string | null
          paid_at: string | null
          payment_method: string
          payment_status: string
          phone: string
          quadra: string | null
          reference_point: string | null
          scheduled_for: string | null
          shipping_fee: number
          shipping_zone: string | null
          status: string
          subtotal: number | null
          total: number
          user_id: string
        }
        Insert: {
          address?: string | null
          cep?: string | null
          cpf?: string | null
          created_at?: string
          customer_name: string
          delivery_type?: string
          id?: string
          items: Json
          lote?: string | null
          mp_payment_id?: string | null
          neighborhood?: string | null
          notes?: string | null
          order_mode?: string | null
          paid_at?: string | null
          payment_method?: string
          payment_status?: string
          phone: string
          quadra?: string | null
          reference_point?: string | null
          scheduled_for?: string | null
          shipping_fee?: number
          shipping_zone?: string | null
          status?: string
          subtotal?: number | null
          total: number
          user_id: string
        }
        Update: {
          address?: string | null
          cep?: string | null
          cpf?: string | null
          created_at?: string
          customer_name?: string
          delivery_type?: string
          id?: string
          items?: Json
          lote?: string | null
          mp_payment_id?: string | null
          neighborhood?: string | null
          notes?: string | null
          order_mode?: string | null
          paid_at?: string | null
          payment_method?: string
          payment_status?: string
          phone?: string
          quadra?: string | null
          reference_point?: string | null
          scheduled_for?: string | null
          shipping_fee?: number
          shipping_zone?: string | null
          status?: string
          subtotal?: number | null
          total?: number
          user_id?: string
        }
        Relationships: []
      }
      products: {
        Row: {
          available: boolean
          category_id: string | null
          created_at: string
          description: string
          id: string
          image_url: string | null
          name: string
          old_price: number | null
          position: number
          price: number
        }
        Insert: {
          available?: boolean
          category_id?: string | null
          created_at?: string
          description?: string
          id?: string
          image_url?: string | null
          name: string
          old_price?: number | null
          position?: number
          price?: number
        }
        Update: {
          available?: boolean
          category_id?: string | null
          created_at?: string
          description?: string
          id?: string
          image_url?: string | null
          name?: string
          old_price?: number | null
          position?: number
          price?: number
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      shipping_zones: {
        Row: {
          active: boolean
          cep_end: string | null
          cep_start: string | null
          created_at: string
          id: string
          name: string
          neighborhoods: string[]
          position: number
          price: number
        }
        Insert: {
          active?: boolean
          cep_end?: string | null
          cep_start?: string | null
          created_at?: string
          id?: string
          name: string
          neighborhoods?: string[]
          position?: number
          price?: number
        }
        Update: {
          active?: boolean
          cep_end?: string | null
          cep_start?: string | null
          created_at?: string
          id?: string
          name?: string
          neighborhoods?: string[]
          position?: number
          price?: number
        }
        Relationships: []
      }
      store_settings: {
        Row: {
          auto_complete_24h: boolean
          cpf_field: boolean
          id: boolean
          immediate_orders: boolean
          pay_on_delivery: boolean
          promo_popup: boolean
          quadra_lote_fields: boolean
          require_reference: boolean
          scheduled_orders: boolean
          show_footer: boolean | null
          updated_at: string
          whatsapp_orders: boolean
        }
        Insert: {
          auto_complete_24h?: boolean
          cpf_field?: boolean
          id?: boolean
          immediate_orders?: boolean
          pay_on_delivery?: boolean
          promo_popup?: boolean
          quadra_lote_fields?: boolean
          require_reference?: boolean
          scheduled_orders?: boolean
          show_footer?: boolean | null
          updated_at?: string
          whatsapp_orders?: boolean
        }
        Update: {
          auto_complete_24h?: boolean
          cpf_field?: boolean
          id?: boolean
          immediate_orders?: boolean
          pay_on_delivery?: boolean
          promo_popup?: boolean
          quadra_lote_fields?: boolean
          require_reference?: boolean
          scheduled_orders?: boolean
          show_footer?: boolean | null
          updated_at?: string
          whatsapp_orders?: boolean
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      complete_stale_orders: { Args: never; Returns: number }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_store_slot: { Args: { _ts: string }; Returns: boolean }
      is_valid_cpf: { Args: { _cpf: string }; Returns: boolean }
      normalize_text: { Args: { t: string }; Returns: string }
      quote_shipping: {
        Args: { _cep: string; _neighborhood: string }
        Returns: {
          price: number
          zone_id: string
          zone_name: string
        }[]
      }
    }
    Enums: {
      app_role: "admin" | "user"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user"],
    },
  },
} as const
