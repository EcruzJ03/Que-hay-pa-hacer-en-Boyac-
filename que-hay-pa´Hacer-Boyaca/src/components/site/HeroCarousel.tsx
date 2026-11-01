import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Slide } from "@/lib/content.functions";

const DURATION = 7000;

export function HeroCarousel({ slides }: { slides: Slide[] }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const n = slides.length;

  useEffect(() => {
    if (n < 2 || paused) return;
    const t = window.setTimeout(() => setI((v) => (v + 1) % n), DURATION);
    return () => window.clearTimeout(t);
  }, [i, n, paused]);

  useEffect(() => {
    if (i >= n) setI(0);
  }, [n, i]);

  if (n === 0) return <HeroSkeleton />;
  const current = slides[Math.min(i, n - 1)];
  if (!current) return <HeroSkeleton />;

  return (
    <section
      className="relative h-[88svh] min-h-[520px] w-full overflow-hidden bg-ink"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-roledescription="carrusel"
    >
      {slides.map((s, idx) => (
        <div
          key={s.id}
          className={`absolute inset-0 transition-opacity duration-[1400ms] ease-out ${idx === i ? "opacity-100" : "opacity-0"}`}
          aria-hidden={idx !== i}
        >
          {s.media_type === "video" ? (
            <video className="h-full w-full object-cover" src={s.media_url} autoPlay muted loop playsInline preload="metadata" />
          ) : (
            <img
              key={idx === i ? `on-${s.id}-${i}` : s.id}
              src={s.media_url}
              alt={s.titulo}
              className={`h-full w-full object-cover ${idx === i ? "animate-kenburns" : ""}`}
              loading={idx === 0 ? "eager" : "lazy"}
              width={1920}
              height={1080}
            />
          )}
        </div>
      ))}
      <div className="absolute inset-0 bg-veil" />

      <div className="relative z-10 mx-auto flex h-full max-w-6xl flex-col justify-end px-5 pb-20 md:pb-24">
        <div key={current.id + i} className="max-w-3xl text-bone">
          <p className="animate-rise text-xs uppercase tracking-[0.3em] opacity-80" style={{ animationDelay: "0.1s" }}>
            Boyacá · Colombia
          </p>
          <h1 className="animate-rise mt-4 text-5xl leading-[0.95] md:text-7xl lg:text-8xl" style={{ animationDelay: "0.25s" }}>
            {current.titulo.split(" ").slice(0, -2).join(" ")}{" "}
            <span className="font-accent text-ochre">{current.titulo.split(" ").slice(-2).join(" ")}</span>
          </h1>
          {current.subtitulo && (
            <p className="animate-rise mt-5 max-w-xl text-base opacity-85 md:text-lg" style={{ animationDelay: "0.45s" }}>
              {current.subtitulo}
            </p>
          )}
          <a
            href="#destinos"
            className="animate-rise mt-8 inline-flex rounded-full bg-bone px-6 py-3 text-sm font-medium text-ink transition hover:bg-ochre"
            style={{ animationDelay: "0.6s" }}
          >
            Explorar destinos
          </a>
        </div>

        {n > 1 && (
          <div className="mt-10 flex items-center gap-4">
            <div className="flex flex-1 gap-2">
              {slides.map((s, idx) => (
                <button
                  key={s.id}
                  onClick={() => setI(idx)}
                  className="h-[3px] flex-1 overflow-hidden rounded-full bg-bone/25"
                  aria-label={`Ir a ${s.titulo}`}
                >
                  {idx === i && (
                    <span
                      key={`p-${i}`}
                      className={`block h-full bg-bone ${paused ? "" : "animate-progress"}`}
                      style={paused ? { transform: "scaleX(1)" } : undefined}
                    />
                  )}
                  {idx < i && <span className="block h-full bg-bone/70" />}
                </button>
              ))}
            </div>
            <div className="flex gap-2 text-bone">
              <button aria-label="Anterior" onClick={() => setI((v) => (v - 1 + n) % n)} className="rounded-full border border-bone/30 p-2 hover:bg-bone/10">
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button aria-label="Siguiente" onClick={() => setI((v) => (v + 1) % n)} className="rounded-full border border-bone/30 p-2 hover:bg-bone/10">
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export function HeroSkeleton() {
  return <div className="h-[88svh] min-h-[520px] w-full animate-pulse bg-muted" />;
}
