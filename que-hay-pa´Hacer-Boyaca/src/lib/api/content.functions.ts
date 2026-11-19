import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import { createPublicClient } from "./supabase-public";

export type Destino = Database["public"]["Tables"]["destinos"]["Row"];
export type Slide = Database["public"]["Tables"]["slides"]["Row"];
export type Reserva = Database["public"]["Tables"]["reservas"]["Row"];
export type ReservaConDestino = Reserva & { destino_nombre: string };
export type PublicContent = { slides: Slide[]; destinos: Destino[]; warning?: string };
export type DestinoContenido = {
  descripcion: string;
  galeria: string[];
  video_url: string | null;
  sitios: string[];
  eventos: string[];
  comidas: string[];
  precios: string[];
  cercanos: string[];
};

const DESTINO_COLS = "*";

export const getPublicContent = createServerFn({ method: "GET" }).handler(async (): Promise<PublicContent> => {
  try {
    const { getPublicContentData } = await import("@/lib/services/content.server");
    return await getPublicContentData();
  } catch (error) {
    console.error("Public content unavailable", error);
    return {
      slides: [],
      destinos: [],
      warning: "El contenido de Supabase no está disponible en este momento.",
    } satisfies PublicContent;
  }
});

export const getMyRole = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    return { isAdmin: data === true };
  });

async function assertAdmin(ctx: {
  supabase: ReturnType<typeof createPublicClient>;
  userId: string;
}) {
  const { data } = await ctx.supabase.rpc("has_role", { _user_id: ctx.userId, _role: "admin" });
  if (data !== true) throw new Error("No autorizado");
}

const mediaUrl = z
  .string()
  .trim()
  .max(2000)
  .regex(/^(\/images\/[\w.-]+|https:\/\/[^\s"'<>]+)$/, "URL no permitida");

/* ---------- Usuarios: reservas ---------- */

export const myReservas = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<ReservaConDestino[]> => {
    const { data } = await context.supabase
      .from("reservas")
      .select("*, destinos(nombre)")
      .eq("user_id", context.userId)
      .order("fecha");
    return (data ?? []).map(({ destinos, ...r }) => ({
      ...r,
      destino_nombre: destinos?.nombre ?? "",
    }));
  });

const reservaInput = z.object({
  destinoId: z.string().uuid(),
  tipo: z.enum(["viaje", "ruta", "vuelo"]),
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  personas: z.number().int().min(1).max(20),
  notas: z.string().trim().max(500),
});

export const createReserva = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((i: unknown) => reservaInput.parse(i))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("reservas").insert({
      user_id: context.userId,
      destino_id: data.destinoId,
      tipo: data.tipo,
      fecha: data.fecha,
      personas: data.personas,
      notas: data.notas,
    });
    if (error) throw new Error("No se pudo agendar. Verifique que la fecha sea futura.");
    return { ok: true };
  });

export const cancelReserva = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((i: unknown) => z.object({ id: z.string().uuid() }).parse(i))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("reservas")
      .delete()
      .eq("id", data.id)
      .eq("user_id", context.userId);
    if (error) throw new Error("No se pudo cancelar");
    return { ok: true };
  });

/* ---------- Administradores ---------- */

export const adminData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const [destinos, slides, reservas] = await Promise.all([
      context.supabase.from("destinos").select(DESTINO_COLS).order("orden"),
      context.supabase.from("slides").select("*").order("orden"),
      context.supabase
        .from("reservas")
        .select("*, destinos(nombre)")
        .order("created_at", { ascending: false })
        .limit(200),
    ]);
    return {
      destinos: destinos.data ?? [],
      slides: slides.data ?? [],
      reservas: (reservas.data ?? []).map(({ destinos: d, ...r }) => ({
        ...r,
        destino_nombre: d?.nombre ?? "",
      })),
    };
  });

export const adminUpdateDestino = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((i: unknown) =>
    z
      .object({
        id: z.string().uuid(),
        nombre: z.string().trim().min(2).max(150),
        descripcion: z.string().trim().max(2000),
        imagen_url: mediaUrl.nullable(),
        is_verified: z.boolean(),
      })
      .parse(i),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { id, ...patch } = data;
    const { error } = await context.supabase
      .from("destinos")
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq("id", id);
    if (error) throw new Error("No se pudo guardar");
    return { ok: true };
  });

const slideInput = z.object({
  id: z.string().uuid().optional(),
  titulo: z.string().trim().min(2).max(140),
  subtitulo: z.string().trim().max(280),
  media_url: mediaUrl,
  media_type: z.enum(["image", "video"]),
  orden: z.number().int().min(0).max(999),
  activo: z.boolean(),
});

export const adminSaveSlide = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((i: unknown) => slideInput.parse(i))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { id, ...row } = data;
    const { error } = id
      ? await context.supabase.from("slides").update(row).eq("id", id)
      : await context.supabase.from("slides").insert(row);
    if (error) throw new Error("No se pudo guardar el slide");
    return { ok: true };
  });

export const adminDeleteSlide = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((i: unknown) => z.object({ id: z.string().uuid() }).parse(i))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { error } = await context.supabase.from("slides").delete().eq("id", data.id);
    if (error) throw new Error("No se pudo eliminar");
    return { ok: true };
  });

export const adminSetReserva = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((i: unknown) =>
    z
      .object({ id: z.string().uuid(), estado: z.enum(["pendiente", "confirmada", "cancelada"]) })
      .parse(i),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { error } = await context.supabase
      .from("reservas")
      .update({ estado: data.estado })
      .eq("id", data.id);
    if (error) throw new Error("No se pudo actualizar");
    return { ok: true };
  });
