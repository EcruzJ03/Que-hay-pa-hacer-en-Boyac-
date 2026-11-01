import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

/** Server-only publishable client. Env vars are read at call time, inside handlers. */
export function createPublicClient(): SupabaseClient<Database> {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Configuración del servidor incompleta");
  return createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`)
          h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

export function clientIp(getHeader: (name: string) => string | undefined): string {
  const raw =
    getHeader("cf-connecting-ip") ??
    getHeader("x-real-ip") ??
    getHeader("x-forwarded-for") ??
    "unknown";
  return raw.split(",")[0]?.trim().slice(0, 64) || "unknown";
}
