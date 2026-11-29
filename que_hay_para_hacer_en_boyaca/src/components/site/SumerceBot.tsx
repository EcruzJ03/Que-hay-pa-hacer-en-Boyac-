import { useEffect, useRef, useState, type FormEvent } from "react";
import { Send, X } from "lucide-react";
import cerebro from "@/assets/cerebro-transparent.png";
import { askSumerce } from "@/lib/api/ai.functions";
import { AnimatedLeaf } from "@/components/brand/Leaf";
import { Button } from "@/components/ui/button";

/*BOOT DE IA PARA PLANEAR RUTAS RAPIDAMENTE CON UN PROMPT MANEJA MULTIPLES MODELOS DE IA MEDIANTE GEMINI
 */
type Msg = { role: "user" | "assistant"; content: string };

export const OPEN_BOT_EVENT = "sumerce:open";
export function openSumerce(prompt?: string) {
  window.dispatchEvent(new CustomEvent<string | undefined>(OPEN_BOT_EVENT, { detail: prompt }));
}
// FUNSION Y ANIMACION DE PENSAR
export function Thinking() {
  return (
    <div className="flex items-center gap-3 text-sm text-muted-foreground" role="status">
      <img src={cerebro} alt="" className="h-10 w-16 animate-think object-contain" />
      <span className="animate-pulse">Pensando, sumercé…</span>
    </div>
  );
}
//LO QUE VE EL USUARIO AL ABRIRLO
export function SumerceBot() {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([
    {
      role: "assistant",
      content:
        "¡Quiubo, sumercé! ¿Qué quiere vivir en Boyacá? Pregúnteme por destinos, comida o rutas.",
    },
  ]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const msgsRef = useRef(msgs);
  msgsRef.current = msgs;
  //CONTROL DE PROMPTS POR CADENA DE TEXTO:String.
  const send = async (raw: string) => {
    const message = raw.trim();
    if (message.length < 3 || message.length > 500 || busy) return;
    const history = msgsRef.current.slice(-8);
    setMsgs((m) => [...m, { role: "user", content: message }]);
    setText("");
    setBusy(true);
    try {
      const { reply } = await askSumerce({ data: { message, history } });
      setMsgs((m) => [...m, { role: "assistant", content: reply }]);
    } catch {
      setMsgs((m) => [
        ...m,
        { role: "assistant", content: "No pude responder ahora, sumercé. Intente de nuevo." },
      ]);
    } finally {
      setBusy(false);
    }
  };
  const sendRef = useRef(send);
  sendRef.current = send;
  //effectos
  useEffect(() => {
    const h = (e: Event) => {
      setOpen(true);
      const prompt = (e as CustomEvent<string | undefined>).detail;
      if (prompt) void sendRef.current(prompt);
    };
    window.addEventListener(OPEN_BOT_EVENT, h);
    return () => window.removeEventListener(OPEN_BOT_EVENT, h);
  }, []);

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs, busy]);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void send(text);
  };

  return (
    <>
      {open && (
        <div className="fixed inset-x-3 bottom-24 z-50 flex max-h-[70svh] flex-col overflow-hidden rounded-3xl border bg-card shadow-float animate-rise sm:inset-x-auto sm:right-6 sm:w-[380px]">
          <div className="flex items-center justify-between border-b px-4 py-3">
            <div className="flex items-center gap-2">
              <AnimatedLeaf className="h-6 w-6 text-primary" />
              <div>
                <p className="font-display text-lg leading-none">Sumercé Bot</p>
                <p className="text-xs text-muted-foreground">Guía de los 50 destinos</p>
              </div>
            </div>
            <button
              onClick={() => setOpen(false)}
              aria-label="Cerrar asistente"
              className="rounded-full p-1.5 hover:bg-muted"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4" aria-live="polite">
            {msgs.map((m, i) => (
              <div key={i} className={m.role === "user" ? "flex justify-end" : ""}>
                <p
                  className={`animate-rise whitespace-pre-wrap text-sm leading-relaxed ${
                    m.role === "user"
                      ? "max-w-[85%] rounded-2xl rounded-br-sm bg-primary px-3 py-2 text-primary-foreground"
                      : ""
                  }`}
                >
                  {m.content}
                </p>
              </div>
            ))}
            {busy && <Thinking />}
            <div ref={end} />
          </div>
          <form onSubmit={onSubmit} className="flex items-center gap-2 border-t p-3">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={500}
              placeholder="Pregunte algo sobre Boyacá…"
              className="flex-1 rounded-full border bg-background px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
              aria-label="Mensaje"
            />
            <button
              type="submit"
              disabled={busy || text.trim().length < 3}
              className="rounded-full bg-primary p-2.5 text-primary-foreground disabled:opacity-40"
              aria-label="Enviar"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
      <Button
        variant="ghost"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Cerrar Sumercé Bot" : "Abrir Sumercé Bot"}
        title={open ? "Cerrar Sumercé Bot" : "Abrir Sumercé Bot"}
        className="fixed bottom-5 right-5 z-50 flex h-16 w-16 items-center justify-center rounded-full border bg-bone p-0 text-primary shadow-float transition hover:scale-105 hover:bg-bone [&_svg]:size-10"
      >
        <span className="absolute inset-0 rounded-full border-2 border-primary/40 animate-ring" />
        <AnimatedLeaf className="h-10 w-10" />
      </Button>
    </>
  );
}
