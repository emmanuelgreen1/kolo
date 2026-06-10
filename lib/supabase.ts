import "react-native-url-polyfill/auto";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = "https://mllpumvnkknuymvvpbdl.supabase.co";
const supabaseAnonKey =
  "sb_publishable_ksgdKjmBghA9ltn_daPmqQ_LfBhX_So";

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

export type Database = {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          full_name: string;
          phone_number: string | null;
          email: string;
          avatar_url: string | null;
          created_at: string;
        };
      };
      circles: {
        Row: {
          id: string;
          name: string;
          description: string | null;
          contribution_amount: number;
          frequency: string;
          max_members: number;
          created_by: string;
          invite_code: string;
          is_active: boolean;
          created_at: string;
        };
      };
      members: {
        Row: {
          id: string;
          circle_id: string;
          user_id: string;
          position: number;
          has_collected: boolean;
          joined_at: string;
        };
      };
      contributions: {
        Row: {
          id: string;
          circle_id: string;
          user_id: string;
          amount: number;
          period_label: string;
          status: string;
          paid_at: string | null;
          created_at: string;
        };
      };
    };
  };
};
