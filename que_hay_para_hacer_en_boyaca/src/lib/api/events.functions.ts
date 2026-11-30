import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createPublicClient } from "./supabase-public";
import { getPublicEvents } from "@/lib/services/events.server";

/* =========================================================
   TIPOS Y CLIENTE ADMINISTRATIVO
   ========================================================= */

type AdminSupabase = SupabaseClient;

const authInput = z.object({
  accessToken: z.string().min(20).max(4096),
  refreshToken: z.string().min(1).max(4096),
});

async function getAdminClient(auth: z.infer<typeof authInput>) {
  const client = createPublicClient();

  const { data, error } = await client.auth.setSession({
    access_token: auth.accessToken,
    refresh_token: auth.refreshToken,
  });

  if (error || !data.user) {
    throw new Error("Sesión administrativa inválida");
  }

  const { data: isAdmin, error: roleError } = await client.rpc("has_role", {
    _user_id: data.user.id,
    _role: "admin",
  });

  if (roleError || isAdmin !== true) {
    throw new Error("No autorizado para administrar eventos");
  }

  return {
    supabase: client as unknown as AdminSupabase,
    userId: data.user.id,
  };
}

function logEventError(operation: string, error: unknown) {
  console.error(`[EVENTOS] ${operation}:`, error);
}

/* =========================================================
   CONSULTA PÚBLICA
   NO MODIFICAR: CONSERVA LA LECTURA EXISTENTE
   ========================================================= */

export const getEvents = createServerFn({ method: "GET" }).handler(() => getPublicEvents());

/* =========================================================
   VALIDACIONES
   ========================================================= */

const uuidSchema = z.string().uuid();
const optionalUuidSchema = z.preprocess(
  (value) => (value === "" ? null : value),
  uuidSchema.nullable().optional(),
);

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida");

const slugSchema = z
  .string()
  .trim()
  .min(2)
  .max(180)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

const eventInput = authInput
  .extend({
    id: uuidSchema.optional(),
    destinoId: optionalUuidSchema,
    municipio: z.string().trim().min(2).max(150),
    slug: slugSchema,
    titulo: z.string().trim().min(2).max(180),
    resumen: z.string().trim().max(500).default(""),
    descripcion: z.string().trim().max(5000).default(""),
    fechaInicio: dateSchema,
    fechaFin: dateSchema,
    honor: z.string().trim().max(300).default(""),
    artistas: z.array(z.string().trim().min(1).max(120)).max(30).default([]),
    esNoVerificado: z.boolean().default(true),
    publicado: z.boolean().default(false),
  })
  .superRefine((data, ctx) => {
    if (data.fechaFin < data.fechaInicio) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "La fecha final no puede ser anterior a la inicial",
        path: ["fechaFin"],
      });
    }
  });

const activityInput = authInput
  .extend({
    id: uuidSchema.optional(),
    eventoId: uuidSchema,
    fecha: dateSchema,
    horaInicio: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/),
    horaFin: z
      .string()
      .regex(/^\d{2}:\d{2}(:\d{2})?$/)
      .nullable()
      .optional(),
    titulo: z.string().trim().min(2).max(180),
    tipo: z.enum(["misa", "ruta_navidad", "musica", "celebracion", "pirotecnia", "juegos", "otro"]),
    lugar: z.string().trim().max(250).default(""),
    descripcion: z.string().trim().max(1000).default(""),
    precioCop: z.number().min(0).nullable().optional(),
    precioEsOficial: z.boolean().default(false),
    precioEtiqueta: z.string().trim().max(180).default("Por confirmar"),
    orden: z.number().int().min(0).max(999).default(0),
  })
  .superRefine((data, ctx) => {
    if (data.horaFin && data.horaFin < data.horaInicio) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "La hora final no puede ser anterior a la inicial",
        path: ["horaFin"],
      });
    }
  });

const foodInput = authInput.extend({
  id: uuidSchema.optional(),
  eventoId: uuidSchema,
  nombre: z.string().trim().min(2).max(180),
  descripcion: z.string().trim().max(500).default(""),
  precioCop: z.number().min(0).nullable().optional(),
  precioEsOficial: z.boolean().default(false),
  precioEtiqueta: z.string().trim().max(180).default("Precio por confirmar"),
  vendedor: z.string().trim().max(180).default(""),
  orden: z.number().int().min(0).max(999).default(0),
});

const eventMediaInput = authInput.extend({
  eventoId: uuidSchema,
  fileName: z
    .string()
    .trim()
    .min(1)
    .max(120)
    .regex(/^[\p{L}\p{N}_. -]+$/u),
  mimeType: z.enum(["image/png", "image/jpeg", "image/webp", "video/mp4", "video/webm"]),
  base64: z.string().min(1).max(30_000_000),
  durationSeconds: z.number().min(0).max(10).nullable(),
  altText: z.string().trim().max(300).default(""),
  caption: z.string().trim().max(500).default(""),
  orden: z.number().int().min(0).max(999).default(0),
});

function extensionForMime(mimeType: z.infer<typeof eventMediaInput>["mimeType"]) {
  return {
    "image/png": "png",
    "image/jpeg": "jpg",
    "image/webp": "webp",
    "video/mp4": "mp4",
    "video/webm": "webm",
  }[mimeType];
}

/* =========================================================
   ADMINISTRADOR: CONSULTAR EVENTOS
   ========================================================= */

export const adminGetEvents = createServerFn({ method: "GET" })
  .validator((input: unknown) => authInput.parse(input))
  .handler(async ({ data }) => {
    const { supabase } = await getAdminClient(data);

    const { data: events, error } = await supabase
      .from("eventos")
      .select(
        `
        *,
        evento_actividades(*),
        evento_comidas(*),
        evento_media(
          id,
          evento_id,
          media_id,
          orden,
          is_cover,
          media_assets(*)
        )
      `,
      )
      .order("fecha_inicio", { ascending: true });

    if (error) {
      logEventError("Error consultando eventos", error);
      throw new Error("No se pudieron cargar los eventos");
    }

    return events ?? [];
  });

/* =========================================================
   ADMINISTRADOR: CREAR Y EDITAR EVENTOS
   ========================================================= */

export const adminSaveEvent = createServerFn({ method: "POST" })
  .validator((input: unknown) => eventInput.parse(input))
  .handler(async ({ data }) => {
    const { supabase, userId } = await getAdminClient(data);

    const {
      id,
      accessToken: _accessToken,
      refreshToken: _refreshToken,
      destinoId,
      municipio,
      slug,
      titulo,
      resumen,
      descripcion,
      fechaInicio,
      fechaFin,
      honor,
      artistas,
      esNoVerificado,
      publicado,
    } = data;

    const payload = {
      destino_id: destinoId ?? null,
      municipio,
      slug,
      titulo,
      resumen,
      descripcion,
      fecha_inicio: fechaInicio,
      fecha_fin: fechaFin,
      honor,
      artistas_posibles: artistas,
      es_no_verificado: esNoVerificado,
      publicado,
    };

    if (id) {
      const { data: updated, error } = await supabase
        .from("eventos")
        .update(payload)
        .eq("id", id)
        .select("*")
        .maybeSingle();

      if (error) {
        logEventError("Error actualizando evento", error);
        throw new Error("No se pudo actualizar el evento");
      }

      if (!updated) {
        throw new Error("No se encontró el evento");
      }

      return updated;
    }

    const { data: created, error } = await supabase
      .from("eventos")
      .insert({
        ...payload,
        created_by: userId,
      })
      .select("*")
      .single();

    if (error || !created) {
      logEventError("Error creando evento", error);
      throw new Error("No se pudo crear el evento");
    }

    return created;
  });

/* =========================================================
   ADMINISTRADOR: ELIMINAR EVENTO
   Las relaciones se eliminan mediante ON DELETE CASCADE.
   Los archivos multimedia no se borran automáticamente.
   ========================================================= */

export const adminDeleteEvent = createServerFn({ method: "POST" })
  .validator((input: unknown) => authInput.extend({ id: uuidSchema }).parse(input))
  .handler(async ({ data }) => {
    const { supabase } = await getAdminClient(data);

    const { data: deleted, error } = await supabase
      .from("eventos")
      .delete()
      .eq("id", data.id)
      .select("id")
      .maybeSingle();

    if (error) {
      logEventError("Error eliminando evento", error);
      throw new Error("No se pudo eliminar el evento");
    }

    if (!deleted) {
      throw new Error("No se encontró el evento");
    }

    return { ok: true };
  });

/* =========================================================
   ADMINISTRADOR: SUBIR MULTIMEDIA DE EVENTOS
   Storage -> media_assets -> evento_media.
   No modifica public/images ni las imágenes de destinos.
   ========================================================= */

export const adminAttachEventMedia = createServerFn({
  method: "POST",
})
  .validator((input: unknown) => eventMediaInput.parse(input))
  .handler(async ({ data }) => {
    const { supabase, userId } = await getAdminClient(data);

    // Verificar que el evento exista.
    const { data: event, error: eventError } = await supabase
      .from("eventos")
      .select("id")
      .eq("id", data.eventoId)
      .maybeSingle();

    if (eventError || !event) {
      throw new Error("El evento seleccionado no existe");
    }

    const isVideo = data.mimeType.startsWith("video/");

    if (isVideo && data.durationSeconds === null) {
      throw new Error("El video debe indicar su duración");
    }

    if (!isVideo && data.durationSeconds !== null) {
      throw new Error("Las imágenes no necesitan duración");
    }

    const rawBase64 = data.base64.replace(/^data:[^;]+;base64,/, "");

    const bytes = Buffer.from(rawBase64, "base64");

    const maxBytes = isVideo ? 25 * 1024 * 1024 : 8 * 1024 * 1024;

    if (bytes.byteLength === 0 || bytes.byteLength > maxBytes) {
      throw new Error(
        isVideo ? "El video debe pesar máximo 25 MB" : "La imagen debe pesar máximo 8 MB",
      );
    }

    const extension = extensionForMime(data.mimeType);
    const fileExtension = data.fileName.toLowerCase().split(".").pop();

    const extensionMatches =
      fileExtension === extension || (data.mimeType === "image/jpeg" && fileExtension === "jpeg");

    if (!extensionMatches) {
      throw new Error("La extensión no corresponde al formato declarado");
    }

    const path = `${userId}/eventos/${data.eventoId}/${crypto.randomUUID()}.${extension}`;

    // 1. Subir archivo al bucket existente.
    const { error: uploadError } = await supabase.storage.from("media").upload(path, bytes, {
      contentType: data.mimeType,
      cacheControl: "31536000",
      upsert: false,
    });

    if (uploadError) {
      logEventError("Error subiendo multimedia", uploadError);
      throw new Error("No se pudo subir el archivo multimedia");
    }

    const base = process.env["SUPABASE_URL"];

    if (!base) {
      await supabase.storage.from("media").remove([path]);
      throw new Error("Configuración de Supabase incompleta");
    }

    const sourceUrl = `${base.replace(/\/$/, "")}/storage/v1/object/public/media/${path}`;

    // 2. Registrar el archivo en media_assets.
    const { data: asset, error: assetError } = await supabase
      .from("media_assets")
      .insert({
        storage_path: path,
        source_url: sourceUrl,
        media_type: isVideo ? "video" : "image",
        mime_type: data.mimeType,
        duration_seconds: data.durationSeconds,
        alt_text: data.altText,
        caption: data.caption,
        is_public: true,
        created_by: userId,
      })
      .select("id")
      .single();

    if (assetError || !asset) {
      await supabase.storage.from("media").remove([path]);
      logEventError("Error registrando media_assets", assetError);
      throw new Error("No se pudo registrar la multimedia");
    }

    // 3. Relacionar el archivo con el evento.
    const { data: relation, error: relationError } = await supabase
      .from("evento_media")
      .insert({
        evento_id: data.eventoId,
        media_id: asset.id,
        orden: data.orden,
        is_cover: false,
      })
      .select("id")
      .single();

    if (relationError || !relation) {
      // Limpieza de los recursos creados si falla la relación.
      await supabase.from("media_assets").delete().eq("id", asset.id);
      await supabase.storage.from("media").remove([path]);

      logEventError("Error asociando multimedia al evento", relationError);
      throw new Error("No se pudo asociar la imagen al evento");
    }

    return {
      id: relation.id,
      mediaId: asset.id,
      eventoId: data.eventoId,
      url: sourceUrl,
      path,
      mediaType: isVideo ? "video" : "image",
      durationSeconds: data.durationSeconds,
      orden: data.orden,
      isCover: false,
    };
  });

/* =========================================================
   ADMINISTRADOR: CAMBIAR PORTADA DE EVENTO
   ========================================================= */

export const adminSetEventMediaCover = createServerFn({
  method: "POST",
})
  .validator((input: unknown) =>
    authInput
      .extend({
        eventoId: uuidSchema,
        mediaRelationId: uuidSchema,
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const { supabase } = await getAdminClient(data);

    const { data: relation, error: relationError } = await supabase
      .from("evento_media")
      .select("id, media_id, media_assets(media_type)")
      .eq("id", data.mediaRelationId)
      .eq("evento_id", data.eventoId)
      .maybeSingle();

    if (relationError || !relation) {
      throw new Error("La imagen no pertenece a este evento");
    }

    const relationAsset = Array.isArray(relation.media_assets)
      ? relation.media_assets[0]
      : relation.media_assets;

    if (
      !relationAsset ||
      typeof relationAsset !== "object" ||
      relationAsset.media_type !== "image"
    ) {
      throw new Error("La portada del evento debe ser una imagen");
    }

    // Una portada de un evento publicado es contenido informativo público.
    // Esto también repara archivos antiguos que se insertaron con is_public=false.
    const { error: publicAssetError } = await supabase
      .from("media_assets")
      .update({ is_public: true })
      .eq("id", relation.media_id);

    if (publicAssetError) {
      logEventError("Error haciendo pública la portada", publicAssetError);
      throw new Error("No se pudo publicar la portada del evento");
    }

    // Primero retiramos las portadas anteriores y luego confirmamos la nueva.
    // Así nunca quedan varias portadas activas si la segunda operación falla.
    const { error: clearError } = await supabase
      .from("evento_media")
      .update({ is_cover: false })
      .eq("evento_id", data.eventoId)
      .neq("id", data.mediaRelationId);

    if (clearError) {
      logEventError("Error retirando portadas anteriores", clearError);
      throw new Error("No se pudieron actualizar las portadas anteriores");
    }

    const { data: updated, error: coverError } = await supabase
      .from("evento_media")
      .update({ is_cover: true })
      .eq("id", data.mediaRelationId)
      .eq("evento_id", data.eventoId)
      .select("id, is_cover")
      .maybeSingle();

    if (coverError || !updated) {
      logEventError("Error asignando portada", coverError);
      throw new Error("No se pudo establecer la portada");
    }

    return { ok: true };
  });

/* =========================================================
   ADMINISTRADOR: ORDENAR MULTIMEDIA
   ========================================================= */

export const adminUpdateEventMediaOrder = createServerFn({
  method: "POST",
})
  .validator((input: unknown) =>
    authInput
      .extend({
        eventoId: uuidSchema,
        mediaRelationId: uuidSchema,
        orden: z.number().int().min(0).max(999),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const { supabase } = await getAdminClient(data);

    const { data: updated, error } = await supabase
      .from("evento_media")
      .update({ orden: data.orden })
      .eq("id", data.mediaRelationId)
      .eq("evento_id", data.eventoId)
      .select("id")
      .maybeSingle();

    if (error || !updated) {
      logEventError("Error ordenando multimedia", error);
      throw new Error("No se pudo actualizar el orden de la imagen");
    }

    return { ok: true };
  });

/* =========================================================
   ADMINISTRADOR: DESVINCULAR MULTIMEDIA
   No elimina el archivo físico ni media_assets.
   ========================================================= */

export const adminRemoveEventMedia = createServerFn({
  method: "POST",
})
  .validator((input: unknown) =>
    authInput
      .extend({
        eventoId: uuidSchema,
        mediaRelationId: uuidSchema,
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const { supabase } = await getAdminClient(data);

    const { data: removed, error } = await supabase
      .from("evento_media")
      .delete()
      .eq("id", data.mediaRelationId)
      .eq("evento_id", data.eventoId)
      .select("id")
      .maybeSingle();

    if (error || !removed) {
      logEventError("Error desvinculando multimedia", error);
      throw new Error("No se pudo retirar la imagen del evento");
    }

    return { ok: true };
  });

/* =========================================================
   ADMINISTRADOR: ACTIVIDADES
   ========================================================= */

export const adminSaveEventActivity = createServerFn({
  method: "POST",
})
  .validator((input: unknown) => activityInput.parse(input))
  .handler(async ({ data }) => {
    const { supabase } = await getAdminClient(data);

    const payload = {
      evento_id: data.eventoId,
      fecha: data.fecha,
      hora_inicio: data.horaInicio,
      hora_fin: data.horaFin ?? null,
      titulo: data.titulo,
      tipo: data.tipo,
      lugar: data.lugar,
      descripcion: data.descripcion,
      precio_cop: data.precioCop ?? null,
      precio_es_oficial: data.precioEsOficial,
      precio_etiqueta: data.precioEtiqueta,
      orden: data.orden,
    };

    if (data.id) {
      const { data: updated, error } = await supabase
        .from("evento_actividades")
        .update(payload)
        .eq("id", data.id)
        .eq("evento_id", data.eventoId)
        .select("*")
        .maybeSingle();

      if (error || !updated) {
        logEventError("Error actualizando actividad", error);
        throw new Error("No se pudo actualizar la actividad");
      }

      return updated;
    }

    const { data: created, error } = await supabase
      .from("evento_actividades")
      .insert(payload)
      .select("*")
      .single();

    if (error || !created) {
      logEventError("Error creando actividad", error);
      throw new Error("No se pudo crear la actividad");
    }

    return created;
  });

export const adminDeleteEventActivity = createServerFn({
  method: "POST",
})
  .validator((input: unknown) =>
    authInput
      .extend({
        id: uuidSchema,
        eventoId: uuidSchema,
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const { supabase } = await getAdminClient(data);

    const { data: deleted, error } = await supabase
      .from("evento_actividades")
      .delete()
      .eq("id", data.id)
      .eq("evento_id", data.eventoId)
      .select("id")
      .maybeSingle();

    if (error || !deleted) {
      logEventError("Error eliminando actividad", error);
      throw new Error("No se pudo eliminar la actividad");
    }

    return { ok: true };
  });

/* =========================================================
   ADMINISTRADOR: GASTRONOMÍA
   ========================================================= */

export const adminSaveEventFood = createServerFn({
  method: "POST",
})
  .validator((input: unknown) => foodInput.parse(input))
  .handler(async ({ data }) => {
    const { supabase } = await getAdminClient(data);

    const payload = {
      evento_id: data.eventoId,
      nombre: data.nombre,
      descripcion: data.descripcion,
      precio_cop: data.precioCop ?? null,
      precio_es_oficial: data.precioEsOficial,
      precio_etiqueta: data.precioEtiqueta,
      vendedor: data.vendedor,
      orden: data.orden,
    };

    if (data.id) {
      const { data: updated, error } = await supabase
        .from("evento_comidas")
        .update(payload)
        .eq("id", data.id)
        .eq("evento_id", data.eventoId)
        .select("*")
        .maybeSingle();

      if (error || !updated) {
        logEventError("Error actualizando gastronomía", error);
        throw new Error("No se pudo actualizar el producto gastronómico");
      }

      return updated;
    }

    const { data: created, error } = await supabase
      .from("evento_comidas")
      .insert(payload)
      .select("*")
      .single();

    if (error || !created) {
      logEventError("Error creando gastronomía", error);
      throw new Error("No se pudo registrar el producto gastronómico");
    }

    return created;
  });

export const adminDeleteEventFood = createServerFn({
  method: "POST",
})
  .validator((input: unknown) =>
    authInput
      .extend({
        id: uuidSchema,
        eventoId: uuidSchema,
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const { supabase } = await getAdminClient(data);

    const { data: deleted, error } = await supabase
      .from("evento_comidas")
      .delete()
      .eq("id", data.id)
      .eq("evento_id", data.eventoId)
      .select("id")
      .maybeSingle();

    if (error || !deleted) {
      logEventError("Error eliminando gastronomía", error);
      throw new Error("No se pudo eliminar el producto gastronómico");
    }

    return { ok: true };
  });
