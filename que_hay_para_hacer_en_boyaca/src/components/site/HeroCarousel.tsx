import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "@tanstack/react-router";
import type { Slide } from "@/lib/api/content.functions";
import { Button } from "@/components/ui/button";
//DURACION ESTIMADA
const DURATION = 7000;
const BOYACA_SIGN_DELAY = 5000;
//TARGETAS Y ANIMACIONES DE LAS IMAGENES
export function HeroCarousel({ slides }: { slides: Slide[] }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [showBoyacaSign, setShowBoyacaSign] = useState(false);
  const n = slides.length;
  //EFFECTOS ESPECIALES PARA DURACION
  useEffect(() => {
    if (n < 2 || paused) return;
    const t = window.setTimeout(() => setI((v) => (v + 1) % n), DURATION);
    return () => window.clearTimeout(t);
  }, [i, n, paused]);

  useEffect(() => {
    if (i >= n) setI(0);
  }, [n, i]);

  // Reinicia y programa la aparición del letrero "BOYACÁ" a los 5 segundos
  useEffect(() => {
    setShowBoyacaSign(false);
    if (n === 0) return;

    const timer = window.setTimeout(() => {
      setShowBoyacaSign(true);
    }, BOYACA_SIGN_DELAY);

    return () => window.clearTimeout(timer);
  }, [i, n]);

  if (n === 0) {
    return (
      <section className="relative flex h-[88svh] min-h-[520px] w-full items-end overflow-hidden bg-ink px-5 pb-20 text-bone md:pb-24">
        <div className="mx-auto w-full max-w-6xl">
          <p className="text-xs uppercase tracking-[0.3em] opacity-80">Boyacá · Colombia</p>
          <h1 className="mt-4 max-w-3xl text-5xl leading-[0.95] md:text-7xl">
            Descubra qué hay pa&apos; hacer en Boyacá.
          </h1>
          <p className="mt-5 max-w-xl text-base opacity-85 md:text-lg">tierras que enamoran.</p>
        </div>
      </section>
    );
  }

  const current = slides[Math.min(i, n - 1)];
  if (!current) return <HeroSkeleton />;

  const activeMediaUrl = current.media_url ?? "";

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
          className={`absolute inset-0 transition-opacity duration-[1400ms] ease-out ${
            idx === i ? "opacity-100" : "opacity-0"
          }`}
          aria-hidden={idx !== i}
        >
          {s.media_type === "video" ? (
            <video
              className="h-full w-full object-cover"
              src={s.media_url}
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
            />
          ) : s.id.startsWith("local-hero-") ? (
            <div className="absolute inset-0 flex items-center justify-center overflow-hidden bg-ink p-3 md:p-8">
              <img
                src={s.media_url}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 h-full w-full scale-110 object-cover blur-2xl opacity-50"
              />
              <img
                key={idx === i ? `on-${s.id}-${i}` : s.id}
                src={s.media_url}
                alt={s.titulo}
                className={`relative h-auto max-h-full w-auto max-w-full object-contain transition-all duration-1000 ${
                  idx === i && showBoyacaSign ? "brightness-50" : "brightness-95"
                }`}
                loading={idx === 0 ? "eager" : "lazy"}
                width={1920}
                height={1080}
              />
            </div>
          ) : (
            <img
              key={idx === i ? `on-${s.id}-${i}` : s.id}
              src={s.media_url}
              alt={s.titulo}
              className={`h-full w-full object-cover transition-all duration-1000 ${
                idx === i ? "animate-kenburns" : ""
              } ${idx === i && showBoyacaSign ? "brightness-50" : "brightness-95"}`}
              loading={idx === 0 ? "eager" : "lazy"}
              width={1920}
              height={1080}
            />
          )}
        </div>
      ))}

      <div
        className={`absolute inset-0 bg-veil transition-opacity duration-700 ${
          showBoyacaSign ? "opacity-40" : "opacity-100"
        }`}
      />

      {/* Letrero BOYACÁ con la misma imagen de fondo */}
      {activeMediaUrl && (
        <div
          aria-hidden={!showBoyacaSign}
          className={`pointer-events-none absolute inset-0 z-[5] flex items-center justify-center px-4 transition-all duration-1000 ${
            showBoyacaSign ? "scale-100 opacity-100" : "scale-95 opacity-0"
          }`}
        >
          <span
            style={{
              backgroundImage: `url("${activeMediaUrl}")`,
              backgroundSize: "cover",
              backgroundPosition: "center",
            }}
            className="select-none bg-clip-text text-center font-black uppercase tracking-[0.18em] text-transparent text-6xl sm:text-8xl md:text-9xl lg:text-[10.5rem] [-webkit-background-clip:text] drop-shadow-[0_8px_28px_rgba(0,0,0,0.55)]"
          >
            BOYACÁ
          </span>
        </div>
      )}

      <div className="relative z-10 mx-auto flex h-full max-w-6xl flex-col justify-end px-5 pb-20 md:pb-24">
        {/* El texto encima desaparece cuando aparece el letrero BOYACÁ */}
        <div
          key={current.id + i}
          className={`max-w-3xl text-bone transition-all duration-700 ${
            showBoyacaSign
              ? "pointer-events-none translate-y-3 opacity-0"
              : "translate-y-0 opacity-100"
          }`}
        >
          <p
            className="animate-rise text-xs uppercase tracking-[0.3em] opacity-80"
            style={{ animationDelay: "0.1s" }}
          >
            Boyacá · Colombia
          </p>
          <h1
            className="animate-rise mt-4 text-5xl leading-[0.95] md:text-7xl lg:text-8xl"
            style={{ animationDelay: "0.25s" }}
          >
            {current.titulo.split(" ").slice(0, -2).join(" ")}{" "}
            <span className="font-accent text-ochre">
              {current.titulo.split(" ").slice(-2).join(" ")}
            </span>
          </h1>
          {current.subtitulo && (
            <p
              className="animate-rise mt-5 max-w-xl text-base opacity-85 md:text-lg"
              style={{ animationDelay: "0.45s" }}
            >
              {current.subtitulo}
            </p>
          )}
          <Link
            to="/"
            hash="explorar"
            className="animate-rise mt-8 inline-flex rounded-full bg-bone px-6 py-3 text-sm font-medium text-ink transition hover:bg-ochre"
            style={{ animationDelay: "0.6s" }}
          >
            Explorar destinos
          </Link>
        </div>

        {n > 1 && (
          <div className="mt-10 flex justify-end">
            <div className="flex gap-2 text-bone">
              <Button
                variant="ghost"
                size="icon"
                aria-label="Anterior"
                title="Anterior"
                onClick={() => setI((v) => (v - 1 + n) % n)}
                className="rounded-full border border-bone/30 hover:bg-bone/10 hover:text-bone"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Siguiente"
                title="Siguiente"
                onClick={() => setI((v) => (v + 1) % n)}
                className="rounded-full border border-bone/30 hover:bg-bone/10 hover:text-bone"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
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
