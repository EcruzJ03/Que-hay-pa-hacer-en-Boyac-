import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { freshLimit, type LimitState } from "@/lib/security";

type Row = {
  key: string;
  fail_count: number;
  phase: number;
  locked_until: string | null;
  window_start: string;
};

export async function readLimit(key: string): Promise<{ state: LimitState; windowStart: number }> {
  const { data } = await supabaseAdmin
    .from("rate_limits")
    .select("key, fail_count, phase, locked_until, window_start")
    .eq("key", key)
    .maybeSingle<Row>();
  if (!data) return { state: freshLimit(), windowStart: Date.now() };
  return {
    state: {
      failCount: data.fail_count,
      phase: data.phase === 1 ? 1 : 0,
      lockedUntil: data.locked_until ? Date.parse(data.locked_until) : null,
    },
    windowStart: Date.parse(data.window_start),
  };
}

export async function writeLimit(
  key: string,
  state: LimitState,
  windowStart: number,
): Promise<void> {
  await supabaseAdmin.from("rate_limits").upsert({
    key,
    fail_count: state.failCount,
    phase: state.phase,
    locked_until: state.lockedUntil ? new Date(state.lockedUntil).toISOString() : null,
    window_start: new Date(windowStart).toISOString(),
    updated_at: new Date().toISOString(),
  });
}

export async function clearLimit(key: string): Promise<void> {
  await supabaseAdmin.from("rate_limits").delete().eq("key", key);
}

/** Fixed-window counter. Returns true when the call is allowed. */
export async function hitWindow(key: string, max: number, windowMs: number): Promise<boolean> {
  const now = Date.now();
  const { state, windowStart } = await readLimit(key);
  if (now - windowStart > windowMs) {
    await writeLimit(key, { failCount: 1, phase: 0, lockedUntil: null }, now);
    return true;
  }
  if (state.failCount >= max) return false;
  await writeLimit(key, { ...state, failCount: state.failCount + 1 }, windowStart);
  return true;
}
