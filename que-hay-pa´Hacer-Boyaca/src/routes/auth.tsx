import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Eye, EyeOff, Lock, Mail, User } from "lucide-react";
import { toast } from "sonner";
import { AnimatedLeaf } from "@/components/brand/Leaf";
import { signUpLimited } from "@/lib/api/auth.functions";
import { useAuth } from "@/lib/auth-context";

type Search = { mode?: "login" | "signup" };

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    mode: s["mode"] === "signup" ? "signup" : "login",
  }),
  head: () => ({
    meta: [
      { title: "Ingresar o crear cuenta | ¿Qué hay pa' hacer en Boyacá?" },
      {
        name: "description",
        content: "Ingrese para guardar sus rutas por Boyacá o cree su cuenta con su correo.",
      },
      { property: "og:title", content: "Ingresar · ¿Qué hay pa' hacer en Boyacá?" },
      { property: "og:description", content: "Guarde sus rutas y planes de viaje por Boyacá." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { mode = "login" } = Route.useSearch();
  const navigate = useNavigate();
  const signup = mode === "signup";
  const [show, setShow] = useState(false);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const { signIn } = useAuth();

  const submit = async (e: FormEvent) => {
    e.preventDefault();

    try {
      if (signup) {
        const result = await signUpLimited({
          data: {
            email,
            password,
            fullName: name,
            redirectTo: window.location.origin,
          },
        });

        if (!result.ok) {
          toast.error(result.message);
          return;
        }

        toast.success(result.message);

        await navigate({
          to: "/auth",
          search: { mode: "login" },
        });

        return;
      }

      const result = await signIn(email, password);

      if (!result.ok) {
        toast.error(result.message);
        return;
      }

      if (typeof result.isAdmin !== "boolean") {
        toast.error("No pudimos determinar los permisos de tu cuenta.");
        return;
      }

      toast.success("¡Bienvenido, sumercé!");

      await navigate({
        to: result.isAdmin ? "/admin" : "/mi-viaje",
      });
    } catch (error) {
      console.error("[AUTH PAGE] Error al procesar autenticación:", error);
      toast.error("No fue posible completar el inicio de sesión.");
    }
  };

  return (
    <div className="grid min-h-[calc(100svh-4rem)] lg:grid-cols-2">
      <div className="relative hidden overflow-hidden lg:block">
        <img
          key={mode}
          src={signup ? "/images/cienega-register.jpeg" : "/images/Jerico-login.jpeg"}
          alt={signup ? "Ciénega, Boyacá" : "Jericó, Boyacá"}
          className="absolute inset-0 h-full w-full animate-kenburns object-cover"
        />
        <div className="absolute inset-0 bg-veil" />
        <div className="absolute inset-x-0 bottom-0 p-12 text-bone">
          <p className="animate-rise text-xs uppercase tracking-[0.3em] opacity-80">
            {signup ? "Ciénega · Boyacá" : "Jericó · Boyacá"}
          </p>
          <h2
            className="animate-rise mt-3 text-6xl leading-[0.95]"
            style={{ animationDelay: "0.15s" }}
          >
            Su próxima ruta <span className="font-accent text-ochre">empieza aquí.</span>
          </h2>
          <p className="animate-rise mt-4 max-w-md opacity-85" style={{ animationDelay: "0.3s" }}>
            Guarde los destinos que le enamoran y arme su viaje con Sumercé Bot.
          </p>
        </div>
      </div>

      <div className="flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-md">
          <span className="text-primary">
            <AnimatedLeaf className="h-14 w-14" />
          </span>
          <h1 className="animate-rise mt-4 text-4xl">
            {signup ? "Cree su cuenta" : "Bienvenido de nuevo"}
          </h1>
          <p
            className="animate-rise mt-2 text-sm text-muted-foreground"
            style={{ animationDelay: "0.1s" }}
          >
            {signup
              ? "Solo necesita su correo. Así podrá guardar sus rutas."
              : "Ingrese para ver sus rutas guardadas."}
          </p>

          <div
            className="animate-rise mt-6 grid grid-cols-2 rounded-full border bg-secondary p-1 text-sm"
            style={{ animationDelay: "0.15s" }}
          >
            <Link
              to="/auth"
              search={{ mode: "login" }}
              className={`rounded-full py-2 text-center transition ${!signup ? "bg-card shadow-soft" : "text-muted-foreground"}`}
            >
              Ingresar
            </Link>
            <Link
              to="/auth"
              search={{ mode: "signup" }}
              className={`rounded-full py-2 text-center transition ${signup ? "bg-card shadow-soft" : "text-muted-foreground"}`}
            >
              Registrarme
            </Link>
          </div>

          <form key={mode} onSubmit={submit} className="mt-6 space-y-4">
            {signup && (
              <Field
                Icon={User}
                label="Nombre completo"
                type="text"
                autoComplete="name"
                delay={0.2}
                value={name}
                onChange={setName}
              />
            )}
            <Field
              Icon={Mail}
              label="Correo electrónico"
              type="email"
              autoComplete="email"
              delay={0.25}
              value={email}
              onChange={setEmail}
            />
            <div className="animate-rise relative" style={{ animationDelay: "0.3s" }}>
              <label className="mb-1.5 block text-sm">Contraseña</label>
              <Lock className="absolute bottom-3.5 left-4 h-4 w-4 text-muted-foreground" />
              <input
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                type={show ? "text" : "password"}
                autoComplete={signup ? "new-password" : "current-password"}
                className="w-full rounded-2xl border bg-card py-3 pl-11 pr-11 text-sm outline-none focus:ring-2 focus:ring-ring"
              />
              <button
                type="button"
                onClick={() => setShow((v) => !v)}
                aria-label="Mostrar contraseña"
                className="absolute bottom-3 right-3 text-muted-foreground"
              >
                {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <p className="animate-rise rounded-2xl bg-secondary px-4 py-2 text-xs">
              si no tienes cuenta puedes registrarte pulsando en registrar y siguiendo los pasos.
            </p>
            <button
              className="animate-rise w-full rounded-full bg-primary py-3 text-sm font-medium text-primary-foreground transition hover:opacity-90"
              style={{ animationDelay: "0.35s" }}
            >
              {signup ? "Crear cuenta" : "Ingresar"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

function Field({
  Icon,
  label,
  type,
  autoComplete,
  delay,
  value,
  onChange,
}: {
  Icon: typeof Mail;
  label: string;
  type: string;
  autoComplete: string;
  delay: number;
  value?: string;
  onChange?: (v: string) => void;
}) {
  return (
    <div className="animate-rise relative" style={{ animationDelay: `${delay}s` }}>
      <label className="mb-1.5 block text-sm">{label}</label>
      <Icon className="absolute bottom-3.5 left-4 h-4 w-4 text-muted-foreground" />
      <input
        required
        type={type}
        autoComplete={autoComplete}
        maxLength={120}
        value={value}
        onChange={onChange ? (e) => onChange(e.target.value) : undefined}
        className="w-full rounded-2xl border bg-card py-3 pl-11 pr-4 text-sm outline-none focus:ring-2 focus:ring-ring"
      />
    </div>
  );
}
