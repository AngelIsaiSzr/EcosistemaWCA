import { Helmet } from "react-helmet";
import { Link, useRoute } from "wouter";
import Navbar from "@/components/layout/navbar";
import Footer from "@/components/layout/footer";
import { RouteVideoPlayer } from "@/components/routes/route-video-player";
import { getNetworkRoute, getRouteFormPath, type NetworkRouteVideo } from "@shared/network-routes";
import { SITE_URL } from "@/utils/titles";
import NotFound from "@/pages/not-found";

declare const __WCA_PREVIEW_ROUTE_VIDEOS__: Partial<Record<string, NetworkRouteVideo>>;

const previewVideos = typeof __WCA_PREVIEW_ROUTE_VIDEOS__ === "undefined" ? {} : __WCA_PREVIEW_ROUTE_VIDEOS__;

export default function RouteDetailPage() {
  const [, params] = useRoute("/routes/:slug");
  const route = params?.slug ? getNetworkRoute(params.slug) : undefined;

  if (!route) return <NotFound />;

  const video = route.video?.videoUrl ? route.video : previewVideos[route.slug];
  const videoOrigin = video?.videoUrl.match(/^https?:\/\/[^/?#]+/)?.[0];

  return (
    <>
      <Helmet>
        <title>{route.title} | Ecosistema WCA</title>
        <meta name="description" content={route.summary} />
        <link rel="canonical" href={`${SITE_URL}/routes/${route.slug}`} />
        {videoOrigin && <link rel="preconnect" href={videoOrigin} />}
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

          <section className="container mx-auto grid items-start gap-8 px-4 py-12 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:py-16 xl:gap-10">
            <div className="min-w-0">
              <h2 className="mb-4 font-heading text-2xl font-semibold">La ruta</h2>
              <p className="mb-8 text-justify leading-relaxed text-muted">{route.description}</p>
              <div className="mb-8 grid gap-4 md:grid-cols-3">
                {route.modules.map((module) => (
                  <article key={module.title} className="rounded-xl border border-black/10 bg-primary-800 p-4 dark:border-white/10 xl:p-5">
                    <h3 className="mb-2 font-medium">{module.title}</h3>
                    <p className="text-sm text-muted">{module.detail}</p>
                  </article>
                ))}
              </div>
              <h2 className="mb-4 font-heading text-2xl font-semibold">Qué incluye</h2>
              <ul className="mb-8 space-y-3">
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

            <aside className="flex min-w-0 flex-col gap-4">
              {video && (
                <RouteVideoPlayer
                  key={video.videoUrl}
                  {...video}
                  title={route.title}
                  posterUrl={video.posterUrl || route.image}
                />
              )}
              <div className="flex flex-col rounded-2xl border border-black/10 bg-primary-800 p-5 dark:border-white/10 sm:p-6">
                <dl className="mb-5 grid grid-cols-2 gap-x-4 gap-y-4 text-sm">
                  <div><dt className="text-muted">Inicio</dt><dd className="font-medium">{route.startLabel}</dd></div>
                  <div><dt className="text-muted">Inversión</dt><dd className="font-medium">{route.investment}</dd></div>
                  <div><dt className="text-muted">Duración</dt><dd className="font-medium">{route.duration}</dd></div>
                  <div><dt className="text-muted">Modalidad</dt><dd className="font-medium">{route.modality}</dd></div>
                  <div className="col-span-2">
                    <dt className="text-muted">Público</dt><dd className="font-medium">{route.audience}</dd>
                  </div>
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
              </div>
            </aside>
          </section>
        </main>
        <Footer />
      </div>
    </>
  );
}
