import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import { createPublicClient } from "./supabase-public";

export type Destino = Database["public"]["Tables"]["destinos"]["Row"];
export type Slide = Database["public"]["Tables"]["slides"]["Row"];
export type Reserva = Database["public"]["Tables"]["reservas"]["Row"];
export type ReservaConDestino = Reserva & { destino_nombre: string };
export type PqrsdTicket = Database["public"]["Tables"]["pqrsd"]["Row"] & {
  author?: string | null;
  email?: string | null;
};
export type PublicContent = { slides: Slide[]; destinos: Destino[]; warning?: string };
export type SitioTuristico = {
  id: string;
  nombre: string;
  descripcion: string;
  latitud: number;
  longitud: number;
  imagen_url: string | null;
};
export type DestinoContenido = {
  descripcion: string;
  galeria: string[];
  video_url: string | null;
  sitios: string[];
  eventos: string[];
  comidas: string[];
  precios: string[];
  cercanos: string[];
  sitios_detalle?: SitioTuristico[];
};

const DESTINO_COLS = "*";

export const getPublicContent = createServerFn({ method: "GET" }).handler(
  async (): Promise<PublicContent> => {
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
  },
);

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

const authInput = z.object({
  accessToken: z.string().min(20).max(4096),
  refreshToken: z.string().min(1).max(4096),
});

type AuthInput = z.infer<typeof authInput>;

async function getAdminClient(auth: AuthInput) {
  const supabase = createPublicClient();
  const { data, error } = await supabase.auth.setSession({
    access_token: auth.accessToken,
    refresh_token: auth.refreshToken,
  });
  if (error || !data.user) throw new Error("Sesión administrativa inválida");

  const { data: isAdmin, error: roleError } = await supabase.rpc("has_role", {
    _user_id: data.user.id,
    _role: "admin",
  });
  if (roleError || isAdmin !== true) throw new Error("No autorizado");
  return { supabase, userId: data.user.id };
}

const uploadInput = authInput.extend({
  fileName: z
    .string()
    .trim()
    .max(120)
    .regex(/^[\p{L}\p{N}_. -]+$/u, "Nombre de archivo no permitido"),
  mimeType: z.enum(["image/png", "image/jpeg", "image/webp", "video/mp4", "video/webm"]),
  base64: z.string().min(1).max(30_000_000),
  durationSeconds: z.number().min(0).max(10).nullable(),
});

function extensionForMime(mimeType: z.infer<typeof uploadInput>["mimeType"]) {
  return {
    "image/png": "png",
    "image/jpeg": "jpg",
    "image/webp": "webp",
    "video/mp4": "mp4",
    "video/webm": "webm",
  }[mimeType];
}

export const adminUploadMedia = createServerFn({ method: "POST" })
  .validator((i: unknown) => uploadInput.parse(i))
  .handler(async ({ data }) => {
    const { supabase, userId } = await getAdminClient(data);
    const rawBase64 = data.base64.replace(/^data:[^;]+;base64,/, "");
    const bytes = Buffer.from(rawBase64, "base64");
    const isVideo = data.mimeType.startsWith("video/");
    const maxBytes = isVideo ? 25 * 1024 * 1024 : 8 * 1024 * 1024;
    if (bytes.byteLength === 0 || bytes.byteLength > maxBytes) {
      throw new Error(
        isVideo ? "El video debe pesar máximo 25 MB" : "La imagen debe pesar máximo 8 MB",
      );
    }
    if (isVideo && data.durationSeconds === null) {
      throw new Error("El video debe indicar su duración");
    }

    const extension = extensionForMime(data.mimeType);
    const fileExtension = data.fileName.toLowerCase().split(".").pop();
    const extensionMatches =
      fileExtension === extension || (data.mimeType === "image/jpeg" && fileExtension === "jpeg");
    if (!extensionMatches) throw new Error("La extensión no corresponde al formato declarado");
    const path = `${userId}/${crypto.randomUUID()}.${extension}`;
    const { error } = await supabase.storage.from("media").upload(path, bytes, {
      contentType: data.mimeType,
      cacheControl: "31536000",
      upsert: false,
    });
    if (error) throw new Error("No se pudo subir el archivo multimedia");

    const base = process.env["SUPABASE_URL"];
    if (!base) throw new Error("Configuración de Supabase incompleta");
    return {
      path,
      url: `${base.replace(/\/$/, "")}/storage/v1/object/public/media/${path}`,
      mediaType: isVideo ? "video" : "image",
      durationSeconds: data.durationSeconds,
    };
  });

export const adminAttachDestinoMedia = createServerFn({ method: "POST" })
  .validator((i: unknown) =>
    uploadInput
      .extend({ destinoId: z.string().uuid(), orden: z.number().int().min(0).max(999) })
      .parse(i),
  )
  .handler(async ({ data }) => {
    const { supabase, userId } = await getAdminClient(data);
    const rawBase64 = data.base64.replace(/^data:[^;]+;base64,/, "");
    const bytes = Buffer.from(rawBase64, "base64");
    const isVideo = data.mimeType.startsWith("video/");
    const maxBytes = isVideo ? 25 * 1024 * 1024 : 8 * 1024 * 1024;
    if (bytes.byteLength === 0 || bytes.byteLength > maxBytes) {
      throw new Error(
        isVideo ? "El video debe pesar máximo 25 MB" : "La imagen debe pesar máximo 8 MB",
      );
    }
    if (isVideo && data.durationSeconds === null)
      throw new Error("El video debe indicar su duración");
    const extension = extensionForMime(data.mimeType);
    const fileExtension = data.fileName.toLowerCase().split(".").pop();
    const extensionMatches =
      fileExtension === extension || (data.mimeType === "image/jpeg" && fileExtension === "jpeg");
    if (!extensionMatches) throw new Error("La extensión no corresponde al formato declarado");
    const path = `${userId}/destinos/${data.destinoId}/${crypto.randomUUID()}.${extension}`;
    const { error: uploadError } = await supabase.storage.from("media").upload(path, bytes, {
      contentType: data.mimeType,
      cacheControl: "31536000",
      upsert: false,
    });
    if (uploadError) throw new Error("No se pudo subir el archivo multimedia");
    const base = process.env["SUPABASE_URL"];
    if (!base) throw new Error("Configuración de Supabase incompleta");
    const sourceUrl = `${base.replace(/\/$/, "")}/storage/v1/object/public/media/${path}`;
    const { data: asset, error: assetError } = await supabase
      .from("media_assets")
      .insert({
        storage_path: path,
        source_url: sourceUrl,
        media_type: isVideo ? "video" : "image",
        mime_type: data.mimeType,
        duration_seconds: data.durationSeconds,
        is_public: true,
        created_by: userId,
      })
      .select("id")
      .single();
    if (assetError || !asset) throw new Error("No se pudo registrar la multimedia");
    const { error: linkError } = await supabase.from("destino_media").insert({
      destino_id: data.destinoId,
      media_id: asset.id,
      orden: data.orden,
      is_cover: false,
    });
    if (linkError) throw new Error("No se pudo asociar la multimedia al destino");
    return {
      url: sourceUrl,
      mediaType: isVideo ? "video" : "image",
      durationSeconds: data.durationSeconds,
    };
  });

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


/* ---------- PQRSD: Usuarios y Administradores ---------- */

const pqrsdInput = z.object({
  type: z.enum([
    "Petición",
    "Queja",
    "Reclamo",
    "Sugerencia",
    "Denuncia",
  ]),
  subject: z.string().trim().min(1).max(100),
  message: z.string().trim().min(1).max(2000),
});

/**
 * Consultar las PQRSD del usuario autenticado.
 * El user_id se obtiene exclusivamente del JWT validado
 * por requireSupabaseAuth.
 */
export const myPqrsd = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<PqrsdTicket[]> => {
    const { data, error } = await context.supabase
      .from("pqrsd")
      .select("*")
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("[PQRSD] Error consultando solicitudes:", {
        code: error.code,
        message: error.message,
      });

      throw new Error("No se pudieron consultar sus PQRSD");
    }

    return data ?? [];
  });

/**
 * Registrar una nueva PQRSD.
 * Nunca se permite que el cliente determine el user_id.
 */
export const createPqrsd = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((i: unknown) => pqrsdInput.parse(i))
  .handler(async ({ data, context }) => {
    const { data: ticket, error } = await context.supabase
      .from("pqrsd")
      .insert({
        user_id: context.userId,
        tipo: data.type,
        asunto: data.subject,
        mensaje: data.message,
      })
      .select("*")
      .single();

    if (error || !ticket) {
      console.error("[PQRSD] Error registrando solicitud:", {
        code: error?.code,
        message: error?.message,
      });

      throw new Error("No se pudo radicar la PQRSD");
    }

    return ticket;
  });

/**
 * Consultar todas las PQRSD.
 * Exclusivo para administradores.
 */
export const adminPqrsd = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<PqrsdTicket[]> => {
    // Verificar el rol directamente en Supabase.
    await assertAdmin(context);

    const { data, error } = await context.supabase
      .from("pqrsd")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("[PQRSD ADMIN] Error consultando solicitudes:", {
        code: error.code,
        message: error.message,
      });

      throw new Error("No se pudieron consultar las PQRSD");
    }

    const tickets = data ?? [];

    // Obtener los perfiles sin realizar consultas innecesarias.
    const userIds = [
      ...new Set(tickets.map((ticket) => ticket.user_id)),
    ];

    if (userIds.length === 0) {
      return [];
    }

    const { data: profiles, error: profilesError } =
      await context.supabase
        .from("profiles")
        .select("id,full_name,email")
        .in("id", userIds);

    if (profilesError) {
      // Un fallo al consultar perfiles no debe ocultar
      // las solicitudes que ya fueron recuperadas.
      console.error("[PQRSD ADMIN] Error consultando perfiles:", {
        code: profilesError.code,
        message: profilesError.message,
      });
    }

    const byId = new Map(
      (profiles ?? []).map((profile) => [
        profile.id,
        profile,
      ]),
    );

    return tickets.map((ticket) => {
      const profile = byId.get(ticket.user_id);

      return {
        ...ticket,
        author: profile?.full_name ?? "Usuario",
        email: profile?.email ?? "",
      };
    });
  });

/**
 * Actualizar estado y respuesta de una PQRSD.
 * Exclusivo para administradores.
 */
export const adminUpdatePqrsd = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((i: unknown) =>
    z
      .object({
        id: z.string().uuid(),
        estado: z.enum([
          "Recibida",
          "En revisión",
          "Respondida",
        ]),
        respuesta: z.string().trim().max(2000),
      })
      .parse(i),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context);

    const { data: updated, error } = await context.supabase
      .from("pqrsd")
      .update({
        estado: data.estado,
        respuesta: data.respuesta || null,
      })
      .eq("id", data.id)
      .select("id")
      .maybeSingle();

    if (error) {
      console.error("[PQRSD ADMIN] Error actualizando solicitud:", {
        code: error.code,
        message: error.message,
      });

      throw new Error("No se pudo actualizar la PQRSD");
    }

    if (!updated) {
      throw new Error(
        "No se encontró la solicitud o no tiene permisos para actualizarla",
      );
    }

    return { ok: true };
  });


export type RutaPersistida = Database["public"]["Tables"]["rutas_guardadas"]["Row"];
export type CalificacionRuta = Database["public"]["Tables"]["ruta_calificaciones"]["Row"];
export type RutaConCalificacion = RutaPersistida & { calificacion: CalificacionRuta | null };

export const myRutas = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<RutaConCalificacion[]> => {
    const [{ data: rutas, error: rutasError }, { data: reviews, error: reviewsError }] =
      await Promise.all([
        context.supabase
          .from("rutas_guardadas")
          .select("*")
          .order("created_at", { ascending: false }),
        context.supabase.from("ruta_calificaciones").select("*").eq("user_id", context.userId),
      ]);
    if (rutasError || reviewsError) throw new Error("No se pudieron cargar sus rutas");
    const byRoute = new Map((reviews ?? []).map((review) => [review.ruta_id, review]));
    return (rutas ?? []).map((ruta) => ({ ...ruta, calificacion: byRoute.get(ruta.id) ?? null }));
  });

const rutaInput = z.object({
  id: z.string().uuid(),
  nombre: z.string().trim().min(1).max(180),
  transporte: z.enum(["bus", "carro"]),
  porDia: z.number().int().min(1).max(3),
  dias: z
    .array(z.array(z.string().min(1)))
    .min(1)
    .max(30),
  progreso: z.number().int().min(0),
  terminada: z.boolean(),
});

export const saveRuta = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((i: unknown) => rutaInput.parse(i))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("rutas_guardadas").upsert({
      id: data.id,
      user_id: context.userId,
      nombre: data.nombre,
      transporte: data.transporte,
      por_dia: data.porDia,
      dias: data.dias,
      progreso: data.progreso,
      terminada: data.terminada,
    });
    if (error) throw new Error("No se pudo guardar la ruta");
    return { ok: true };
  });

export const deleteRuta = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((i: unknown) => z.object({ id: z.string().uuid() }).parse(i))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("rutas_guardadas")
      .delete()
      .eq("id", data.id)
      .eq("user_id", context.userId);
    if (error) throw new Error("No se pudo eliminar la ruta");
    return { ok: true };
  });

export const saveRutaReview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((i: unknown) =>
    z
      .object({
        id: z.string().uuid(),
        estrellas: z.number().int().min(1).max(5),
        texto: z.string().trim().min(1).max(300),
      })
      .parse(i),
  )
  .handler(async ({ data, context }) => {
    const { data: route } = await context.supabase
      .from("rutas_guardadas")
      .select("id,terminada")
      .eq("id", data.id)
      .eq("user_id", context.userId)
      .maybeSingle();
    if (!route?.terminada) throw new Error("Solo puede calificar una ruta terminada");
    const { error } = await context.supabase.from("ruta_calificaciones").upsert({
      ruta_id: data.id,
      user_id: context.userId,
      estrellas: data.estrellas,
      texto: data.texto,
    });
    if (error) throw new Error("No se pudo guardar la calificación");
    return { ok: true };
  });

/* ---------- Administradores ---------- */

export const adminData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const [destinos, slides, reservas, users, pqrsd, rutas, rutaReviews] = await Promise.all([
      context.supabase.from("destinos").select(DESTINO_COLS).order("orden"),
      context.supabase.from("slides").select("*").order("orden"),
      context.supabase
        .from("reservas")
        .select("*, destinos(nombre)")
        .order("created_at", { ascending: false })
        .limit(200),
      context.supabase
        .from("profiles")
        .select("id,email,full_name,created_at")
        .order("created_at", { ascending: false })
        .limit(500),
      context.supabase
        .from("pqrsd")
        .select("id,user_id,tipo,asunto,estado,created_at")
        .order("created_at", { ascending: false })
        .limit(200),
      context.supabase
        .from("rutas_guardadas")
        .select("*")
        .eq("terminada", true)
        .order("updated_at", { ascending: false })
        .limit(500),
      context.supabase.from("ruta_calificaciones").select("*").limit(500),
    ]);
    return {
      destinos: destinos.data ?? [],
      slides: slides.data ?? [],
      reservas: (reservas.data ?? []).map(({ destinos: d, ...r }) => ({
        ...r,
        destino_nombre: d?.nombre ?? "",
      })),
      usuarios: users.data ?? [],
      pqrsd: pqrsd.data ?? [],
      rutas: (rutas.data ?? []).map((ruta) => ({
        ...ruta,
        calificacion: (rutaReviews.data ?? []).find((review) => review.ruta_id === ruta.id) ?? null,
      })),
    };
  });

export const adminUpdateDestino = createServerFn({ method: "POST" })
  .validator((i: unknown) =>
    z
      .intersection(
        authInput,
        z.object({
          id: z.string().uuid(),
          nombre: z.string().trim().min(2).max(150),
          descripcion: z.string().trim().max(2000),
          imagen_url: mediaUrl.nullable(),
          is_verified: z.boolean(),
        }),
      )
      .parse(i),
  )
  .handler(async ({ data }) => {
    const { supabase } = await getAdminClient(data);
    const { id, accessToken: _accessToken, refreshToken: _refreshToken, ...patch } = data;
    const { error } = await supabase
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
  .validator((i: unknown) => z.intersection(authInput, slideInput).parse(i))
  .handler(async ({ data }) => {
    const { supabase } = await getAdminClient(data);
    const { id, accessToken: _accessToken, refreshToken: _refreshToken, ...row } = data;
    const { error } = id
      ? await supabase.from("slides").update(row).eq("id", id)
      : await supabase.from("slides").insert(row);
    if (error) throw new Error("No se pudo guardar el slide");
    return { ok: true };
  });

export const adminDeleteSlide = createServerFn({ method: "POST" })
  .validator((i: unknown) =>
    z.intersection(authInput, z.object({ id: z.string().uuid() })).parse(i),
  )
  .handler(async ({ data }) => {
    const { supabase } = await getAdminClient(data);
    const { error } = await supabase.from("slides").delete().eq("id", data.id);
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
