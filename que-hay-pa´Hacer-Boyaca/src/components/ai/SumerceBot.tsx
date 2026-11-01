import { useState, type FormEvent } from "react";
import { Bot, Send, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { askSumerce } from "@/lib/ai.functions";

type Message = { role: "user" | "assistant"; content: string };

export function SumerceBot() {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [thinking, setThinking] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = message.trim();
    if (!value || thinking) return;
    const history = messages.slice(-8);
    setMessages((current) => [...current, { role: "user", content: value }]);
    setMessage("");
    setThinking(true);
    try {
      const result = await askSumerce({ data: { message: value, history } });
      setMessages((current) => [...current, { role: "assistant", content: result.reply }]);
    } finally {
      setThinking(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className="bot-launcher"
        aria-label={open ? "Cerrar Sumercé Bot" : "Abrir Sumercé Bot"}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="bot-ring" />
        {open ? (
          <X className="h-6 w-6" />
        ) : (
          <img src="/images/hoja_vector.svg" alt="" className="h-8 w-8" />
        )}
      </button>
      {open && (
        <section className="bot-panel" aria-label="Sumercé Bot">
          <header className="flex items-center justify-between border-b px-4 py-3">
            <div>
              <p className="font-display text-xl">Sumercé Bot</p>
              <p className="text-xs text-muted-foreground">Guía IA de Boyacá</p>
            </div>
            <Bot className="h-5 w-5 text-primary" />
          </header>
          <div className="max-h-80 space-y-3 overflow-y-auto p-4" aria-live="polite">
            {messages.length === 0 && (
              <p className="rounded-xl bg-secondary p-3 text-sm">
                Pregúnteme por destinos, rutas, cultura o eventos confirmados, sumercé.
              </p>
            )}
            {messages.map((item, index) => (
              <p
                key={`${item.role}-${index}`}
                className={`rounded-xl p-3 text-sm ${item.role === "user" ? "ml-8 bg-primary text-primary-foreground" : "mr-4 bg-secondary"}`}
              >
                {item.content}
              </p>
            ))}
            {thinking && (
              <div className="flex items-center gap-3 rounded-xl bg-secondary p-3 text-sm">
                <img
                  src="/images/cerebro_svg.svg"
                  alt="Sumercé Bot está pensando"
                  className="h-10 w-10 animate-think"
                />
                <span className="dot-bounce">•••</span>
              </div>
            )}
          </div>
          <form onSubmit={submit} className="flex gap-2 border-t p-3">
            <Input
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="¿Qué quiere vivir?"
              aria-label="Pregunta para Sumercé Bot"
              maxLength={500}
            />
            <Button
              type="submit"
              size="icon"
              aria-label="Enviar pregunta"
              disabled={thinking || message.trim().length < 3}
            >
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </section>
      )}
    </>
  );
}
