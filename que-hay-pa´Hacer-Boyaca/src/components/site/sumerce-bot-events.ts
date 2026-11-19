export const OPEN_BOT_EVENT = "sumerce:open";

export function openSumerce(prompt?: string) {
  window.dispatchEvent(new CustomEvent<string | undefined>(OPEN_BOT_EVENT, { detail: prompt }));
}
