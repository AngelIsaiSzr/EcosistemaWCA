import { Link } from "wouter";
import type { NetworkRoute } from "@shared/network-routes";
import { getRouteFormPath } from "@shared/network-routes";

export default function RouteCard({ route }: { route: NetworkRoute }) {
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-black/10 bg-primary-900 shadow-lg dark:border-white/10">
      <div className="relative h-44 overflow-hidden">
        <img src={route.image} alt="" className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-primary-900 via-primary-900/35 to-black/25" />
        <span className={`absolute left-4 top-4 rounded-full px-3 py-1 text-xs font-semibold ${
          route.status === "open" ? "bg-[#FF3333] text-white" : "bg-black/60 text-white"
        }`}>
          {route.statusLabel}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-6">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#FF3333]">{route.domain}</p>
        <h3 className="mb-3 font-heading text-xl font-semibold leading-snug">{route.title}</h3>
        <p className="mb-5 text-sm leading-relaxed text-muted">{route.summary}</p>
        <dl className="mb-6 grid gap-2 text-sm">
            <div className="flex justify-between gap-4 border-b border-black/10 pb-2 dark:border-white/5">
            <dt className="text-muted">Inversión</dt>
            <dd className="text-right font-medium">{route.investment}</dd>
          </div>
            <div className="flex justify-between gap-4 border-b border-black/10 pb-2 dark:border-white/5">
            <dt className="text-muted">Duración</dt>
            <dd className="text-right font-medium">{route.duration}</dd>
          </div>
            <div className="flex justify-between gap-4 border-b border-black/10 pb-2 dark:border-white/5">
            <dt className="text-muted">Modalidad</dt>
            <dd className="text-right font-medium">{route.modality}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted">Público</dt>
            <dd className="max-w-[55%] truncate text-right font-medium" title={route.audience}>
              {route.audienceShort}
            </dd>
          </div>
        </dl>
        <div className="mt-auto flex flex-wrap gap-3">
          <Link
            href={`/routes/${route.slug}`}
            className="inline-flex rounded-md border border-black/15 px-4 py-2 text-sm hover:border-[#FF3333] hover:text-[#FF3333] dark:border-white/15"
          >
            Ver ruta
          </Link>
          <Link
            href={getRouteFormPath(route)}
            className="ml-auto inline-flex rounded-md bg-[#FF3333] px-4 py-2 text-sm text-white hover:opacity-90"
          >
            {route.formKind === "enrollment" ? "Inscribirme" : "Lista de interés"}
          </Link>
        </div>
      </div>
    </article>
  );
}
