import { Helmet } from "react-helmet";
import { Link, useRoute } from "wouter";
import Navbar from "@/components/layout/navbar";
import Footer from "@/components/layout/footer";
import { getNetworkRoute, getRouteFormPath } from "@shared/network-routes";
import { SITE_URL } from "@/utils/titles";
import NotFound from "@/pages/not-found";

export default function RouteDetailPage() {
  const [, params] = useRoute("/routes/:slug");
  const route = params?.slug ? getNetworkRoute(params.slug) : undefined;

  if (!route) return <NotFound />;

  return (
    <>
      <Helmet>
        <title>{route.title} | Ecosistema WCA</title>
        <meta name="description" content={route.summary} />
        <link rel="canonical" href={`${SITE_URL}/routes/${route.slug}`} />
      </Helmet>
      <div className="flex min-h-screen flex-col">
        <Navbar />
        <main className="flex-grow border-b border-black/10 bg-primary-900 dark:border-white/10">
          <section className="relative min-h-[320px] overflow-hidden">
            <img src={route.image} alt="" className="absolute inset-0 h-full w-full object-cover opacity-20 dark:opacity-100 dark:brightness-[0.38] dark:saturate-[0.85]" />
            <div className="absolute inset-0 bg-primary-900/80 dark:bg-black/50" />
            <div className="absolute inset-0 bg-gradient-to-r from-primary-900 via-primary-900/90 to-primary-900/75 dark:via-primary-900/85 dark:to-primary-900/70" />
            <div className="absolute inset-0 bg-gradient-to-t from-primary-900 via-primary-900/40 to-primary-900/70 dark:via-black/25 dark:to-black/45" />
            <div className="container relative mx-auto px-4 py-24">
              <p className="mb-3 text-sm font-semibold uppercase tracking-[0.18em] text-[#FF3333]">WCA | Network · {route.domain}</p>
              <div className="mb-4 inline-flex rounded-full bg-[#FF3333] px-3 py-1 text-xs font-semibold text-white">
                {route.statusLabel}
              </div>
              <h1 className="mb-4 max-w-3xl font-heading text-4xl font-bold text-light md:text-5xl">{route.title}</h1>
              <p className="max-w-2xl text-lg text-muted">{route.summary}</p>
            </div>
          </section>

          <section className="container mx-auto grid gap-10 px-4 py-16 lg:grid-cols-[1.4fr_0.8fr]">
            <div>
              <h2 className="mb-4 font-heading text-2xl font-semibold">La ruta</h2>
              <p className="mb-8 text-muted leading-relaxed">{route.description}</p>
              <div className="mb-10 grid gap-4 md:grid-cols-3">
                {route.modules.map((module) => (
                  <article key={module.title} className="flex min-h-[8.5rem] flex-col justify-center rounded-xl border border-black/10 bg-primary-800 p-5 dark:border-white/10">
                    <h3 className="mb-2 font-medium">{module.title}</h3>
                    <p className="text-sm text-muted">{module.detail}</p>
                  </article>
                ))}
              </div>
              <h2 className="mb-4 font-heading text-2xl font-semibold">Qué incluye</h2>
              <ul className="mb-10 space-y-3">
                {route.highlights.map((item) => (
                  <li key={item} className="flex gap-3 text-sm text-muted">
                    <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#FF3333]" />
                    {item}
                  </li>
                ))}
              </ul>
              <blockquote className="rounded-xl border border-black/10 border-l-4 border-l-[#FF3333] bg-primary-800 p-5 text-muted dark:border-white/10 dark:border-l-[#FF3333]">
                {route.differentiator}
              </blockquote>
            </div>

            <aside className="h-fit rounded-2xl border border-black/10 bg-primary-800 p-6 dark:border-white/10">
              <dl className="mb-6 grid gap-4 text-sm">
                <div><dt className="text-muted">Inicio</dt><dd className="font-medium">{route.startLabel}</dd></div>
                <div><dt className="text-muted">Inversión</dt><dd className="font-medium">{route.investment}</dd></div>
                <div><dt className="text-muted">Duración</dt><dd className="font-medium">{route.duration}</dd></div>
                <div><dt className="text-muted">Modalidad</dt><dd className="font-medium">{route.modality}</dd></div>
                <div><dt className="text-muted">Público</dt><dd className="font-medium">{route.audience}</dd></div>
              </dl>
              <Link
                href={getRouteFormPath(route)}
                className="mb-3 inline-flex w-full justify-center rounded-md bg-[#FF3333] px-5 py-2.5 text-white hover:opacity-90"
              >
                {route.formKind === "enrollment" ? "Abrir formulario de inscripción" : "Unirme a la lista de interés"}
              </Link>
              <Link href="/routes" className="inline-flex w-full justify-center rounded-md border border-black/15 px-5 py-2.5 text-sm dark:border-white/15">
                Volver a rutas
              </Link>
            </aside>
          </section>
        </main>
        <Footer />
      </div>
    </>
  );
}
