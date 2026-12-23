import { useMemo, useState } from "react";
import { Helmet } from "react-helmet";
import Navbar from "@/components/layout/navbar";
import Footer from "@/components/layout/footer";
import RouteCard from "@/components/routes/route-card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { NETWORK_ROUTES } from "@shared/network-routes";
import { SITE_URL } from "@/utils/titles";

export default function RoutesPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [domainFilter, setDomainFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const domains = useMemo(
    () => NETWORK_ROUTES.map((route) => route.domain).filter((domain, index, self) => self.indexOf(domain) === index),
    [],
  );

  const filteredRoutes = NETWORK_ROUTES.filter((route) => {
    const haystack = `${route.title} ${route.summary} ${route.description} ${route.domain} ${route.audience}`.toLowerCase();
    const matchesSearch = haystack.includes(searchTerm.toLowerCase());
    const matchesDomain = domainFilter === "all" || route.domain === domainFilter;
    const matchesStatus = statusFilter === "all" || route.status === statusFilter;
    return matchesSearch && matchesDomain && matchesStatus;
  });

  return (
    <>
      <Helmet>
        <title>Rutas de Transformación | Ecosistema WCA</title>
        <meta
          name="description"
          content="Rutas de Transformación TechHuman de WCA | Network para emprendimientos, empresas e instituciones."
        />
        <link rel="canonical" href={`${SITE_URL}/routes`} />
      </Helmet>
      <div className="flex min-h-screen flex-col">
        <Navbar />
        <main className="flex-grow border-b border-black/10 bg-primary-900 dark:border-white/10">
          <section className="bg-secondary-900 py-20 pb-10 md:pb-20">
            <div className="container mx-auto px-4 text-center">
              <p className="mb-3 text-sm font-semibold uppercase tracking-[0.18em] text-[#FF3333]">WCA | Network</p>
              <h1 className="mb-4 font-heading text-4xl font-bold md:text-5xl">Rutas de Transformación</h1>
              <p className="mx-auto max-w-3xl text-lg text-muted">
                Experiencias TechHuman para transformar la operación, el liderazgo y el marketing de emprendimientos y organizaciones.
              </p>
            </div>
          </section>

          <section className="bg-primary-700 py-8">
            <div className="container mx-auto px-4">
              <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                <div>
                  <label className="mb-2 block text-sm font-medium">Buscar</label>
                  <Input
                    placeholder="Buscar rutas..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="bg-primary-800"
                  />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium">Dominio</label>
                  <Select defaultValue="all" onValueChange={setDomainFilter}>
                    <SelectTrigger className="bg-primary-800">
                      <SelectValue placeholder="Todos los dominios" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos los dominios</SelectItem>
                      {domains.map((domain) => (
                        <SelectItem key={domain} value={domain}>
                          {domain}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium">Estado</label>
                  <Select defaultValue="all" onValueChange={setStatusFilter}>
                    <SelectTrigger className="bg-primary-800">
                      <SelectValue placeholder="Todos los estados" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos los estados</SelectItem>
                      <SelectItem value="open">Convocatoria abierta</SelectItem>
                      <SelectItem value="development">En desarrollo</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          </section>

          <section className="bg-primary-900 py-16">
            <div className="container mx-auto px-4">
              <div className="mb-8">
                <h2 className="font-heading text-xl font-semibold">
                  {filteredRoutes.length} {filteredRoutes.length === 1 ? "ruta encontrada" : "rutas encontradas"}
                </h2>
              </div>
              {filteredRoutes.length > 0 ? (
                <div className="grid gap-6 lg:grid-cols-3">
                  {filteredRoutes.map((route) => (
                    <RouteCard key={route.slug} route={route} />
                  ))}
                </div>
              ) : (
                <div className="py-20 text-center">
                  <h3 className="mb-2 font-heading text-xl font-semibold">No se encontraron rutas</h3>
                  <p className="text-muted">Prueba con otra búsqueda o cambia los filtros.</p>
                </div>
              )}
            </div>
          </section>
        </main>
        <Footer />
      </div>
    </>
  );
}
