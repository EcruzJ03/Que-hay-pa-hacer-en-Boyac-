
// Server-side Supabase authentication middleware.
// Mantiene compatibilidad con todas las funciones protegidas del proyecto.

import { createMiddleware } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";

function isNewSupabaseApiKey(value: string): boolean {
  return value.startsWith("sb_publishable_") ||
    value.startsWith("sb_secret_");
}

/**
 * Evita enviar una API key nueva como Bearer JWT.
 * La API key se mantiene en apikey y el JWT del usuario
 * se envía en Authorization.
 */
function createSupabaseFetch(supabaseKey: string): typeof fetch {
  return (input, init) => {
    const headers = new Headers(
      input instanceof Request ? input.headers : undefined,
    );

    if (init?.headers) {
      new Headers(init.headers).forEach((value, key) => {
        headers.set(key, value);
      });
    }

    const authorization = headers.get("Authorization");

    if (
      isNewSupabaseApiKey(supabaseKey) &&
      authorization === `Bearer ${supabaseKey}`
    ) {
      headers.delete("Authorization");
    }

    headers.set("apikey", supabaseKey);

    return fetch(input, {
      ...init,
      headers,
    });
  };
}

function extractBearerToken(request: Request): string {
  const authorization = request.headers.get("authorization");

  if (!authorization) {
    throw new Error(
      "Unauthorized: No authorization header provided",
    );
  }

  const match = authorization.match(/^Bearer\s+(\S+)$/i);

  if (!match?.[1]) {
    throw new Error(
      "Unauthorized: Invalid authorization format",
    );
  }

  const token = match[1];

  const parts = token.split(".");

  if (
    parts.length !== 3 ||
    parts.some((part) => part.length === 0)
  ) {
    throw new Error("Unauthorized: Invalid token format");
  }

  return token;
}

export const requireSupabaseAuth = createMiddleware({
  type: "function",
}).server(async ({ next }) => {
  // 1. Validar configuración del servidor.
  const supabaseUrl = process.env["SUPABASE_URL"];
  const supabasePublishableKey =
    process.env["SUPABASE_PUBLISHABLE_KEY"];

  if (!supabaseUrl || !supabasePublishableKey) {
    const missing = [
      ...(!supabaseUrl ? ["SUPABASE_URL"] : []),
      ...(!supabasePublishableKey
        ? ["SUPABASE_PUBLISHABLE_KEY"]
        : []),
    ];

    const message =
      `Missing Supabase environment variable(s): ${missing.join(", ")}`;

    console.error(`[Supabase] ${message}`);

    throw new Error(message);
  }

  // 2. Obtener la petición HTTP.
  const request = getRequest();

  if (!request?.headers) {
    throw new Error(
      "Unauthorized: No request headers available",
    );
  }

  // 3. Extraer y validar el token del usuario.
  const token = extractBearerToken(request);

  // 4. Crear cliente aislado para esta petición.
  const supabase = createClient<Database>(
    supabaseUrl,
    supabasePublishableKey,
    {
      global: {
        fetch: createSupabaseFetch(supabasePublishableKey),
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
      auth: {
        storage: undefined,
        persistSession: false,
        autoRefreshToken: false,
      },
    },
  );

  // 5. Validar criptográficamente los claims con Supabase.
  const { data, error } = await supabase.auth.getClaims(token);

  if (error || !data?.claims) {
    console.error(
      "[Supabase Auth] Token validation failed:",
      error?.message ?? "Missing claims",
    );

    throw new Error("Unauthorized: Invalid or expired token");
  }

  const userId = data.claims.sub;

  if (typeof userId !== "string" || !userId) {
    throw new Error(
      "Unauthorized: No valid user ID found in token",
    );
  }

  // 6. Entregar el mismo contrato de contexto a todas
  // las funciones que utilizan requireSupabaseAuth.
  return next({
    context: {
      supabase,
      userId,
      claims: data.claims,
    },
  });
});
