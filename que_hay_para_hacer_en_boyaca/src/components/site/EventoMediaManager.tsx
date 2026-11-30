
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  adminAttachEventMedia,
  adminSetEventMediaCover,
  adminUpdateEventMediaOrder,
  adminRemoveEventMedia,
} from "@/lib/api/events.functions";

/* =========================================================
   TIPOS
   ========================================================= */

type SessionTokens = {
  accessToken: string;
  refreshToken: string;
};

type MediaAsset = {
  id: string;
  media_type: "image" | "video";
  source_url: string | null;
  storage_path: string | null;
  alt_text: string;
  caption: string;
};

type EventoMediaRelation = {
  id: string;
  evento_id: string;
  media_id: string;
  orden: number;
  is_cover: boolean;
  media_assets: MediaAsset | null;
};

type MediaItem = {
  id: string;
  evento_id: string;
  media_id: string;
  orden: number;
  is_cover: boolean;
  media_type: "image" | "video";
  url: string;
  alt_text: string;
  caption: string;
};

type UploadPayload = {
  fileName: string;
  mimeType:
    | "image/png"
    | "image/jpeg"
    | "image/webp"
    | "video/mp4"
    | "video/webm";
  base64: string;
  durationSeconds: number | null;
};

/* =========================================================
   ARCHIVOS
   ========================================================= */

function fileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("No se pudo leer el archivo"));
      }
    };

    reader.onerror = () => {
      reject(new Error("Error leyendo el archivo"));
    };

    reader.readAsDataURL(file);
  });
}

function videoDuration(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");

    video.preload = "metadata";

    video.onloadedmetadata = () => {
      const duration = video.duration;
      URL.revokeObjectURL(url);

      if (!Number.isFinite(duration)) {
        reject(new Error("No se pudo determinar la duración del video"));
        return;
      }

      resolve(duration);
    };

    video.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("No se pudo leer la duración del video"));
    };

    video.src = url;
  });
}

async function validateUpload(file: File): Promise<UploadPayload> {
  const allowed = [
    "image/png",
    "image/jpeg",
    "image/webp",
    "video/mp4",
    "video/webm",
  ] as const;

  if (!allowed.includes(file.type as (typeof allowed)[number])) {
    throw new Error(
      "Formato no permitido. Usa PNG, JPG, WebP, MP4 o WebM.",
    );
  }

  const isVideo = file.type.startsWith("video/");
  const maxSize = isVideo
    ? 25 * 1024 * 1024
    : 8 * 1024 * 1024;

  if (file.size === 0) {
    throw new Error("El archivo está vacío");
  }

  if (file.size > maxSize) {
    throw new Error(
      isVideo
        ? "El video debe pesar máximo 25 MB"
        : "La imagen debe pesar máximo 8 MB",
    );
  }

  const durationSeconds = isVideo
    ? await videoDuration(file)
    : null;

  if (
    durationSeconds !== null &&
    (!Number.isFinite(durationSeconds) || durationSeconds > 10)
  ) {
    throw new Error("El video debe durar máximo 10 segundos");
  }

  return {
    fileName: file.name,
    mimeType: file.type as UploadPayload["mimeType"],
    base64: await fileAsBase64(file),
    durationSeconds,
  };
}

/* =========================================================
   NORMALIZACIÓN
   ========================================================= */

function normalizeMedia(
  relations: EventoMediaRelation[],
): MediaItem[] {
  return relations
    .filter(
      (
        relation,
      ): relation is EventoMediaRelation & {
        media_assets: MediaAsset;
      } => relation.media_assets !== null,
    )
    .map((relation) => ({
      id: relation.id,
      evento_id: relation.evento_id,
      media_id: relation.media_id,
      orden: relation.orden,
      is_cover: relation.is_cover,
      media_type: relation.media_assets.media_type,
      url: relation.media_assets.source_url ?? "",
      alt_text: relation.media_assets.alt_text ?? "",
      caption: relation.media_assets.caption ?? "",
    }))
    .filter((item) => item.url.length > 0)
    .sort((a, b) => a.orden - b.orden);
}

function getTokens(session: SessionTokens | null) {
  if (!session) {
    throw new Error("La sesión administrativa expiró");
  }

  return session;
}

/* =========================================================
   COMPONENTE
   ========================================================= */

export function EventoMediaManager({
  eventoId,
  session,
  media,
  onChanged,
}: {
  eventoId: string;
  session: SessionTokens | null;
  media: EventoMediaRelation[];
  onChanged?: () => Promise<void>;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [items, setItems] = useState<MediaItem[]>(() =>
    normalizeMedia(media),
  );

  const [uploading, setUploading] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);

  const [altText, setAltText] = useState("");
  const [caption, setCaption] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    setItems(normalizeMedia(media));
  }, [media]);

  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl(null);
      return;
    }

    const url = URL.createObjectURL(selectedFile);
    setPreviewUrl(url);

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [selectedFile]);

  const isVideo = selectedFile?.type.startsWith("video/") ?? false;

  /* =======================================================
     SELECCIONAR ARCHIVO
     ======================================================= */

  const handleFileSelection = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0] ?? null;

    setSelectedFile(file);
    setAltText("");
    setCaption("");

    if (!file) return;

    const allowed = [
      "image/png",
      "image/jpeg",
      "image/webp",
      "video/mp4",
      "video/webm",
    ];

    if (!allowed.includes(file.type)) {
      toast.error("Formato de archivo no permitido");
      setSelectedFile(null);
      event.target.value = "";
      return;
    }

    const maxSize = file.type.startsWith("video/")
      ? 25 * 1024 * 1024
      : 8 * 1024 * 1024;

    if (file.size === 0 || file.size > maxSize) {
      toast.error(
        file.type.startsWith("video/")
          ? "El video debe pesar máximo 25 MB"
          : "La imagen debe pesar máximo 8 MB",
      );

      setSelectedFile(null);
      event.target.value = "";
    }
  };

  /* =======================================================
     SUBIR MULTIMEDIA
     ======================================================= */

  const handleUpload = async () => {
    if (!selectedFile) {
      toast.error("Selecciona primero un archivo");
      return;
    }

    setUploading(true);

    try {
      const auth = getTokens(session);
      const payload = await validateUpload(selectedFile);

      const result = await adminAttachEventMedia({
        data: {
          ...auth,
          eventoId,
          fileName: payload.fileName,
          mimeType: payload.mimeType,
          base64: payload.base64,
          durationSeconds: payload.durationSeconds,
          altText: altText.trim(),
          caption: caption.trim(),
          orden: items.length,
        },
      });

      const newItem: MediaItem = {
        id: result.id,
        evento_id: eventoId,
        media_id: result.mediaId,
        orden: result.orden,
        is_cover: result.isCover,
        media_type: result.mediaType,
        url: result.url,
        alt_text: altText.trim(),
        caption: caption.trim(),
      };

      setItems((current) =>
        [...current, newItem].sort((a, b) => a.orden - b.orden),
      );

      setSelectedFile(null);
      setAltText("");
      setCaption("");

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      toast.success("Multimedia asociada al evento");

      await onChanged?.();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "No se pudo subir la multimedia",
      );
    } finally {
      setUploading(false);
    }
  };

  /* =======================================================
     ESTABLECER PORTADA
     ======================================================= */

  const handleSetCover = async (item: MediaItem) => {
    setProcessingId(item.id);

    try {
      await adminSetEventMediaCover({
        data: {
          ...getTokens(session),
          eventoId,
          mediaRelationId: item.id,
        },
      });

      setItems((current) =>
        current.map((mediaItem) => ({
          ...mediaItem,
          is_cover: mediaItem.id === item.id,
        })),
      );

      toast.success("Portada actualizada");

      await onChanged?.();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "No se pudo establecer la portada",
      );
    } finally {
      setProcessingId(null);
    }
  };

  /* =======================================================
     CAMBIAR ORDEN
     ======================================================= */

  const handleMove = async (
    item: MediaItem,
    direction: -1 | 1,
  ) => {
    const currentIndex = items.findIndex(
      (mediaItem) => mediaItem.id === item.id,
    );

    const targetIndex = currentIndex + direction;

    if (
      currentIndex < 0 ||
      targetIndex < 0 ||
      targetIndex >= items.length
    ) {
      return;
    }

    const updated = [...items];

    [updated[currentIndex], updated[targetIndex]] = [
      updated[targetIndex],
      updated[currentIndex],
    ];

    const normalized = updated.map((mediaItem, index) => ({
      ...mediaItem,
      orden: index,
    }));

    setProcessingId(item.id);

    try {
      const auth = getTokens(session);

      await adminUpdateEventMediaOrder({
        data: {
          ...auth,
          eventoId,
          mediaRelationId: item.id,
          orden: targetIndex,
        },
      });

      const otherItem = updated[currentIndex];

      await adminUpdateEventMediaOrder({
        data: {
          ...auth,
          eventoId,
          mediaRelationId: otherItem.id,
          orden: currentIndex,
        },
      });

      setItems(normalized);

      toast.success("Orden actualizado");

      await onChanged?.();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "No se pudo actualizar el orden",
      );
    } finally {
      setProcessingId(null);
    }
  };

  /* =======================================================
     RETIRAR ASOCIACIÓN
     ======================================================= */

  const handleRemove = async (item: MediaItem) => {
    const confirmed = window.confirm(
      "¿Retirar este archivo del evento? El archivo físico permanecerá en el almacenamiento.",
    );

    if (!confirmed) return;

    setProcessingId(item.id);

    try {
      await adminRemoveEventMedia({
        data: {
          ...getTokens(session),
          eventoId,
          mediaRelationId: item.id,
        },
      });

      setItems((current) =>
        current
          .filter((mediaItem) => mediaItem.id !== item.id)
          .map((mediaItem, index) => ({
            ...mediaItem,
            orden: index,
          })),
      );

      toast.success("Archivo retirado del evento");

      await onChanged?.();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "No se pudo retirar el archivo",
      );
    } finally {
      setProcessingId(null);
    }
  };

  /* =======================================================
     INTERFAZ
     ======================================================= */

  return (
    <section className="space-y-5">
      <header>
        <h3 className="font-medium">Multimedia del evento</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Administra fotografías, videos, portada y orden de aparición.
        </p>
      </header>

      {/* SUBIDA */}
      <div className="space-y-4 rounded-2xl border p-4">
        <div>
          <h4 className="text-sm font-medium">Agregar archivo</h4>
          <p className="mt-1 text-xs text-muted-foreground">
            Imágenes de máximo 8 MB y videos de máximo 25 MB y 10 segundos.
          </p>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,video/mp4,video/webm"
          onChange={handleFileSelection}
          disabled={uploading}
          className="block w-full text-sm file:mr-3 file:rounded-xl file:border-0 file:bg-secondary file:px-4 file:py-2 file:text-sm file:font-medium"
        />

        {previewUrl && selectedFile && (
          <div className="overflow-hidden rounded-2xl border bg-secondary">
            {isVideo ? (
              <video
                src={previewUrl}
                controls
                muted
                playsInline
                className="max-h-72 w-full object-contain"
              />
            ) : (
              <img
                src={previewUrl}
                alt="Vista previa del archivo seleccionado"
                className="max-h-72 w-full object-contain"
              />
            )}

            <div className="border-t p-3">
              <p className="truncate text-sm font-medium">
                {selectedFile.name}
              </p>
              <p className="text-xs text-muted-foreground">
                {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
              </p>
            </div>
          </div>
        )}

        <label className="block text-sm">
          Texto alternativo
          <input
            value={altText}
            onChange={(event) => setAltText(event.target.value)}
            maxLength={300}
            placeholder="Describe la imagen para accesibilidad"
            disabled={uploading}
            className="mt-1 w-full rounded-xl border bg-background p-3"
          />
        </label>

        <label className="block text-sm">
          Descripción o pie de foto
          <textarea
            value={caption}
            onChange={(event) => setCaption(event.target.value)}
            maxLength={500}
            rows={3}
            placeholder="Información adicional del archivo"
            disabled={uploading}
            className="mt-1 w-full rounded-xl border bg-background p-3"
          />
        </label>

        <Button
          type="button"
          onClick={() => void handleUpload()}
          disabled={!selectedFile || uploading}
        >
          {uploading ? "Subiendo archivo…" : "Subir y asociar al evento"}
        </Button>
      </div>

      {/* ARCHIVOS ASOCIADOS */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h4 className="text-sm font-medium">
            Archivos asociados
          </h4>

          <span className="rounded-full bg-secondary px-3 py-1 text-xs">
            {items.length} archivos
          </span>
        </div>

        {items.length === 0 ? (
          <div className="rounded-2xl border border-dashed p-8 text-center">
            <p className="text-sm text-muted-foreground">
              Este evento todavía no tiene imágenes ni videos.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {items.map((item, index) => (
              <article
                key={item.id}
                className="overflow-hidden rounded-2xl border bg-card"
              >
                <div className="relative aspect-video bg-secondary">
                  {item.media_type === "video" ? (
                    <video
                      src={item.url}
                      controls
                      muted
                      playsInline
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <img
                      src={item.url}
                      alt={item.alt_text || "Imagen del evento"}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  )}

                  {item.is_cover && (
                    <span className="absolute left-3 top-3 rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground">
                      Portada
                    </span>
                  )}

                  <span className="absolute bottom-3 right-3 rounded-full bg-black/70 px-3 py-1 text-xs text-white">
                    {item.media_type === "video" ? "Video" : "Imagen"}
                  </span>
                </div>

                <div className="space-y-3 p-3">
                  <div>
                    <p className="line-clamp-2 text-sm font-medium">
                      {item.caption || "Sin descripción"}
                    </p>

                    <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                      {item.alt_text || "Sin texto alternativo"}
                    </p>

                    <p className="mt-1 text-xs text-muted-foreground">
                      Posición: {index + 1}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={index === 0 || processingId !== null}
                      onClick={() => void handleMove(item, -1)}
                    >
                      ↑ Subir
                    </Button>

                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={
                        index === items.length - 1 ||
                        processingId !== null
                      }
                      onClick={() => void handleMove(item, 1)}
                    >
                      ↓ Bajar
                    </Button>
                  </div>

                  <Button
                    type="button"
                    size="sm"
                    variant={item.is_cover ? "secondary" : "outline"}
                    block
                    disabled={item.is_cover || processingId !== null}
                    onClick={() => void handleSetCover(item)}
                  >
                    {item.is_cover
                      ? "Portada actual"
                      : "Establecer como portada"}
                  </Button>

                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    block
                    disabled={processingId !== null}
                    onClick={() => void handleRemove(item)}
                  >
                    Retirar del evento
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
