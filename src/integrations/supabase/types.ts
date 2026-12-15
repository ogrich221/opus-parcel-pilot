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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      company_settings: {
        Row: {
          address: string
          countries: string
          customers: string
          deliveries: string
          destinations: string
          email: string
          id: number
          phone: string
          statistics_verified: boolean
        }
        ComputedFields: never
        Insert: {
          address?: string
          countries?: string
          customers?: string
          deliveries?: string
          destinations?: string
          email?: string
          id?: number
          phone?: string
          statistics_verified?: boolean
        }
        Update: {
          address?: string
          countries?: string
          customers?: string
          deliveries?: string
          destinations?: string
          email?: string
          id?: number
          phone?: string
          statistics_verified?: boolean
        }
        Relationships: []
      }
      inquiries: {
        Row: {
          created_at: string
          email: string
          id: string
          kind: string
          message: string
          name: string
          reply: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          kind?: string
          message: string
          name: string
          reply?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          kind?: string
          message?: string
          name?: string
          reply?: string
        }
        Relationships: []
      }
      shipment_history: {
        Row: {
          arrival_percentage: number | null
          id: string
          location: string
          note: string
          recorded_at: string
          shipment_id: string
          status: string
          total_distance_km: number | null
        }
        ComputedFields: never
        Insert: {
          arrival_percentage?: number | null
          id?: string
          location: string
          note?: string
          recorded_at?: string
          shipment_id: string
          status: string
          total_distance_km?: number | null
        }
        Update: {
          arrival_percentage?: number | null
          id?: string
          location?: string
          note?: string
          recorded_at?: string
          shipment_id?: string
          status?: string
          total_distance_km?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "shipment_history_shipment_id_fkey"
            columns: ["shipment_id"]
            isOneToOne: false
            referencedRelation: "shipments"
            referencedColumns: ["id"]
          },
        ]
      }
      shipments: {
        Row: {
          arrival_percentage: number | null
          current_location: string
          destination: string
          estimated_delivery: string | null
          id: string
          is_fragile: boolean | null
          origin: string
          receiver_contact: Json | null
          route_cities: string[]
          sender_contact: Json | null
          status: string
          total_distance_km: number | null
          tracking_code: string
          tracking_note: string
          updated_at: string
          weight_kg: number | null
        }
        ComputedFields: never
        Insert: {
          arrival_percentage?: number | null
          current_location?: string
          destination: string
          estimated_delivery?: string | null
          id?: string
          is_fragile?: boolean | null
          origin: string
          receiver_contact?: Json | null
          route_cities?: string[]
          sender_contact?: Json | null
          status?: string
          total_distance_km?: number | null
          tracking_code: string
          tracking_note?: string
          updated_at?: string
          weight_kg?: number | null
        }
        Update: {
          arrival_percentage?: number | null
          current_location?: string
          destination?: string
          estimated_delivery?: string | null
          id?: string
          is_fragile?: boolean | null
          origin?: string
          receiver_contact?: Json | null
          route_cities?: string[]
          sender_contact?: Json | null
          status?: string
          total_distance_km?: number | null
          tracking_code?: string
          tracking_note?: string
          updated_at?: string
          weight_kg?: number | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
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
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      track_shipment: {
        Args: { code: string }
        Returns: {
          current_location: string
          destination: string
          estimated_delivery: string
          origin: string
          status: string
          tracking_code: string
          updated_at: string
        }[]
      }
      track_shipment_details: {
        Args: { code: string }
        Returns: {
          arrival_percentage: number
          current_location: string
          destination: string
          estimated_delivery: string
          origin: string
          route_cities: string[]
          status: string
          total_distance_km: number
          tracking_code: string
          updated_at: string
        }[]
      }
      track_shipment_history: {
        Args: { code: string }
        Returns: {
          arrival_percentage: number
          id: string
          location: string
          note: string
          recorded_at: string
          status: string
          total_distance_km: number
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
