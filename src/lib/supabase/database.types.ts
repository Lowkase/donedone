export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: { extensions?: Json; operationName?: string; query?: string; variables?: Json };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      feedback: {
        Row: {
          body: string;
          created_at: string;
          created_by: string | null;
          household_id: string;
          id: string;
          kind: Database["public"]["Enums"]["feedback_kind"];
          status: Database["public"]["Enums"]["feedback_status"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          body: string;
          created_at?: string;
          created_by?: string | null;
          household_id: string;
          id?: string;
          kind: Database["public"]["Enums"]["feedback_kind"];
          status?: Database["public"]["Enums"]["feedback_status"];
          updated_at?: string;
        };
        Update: {
          body?: string;
          created_at?: string;
          created_by?: string | null;
          household_id?: string;
          id?: string;
          kind?: Database["public"]["Enums"]["feedback_kind"];
          status?: Database["public"]["Enums"]["feedback_status"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "feedback_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "feedback_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
        ];
      };
      household_invites: {
        Row: {
          accepted_at: string | null;
          accepted_by: string | null;
          created_at: string;
          email: string;
          household_id: string;
          id: string;
          invited_by: string | null;
          role: Database["public"]["Enums"]["household_role"];
        };
        ComputedFields: never;
        Insert: {
          accepted_at?: string | null;
          accepted_by?: string | null;
          created_at?: string;
          email: string;
          household_id: string;
          id?: string;
          invited_by?: string | null;
          role?: Database["public"]["Enums"]["household_role"];
        };
        Update: {
          accepted_at?: string | null;
          accepted_by?: string | null;
          created_at?: string;
          email?: string;
          household_id?: string;
          id?: string;
          invited_by?: string | null;
          role?: Database["public"]["Enums"]["household_role"];
        };
        Relationships: [
          {
            foreignKeyName: "household_invites_accepted_by_fkey";
            columns: ["accepted_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "household_invites_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "household_invites_invited_by_fkey";
            columns: ["invited_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      household_members: {
        Row: {
          created_at: string;
          household_id: string;
          role: Database["public"]["Enums"]["household_role"];
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          household_id: string;
          role?: Database["public"]["Enums"]["household_role"];
          user_id: string;
        };
        Update: {
          created_at?: string;
          household_id?: string;
          role?: Database["public"]["Enums"]["household_role"];
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "household_members_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "household_members_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      households: {
        Row: {
          created_at: string;
          id: string;
          name: string;
          week_starts_on: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          name: string;
          week_starts_on?: number;
        };
        Update: {
          created_at?: string;
          id?: string;
          name?: string;
          week_starts_on?: number;
        };
        Relationships: [];
      };
      list_items: {
        Row: {
          amount: string | null;
          created_at: string;
          created_by: string | null;
          done: boolean;
          done_at: string | null;
          id: string;
          list_id: string;
          name: string;
          note: string | null;
          position: number;
          store_id: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          amount?: string | null;
          created_at?: string;
          created_by?: string | null;
          done?: boolean;
          done_at?: string | null;
          id?: string;
          list_id: string;
          name: string;
          note?: string | null;
          position?: number;
          store_id?: string | null;
          updated_at?: string;
        };
        Update: {
          amount?: string | null;
          created_at?: string;
          created_by?: string | null;
          done?: boolean;
          done_at?: string | null;
          id?: string;
          list_id?: string;
          name?: string;
          note?: string | null;
          position?: number;
          store_id?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "list_items_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "list_items_list_id_fkey";
            columns: ["list_id"];
            isOneToOne: false;
            referencedRelation: "lists";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "list_items_store_id_fkey";
            columns: ["store_id"];
            isOneToOne: false;
            referencedRelation: "stores";
            referencedColumns: ["id"];
          },
        ];
      };
      list_pins: {
        Row: {
          created_at: string;
          expanded: boolean;
          list_id: string;
          position: number;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          expanded?: boolean;
          list_id: string;
          position?: number;
          user_id: string;
        };
        Update: {
          created_at?: string;
          expanded?: boolean;
          list_id?: string;
          position?: number;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "list_pins_list_id_fkey";
            columns: ["list_id"];
            isOneToOne: false;
            referencedRelation: "lists";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "list_pins_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      lists: {
        Row: {
          color: Database["public"]["Enums"]["list_color"] | null;
          created_at: string;
          deleted_at: string | null;
          deleted_by: string | null;
          household_id: string;
          id: string;
          kind: Database["public"]["Enums"]["list_kind"];
          name: string;
          owner_id: string;
          updated_at: string;
          visibility: Database["public"]["Enums"]["visibility"];
        };
        ComputedFields: never;
        Insert: {
          color?: Database["public"]["Enums"]["list_color"] | null;
          created_at?: string;
          deleted_at?: string | null;
          deleted_by?: string | null;
          household_id: string;
          id?: string;
          kind: Database["public"]["Enums"]["list_kind"];
          name: string;
          owner_id: string;
          updated_at?: string;
          visibility: Database["public"]["Enums"]["visibility"];
        };
        Update: {
          color?: Database["public"]["Enums"]["list_color"] | null;
          created_at?: string;
          deleted_at?: string | null;
          deleted_by?: string | null;
          household_id?: string;
          id?: string;
          kind?: Database["public"]["Enums"]["list_kind"];
          name?: string;
          owner_id?: string;
          updated_at?: string;
          visibility?: Database["public"]["Enums"]["visibility"];
        };
        Relationships: [
          {
            foreignKeyName: "lists_deleted_by_fkey";
            columns: ["deleted_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lists_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lists_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      meal_plan_entries: {
        Row: {
          created_at: string;
          created_by: string | null;
          date: string;
          household_id: string;
          id: string;
          note: string | null;
          recipe_id: string | null;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          date: string;
          household_id: string;
          id?: string;
          note?: string | null;
          recipe_id?: string | null;
          title: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          date?: string;
          household_id?: string;
          id?: string;
          note?: string | null;
          recipe_id?: string | null;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "meal_plan_entries_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "meal_plan_entries_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "meal_plan_entries_recipe_id_fkey";
            columns: ["recipe_id"];
            isOneToOne: false;
            referencedRelation: "recipes";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          avatar_url: string | null;
          created_at: string;
          display_name: string;
          id: string;
          last_seen_update: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          avatar_url?: string | null;
          created_at?: string;
          display_name: string;
          id: string;
          last_seen_update?: string | null;
          updated_at?: string;
        };
        Update: {
          avatar_url?: string | null;
          created_at?: string;
          display_name?: string;
          id?: string;
          last_seen_update?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      recipe_ingredients: {
        Row: {
          id: string;
          name: string;
          note: string | null;
          original_text: string;
          position: number;
          quantity: number | null;
          recipe_id: string;
          section: string | null;
          unit: string | null;
        };
        ComputedFields: never;
        Insert: {
          id?: string;
          name: string;
          note?: string | null;
          original_text: string;
          position?: number;
          quantity?: number | null;
          recipe_id: string;
          section?: string | null;
          unit?: string | null;
        };
        Update: {
          id?: string;
          name?: string;
          note?: string | null;
          original_text?: string;
          position?: number;
          quantity?: number | null;
          recipe_id?: string;
          section?: string | null;
          unit?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "recipe_ingredients_recipe_id_fkey";
            columns: ["recipe_id"];
            isOneToOne: false;
            referencedRelation: "recipes";
            referencedColumns: ["id"];
          },
        ];
      };
      recipe_ratings: {
        Row: {
          recipe_id: string;
          stars: number;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          recipe_id: string;
          stars: number;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          recipe_id?: string;
          stars?: number;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "recipe_ratings_recipe_id_fkey";
            columns: ["recipe_id"];
            isOneToOne: false;
            referencedRelation: "recipes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "recipe_ratings_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      recipes: {
        Row: {
          cook_minutes: number | null;
          created_at: string;
          deleted_at: string | null;
          deleted_by: string | null;
          description: string | null;
          household_id: string;
          id: string;
          owner_id: string;
          photo_path: string | null;
          prep_minutes: number | null;
          servings: number | null;
          source_url: string | null;
          steps: string[];
          tags: string[];
          title: string;
          updated_at: string;
          visibility: Database["public"]["Enums"]["visibility"];
        };
        ComputedFields: never;
        Insert: {
          cook_minutes?: number | null;
          created_at?: string;
          deleted_at?: string | null;
          deleted_by?: string | null;
          description?: string | null;
          household_id: string;
          id?: string;
          owner_id: string;
          photo_path?: string | null;
          prep_minutes?: number | null;
          servings?: number | null;
          source_url?: string | null;
          steps?: string[];
          tags?: string[];
          title: string;
          updated_at?: string;
          visibility?: Database["public"]["Enums"]["visibility"];
        };
        Update: {
          cook_minutes?: number | null;
          created_at?: string;
          deleted_at?: string | null;
          deleted_by?: string | null;
          description?: string | null;
          household_id?: string;
          id?: string;
          owner_id?: string;
          photo_path?: string | null;
          prep_minutes?: number | null;
          servings?: number | null;
          source_url?: string | null;
          steps?: string[];
          tags?: string[];
          title?: string;
          updated_at?: string;
          visibility?: Database["public"]["Enums"]["visibility"];
        };
        Relationships: [
          {
            foreignKeyName: "recipes_deleted_by_fkey";
            columns: ["deleted_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "recipes_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "recipes_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      shopping_categories: {
        Row: {
          category: Database["public"]["Enums"]["shopping_category"];
          household_id: string;
          item_key: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          category: Database["public"]["Enums"]["shopping_category"];
          household_id: string;
          item_key: string;
          updated_at?: string;
        };
        Update: {
          category?: Database["public"]["Enums"]["shopping_category"];
          household_id?: string;
          item_key?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "shopping_categories_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
        ];
      };
      stores: {
        Row: {
          created_at: string;
          household_id: string;
          id: string;
          name: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          household_id: string;
          id?: string;
          name: string;
        };
        Update: {
          created_at?: string;
          household_id?: string;
          id?: string;
          name?: string;
        };
        Relationships: [
          {
            foreignKeyName: "stores_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      accept_pending_invite: { Args: Record<PropertyKey, never>; Returns: boolean };
      apply_list_import: {
        Args: { additions: Json; amount_updates: Json; remove_ids: string[]; target_list: string };
        Returns: undefined;
      };
      get_shopping_list: { Args: Record<PropertyKey, never>; Returns: string };
      save_recipe: { Args: { ingredients: Json; recipe: Json }; Returns: string };
    };
    Enums: {
      feedback_kind: "request" | "fix" | "feedback";
      feedback_status: "new" | "planned" | "done" | "declined";
      household_role: "admin" | "member";
      list_color: "yellow" | "orange" | "pink" | "purple" | "blue" | "green" | "teal" | "grey";
      list_kind: "checklist" | "inventory" | "shopping";
      shopping_category:
        | "produce"
        | "bakery"
        | "deli"
        | "meat"
        | "dairy"
        | "pantry"
        | "snacks"
        | "frozen"
        | "household"
        | "personal"
        | "other";
      visibility: "private" | "shared";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      feedback_kind: ["request", "fix", "feedback"],
      feedback_status: ["new", "planned", "done", "declined"],
      household_role: ["admin", "member"],
      list_color: ["yellow", "orange", "pink", "purple", "blue", "green", "teal", "grey"],
      list_kind: ["checklist", "inventory", "shopping"],
      shopping_category: [
        "produce",
        "bakery",
        "deli",
        "meat",
        "dairy",
        "pantry",
        "snacks",
        "frozen",
        "household",
        "personal",
        "other",
      ],
      visibility: ["private", "shared"],
    },
  },
} as const;
