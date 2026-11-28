import { Skeleton } from "@/components/ui/skeleton";

export function ModuleSkeleton() {
  return (
    <section
      aria-label="Cargando contenido"
      role="status"
      className="mx-auto max-w-6xl space-y-6 px-4 py-12"
    >
      <span className="sr-only">Cargando…</span>
      <Skeleton className="h-8 w-32" />
      <Skeleton className="h-12 w-3/4" />
      <Skeleton className="h-12 w-full" />
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="space-y-4">
            <Skeleton className="aspect-[4/3] w-full rounded-lg" />
            <Skeleton className="h-7 w-3/4" />
            <Skeleton className="h-4 w-full" />
          </div>
        ))}
      </div>
    </section>
  );
}
