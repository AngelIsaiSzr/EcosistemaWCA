import { Link } from "wouter";
import { NETWORK_ROUTES } from "@shared/network-routes";
import RouteCard from "@/components/routes/route-card";

export default function RoutesSection() {
  return (
    <section id="rutas" className="border-y border-white/5 bg-secondary-900 py-20">
      <div className="container mx-auto px-4">
        <div className="mb-12 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="mb-2 text-sm font-semibold uppercase tracking-[0.18em] text-[#FF3333]">WCA | Network</p>
            <h2 className="mb-4 font-heading text-3xl font-bold md:text-4xl">Rutas de Transformación</h2>
            <p className="text-muted">
              Oferta corporativa de nuestras Rutas de Transformación TechHuman para startups, emprendimientos y organizaciones.
            </p>
          </div>
          <Link href="/routes" className="inline-flex w-fit rounded-md bg-[#FF3333] px-5 py-2.5 text-white hover:opacity-90">
            Explorar Rutas
          </Link>
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          {NETWORK_ROUTES.map((route) => (
            <RouteCard key={route.slug} route={route} />
          ))}
        </div>
      </div>
    </section>
  );
}
