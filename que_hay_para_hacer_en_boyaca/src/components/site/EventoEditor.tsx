import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { EventoMediaManager } from "@/components/site/EventoMediaManager";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  adminSaveEvent,
  adminSaveEventActivity,
  adminDeleteEventActivity,
  adminSaveEventFood,
  adminDeleteEventFood,
} from "@/lib/api/events.functions";

/* =========================================================
   TIPOS
   ========================================================= */

type SessionTokens = {
  accessToken: string;
  refreshToken: string;
};

type ActivityType =
  | "misa"
  | "ruta_navidad"
  | "musica"
  | "celebracion"
  | "pirotecnia"
  | "juegos"
  | "otro";

type EventoActivity = {
  id: string;
  evento_id: string;
  fecha: string;
  hora_inicio: string;
  hora_fin: string | null;
  titulo: string;
  tipo: ActivityType;
  lugar: string;
  descripcion: string;
  precio_cop: number | null;
  precio_es_oficial: boolean;
  precio_etiqueta: string;
  orden: number;
};

type EventoFood = {
  id: string;
  evento_id: string;
  nombre: string;
  descripcion: string;
  precio_cop: number | null;
  precio_es_oficial: boolean;
  precio_etiqueta: string;
  vendedor: string;
  orden: number;
};

export type EventoAdmin = {
  id: string;
  destino_id: string | null;
  municipio: string;
  slug: string;
  titulo: string;
  resumen: string;
  descripcion: string;
  fecha_inicio: string;
  fecha_fin: string;
  honor: string;
  artistas_posibles: string[];
  es_no_verificado: boolean;
  publicado: boolean;
  evento_actividades: EventoActivity[];
  evento_comidas: EventoFood[];
  evento_media: {
    id: string;
    media_id: string;
    orden: number;
    is_cover: boolean;
    media_assets: {
      id: string;
      media_type: "image" | "video";
      source_url: string | null;
      storage_path: string | null;
      alt_text: string;
      caption: string;
    } | null;
  }[];
};

/* =========================================================
   UTILIDADES
   ========================================================= */

type EditorTab =
  | "general"
  | "imagenes"
  | "actividades"
  | "gastronomia"
  | "informacion"
  | "publicacion";

const TABS: { id: EditorTab; label: string }[] = [
  { id: "general", label: "General" },
  { id: "imagenes", label: "Imágenes" },
  { id: "actividades", label: "Actividades" },
  { id: "gastronomia", label: "Gastronomía" },
  { id: "informacion", label: "Información" },
  { id: "publicacion", label: "Publicación" },
];

function getTokens(session: SessionTokens | null) {
  if (!session) {
    throw new Error("La sesión administrativa expiró");
  }

  return session;
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
  required = false,
  maxLength,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  placeholder?: string;
  required?: boolean;
  maxLength?: number;
}) {
  return (
    <label className="block text-sm">
      {label}
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        required={required}
        maxLength={maxLength}
        className="mt-1 w-full rounded-xl border bg-background p-3 outline-none transition focus:border-primary"
      />
    </label>
  );
}

function TextAreaField({
  label,
  value,
  onChange,
  maxLength,
  rows = 4,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  maxLength?: number;
  rows?: number;
}) {
  return (
    <label className="block text-sm">
      {label}
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        maxLength={maxLength}
        rows={rows}
        className="mt-1 w-full resize-y rounded-xl border bg-background p-3 outline-none transition focus:border-primary"
      />
      {maxLength !== undefined && (
        <span className="mt-1 block text-right text-xs text-muted-foreground">
          {value.length}/{maxLength}
        </span>
      )}
    </label>
  );
}

function TabButton({
  active,
  children,
  onClick,
}: {
  active: boolean;
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`shrink-0 rounded-xl px-3 py-2 text-sm transition ${active
          ? "bg-primary text-primary-foreground"
          : "text-muted-foreground hover:bg-secondary hover:text-foreground"
        }`}
    >
      {children}
    </button>
  );
}

function formatPrice(value: number | null) {
  if (value === null) return "Por confirmar";

  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(value);
}

/* =========================================================
   EDITOR PRINCIPAL
   ========================================================= */

export function EventoEditor({
  evento,
  session,
  onClose,
  onSaved,
}: {
  evento: EventoAdmin | null;
  session: SessionTokens | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [activeTab, setActiveTab] = useState<EditorTab>("general");

  const [eventId, setEventId] = useState<string | null>(
    evento?.id ?? null,
  );

  const [saving, setSaving] = useState(false);

  // INFORMACIÓN GENERAL
  const [titulo, setTitulo] = useState(evento?.titulo ?? "");
  const [municipio, setMunicipio] = useState(evento?.municipio ?? "");
  const [slug, setSlug] = useState(evento?.slug ?? "");
  const [destinoId, setDestinoId] = useState(evento?.destino_id ?? "");
  const [fechaInicio, setFechaInicio] = useState(
    evento?.fecha_inicio ?? "",
  );
  const [fechaFin, setFechaFin] = useState(evento?.fecha_fin ?? "");

  // INFORMACIÓN COMPLEMENTARIA
  const [resumen, setResumen] = useState(evento?.resumen ?? "");
  const [descripcion, setDescripcion] = useState(
    evento?.descripcion ?? "",
  );
  const [honor, setHonor] = useState(evento?.honor ?? "");
  const [artistasText, setArtistasText] = useState(
    evento?.artistas_posibles.join(", ") ?? "",
  );

  // PUBLICACIÓN
  const [esNoVerificado, setEsNoVerificado] = useState(
    evento?.es_no_verificado ?? true,
  );
  const [publicado, setPublicado] = useState(
    evento?.publicado ?? false,
  );

  // ACTIVIDADES
  const [activities, setActivities] = useState<EventoActivity[]>(
    evento?.evento_actividades ?? [],
  );
  const [editingActivity, setEditingActivity] =
    useState<EventoActivity | null>(null);

  const [activityTitle, setActivityTitle] = useState("");
  const [activityDate, setActivityDate] = useState(
    evento?.fecha_inicio ?? "",
  );
  const [activityStart, setActivityStart] = useState("18:00");
  const [activityEnd, setActivityEnd] = useState("");
  const [activityType, setActivityType] =
    useState<ActivityType>("otro");
  const [activityPlace, setActivityPlace] = useState("");
  const [activityDescription, setActivityDescription] = useState("");
  const [activityPrice, setActivityPrice] = useState("");
  const [activityPriceOfficial, setActivityPriceOfficial] =
    useState(false);
  const [activityPriceLabel, setActivityPriceLabel] =
    useState("Por confirmar");

  // GASTRONOMÍA
  const [foods, setFoods] = useState<EventoFood[]>(
    evento?.evento_comidas ?? [],
  );
  const [editingFood, setEditingFood] = useState<EventoFood | null>(
    null,
  );

  const [foodName, setFoodName] = useState("");
  const [foodDescription, setFoodDescription] = useState("");
  const [foodPrice, setFoodPrice] = useState("");
  const [foodPriceOfficial, setFoodPriceOfficial] = useState(false);
  const [foodPriceLabel, setFoodPriceLabel] =
    useState("Precio por confirmar");
  const [foodVendor, setFoodVendor] = useState("");

  /* =========================================================
     GUARDAR EVENTO
     ========================================================= */

  const saveEvent = async () => {
    const auth = getTokens(session);

    if (fechaFin < fechaInicio) {
      throw new Error(
        "La fecha final no puede ser anterior a la inicial",
      );
    }

    const saved = await adminSaveEvent({
      data: {
        ...auth,
        id: eventId ?? undefined,
        destinoId: destinoId.trim() || null,
        municipio,
        slug,
        titulo,
        resumen,
        descripcion,
        fechaInicio,
        fechaFin,
        honor,
        artistas: artistasText
          .split(",")
          .map((artist) => artist.trim())
          .filter(Boolean),
        esNoVerificado,
        publicado,
      },
    });

    setEventId(saved.id);
    return saved;
  };

  const handleSaveEvent = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);

    try {
      const saved = await saveEvent();

      toast.success(
        evento ? "Evento actualizado" : "Evento creado correctamente",
      );

      if (!eventId) {
        setEventId(saved.id);
        toast.info(
          "Ya puedes agregar actividades y gastronomía al evento",
        );
      }
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "No se pudo guardar el evento",
      );
    } finally {
      setSaving(false);
    }
  };

  /* =========================================================
     ACTIVIDADES
     ========================================================= */

  const resetActivityForm = () => {
    setEditingActivity(null);
    setActivityTitle("");
    setActivityDate(fechaInicio || "");
    setActivityStart("18:00");
    setActivityEnd("");
    setActivityType("otro");
    setActivityPlace("");
    setActivityDescription("");
    setActivityPrice("");
    setActivityPriceOfficial(false);
    setActivityPriceLabel("Por confirmar");
  };

  const editActivity = (activity: EventoActivity) => {
    setEditingActivity(activity);
    setActivityTitle(activity.titulo);
    setActivityDate(activity.fecha);
    setActivityStart(activity.hora_inicio.slice(0, 5));
    setActivityEnd(activity.hora_fin?.slice(0, 5) ?? "");
    setActivityType(activity.tipo);
    setActivityPlace(activity.lugar);
    setActivityDescription(activity.descripcion);
    setActivityPrice(
      activity.precio_cop === null
        ? ""
        : String(activity.precio_cop),
    );
    setActivityPriceOfficial(activity.precio_es_oficial);
    setActivityPriceLabel(activity.precio_etiqueta);
  };

  const handleSaveActivity = async (event: FormEvent) => {
    event.preventDefault();

    if (!eventId) {
      toast.error("Primero debes guardar la información general del evento");
      return;
    }

    setSaving(true);

    try {
      const auth = getTokens(session);

      const saved = await adminSaveEventActivity({
        data: {
          ...auth,
          id: editingActivity?.id,
          eventoId: eventId,
          fecha: activityDate,
          horaInicio: activityStart,
          horaFin: activityEnd || null,
          titulo: activityTitle,
          tipo: activityType,
          lugar: activityPlace,
          descripcion: activityDescription,
          precioCop: activityPrice.trim()
            ? Number(activityPrice)
            : null,
          precioEsOficial: activityPriceOfficial,
          precioEtiqueta: activityPriceLabel,
          orden: editingActivity?.orden ?? activities.length,
        },
      });

      setActivities((current) => {
        const exists = current.some((item) => item.id === saved.id);

        if (exists) {
          return current.map((item) =>
            item.id === saved.id
              ? (saved as EventoActivity)
              : item,
          );
        }

        return [...current, saved as EventoActivity];
      });

      resetActivityForm();
      toast.success("Actividad guardada");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "No se pudo guardar la actividad",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteActivity = async (activity: EventoActivity) => {
    if (!eventId) return;

    if (!window.confirm(`¿Eliminar la actividad "${activity.titulo}"?`)) {
      return;
    }

    try {
      await adminDeleteEventActivity({
        data: {
          ...getTokens(session),
          id: activity.id,
          eventoId: eventId,
        },
      });

      setActivities((current) =>
        current.filter((item) => item.id !== activity.id),
      );

      if (editingActivity?.id === activity.id) {
        resetActivityForm();
      }

      toast.success("Actividad eliminada");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "No se pudo eliminar la actividad",
      );
    }
  };

  /* =========================================================
     GASTRONOMÍA
     ========================================================= */

  const resetFoodForm = () => {
    setEditingFood(null);
    setFoodName("");
    setFoodDescription("");
    setFoodPrice("");
    setFoodPriceOfficial(false);
    setFoodPriceLabel("Precio por confirmar");
    setFoodVendor("");
  };

  const editFood = (food: EventoFood) => {
    setEditingFood(food);
    setFoodName(food.nombre);
    setFoodDescription(food.descripcion);
    setFoodPrice(
      food.precio_cop === null ? "" : String(food.precio_cop),
    );
    setFoodPriceOfficial(food.precio_es_oficial);
    setFoodPriceLabel(food.precio_etiqueta);
    setFoodVendor(food.vendedor);
  };

  const handleSaveFood = async (event: FormEvent) => {
    event.preventDefault();

    if (!eventId) {
      toast.error("Primero debes guardar la información general del evento");
      return;
    }

    setSaving(true);

    try {
      const saved = await adminSaveEventFood({
        data: {
          ...getTokens(session),
          id: editingFood?.id,
          eventoId: eventId,
          nombre: foodName,
          descripcion: foodDescription,
          precioCop: foodPrice.trim() ? Number(foodPrice) : null,
          precioEsOficial: foodPriceOfficial,
          precioEtiqueta: foodPriceLabel,
          vendedor: foodVendor,
          orden: editingFood?.orden ?? foods.length,
        },
      });

      setFoods((current) => {
        const exists = current.some((item) => item.id === saved.id);

        if (exists) {
          return current.map((item) =>
            item.id === saved.id ? (saved as EventoFood) : item,
          );
        }

        return [...current, saved as EventoFood];
      });

      resetFoodForm();
      toast.success("Producto gastronómico guardado");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "No se pudo guardar el producto",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteFood = async (food: EventoFood) => {
    if (!eventId) return;

    if (!window.confirm(`¿Eliminar "${food.nombre}"?`)) {
      return;
    }

    try {
      await adminDeleteEventFood({
        data: {
          ...getTokens(session),
          id: food.id,
          eventoId: eventId,
        },
      });

      setFoods((current) =>
        current.filter((item) => item.id !== food.id),
      );

      if (editingFood?.id === food.id) {
        resetFoodForm();
      }

      toast.success("Producto eliminado");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "No se pudo eliminar el producto",
      );
    }
  };

  /* =========================================================
     CERRAR Y FINALIZAR
     ========================================================= */

  const handleFinish = async () => {
    setSaving(true);

    try {
      if (!eventId) {
        await saveEvent();
      } else {
        await saveEvent();
      }

      await onSaved();
      toast.success("Cambios guardados correctamente");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "No se pudieron guardar los cambios",
      );
    } finally {
      setSaving(false);
    }
  };

  /* =========================================================
     INTERFAZ
     ========================================================= */

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>
            {evento ? "Editar evento" : "Crear evento"}
          </DialogTitle>

          <DialogDescription>
            Administra la información, programación y contenido del evento.
          </DialogDescription>
        </DialogHeader>

        {/* NAVEGACIÓN DE SECCIONES */}
        <nav
          aria-label="Secciones del editor de eventos"
          className="flex gap-2 overflow-x-auto border-b pb-3"
        >
          {TABS.map((tab) => (
            <TabButton
              key={tab.id}
              active={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </TabButton>
          ))}
        </nav>

        {/* GENERAL */}
        {activeTab === "general" && (
          <form
            onSubmit={handleSaveEvent}
            className="space-y-4 py-2"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Título del evento"
                value={titulo}
                onChange={setTitulo}
                required
                maxLength={180}
              />

              <Field
                label="Municipio"
                value={municipio}
                onChange={setMunicipio}
                required
                maxLength={150}
              />

              <Field
                label="Slug"
                value={slug}
                onChange={(value) =>
                  setSlug(
                    value
                      .toLowerCase()
                      .trim()
                      .replace(/\s+/g, "-")
                      .replace(/[^a-z0-9-]/g, ""),
                  )
                }
                placeholder="festival-de-verano"
                required
                maxLength={180}
              />

              <Field
                label="ID del destino relacionado"
                value={destinoId}
                onChange={setDestinoId}
                placeholder="UUID del destino (opcional)"
              />

              <Field
                label="Fecha de inicio"
                type="date"
                value={fechaInicio}
                onChange={setFechaInicio}
                required
              />

              <Field
                label="Fecha de finalización"
                type="date"
                value={fechaFin}
                onChange={setFechaFin}
                required
              />
            </div>

            <p className="text-xs text-muted-foreground">
              El ID del destino es opcional. Si se proporciona, debe
              corresponder a un destino existente en Supabase.
            </p>

            <Button type="submit" disabled={saving}>
              {saving ? "Guardando…" : "Guardar información general"}
            </Button>
          </form>
        )}

        {/* IMÁGENES */}
        {eventId ? (
          <section
            className={
              activeTab === "imagenes"
                ? "space-y-4 py-3"
                : "hidden"
            }
            aria-hidden={activeTab !== "imagenes"}
          >
            <EventoMediaManager
              eventoId={eventId}
              session={session}
              media={evento?.evento_media ?? []}
            />
          </section>
        ) : (
          activeTab === "imagenes" && (
            <section className="space-y-4 py-3">
              <div>
                <h3 className="font-medium">Multimedia del evento</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Adjunta fotografías y selecciona la portada del evento.
                </p>
              </div>

              <div className="rounded-2xl border border-dashed p-6 text-center">
                <p className="text-sm text-muted-foreground">
                  Guarda primero la información general del evento
                  para habilitar la carga de imágenes.
                </p>

                <Button
                  type="button"
                  onClick={() => setActiveTab("general")}
                >
                  Ir a información general
                </Button>
              </div>
            </section>
          )
        )}

        {!eventId ? (
          <div className="rounded-2xl border border-dashed p-6 text-center">
            <p className="text-sm text-muted-foreground">
              Guarda primero el evento para poder asociarle imágenes
              y videos.
            </p>
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed p-6">
            <p className="text-sm text-muted-foreground">
              El evento ya está creado. La gestión de archivos,
              portadas, orden y asociaciones se conectará con
              `EventoMediaManager.tsx` en el siguiente paso.
            </p>

            <p className="mt-2 text-xs text-muted-foreground">
              ID del evento: {eventId}
            </p>

            <p className="mt-2 text-xs text-muted-foreground">
              Archivos asociados: {evento?.evento_media.length ?? 0}
            </p>
          </div>
        )}
      </section>
        )}

      {/* ACTIVIDADES */}
      {activeTab === "actividades" && (
        <section className="space-y-5 py-2">
          <div>
            <h3 className="font-medium">Programación de actividades</h3>
            <p className="text-sm text-muted-foreground">
              Registra horarios, lugares y precios de las actividades.
            </p>
          </div>

          {!eventId && (
            <p className="rounded-xl bg-secondary p-3 text-sm">
              Primero guarda el evento en la pestaña General.
            </p>
          )}

          <form
            onSubmit={handleSaveActivity}
            className="space-y-3 rounded-2xl border p-4"
          >
            <h4 className="text-sm font-medium">
              {editingActivity ? "Editar actividad" : "Nueva actividad"}
            </h4>

            <Field
              label="Nombre de la actividad"
              value={activityTitle}
              onChange={setActivityTitle}
              required
              maxLength={180}
            />

            <div className="grid gap-3 sm:grid-cols-2">
              <Field
                label="Fecha"
                type="date"
                value={activityDate}
                onChange={setActivityDate}
                required
              />

              <label className="block text-sm">
                Tipo de actividad
                <select
                  value={activityType}
                  onChange={(event) =>
                    setActivityType(event.target.value as ActivityType)
                  }
                  className="mt-1 w-full rounded-xl border bg-background p-3"
                >
                  <option value="misa">Misa</option>
                  <option value="ruta_navidad">Ruta navideña</option>
                  <option value="musica">Música</option>
                  <option value="celebracion">Celebración</option>
                  <option value="pirotecnia">Pirotecnia</option>
                  <option value="juegos">Juegos</option>
                  <option value="otro">Otro</option>
                </select>
              </label>

              <Field
                label="Hora de inicio"
                type="time"
                value={activityStart}
                onChange={setActivityStart}
                required
              />

              <Field
                label="Hora de finalización (opcional)"
                type="time"
                value={activityEnd}
                onChange={setActivityEnd}
              />

              <Field
                label="Lugar"
                value={activityPlace}
                onChange={setActivityPlace}
                maxLength={250}
              />

              <Field
                label="Precio en COP (opcional)"
                type="number"
                value={activityPrice}
                onChange={setActivityPrice}
                placeholder="Ej. 15000"
              />
            </div>

            <TextAreaField
              label="Descripción"
              value={activityDescription}
              onChange={setActivityDescription}
              maxLength={1000}
            />

            <Field
              label="Etiqueta del precio"
              value={activityPriceLabel}
              onChange={setActivityPriceLabel}
              maxLength={180}
            />

            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={activityPriceOfficial}
                onChange={(event) =>
                  setActivityPriceOfficial(event.target.checked)
                }
              />
              Precio confirmado como oficial
            </label>

            <div className="flex flex-wrap gap-2">
              <Button
                type="submit"
                disabled={saving || !eventId}
              >
                {saving
                  ? "Guardando…"
                  : editingActivity
                    ? "Actualizar actividad"
                    : "Agregar actividad"}
              </Button>

              {editingActivity && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={resetActivityForm}
                >
                  Cancelar edición
                </Button>
              )}
            </div>
          </form>

          <div className="space-y-2">
            {activities.map((activity) => (
              <article
                key={activity.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3"
              >
                <div className="min-w-0">
                  <p className="font-medium">{activity.titulo}</p>
                  <p className="text-xs text-muted-foreground">
                    {activity.fecha} · {activity.hora_inicio.slice(0, 5)}
                    {activity.hora_fin
                      ? ` a ${activity.hora_fin.slice(0, 5)}`
                      : ""}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatPrice(activity.precio_cop)}
                  </p>
                </div>

                <div className="flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => editActivity(activity)}
                  >
                    Editar
                  </Button>

                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    onClick={() => void handleDeleteActivity(activity)}
                  >
                    Eliminar
                  </Button>
                </div>
              </article>
            ))}

            {activities.length === 0 && (
              <p className="py-5 text-center text-sm text-muted-foreground">
                Todavía no hay actividades registradas.
              </p>
            )}
          </div>
        </section>
      )}

      {/* GASTRONOMÍA */}
      {activeTab === "gastronomia" && (
        <section className="space-y-5 py-2">
          <div>
            <h3 className="font-medium">Gastronomía del evento</h3>
            <p className="text-sm text-muted-foreground">
              Registra comidas, precios y vendedores disponibles.
            </p>
          </div>

          {!eventId && (
            <p className="rounded-xl bg-secondary p-3 text-sm">
              Primero guarda el evento en la pestaña General.
            </p>
          )}

          <form
            onSubmit={handleSaveFood}
            className="space-y-3 rounded-2xl border p-4"
          >
            <h4 className="text-sm font-medium">
              {editingFood ? "Editar producto" : "Nuevo producto"}
            </h4>

            <Field
              label="Nombre del producto"
              value={foodName}
              onChange={setFoodName}
              required
              maxLength={180}
            />

            <div className="grid gap-3 sm:grid-cols-2">
              <Field
                label="Precio en COP (opcional)"
                type="number"
                value={foodPrice}
                onChange={setFoodPrice}
                placeholder="Ej. 12000"
              />

              <Field
                label="Vendedor"
                value={foodVendor}
                onChange={setFoodVendor}
                maxLength={180}
              />
            </div>

            <TextAreaField
              label="Descripción"
              value={foodDescription}
              onChange={setFoodDescription}
              maxLength={500}
            />

            <Field
              label="Etiqueta del precio"
              value={foodPriceLabel}
              onChange={setFoodPriceLabel}
              maxLength={180}
            />

            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={foodPriceOfficial}
                onChange={(event) =>
                  setFoodPriceOfficial(event.target.checked)
                }
              />
              Precio confirmado como oficial
            </label>

            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={saving || !eventId}>
                {saving
                  ? "Guardando…"
                  : editingFood
                    ? "Actualizar producto"
                    : "Agregar producto"}
              </Button>

              {editingFood && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={resetFoodForm}
                >
                  Cancelar edición
                </Button>
              )}
            </div>
          </form>

          <div className="space-y-2">
            {foods.map((food) => (
              <article
                key={food.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3"
              >
                <div className="min-w-0">
                  <p className="font-medium">{food.nombre}</p>
                  <p className="text-xs text-muted-foreground">
                    {food.vendedor || "Vendedor sin especificar"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatPrice(food.precio_cop)}
                  </p>
                </div>

                <div className="flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => editFood(food)}
                  >
                    Editar
                  </Button>

                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    onClick={() => void handleDeleteFood(food)}
                  >
                    Eliminar
                  </Button>
                </div>
              </article>
            ))}

            {foods.length === 0 && (
              <p className="py-5 text-center text-sm text-muted-foreground">
                Todavía no hay productos gastronómicos registrados.
              </p>
            )}
          </div>
        </section>
      )}

      {/* INFORMACIÓN */}
      {activeTab === "informacion" && (
        <section className="space-y-4 py-2">
          <div>
            <h3 className="font-medium">Información complementaria</h3>
            <p className="text-sm text-muted-foreground">
              Contenido descriptivo que se mostrará en la información
              pública del evento.
            </p>
          </div>

          <TextAreaField
            label="Resumen"
            value={resumen}
            onChange={setResumen}
            maxLength={500}
            rows={3}
          />

          <TextAreaField
            label="Descripción completa"
            value={descripcion}
            onChange={setDescripcion}
            maxLength={5000}
            rows={7}
          />

          <Field
            label="Honor o reconocimiento"
            value={honor}
            onChange={setHonor}
            maxLength={300}
            placeholder="Información adicional del evento"
          />

          <TextAreaField
            label="Artistas posibles (separados por coma)"
            value={artistasText}
            onChange={setArtistasText}
            rows={3}
          />

          <Button
            type="button"
            disabled={saving}
            onClick={() => {
              setSaving(true);
              void saveEvent()
                .then(() => toast.success("Información actualizada"))
                .catch((error: unknown) =>
                  toast.error(
                    error instanceof Error
                      ? error.message
                      : "No se pudo guardar la información",
                  ),
                )
                .finally(() => setSaving(false));
            }}
          >
            {saving ? "Guardando…" : "Guardar información"}
          </Button>
        </section>
      )}

      {/* PUBLICACIÓN */}
      {activeTab === "publicacion" && (
        <section className="space-y-5 py-3">
          <div>
            <h3 className="font-medium">Estado de publicación</h3>
            <p className="text-sm text-muted-foreground">
              Controla si el evento puede aparecer en el contenido público.
            </p>
          </div>

          <label className="flex items-start gap-3 rounded-2xl border p-4">
            <input
              type="checkbox"
              checked={esNoVerificado}
              onChange={(event) =>
                setEsNoVerificado(event.target.checked)
              }
              className="mt-1"
            />

            <span>
              <span className="block text-sm font-medium">
                Evento no verificado
              </span>
              <span className="mt-1 block text-xs text-muted-foreground">
                Indica que la información del evento todavía no ha sido
                confirmada oficialmente.
              </span>
            </span>
          </label>

          <label className="flex items-start gap-3 rounded-2xl border p-4">
            <input
              type="checkbox"
              checked={publicado}
              onChange={(event) => setPublicado(event.target.checked)}
              className="mt-1"
            />

            <span>
              <span className="block text-sm font-medium">
                Publicar evento
              </span>
              <span className="mt-1 block text-xs text-muted-foreground">
                Permite que el evento sea visible mediante la consulta
                pública, siempre que cumpla las condiciones de lectura
                existentes.
              </span>
            </span>
          </label>

          <div className="rounded-xl bg-secondary p-4 text-sm">
            <p>
              Estado:{" "}
              <strong>
                {publicado ? "Publicado" : "Borrador"}
              </strong>
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Verificación:{" "}
              {esNoVerificado ? "Pendiente de confirmar" : "Verificado"}
            </p>
          </div>

          <Button
            type="button"
            disabled={saving}
            onClick={() => void handleFinish()}
          >
            {saving ? "Guardando…" : "Guardar y finalizar"}
          </Button>
        </section>
      )}

      <DialogFooter className="flex-col gap-2 sm:flex-row">
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          disabled={saving}
        >
          Cerrar
        </Button>

        <Button
          type="button"
          onClick={() => void handleFinish()}
          disabled={saving}
        >
          {saving ? "Guardando…" : "Guardar cambios"}
        </Button>
      </DialogFooter>
    </DialogContent>
    </Dialog >
  );
}