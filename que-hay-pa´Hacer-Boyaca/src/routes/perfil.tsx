import { createFileRoute, Link } from "@tanstack/react-router";
import { Camera, Save, UserRound } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/site/Reveal";
import { ReviewForm } from "@/components/site/ReviewForm";
import { PqrsdForm } from "@/components/site/Pqrsd";
import { useAuth } from "@/lib/auth-context";
import { profileKey, useLocalData, type Profile } from "@/lib/ui-community";
import { UserNavigation } from "@/components/site/UserNavigation";

export const Route = createFileRoute("/perfil")({
  head: () => ({
    meta: [
      { title: "Mi perfil y PQRSD | Boyacá" },
      {
        name: "description",
        content: "Su perfil viajero, reseñas del servicio y solicitudes PQRSD en Boyacá.",
      },
      { property: "og:title", content: "Mi perfil viajero · Boyacá" },
      { property: "og:description", content: "Perfil, reseñas y atención al viajero." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const { user, ready } = useAuth();
  if (!ready)
    return <div className="mx-auto my-12 h-80 max-w-4xl animate-pulse rounded-lg bg-muted" />;
  if (!user)
    return (
      <Reveal className="mx-auto max-w-md px-4 py-20 text-center">
        <h1 className="text-4xl">Mi perfil</h1>
        <Button asChild className="mt-6">
          <Link to="/auth">Ingresar</Link>
        </Button>
      </Reveal>
    );
  return <ProfileContent key={user.id} id={user.id} name={user.name} email={user.email} />;
}

function ProfileContent({ id, name, email }: { id: string; name: string; email: string }) {
  const [profile, save] = useLocalData<Profile>(profileKey(id), {
    name,
    city: "",
    bio: "",
    photo: "",
  });

  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <Reveal>
        <p className="text-xs uppercase tracking-widest text-terracota">Mi cuenta</p>
        <h1 className="mt-2 text-4xl">Mi perfil viajero</h1>
        <UserNavigation active="profile" />
      </Reveal>
      <div className="mt-10 grid gap-10 md:grid-cols-2">
        <Reveal>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              toast.success("Perfil guardado");
            }}
          >
            <div className="flex items-center gap-5">
              <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full border bg-secondary">
                {profile.photo ? (
                  <img
                    src={profile.photo}
                    alt="Foto de perfil"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <UserRound className="h-10 w-10 text-primary" />
                )}
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-primary">
                <Camera className="h-4 w-4" />
                Cambiar foto
                <input
                  className="sr-only"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    if (
                      !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
                      file.size > 2 * 1024 * 1024
                    ) {
                      toast.error("Elija una imagen JPG, PNG o WebP de hasta 2 MB");
                      return;
                    }
                    const reader = new FileReader();
                    reader.onload = () => {
                      if (typeof reader.result === "string")
                        save({ ...profile, photo: reader.result });
                    };
                    reader.readAsDataURL(file);
                  }}
                />
              </label>
            </div>
            <label className="block text-sm">
              Nombre
              <input
                required
                maxLength={80}
                value={profile.name}
                onChange={(e) => save({ ...profile, name: e.target.value })}
                className="mt-2 w-full rounded-lg border bg-card p-3"
              />
            </label>
            <p className="break-all text-sm text-muted-foreground">{email}</p>
            <label className="block text-sm">
              Ciudad
              <input
                maxLength={80}
                value={profile.city}
                onChange={(e) => save({ ...profile, city: e.target.value })}
                className="mt-2 w-full rounded-lg border bg-card p-3"
              />
            </label>
            <label className="block text-sm">
              Sobre mí
              <textarea
                maxLength={200}
                rows={3}
                value={profile.bio}
                onChange={(e) => save({ ...profile, bio: e.target.value })}
                className="mt-2 w-full rounded-lg border bg-card p-3"
              />
            </label>
            <Button>
              <Save />
              Guardar perfil
            </Button>
          </form>
          <h2 id="resenas" className="mt-10 mb-4 scroll-mt-24 text-2xl">
            ¿Cómo fue nuestro servicio?
          </h2>
          <ReviewForm target="servicio" />
        </Reveal>
        <Reveal delay={0.1}>
          <h2 className="mb-6 text-3xl">PQRSD</h2>
          <PqrsdForm />
        </Reveal>
      </div>
    </div>
  );
}
