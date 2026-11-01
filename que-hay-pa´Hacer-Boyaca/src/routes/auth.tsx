import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { FormEvent, useState } from "react";
import { Logo } from "@/components/brand/Leaf";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { signInLimited, signUpLimited } from "@/lib/auth.functions";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({ component: AuthPage });

function AuthPage() {
  const navigate = useNavigate();
  const [registering, setRegistering] = useState(false);
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      if (registering) {
        const result = await signUpLimited({
          data: { email, password, fullName, redirectTo: window.location.origin },
        });
        setMessage(result.message);
        return;
      }
      const result = await signInLimited({ data: { email, password } });
      if (!result.ok) {
        setMessage(result.message);
        return;
      }
      const { error } = await supabase.auth.setSession({
        access_token: result.accessToken,
        refresh_token: result.refreshToken,
      });
      if (error) throw error;
      await navigate({ to: "/mis-viajes" });
    } catch {
      setMessage("No pudimos completar la operación. Intente nuevamente.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <section className="w-full max-w-md rounded-[20px] border bg-card p-7 shadow-soft">
        <Link to="/" aria-label="Volver al inicio">
          <Logo />
        </Link>
        <h1 className="mt-10 text-4xl">{registering ? "Crear cuenta" : "Volver a la ruta"}</h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          {registering
            ? "Regístrese como visitante para guardar rutas y agendar viajes."
            : "Ingrese para consultar y administrar sus viajes guardados."}
        </p>
        <form onSubmit={submit} className="mt-7 space-y-4">
          {registering && (
            <Input
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              placeholder="Nombre completo"
              aria-label="Nombre completo"
              required
              minLength={2}
              maxLength={120}
            />
          )}
          <Input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Correo electrónico"
            aria-label="Correo electrónico"
            required
          />
          <Input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Contraseña"
            aria-label="Contraseña"
            required
            minLength={8}
            maxLength={128}
          />
          <Button type="submit" className="w-full rounded-full" disabled={busy}>
            {busy ? "Procesando…" : registering ? "Crear cuenta" : "Ingresar"}
          </Button>
        </form>
        {message && (
          <p className="mt-4 rounded-xl bg-secondary p-3 text-sm" role="status">
            {message}
          </p>
        )}
        <button
          type="button"
          className="mt-6 w-full text-sm text-primary underline-offset-4 hover:underline"
          onClick={() => setRegistering((value) => !value)}
        >
          {registering ? "Ya tengo una cuenta" : "Quiero registrarme"}
        </button>
      </section>
    </main>
  );
}
