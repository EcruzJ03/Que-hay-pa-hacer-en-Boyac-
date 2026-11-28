import { useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";

type CatalogCoverProps = {
  src: string;
  title: string;
  subtitle: string;
};
/*CATALOGO COVER */
export function CatalogCover({ src, title, subtitle }: CatalogCoverProps) {
  const [loaded, setLoaded] = useState(false);

  return (
    <div className="relative min-h-72 overflow-hidden bg-muted sm:min-h-96">
      {!loaded && <Skeleton className="absolute inset-0 h-full w-full rounded-none" />}
      //PANTALLA ESQUELETO PARA ANIMACION Y CONFIGURACION DE LA IMAGEN.
      <img
        src={src}
        alt={title}
        width={1536}
        height={1024}
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(true)}
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className="absolute inset-0 bg-veil" />
      <div className="absolute inset-x-0 bottom-0 p-6 text-bone sm:p-10">
        <p className="text-xs uppercase tracking-widest">{subtitle}</p>
        <h2 className="mt-3 break-words text-4xl sm:text-5xl">{title}</h2>
      </div>
    </div>
  );
}
