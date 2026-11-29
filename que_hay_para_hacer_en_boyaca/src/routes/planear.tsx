import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  Ambulance,
  Bookmark,
  Bus,
  Car,
  Hotel,
  Hospital,
  Camera,
  CalendarDays,
  Landmark,
  MapPin,
  PartyPopper,
  Send,
  Star,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { AnimatedLeaf } from "@/components/brand/Leaf";
import { Thinking } from "@/components/site/SumerceBot";
import { LeafletMap } from "@/components/site/LeafletMap";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { POI_LABEL, poisDe, type Lugar } from "@/lib/mock/boyaca";
import {
  escribirRutas,
  leerRutas,
  PENDING_KEY,
  planARuta,
  type Plan,
  type Transporte,
} from "@/lib/planner";
import { getPublicContent, type PublicContent } from "@/lib/api/content.functions";
import { saveRuta } from "@/lib/api/content.functions";
import { planWithSumerce } from "@/lib/api/planner.functions";
import { useAuth } from "@/lib/auth-context";
import { useTheme } from "@/lib/theme";
import { useNavigate } from "@tanstack/react-router";
import { Reveal } from "@/components/site/Reveal";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/planear")({
  head: () => ({
    meta: [
      { title: "Planear con IA · Sumercé Bot | ¿Qué hay pa' hacer en Boyacá?" },
      {
        name: "description",
        content: "Arme su itinerario por días en Boyacá con Sumercé Bot y véalo en el mapa.",
      },
      { property: "og:title", content: "Planear con IA · Sumercé Bot" },
      {
        property: "og:description",
        content: "Itinerarios por días por los destinos de Boyacá, con mapa interactivo.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(contentQuery),
  pendingComponent: PlannerSkeleton,
  component: Planner,
});

const contentQuery = queryOptions({
  queryKey: ["public-content"],
  queryFn: async (): Promise<PublicContent> => {
    try {
      return await getPublicContent();
    } catch (error) {
      console.error("No se pudo cargar el contenido público para Planear con IA", error);
      return {
        slides: [],
        destinos: [],
        warning: "El contenido editorial se cargará cuando vuelva a estar disponible.",
      };
    }
  },
});

function PlannerSkeleton() {
  return (
    <div
      className="mx-auto grid max-w-[1500px] gap-4 p-3 lg:h-[calc(100svh-4rem)] lg:grid-cols-2 lg:p-4"
      aria-label="Cargando Sumercé Bot"
    >
      <div className="space-y-5 rounded-3xl border bg-card p-5">
        <Skeleton className="h-10 w-56" />
        <Skeleton className="h-16 w-4/5" />
        <Skeleton className="h-16 w-3/5" />
        <Skeleton className="mt-12 h-12 w-full" />
      </div>
      <div className="min-h-[360px] rounded-3xl border bg-card p-4">
        <Skeleton className="h-full min-h-[340px] w-full rounded-2xl" />
      </div>
    </div>
  );
}

function AgentResultsSkeleton() {
  return (
    <div className="space-y-3" role="status" aria-label="Gemini está organizando la ruta">
      {[0, 1, 2].map((item) => (
        <div key={item} className="flex gap-3 rounded-2xl border p-3">
          <Skeleton className="h-20 w-20 shrink-0 rounded-xl" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3 w-1/4" />
            <Skeleton className="h-5 w-3/5" />
            <Skeleton className="h-3 w-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

type Msg = { role: "user" | "assistant"; content: string };
const CHIPS = [
  "Planea una ruta de 5 días en Boyacá",
  "Pueblos coloniales en 2 días",
  "Ruta por el Lago de Tota",
  "Fin de semana de termales",
];
const SLASH = ["/ruta 3 días", "/comida típica", "/emergencias", "/eventos"];

function Planner() {
  const { data } = useSuspenseQuery(contentQuery);
  const [msgs, setMsgs] = useState<Msg[]>([
    {
      role: "assistant",
      content:
        "¡Quiubo, sumercé! Soy su agente de viajes. Dígame cuántos días tiene y qué le gusta, y le armo la ruta con mapa.",
    },
  ]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [pendingRequest, setPendingRequest] = useState<string | null>(null);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [day, setDay] = useState<number | "all">("all");
  const [sel, setSel] = useState<string | null>(null);
  const [detail, setDetail] = useState<Lugar | null>(null);
  const [transporte, setTransporte] = useState<Transporte>("bus");
  const [porDia, setPorDia] = useState(2);
  const { user } = useAuth();
  const { dark } = useTheme();
  const navigate = useNavigate();
  const input = useRef<HTMLInputElement>(null);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => input.current?.focus(), [busy]);
  useEffect(() => end.current?.scrollIntoView({ behavior: "smooth" }), [msgs, busy, plan]);

  const send = (raw: string) => {
    const m = raw.trim();
    if (m.length < 2 || busy) return;
    const request = pendingRequest ? `${pendingRequest}\nEl usuario confirma ahora: ${m}` : m;
    setMsgs((x) => [...x, { role: "user", content: m }]);
    setText("");
    setBusy(true);
    void planWithSumerce({ data: { message: request, transporte, porDia } })
      .then((p) => {
        if (!("days" in p)) {
          setPendingRequest(request);
          setMsgs((x) => [...x, { role: "assistant", content: p.question }]);
          setBusy(false);
          return;
        }
        setPendingRequest(null);
        setPlan(p);
        setDay("all");
        setSel(null);
        setMsgs((x) => [
          ...x,
          {
            role: "assistant",
            content: `¡Listo! Le armé una **${p.title.toLowerCase()}** con ${p.porDia} ${p.porDia === 1 ? "destino" : "destinos"} por día. Toque cada tarjeta para verla en el mapa, o "Ver detalles" para comida, precios, salud y eventos.`,
          },
        ]);
        setBusy(false);
      })
      .catch(() => {
        setMsgs((x) => [
          ...x,
          {
            role: "assistant",
            content:
              "Gemini no pudo organizar una ruta válida con los destinos publicados. Intente precisar el origen, destino o número de días.",
          },
        ]);
        setBusy(false);
      });
  };

  const flat = useMemo(
    () => plan?.days.flatMap((d, di) => d.map((l) => ({ l, di }))) ?? [],
    [plan],
  );
  const numOf = (id: string) => flat.findIndex((x) => x.l.id === id) + 1;
  const visible = day === "all" ? flat : flat.filter((x) => x.di === day);
  const destPoints = flat.map(({ l }) => ({
    id: l.id,
    lat: l.lat,
    lng: l.lng,
    title: l.nombre,
    label: String(numOf(l.id)),
  }));
  const poiPoints = flat
    .flatMap(({ l }) => poisDe(l))
    .map((p) => ({
      id: p.id,
      lat: p.lat,
      lng: p.lng,
      title: `${POI_LABEL[p.kind]} · ${p.nombre}`,
      kind: p.kind,
    }));
  const points = [...destPoints, ...poiPoints];
  const guardar = () => {
    if (!plan) return;
    const ruta = planARuta(plan);
    if (!user) {
      localStorage.setItem(PENDING_KEY, JSON.stringify(ruta));
      toast("Regístrese para guardar su ruta", {
        description: "La guardaremos apenas cree su cuenta.",
        action: {
          label: "Crear cuenta",
          onClick: () => void navigate({ to: "/auth", search: { mode: "signup" } }),
        },
      });
      return;
    }
    escribirRutas(user.id, [ruta, ...leerRutas(user.id)]);
    void saveRuta({
      data: {
        id: ruta.id,
        nombre: ruta.nombre,
        transporte: ruta.transporte,
        porDia: ruta.porDia,
        dias: ruta.dias,
        progreso: ruta.progreso ?? 0,
        terminada: ruta.terminada ?? false,
      },
    }).catch(() =>
      toast.error("La ruta quedó localmente guardada; no se pudo sincronizar con Supabase."),
    );
    toast.success("Ruta guardada en Mi viaje", {
      action: { label: "Ver", onClick: () => void navigate({ to: "/mi-viaje" }) },
    });
  };
  const fallbackPoints = data.destinos.map((l) => ({
    id: l.id,
    lat: Number(l.latitud),
    lng: Number(l.longitud),
    title: l.nombre,
    label: "•",
  }));
  const focusIds = useMemo(() => visible.map((x) => x.l.id), [day, plan]); // eslint-disable-line react-hooks/exhaustive-deps

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    send(text);
  };

  return (
    <div className="min-h-[calc(100svh-4rem)]">
      <div className="mx-auto grid max-w-[1500px] gap-4 p-3 lg:h-[calc(100svh-4rem)] lg:grid-cols-2 lg:p-4">
        {/* Chat */}
        <section className="flex min-h-[70svh] flex-col overflow-hidden rounded-3xl border bg-card backdrop-blur lg:min-h-0">
          <header className="flex items-center gap-3 border-b px-5 py-4">
            <span className="text-primary">
              <AnimatedLeaf className="h-8 w-8" />
            </span>
            <div className="min-w-0">
              <h1 className="animate-rise truncate text-2xl">Sumercé Bot</h1>
              <p
                className="animate-rise text-xs text-muted-foreground"
                style={{ animationDelay: "0.1s" }}
              >
                Agente de viajes · hasta 30 días por Boyacá
              </p>
            </div>
          </header>

          <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5" aria-live="polite">
            {msgs.map((m, i) => (
              <div key={i} className={m.role === "user" ? "flex justify-end" : ""}>
                <p
                  className={`animate-rise whitespace-pre-wrap text-sm leading-relaxed ${m.role === "user" ? "max-w-[85%] rounded-2xl rounded-br-sm bg-primary px-4 py-2.5 text-primary-foreground" : "max-w-[92%]"}`}
                  dangerouslySetInnerHTML={{
                    __html: m.content
                      .replace(/[<>&]/g, "")
                      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>"),
                  }}
                />
              </div>
            ))}
            {busy && (
              <>
                <Thinking />
                <AgentResultsSkeleton />
              </>
            )}

            {plan && !busy && (
              <div className="animate-rise space-y-4">
                <div className="flex gap-2 overflow-x-auto pb-1">
                  <DayTab
                    active={day === "all"}
                    onClick={() => {
                      setDay("all");
                      setSel(null);
                    }}
                    label="Todos los días"
                  />
                  {plan.days.map((_, i) => (
                    <DayTab
                      key={i}
                      active={day === i}
                      onClick={() => {
                        setDay(i);
                        setSel(null);
                      }}
                      label={`Día ${i + 1}`}
                    />
                  ))}
                </div>
                <div className="space-y-3">
                  {visible.map(({ l, di }, i) => (
                    <article
                      key={l.id}
                      onClick={() => {
                        setSel(l.id);
                        setDetail(l);
                      }}
                      className={`animate-rise flex cursor-pointer gap-4 rounded-2xl border bg-secondary/60 p-3 transition hover:border-primary/60 ${sel === l.id ? "ring-2 ring-primary" : ""}`}
                      style={{ animationDelay: `${i * 0.07}s` }}
                    >
                      {l.img ? (
                        <img
                          src={l.img}
                          alt={l.nombre}
                          loading="lazy"
                          className="h-24 w-24 shrink-0 rounded-xl object-cover sm:h-28 sm:w-32"
                        />
                      ) : (
                        <Skeleton className="h-24 w-24 shrink-0 rounded-xl sm:h-28 sm:w-32" />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-xs text-muted-foreground">Día {di + 1}</p>
                        <h3 className="truncate text-lg leading-tight">
                          {numOf(l.id)}. {l.nombre}
                        </h3>
                        <p className="truncate text-xs text-primary">{l.subtitulo}</p>
                        <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                          {l.descripcion}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <span className="flex items-center gap-1 text-xs">
                            <Star className="h-3.5 w-3.5 fill-current text-ochre" />
                            {l.rating}
                          </span>
                          {l.tags.map((t) => (
                            <span
                              key={t}
                              className="rounded-full border px-2 py-0.5 text-[11px] text-muted-foreground"
                            >
                              {t}
                            </span>
                          ))}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDetail(l);
                            }}
                            className="ml-auto rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground hover:opacity-90"
                          >
                            Ver detalles
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={guardar}
                  className="flex items-center gap-2 rounded-full border px-4 py-2 text-sm hover:bg-secondary"
                >
                  <Bookmark className="h-4 w-4" /> Guardar esta ruta
                </button>
              </div>
            )}
            <div ref={end} />
          </div>

          <Reveal delay={0.15} className="border-t p-3">
            <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
              <span className="text-muted-foreground">¿Cómo viaja?</span>
              {(
                [
                  ["bus", Bus, "Bus"],
                  ["carro", Car, "Carro particular"],
                ] as const
              ).map(([v, I, lbl]) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={transporte === v}
                  onClick={() => setTransporte(v)}
                  className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 transition ${transporte === v ? "border-primary bg-primary text-primary-foreground" : "hover:bg-secondary"}`}
                >
                  <I className="h-3.5 w-3.5" />
                  {lbl}
                </button>
              ))}
              {transporte === "bus" ? (
                <span className="text-muted-foreground">1 destino por día</span>
              ) : (
                <label className="flex items-center gap-1.5 text-muted-foreground">
                  Destinos por día
                  <select
                    value={porDia}
                    onChange={(e) => setPorDia(Number(e.target.value))}
                    className="rounded-full border bg-background px-2 py-1 text-foreground"
                  >
                    {[1, 2, 3].map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>
            <div className="mb-2 flex gap-2 overflow-x-auto pb-1">
              {(text.startsWith("/") ? SLASH : CHIPS).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => send(c)}
                  className="shrink-0 rounded-full border bg-secondary px-3 py-1.5 text-xs hover:border-primary"
                >
                  {c}
                </button>
              ))}
            </div>
            <form onSubmit={onSubmit} className="flex items-center gap-2">
              <input
                ref={input}
                value={text}
                onChange={(e) => setText(e.target.value)}
                maxLength={500}
                placeholder="Escriba algo o pulse '/' para opciones…"
                className="flex-1 rounded-full border bg-background px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-ring"
                aria-label="Mensaje para Sumercé Bot"
              />
              <button
                type="submit"
                disabled={busy || text.trim().length < 2}
                className="shrink-0 rounded-full bg-primary p-3 text-primary-foreground disabled:opacity-40"
                aria-label="Enviar"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </Reveal>
        </section>

        {/* Mapa */}
        <section className="relative h-[60svh] lg:h-auto">
          {plan && (
            <div className="absolute left-3 top-3 z-[500] flex gap-3 rounded-full border bg-card/90 px-3 py-1.5 text-[11px] shadow-soft backdrop-blur">
              <span className="flex items-center gap-1">
                <Hotel className="h-3.5 w-3.5 text-terracota" />
                Hoteles
              </span>
              <span className="flex items-center gap-1">
                <Camera className="h-3.5 w-3.5 text-ochre" />
                Turismo
              </span>
              <span className="flex items-center gap-1">
                <Hospital className="h-3.5 w-3.5 text-destructive" />
                Salud
              </span>
            </div>
          )}
          <LeafletMap
            dark={dark}
            points={plan ? points : fallbackPoints}
            selectedId={sel}
            onSelect={setSel}
            focusIds={plan ? focusIds : undefined}
          />
        </section>
      </div>

      <Dialog open={!!detail} onOpenChange={(o) => !o && setDetail(null)}>
        <DialogContent className="max-h-[90svh] overflow-y-auto border sm:max-w-xl">
          {detail && (
            <>
              <img
                src={detail.img}
                alt={detail.nombre}
                className="-mx-6 -mt-6 h-48 w-[calc(100%+3rem)] max-w-none rounded-t-lg object-cover"
              />
              <DialogTitle className="animate-rise font-display text-3xl font-medium">
                {detail.nombre}
              </DialogTitle>
              <DialogDescription className="animate-rise">{detail.descripcion}</DialogDescription>
              <div className="grid gap-3">
                <Info Icon={UtensilsCrossed} title="Comidas típicas" items={detail.comidas} />
                <Info Icon={Wallet} title="Precios oficiales / promedio" items={detail.precios} />
                <Info
                  Icon={Ambulance}
                  title="Salud y emergencias"
                  items={[detail.salud, "Línea de emergencias: 123"]}
                />
                <Info Icon={PartyPopper} title="Eventos del año" items={detail.eventos} />
                <Info Icon={MapPin} title="Sitios cercanos" items={detail.cercanos} />
                <Info
                  Icon={Hotel}
                  title="En el mapa"
                  items={poisDe(detail).map((p) => `${POI_LABEL[p.kind]}: ${p.nombre}`)}
                />
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function DayTab({
  active,
  onClick,
  label,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-1.5 text-sm transition ${active ? "border-primary bg-primary text-primary-foreground" : "hover:bg-secondary"}`}
    >
      {label === "Todos los días" ? (
        <Landmark className="h-3.5 w-3.5" />
      ) : (
        <CalendarDays className="h-3.5 w-3.5" />
      )}
      {label}
    </button>
  );
}

function Info({ Icon, title, items }: { Icon: typeof MapPin; title: string; items: string[] }) {
  return (
    <div className="animate-rise rounded-2xl border bg-secondary/60 p-4">
      <p className="flex items-center gap-2 text-sm font-medium text-primary">
        <Icon className="h-4 w-4" />
        {title}
      </p>
      <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
        {items.map((i) => (
          <li key={i}>{i}</li>
        ))}
      </ul>
    </div>
  );
}
