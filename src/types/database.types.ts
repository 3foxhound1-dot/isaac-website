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
      clubs: {
        Row: {
          activities: string[] | null
          additional_doc_url: string | null
          address: string | null
          areas_of_interest: string | null
          banner: string | null
          city: string
          club_email: string
          club_email_verified: boolean | null
          club_name: string
          club_type: string | null
          country: string | null
          created_at: string
          custom_activity: string | null
          department: string | null
          description: string | null
          discord: string | null
          est_year: string | null
          facebook: string | null
          faculty_email: string | null
          faculty_name: string | null
          faculty_phone: string | null
          github: string | null
          id: string
          instagram: string | null
          institution: string
          institution_website: string | null
          latitude: number
          linkedin: string | null
          logo: string | null
          longitude: number
          motto_tagline: string | null
          must_change_password: boolean | null
          official_club_phone: string | null
          other_social_link: string | null
          passkeys: Json | null
          password_hash: string | null
          proof_club_doc_url: string | null
          proof_club_type: string | null
          proof_rep_doc_url: string | null
          rep_custom_designation: string | null
          rep_designation: string
          rep_email: string
          rep_email_verified: boolean | null
          rep_first_name: string
          rep_last_name: string
          rep_middle_name: string | null
          rep_phone: string
          short_name: string | null
          state: string
          status: string | null
          two_factor_enabled: boolean | null
          two_factor_secret: string | null
          university_board: string | null
          updated_at: string
          username: string
          verified: boolean | null
          vision_mission: string | null
          website: string | null
          youtube: string | null
          zip_code: string | null
        }
        Insert: {
          activities?: string[] | null
          additional_doc_url?: string | null
          address?: string | null
          areas_of_interest?: string | null
          banner?: string | null
          city: string
          club_email: string
          club_email_verified?: boolean | null
          club_name: string
          club_type?: string | null
          country?: string | null
          created_at?: string
          custom_activity?: string | null
          department?: string | null
          description?: string | null
          discord?: string | null
          est_year?: string | null
          facebook?: string | null
          faculty_email?: string | null
          faculty_name?: string | null
          faculty_phone?: string | null
          github?: string | null
          id?: string
          instagram?: string | null
          institution: string
          institution_website?: string | null
          latitude: number
          linkedin?: string | null
          logo?: string | null
          longitude: number
          motto_tagline?: string | null
          must_change_password?: boolean | null
          official_club_phone?: string | null
          other_social_link?: string | null
          passkeys?: Json | null
          password_hash?: string | null
          proof_club_doc_url?: string | null
          proof_club_type?: string | null
          proof_rep_doc_url?: string | null
          rep_custom_designation?: string | null
          rep_designation: string
          rep_email: string
          rep_email_verified?: boolean | null
          rep_first_name: string
          rep_last_name: string
          rep_middle_name?: string | null
          rep_phone: string
          short_name?: string | null
          state: string
          status?: string | null
          two_factor_enabled?: boolean | null
          two_factor_secret?: string | null
          university_board?: string | null
          updated_at?: string
          username: string
          verified?: boolean | null
          vision_mission?: string | null
          website?: string | null
          youtube?: string | null
          zip_code?: string | null
        }
        Update: {
          activities?: string[] | null
          additional_doc_url?: string | null
          address?: string | null
          areas_of_interest?: string | null
          banner?: string | null
          city?: string
          club_email?: string
          club_email_verified?: boolean | null
          club_name?: string
          club_type?: string | null
          country?: string | null
          created_at?: string
          custom_activity?: string | null
          department?: string | null
          description?: string | null
          discord?: string | null
          est_year?: string | null
          facebook?: string | null
          faculty_email?: string | null
          faculty_name?: string | null
          faculty_phone?: string | null
          github?: string | null
          id?: string
          instagram?: string | null
          institution?: string
          institution_website?: string | null
          latitude?: number
          linkedin?: string | null
          logo?: string | null
          longitude?: number
          motto_tagline?: string | null
          must_change_password?: boolean | null
          official_club_phone?: string | null
          other_social_link?: string | null
          passkeys?: Json | null
          password_hash?: string | null
          proof_club_doc_url?: string | null
          proof_club_type?: string | null
          proof_rep_doc_url?: string | null
          rep_custom_designation?: string | null
          rep_designation?: string
          rep_email?: string
          rep_email_verified?: boolean | null
          rep_first_name?: string
          rep_last_name?: string
          rep_middle_name?: string | null
          rep_phone?: string
          short_name?: string | null
          state?: string
          status?: string | null
          two_factor_enabled?: boolean | null
          two_factor_secret?: string | null
          university_board?: string | null
          updated_at?: string
          username?: string
          verified?: boolean | null
          vision_mission?: string | null
          website?: string | null
          youtube?: string | null
          zip_code?: string | null
        }
        Relationships: []
      }
      email_verifications: {
        Row: {
          code: string
          created_at: string | null
          email: string
          expires_at: string
          id: string
          verified: boolean | null
        }
        Insert: {
          code: string
          created_at?: string | null
          email: string
          expires_at: string
          id?: string
          verified?: boolean | null
        }
        Update: {
          code?: string
          created_at?: string | null
          email?: string
          expires_at?: string
          id?: string
          verified?: boolean | null
        }
        Relationships: []
      }
      newsletter_subscribers: {
        Row: {
          active: boolean | null
          email: string
          id: string
          source: string | null
          subscribed_at: string
        }
        Insert: {
          active?: boolean | null
          email: string
          id?: string
          source?: string | null
          subscribed_at?: string
        }
        Update: {
          active?: boolean | null
          email?: string
          id?: string
          source?: string | null
          subscribed_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar: string | null
          banner: string | null
          bio: string | null
          contact: string | null
          created_at: string
          current_year: string | null
          degree: string | null
          dob: string | null
          email: string | null
          end_year: string | null
          first_name: string | null
          fullname: string | null
          gender: string | null
          id: string
          institution: string | null
          is_student: boolean | null
          last_name: string | null
          major: string | null
          middle_name: string | null
          onboarded: boolean | null
          passing_year: string | null
          passkeys: Json | null
          preferences: Json | null
          role: string | null
          start_year: string | null
          state: string | null
          status: string | null
          two_factor_enabled: boolean | null
          two_factor_secret: string | null
          updated_at: string
          username: string | null
          whatsapp: string | null
        }
        Insert: {
          avatar?: string | null
          banner?: string | null
          bio?: string | null
          contact?: string | null
          created_at?: string
          current_year?: string | null
          degree?: string | null
          dob?: string | null
          email?: string | null
          end_year?: string | null
          first_name?: string | null
          fullname?: string | null
          gender?: string | null
          id: string
          institution?: string | null
          is_student?: boolean | null
          last_name?: string | null
          major?: string | null
          middle_name?: string | null
          onboarded?: boolean | null
          passing_year?: string | null
          passkeys?: Json | null
          preferences?: Json | null
          role?: string | null
          start_year?: string | null
          state?: string | null
          status?: string | null
          two_factor_enabled?: boolean | null
          two_factor_secret?: string | null
          updated_at?: string
          username?: string | null
          whatsapp?: string | null
        }
        Update: {
          avatar?: string | null
          banner?: string | null
          bio?: string | null
          contact?: string | null
          created_at?: string
          current_year?: string | null
          degree?: string | null
          dob?: string | null
          email?: string | null
          end_year?: string | null
          first_name?: string | null
          fullname?: string | null
          gender?: string | null
          id?: string
          institution?: string | null
          is_student?: boolean | null
          last_name?: string | null
          major?: string | null
          middle_name?: string | null
          onboarded?: boolean | null
          passing_year?: string | null
          passkeys?: Json | null
          preferences?: Json | null
          role?: string | null
          start_year?: string | null
          state?: string | null
          status?: string | null
          two_factor_enabled?: boolean | null
          two_factor_secret?: string | null
          updated_at?: string
          username?: string | null
          whatsapp?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
