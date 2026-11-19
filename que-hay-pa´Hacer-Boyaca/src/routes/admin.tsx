import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import {
  BarChart3,
  CalendarCheck,
  Image,
  LayoutDashboard,
  MapPin,
  Pencil,
  Search,
  Upload,
  Users,
  Inbox,
} from "lucide-react";
import { AnimatedLeaf } from "@/components/brand/Leaf";
import { Reveal } from "@/components/site/Reveal";
import { getPublicContent } from "@/lib/api/content.functions";
import { PqrsdInbox } from "@/components/site/Pqrsd";
import { ModuleSkeleton } from "@/components/site/ModuleSkeleton";
import { useAuth } from "@/lib/auth-context";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Panel de administración | ¿Qué hay pa' hacer en Boyacá?" },
      {
        name: "description",
        content: "Panel para administradores UPTC: destinos, carrusel, usuarios y reservas.",
      },
      { property: "og:title", content: "Panel de administración" },
      { property: "og:description", content: "Gestione destinos, carrusel y reservas." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(contentQuery),
  component: Admin,
});

const contentQuery = queryOptions({
  queryKey: ["public-content"],
  queryFn: () => getPublicContent(),
});

const NAV = [
  { k: "resumen", l: "Resumen", Icon: LayoutDashboard },
  { k: "destinos", l: "Destinos", Icon: MapPin },
  { k: "carrusel", l: "Carrusel", Icon: Image },
  { k: "usuarios", l: "Usuarios", Icon: Users },
  { k: "reservas", l: "Reservas", Icon: CalendarCheck },
  { k: "pqrsd", l: "PQRSD", Icon: Inbox },
] as const;

const STATS = [
  { l: "Destinos publicados", v: "0", d: "Fuente: Supabase" },
  { l: "Usuarios registrados", v: "—", d: "Fuente pendiente" },
  { l: "Rutas guardadas", v: "—", d: "Fuente pendiente" },
  { l: "Consultas al bot", v: "—", d: "Fuente pendiente" },
];

const BARS = [0, 0, 0, 0, 0, 0, 0];
const DIAS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

function Admin() {
  const { ready, isAdmin } = useAuth();
  const navigate = useNavigate();
  const { data } = useSuspenseQuery(contentQuery);
  const [tab, setTab] = useState<(typeof NAV)[number]["k"]>("resumen");
  const [q, setQ] = useState("");
  const rows = data.destinos.filter((l) => l.nombre.toLowerCase().includes(q.toLowerCase()));

  useEffect(() => {
    if (ready && !isAdmin) {
      void navigate({ to: "/auth", search: { mode: "login" }, replace: true });
    }
  }, [isAdmin, navigate, ready]);

  if (!ready || !isAdmin) return <ModuleSkeleton />;

  return (
    <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 lg:grid-cols-[230px_minmax(0,1fr)]">
      <aside className="rounded-3xl bg-ink p-4 text-bone lg:sticky lg:top-24 lg:h-fit">
        <Reveal className="flex items-center gap-2 px-2 pb-4">
          <AnimatedLeaf className="h-8 w-8" />
          <div>
            <p className="font-display text-lg leading-none">Panel</p>
            <p className="text-xs opacity-60">Administración UPTC</p>
          </div>
        </Reveal>
        <Reveal delay={0.1}>
          <nav className="flex gap-1 overflow-x-auto lg:flex-col">
            {NAV.map(({ k, l, Icon }) => (
              <button
                key={k}
                onClick={() => setTab(k)}
                className={`flex shrink-0 items-center gap-3 rounded-2xl px-3 py-2.5 text-sm transition ${tab === k ? "bg-bone text-ink" : "opacity-75 hover:bg-bone/10"}`}
              >
                <Icon className="h-4 w-4" /> {l}
              </button>
            ))}
          </nav>
        </Reveal>
      </aside>

      <div className="min-w-0 space-y-6">
        <Reveal key={tab}>
          <p className="text-xs uppercase tracking-[0.3em] text-terracota">Bienvenido</p>
          <h1 className="mt-1 text-4xl">{NAV.find((n) => n.k === tab)?.l}</h1>
        </Reveal>

        {tab === "resumen" && (
          <>
            <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
              {STATS.map((s, i) => (
                <Reveal key={s.l} delay={i * 0.06}>
                  <div className="rounded-3xl border bg-card p-5">
                    <p className="text-xs text-muted-foreground">{s.l}</p>
                    <p className="mt-2 font-display text-4xl">
                      {s.l === "Destinos publicados"
                        ? data.destinos.length
                        : s.l === "Consultas al bot"
                          ? "—"
                          : s.v}
                    </p>
                    <p className="mt-1 text-xs text-primary">{s.d}</p>
                  </div>
                </Reveal>
              ))}
            </div>
            <Reveal delay={0.1}>
              <div className="rounded-3xl border bg-card p-6">
                <p className="flex items-center gap-2 text-sm">
                  <BarChart3 className="h-4 w-4 text-primary" /> Visitas de la semana
                </p>
                <div className="mt-6 flex h-48 items-end gap-3">
                  {BARS.map((b, i) => (
                    <div key={i} className="flex flex-1 flex-col items-center gap-2">
                      <div
                        className="animate-rise w-full rounded-t-xl bg-primary"
                        style={{ height: `${b}%`, animationDelay: `${i * 0.07}s` }}
                      />
                      <span className="text-xs text-muted-foreground">{DIAS[i]}</span>
                    </div>
                  ))}
                </div>
              </div>
            </Reveal>
          </>
        )}

        {tab === "pqrsd" && (
          <Reveal>
            <PqrsdInbox />
          </Reveal>
        )}

        {tab === "destinos" && (
          <Reveal>
            <div className="rounded-3xl border bg-card">
              <div className="flex items-center gap-2 border-b p-4">
                <Search className="h-4 w-4 text-muted-foreground" />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Buscar destino…"
                  className="flex-1 bg-transparent text-sm outline-none"
                />
              </div>
              <ul className="divide-y">
                {rows.map((l) => (
                  <li key={l.id} className="flex items-center gap-4 p-4">
                    {l.imagen_url ? (
                      <img
                        src={l.imagen_url}
                        alt={l.nombre}
                        className="h-12 w-14 shrink-0 rounded-xl object-cover"
                      />
                    ) : (
                      <div
                        className="h-12 w-14 shrink-0 animate-pulse rounded-xl bg-muted"
                        aria-label="Sin imagen publicada"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-lg">{l.nombre}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {l.provincia} · {l.tipo}
                      </p>
                    </div>
                    <span className="hidden rounded-full bg-secondary px-3 py-1 text-xs sm:inline">
                      Publicado
                    </span>
                    <button aria-label="Editar" className="rounded-full p-2 hover:bg-secondary">
                      <Pencil className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        )}

        {tab === "carrusel" && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.slides.map((s, i) => (
              <Reveal key={s.id} delay={i * 0.06}>
                {s.media_type === "video" ? (
                  <video
                    src={s.media_url}
                    controls
                    className="aspect-video w-full rounded-2xl object-cover"
                  />
                ) : (
                  <img
                    src={s.media_url}
                    alt={s.titulo}
                    className="aspect-video w-full rounded-2xl object-cover"
                  />
                )}
              </Reveal>
            ))}
            <Reveal delay={0.3}>
              <button className="flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed text-sm text-muted-foreground hover:bg-secondary">
                <Upload className="h-5 w-5" /> Subir imagen o video
              </button>
            </Reveal>
          </div>
        )}

        {(tab === "usuarios" || tab === "reservas") && (
          <Reveal>
            <div className="overflow-x-auto rounded-3xl border bg-card">
              <table className="w-full text-left text-sm">
                <thead className="border-b text-xs uppercase tracking-wider text-muted-foreground">
                  <tr>
                    {(tab === "usuarios"
                      ? ["Nombre", "Correo", "Rutas", "Rol"]
                      : ["Usuario", "Destino", "Fecha", "Estado"]
                    ).map((h) => (
                      <th key={h} className="p-4 font-normal">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y">
                  <tr>
                    <td colSpan={4} className="p-8 text-center text-muted-foreground">
                      Este módulo no muestra datos de demostración. La lectura protegida de{" "}
                      {tab === "usuarios" ? "perfiles" : "reservas"} se conectará directamente a
                      Supabase.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Reveal>
        )}
      </div>
    </div>
  );
}
