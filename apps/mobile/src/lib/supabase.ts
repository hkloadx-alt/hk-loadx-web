import "react-native-url-polyfill/auto";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";

const configuredSupabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim();

function isValidSupabaseUrl(value: string | undefined): value is string {
  if (!value) return false;
  try {
    const parsed = new URL(value);
    return (parsed.protocol === "https:" || parsed.protocol === "http:") &&
      Boolean(parsed.hostname) &&
      !/\\s/.test(value);
  } catch {
    return false;
  }
}

// Invalid or missing build configuration must never crash the native app at
// module initialization. In that case, keep the app launchable but disable
// authenticated Supabase actions until a correctly configured build is made.
export const isSupabaseConfigured = isValidSupabaseUrl(configuredSupabaseUrl) && Boolean(supabaseAnonKey);

const safeSupabaseUrl = isValidSupabaseUrl(configuredSupabaseUrl)
  ? configuredSupabaseUrl
  : "https://preview-not-configured.supabase.co";

export const supabase = createClient(
  safeSupabaseUrl,
  supabaseAnonKey || "preview-build-not-configured",
  {
    auth: {
      storage: AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  },
);
