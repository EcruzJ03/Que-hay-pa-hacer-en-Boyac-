import { useEffect, useState, type FormEvent } from "react";
import { Star, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import { myRutas, saveRutaReview, type CalificacionRuta } from "@/lib/api/content.functions";
import { COMMUNITY_REVIEWS, useLocalData, validReview, type Review } from "@/lib/ui-community";
// MODULO PARA VER Y AGREGAR RESEÑAS EN CUALQUIER PANEL SOBRE UNA RUTA GUARDADA.
//INSERTAR
export function ReviewForm({ target }: { target: string }) {
  const { user } = useAuth();
  const [reviews, save] = useLocalData<Review[]>(COMMUNITY_REVIEWS, []);
  const own = reviews.find((r) => r.userId === user?.id && r.target === target);
  const [stars, setStars] = useState(0);
  const [text, setText] = useState("");
  const [editing, setEditing] = useState(false);
  //NO USUARIO NO SE ERRADICA
  if (!user) return null;
  // SOLO REVIEWS VALIDAS
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!validReview(stars, text)) return;
    save([
      {
        id: own?.id ?? crypto.randomUUID(),
        userId: user.id,
        author: user.name,
        target,
        stars,
        text: text.trim(),
        created: new Date().toISOString(),
      },
      ...reviews.filter((r) => r.id !== own?.id),
    ]);
    setEditing(false);
    toast.success("Reseña guardada");
  };
  //EDITAR TUS PROPIAS REVIEWS
  if (own && !editing) {
    return (
      <div className="space-y-2 border-t pt-4">
        <p className="flex gap-1 text-ochre" aria-label={`${own.stars} de 5 estrellas`}>
          {[1, 2, 3, 4, 5].map((n) => (
            <Star
              key={n}
              className={`h-4 w-4 ${n <= own.stars ? "fill-current" : "text-muted-foreground"}`}
            />
          ))}
        </p>
        <p className="break-words text-sm">{own.text}</p>
        <Button
          variant="link"
          size="sm"
          onClick={() => {
            setStars(own.stars);
            setText(own.text);
            setEditing(true);
          }}
        >
          Editar reseña
        </Button>
      </div>
    );
  }
  //PUBLICAR RESEÑAS.....
  return (
    <form onSubmit={submit} className="space-y-3 border-t pt-4">
      <div className="flex gap-1" role="group" aria-label="Calificación">
        {[1, 2, 3, 4, 5].map((n) => (
          <Button
            key={n}
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`${n} ${n === 1 ? "estrella" : "estrellas"}`}
            aria-pressed={stars === n}
            onClick={() => setStars(n)}
            className={n <= stars ? "text-ochre" : "text-muted-foreground"}
          >
            <Star className={n <= stars ? "fill-current" : ""} />
          </Button>
        ))}
      </div>

      <label className="block text-sm">
        Su reseña
        <textarea
          required
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={300}
          rows={3}
          className="mt-2 w-full resize-y rounded-lg border bg-background p-3 text-sm"
        />
      </label>

      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground">{text.length}/300</span>
        <Button size="sm" disabled={!validReview(stars, text)}>
          <Send />
          Publicar reseña
        </Button>
      </div>
    </form>
  );
}
//EXPORTA LA FUNCION Y VALIDA GUARDADO
export function RutaReviewForm({ routeId }: { routeId: string }) {
  const { user } = useAuth();
  const [own, setOwn] = useState<CalificacionRuta | null>(null);
  const [stars, setStars] = useState(0);
  const [text, setText] = useState("");
  const [editing, setEditing] = useState(false);
  useEffect(() => {
    if (!user) return;
    void myRutas()
      .then((routes) => {
        const review = routes.find((route) => route.id === routeId)?.calificacion ?? null;
        setOwn(review);
        if (review) {
          setStars(review.estrellas);
          setText(review.texto);
        }
      })
      .catch(() => undefined);
  }, [routeId, user]);
  if (!user) return null;
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!validReview(stars, text)) return;
    try {
      await saveRutaReview({ data: { id: routeId, estrellas: stars, texto: text.trim() } });
      setOwn({
        id: own?.id ?? routeId,
        ruta_id: routeId,
        user_id: user.id,
        estrellas: stars,
        texto: text.trim(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
      setEditing(false);
      toast.success("Calificación guardada");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo guardar la calificación");
    }
  };
  if (own && !editing)
    return (
      <div className="space-y-2 border-t pt-4">
        <p className="flex gap-1 text-ochre">
          {[1, 2, 3, 4, 5].map((n) => (
            <Star
              key={n}
              className={`h-4 w-4 ${n <= own.estrellas ? "fill-current" : "text-muted-foreground"}`}
            />
          ))}
        </p>
        <p className="break-words text-sm">{own.texto}</p>
        <Button variant="link" size="sm" onClick={() => setEditing(true)}>
          Editar calificación
        </Button>
      </div>
    );
  return (
    <form onSubmit={submit} className="space-y-3 border-t pt-4">
      <div className="flex gap-1" role="group" aria-label="Calificación">
        {[1, 2, 3, 4, 5].map((n) => (
          <Button
            key={n}
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`${n} estrellas`}
            aria-pressed={stars === n}
            onClick={() => setStars(n)}
            className={n <= stars ? "text-ochre" : "text-muted-foreground"}
          >
            <Star className={n <= stars ? "fill-current" : ""} />
          </Button>
        ))}
      </div>
      <textarea
        required
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={300}
        rows={3}
        className="w-full resize-y rounded-lg border bg-background p-3 text-sm"
        placeholder="¿Cómo fue su recorrido?"
      />
      <Button size="sm" disabled={!validReview(stars, text)}>
        <Send /> Publicar calificación
      </Button>
    </form>
  );
}
