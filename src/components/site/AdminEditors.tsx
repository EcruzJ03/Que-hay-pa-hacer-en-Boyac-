import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  adminDeleteSlide,
  adminAttachDestinoMedia,
  adminSaveSlide,
  adminUpdateDestino,
  adminUploadMedia,
  type Destino,
  type Slide,
} from "@/lib/api/content.functions";

/* ARCHIVO QUE PERMITE QUE LOS ADMIN EDITEN, PUEDEN EDITAR LA MULTIMEDIA DE TODO EL SISTEMA INCLUYE CARRUSEL DEL HEADER PORTADAS DE LOS DESTINOS Y SU MULTIMEDIA CORRESPONDIENTE PARA VLOS DETALLES APARTE DE MODIFICAR INFORMACION*/

//ACCES TOKEN
type SessionTokens = { accessToken: string; refreshToken: string };
type UploadPayload = {
  fileName: string;
  mimeType: "image/png" | "image/jpeg" | "image/webp" | "video/mp4" | "video/webm";
  base64: string;
  durationSeconds: number | null;
};
//ARCHIVOS EN BASE 64
function fileAsBase64(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      typeof reader.result === "string"
        ? resolve(reader.result)
        : reject(new Error("Archivo inválido"));
    reader.onerror = () => reject(new Error("No se pudo leer el archivo"));
    reader.readAsDataURL(file);
  });
}
// ARCHIVOS DE VIDEOS DE MAXIMO 10 SEGUNDOS.
function videoDuration(file: File) {
  return new Promise<number>((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.preload = "metadata";
    video.onloadedmetadata = () => {
      URL.revokeObjectURL(url);
      resolve(video.duration);
    };
    video.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("No se pudo leer la duración del video"));
    };
    video.src = url;
  });
}
// SINCRONIZACION EN TIEMPO REAL DESDE LA BASE DE DATOS
async function validateUpload(file: File): Promise<UploadPayload> {
  const allowed = ["image/png", "image/jpeg", "image/webp", "video/mp4", "video/webm"] as const;
  if (!allowed.includes(file.type as (typeof allowed)[number])) {
    throw new Error("Formato no permitido. Use PNG, JPG, WebP, MP4 o WebM."); //rechaza formatos agenos al exigido
  }
  const isVideo = file.type.startsWith("video/");
  const max = isVideo ? 25 * 1024 * 1024 : 8 * 1024 * 1024;
  if (file.size > max) {
    throw new Error(
      isVideo ? "El video debe pesar máximo 25 MB" : "La imagen debe pesar máximo 8 MB",
    ); //PESO MAXIMO PERMITIDO PARA IMAGEN/VIDEO
  }
  const durationSeconds = isVideo ? await videoDuration(file) : null;
  if (durationSeconds !== null && (!Number.isFinite(durationSeconds) || durationSeconds > 10)) {
    throw new Error("El reel debe durar máximo 10 segundos"); //EXEPCION QUE SE LANZA CUANDO EL VIDEO PASA LOS 10 SEGUNDOS
  }
  return {
    fileName: file.name,
    mimeType: file.type as UploadPayload["mimeType"],
    base64: await fileAsBase64(file),
    durationSeconds,
  };
}
//FIN DE LA SECCION
function tokens(session: SessionTokens | null) {
  if (!session) throw new Error("La sesión administrativa expiró");
  return session;
} //LA SECCION EXPIRA

function Field({
  label,
  value,
  onChange,
  multiline = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  multiline?: boolean;
}) {
  return (
    <label className="block text-sm">
      {label}
      {multiline ? (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="mt-1 min-h-24 w-full rounded-xl border bg-background p-3"
        />
      ) : (
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="mt-1 w-full rounded-xl border bg-background p-3"
        />
      )}
    </label>
  );
}
// EDITAR DESTINOS
export function DestinoEditor({
  destino,
  session,
  onClose,
  onSaved,
}: {
  destino: Destino;
  session: SessionTokens | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [nombre, setNombre] = useState(destino.nombre);
  const [descripcion, setDescripcion] = useState(destino.descripcion);
  const [imagenUrl, setImagenUrl] = useState(destino.imagen_url ?? "");
  const [file, setFile] = useState<File | null>(null);
  const [detailFiles, setDetailFiles] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      const auth = tokens(session);
      let nextImage = imagenUrl || null;
      if (file) {
        const uploaded = await adminUploadMedia({
          data: { ...auth, ...(await validateUpload(file)) },
        });
        if (uploaded.mediaType !== "image")
          throw new Error("La imagen del municipio debe ser una imagen");
        nextImage = uploaded.url;
      }
      await adminUpdateDestino({
        data: {
          ...auth,
          id: destino.id,
          nombre,
          descripcion,
          imagen_url: nextImage,
          is_verified: destino.is_verified,
        },
      });
      for (const [index, detailFile] of detailFiles.entries()) {
        await adminAttachDestinoMedia({
          data: {
            ...auth,
            destinoId: destino.id,
            orden: index,
            ...(await validateUpload(detailFile)),
          },
        });
      }
      toast.success("Destino actualizado");
      await onSaved();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo actualizar el destino");
    } finally {
      setSaving(false);
    }
  };
  // HTML Y IU.
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92svh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Editar {destino.nombre}</DialogTitle>
          <DialogDescription>
            Actualice la información y la imagen publicada del municipio.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <Field label="Nombre" value={nombre} onChange={setNombre} />
          <Field label="Descripción" value={descripcion} onChange={setDescripcion} multiline />
          <label className="block text-sm">
            Nueva imagen
            <input
              className="mt-1 block w-full rounded-xl border p-2 text-sm"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
            <span className="mt-1 block text-xs text-muted-foreground">
              PNG, JPG o WebP · máximo 8 MB.
            </span>
          </label>
          <label className="block text-sm">
            Galería del detalle
            <input
              className="mt-1 block w-full rounded-xl border p-2 text-sm"
              type="file"
              multiple
              accept="image/png,image/jpeg,image/webp,video/mp4,video/webm"
              onChange={(e) => setDetailFiles(Array.from(e.target.files ?? []))}
            />
            <span className="mt-1 block text-xs text-muted-foreground">
              Imágenes o clips MP4/WebM de máximo 10 segundos. Se mostrarán en el detalle del
              destino.
            </span>
          </label>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Guardando…" : "Guardar cambios"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function SlideEditor({
  slide,
  session,
  onClose,
  onSaved,
}: {
  slide: Slide | null;
  session: SessionTokens | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [titulo, setTitulo] = useState(slide?.titulo ?? "Nuevo slide");
  const [subtitulo, setSubtitulo] = useState(slide?.subtitulo ?? "");
  const [mediaUrl, setMediaUrl] = useState(slide?.media_url ?? "");
  const [mediaType, setMediaType] = useState<"image" | "video">(
    slide?.media_type === "video" ? "video" : "image",
  );
  const [orden, setOrden] = useState(slide?.orden ?? 0);
  const [activo, setActivo] = useState(slide?.activo ?? true);
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      const auth = tokens(session);
      if (file) {
        const payload = await validateUpload(file);
        const uploaded = await adminUploadMedia({ data: { ...auth, ...payload } });
        setMediaUrl(uploaded.url);
        setMediaType(uploaded.mediaType as "image" | "video");
        await adminSaveSlide({
          data: {
            ...auth,
            id: slide?.id,
            titulo,
            subtitulo,
            media_url: uploaded.url,
            media_type: uploaded.mediaType,
            orden,
            activo,
          },
        });
      } else {
        if (!mediaUrl) throw new Error("Seleccione un archivo multimedia");
        await adminSaveSlide({
          data: {
            ...auth,
            id: slide?.id,
            titulo,
            subtitulo,
            media_url: mediaUrl,
            media_type: mediaType,
            orden,
            activo,
          },
        });
      }
      toast.success(slide ? "Slide actualizado" : "Slide creado");
      await onSaved();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo guardar el slide");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!slide) return;
    setSaving(true);
    try {
      await adminDeleteSlide({ data: { ...tokens(session), id: slide.id } });
      toast.success("Slide eliminado");
      await onSaved();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo eliminar el slide");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92svh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{slide ? "Editar hero carrusel" : "Nuevo hero carrusel"}</DialogTitle>
          <DialogDescription>
            Las imágenes aceptan PNG, JPG y WebP. Los reels aceptan MP4 o WebM de hasta 10 segundos.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <Field label="Título" value={titulo} onChange={setTitulo} />
          <Field label="Subtítulo" value={subtitulo} onChange={setSubtitulo} multiline />
          <label className="block text-sm">
            Imagen o reel
            <input
              className="mt-1 block w-full rounded-xl border p-2 text-sm"
              type="file"
              accept="image/png,image/jpeg,image/webp,video/mp4,video/webm"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
            <span className="mt-1 block text-xs text-muted-foreground">
              Imagen: máximo 8 MB · video: máximo 25 MB y 10 segundos.
            </span>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-sm">
              Orden
              <input
                type="number"
                min={0}
                max={999}
                value={orden}
                onChange={(e) => setOrden(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border bg-background p-3"
              />
            </label>
            <label className="flex items-center gap-2 self-end pb-3 text-sm">
              <input
                type="checkbox"
                checked={activo}
                onChange={(e) => setActivo(e.target.checked)}
              />{" "}
              Publicado
            </label>
          </div>
          <DialogFooter>
            {slide && (
              <Button
                type="button"
                variant="destructive"
                onClick={() => void remove()}
                disabled={saving}
              >
                Eliminar
              </Button>
            )}
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Guardando…" : "Guardar slide"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
