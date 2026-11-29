import { Link } from "@tanstack/react-router";
import { Bookmark, MapPinned, Star, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
// CONFIGURA LA NAVEGACION DEL USUARIO.

/* BOTTONES DE NAVEGACION PARA EL PANEL DE USUARIO 
HEADER COMPLETO PARA NAVEGAR ENTRE LOS DIFERENTES MODULOS.
*/
export function UserNavigation({ active }: { active: "routes" | "profile" }) {
  return (
    <nav aria-label="Mi cuenta" className="mt-6 flex flex-wrap gap-2 border-b pb-4">
      <Button asChild variant={active === "routes" ? "secondary" : "ghost"}>
        <Link to="/mi-viaje" aria-current={active === "routes" ? "page" : undefined}>
          <Bookmark /> Mis rutas
        </Link>
      </Button>
      <Button asChild variant={active === "profile" ? "secondary" : "ghost"}>
        <Link to="/perfil" aria-current={active === "profile" ? "page" : undefined}>
          <UserRound /> Mi perfil
        </Link>
      </Button>
      <Button asChild variant="ghost">
        <Link to="/mi-ruta">
          <MapPinned /> Planear a mano
        </Link>
      </Button>
      <Button asChild variant="ghost">
        <Link to="/perfil" hash="resenas">
          <Star /> Reseña del servicio
        </Link>
      </Button>
    </nav>
  );
}
