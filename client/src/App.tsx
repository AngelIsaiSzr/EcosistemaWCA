import { Switch, Route, useLocation } from "wouter";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/ui/theme-provider";
import { PageLoader } from "@/components/layout/page-loader";
import { RecruitmentInviteModal } from "@/components/recruitment-invite-modal";
import { PageTransition } from "@/components/ui/page-transition";import { useDynamicTitle } from './hooks/useDynamicTitle';
import { useEffect } from "react";

import HomePage from "@/pages/home-page";
import AuthPage from "@/pages/auth-page";
import ProgramsPage from "@/pages/programs-page";
import RoutesPage from "@/pages/routes-page";
import RouteDetailPage from "@/pages/route-detail-page";
import RouteApplicationPage from "@/pages/route-application-page";
import ProgramDetailPage from "@/pages/program-detail-page";
import ProgramRegistrationPage from "@/pages/program-registration-page";
import { PROGRAM_REGISTRATION_ROUTE } from "@/lib/program-registration";
import AboutPage from "@/pages/about-page";
import ContactPage from "@/pages/contact-page";
import EditorPage from "@/pages/editor-page";
import AdminDashboardPage from "@/pages/admin-dashboard-page";
import AdminPage from "@/pages/admin-page";
import AdminAlliesPage from "@/pages/admin-allies-page";
import AdminCountriesPage from "@/pages/admin-countries-page";
import AdminQrPage from "@/pages/admin-qr-page";
import AdminMediaLibraryPage from "@/pages/admin-media-library-page";
import AdminCardsPage from "@/pages/admin-cards-page";
import AdminCardEditorPage from "@/pages/admin-card-editor-page";
import AdminEmailAutomationPage from "@/pages/admin-email-automation-page";
import CardPublicPage from "@/pages/card-public-page";
import TalentoHubPage from "@/pages/talento-hub-page";
import TalentoDashboardPage from "@/pages/talento-dashboard-page";
import TalentoPage from "@/pages/talento-page";
import TalentoFormEditorPage from "@/pages/talento-form-editor-page";
import TalentoIneditoHubPage from "@/pages/talento-inedito-hub-page";
import TalentoIneditoLandingPage from "@/pages/talento-inedito-landing-page";
import TalentoIneditoRetoPage from "@/pages/talento-inedito-reto-page";
import IneditoRetoPublicPage from "@/pages/inedito-reto-public-page";
import IneditoLandingPage from "@/pages/inedito-landing-page";
import OrganigramaPage from "@/pages/organigrama-page";
import IntegrationFormPage from "@/pages/integration-form-page";
import IntegrationFormBySlugPage from "@/pages/integration-form-by-slug-page";
import ProfilePage from "@/pages/profile-page";
import NotFound from "@/pages/not-found";
import MerchPage from "@/pages/merch-page";
import MerchDetailPage from "@/pages/merch-detail-page";
import TermsPage from "@/pages/terms-page";
import PrivacyPage from "@/pages/privacy-page";
import CookiesPage from "@/pages/cookies-page";
import { ProtectedRoute, RoleProtectedRoute } from "@/lib/protected-route";
import { isReservedCardSlug } from "@shared/card-directions";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./lib/queryClient";
import { AuthProvider } from "./hooks/use-auth";
import ProgramLearningPage from "@/pages/program-learning-page";
import AdminProgramContentPage from "@/pages/admin-program-content-page";
import AdminSiteContentPage from "@/pages/admin-site-content-page";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { GoogleAnalytics } from "@/components/layout/google-analytics";
import { MetaPixel } from "@/components/layout/meta-pixel";
import TalentoOrganigramaPage from "@/pages/talento-organigrama-page";
import TalentoEquipoPage from "@/pages/talento-equipo-page";
import OperacionesHubPage from "@/pages/operaciones-hub-page";
import OperacionesConveniosPage from "@/pages/operaciones-convenios-page";
import OperacionesActasPage from "@/pages/operaciones-actas-page";

function SoftRedirect({ to }: { to: string }) {
  const [, navigate] = useLocation();
  useEffect(() => {
    navigate(to);
  }, [navigate, to]);
  return (
    <div className="flex min-h-screen items-center justify-center">
      <LoadingSpinner size="lg" text="Redirigiendo..." />
    </div>
  );
}

/** Subdominios comodín del mismo host (ej. organigrama.ecosistemawca.com). */
function getAppSubdomain(): string | null {
  if (typeof window === "undefined") return null;
  const host = window.location.hostname.toLowerCase();
  if (host === "organigrama.ecosistemawca.com" || host === "organigrama.localhost") {
    return "organigrama";
  }
  // organigrama.algo.local / preview
  if (host.startsWith("organigrama.")) return "organigrama";
  return null;
}

function Router() {
  const [location] = useLocation();
  const subdomain = getAppSubdomain();

  if (subdomain === "organigrama") {
    return (
      <PageTransition id={`org-${location}`}>
        <Switch location={location}>
          <Route path="/" component={OrganigramaPage} />
          <Route path="/organigrama" component={OrganigramaPage} />
          <Route component={OrganigramaPage} />
        </Switch>
      </PageTransition>
    );
  }

  return (
    <PageTransition id={location}>
      <Switch location={location}>
        <Route path="/" component={HomePage} />
        <Route path="/auth" component={AuthPage} />
        <Route path="/programs" component={ProgramsPage} />
        <Route path="/routes" component={RoutesPage} />
        <Route path="/routes/:slug/inscripcion" component={RouteApplicationPage} />
        <Route path="/routes/:slug" component={RouteDetailPage} />
        <Route path="/programs/:slug" component={ProgramDetailPage} />
        <ProtectedRoute path={PROGRAM_REGISTRATION_ROUTE} component={ProgramRegistrationPage} preserveDestination />
        <ProtectedRoute path="/programs/:slug/learn" component={ProgramLearningPage} preserveDestination />
        <Route path="/about" component={AboutPage} />
        <Route path="/contact" component={ContactPage} />
        <Route path="/merch" component={MerchPage} />
        <Route path="/merch/:id" component={MerchDetailPage} />
        <Route path="/terms" component={TermsPage} />
        <Route path="/privacy" component={PrivacyPage} />
        <Route path="/cookies" component={CookiesPage} />
        <Route path="/organigrama" component={OrganigramaPage} />
        <Route path="/convocatoria/terminos">
          {() => {
            if (typeof window !== "undefined") {
              window.location.replace("/terms#convocatoria");
            }
            return null;
          }}
        </Route>
        {/* Formularios públicos: no tocar */}
        <Route path="/integracion" component={IntegrationFormPage} />
        <Route path="/f/:slug" component={IntegrationFormBySlugPage} />
        <Route path="/inedito" component={IneditoLandingPage} />
        <Route path="/reto/:token" component={IneditoRetoPublicPage} />
        <ProtectedRoute path="/editor" component={EditorPage} />
        <ProtectedRoute path="/profile" component={ProfilePage} />
        <Route path="/mi-tarjeta">{() => <SoftRedirect to="/profile?seccion=tarjeta" />}</Route>
        {/* Compat: Equipo y tarjetas pasaron a Talento */}
        <Route path="/admin/tarjetas/:id/editar">
          {(params) => <SoftRedirect to={`/talento/tarjetas/${params.id}/editar`} />}
        </Route>
        <Route path="/admin/tarjetas">{() => <SoftRedirect to="/talento/tarjetas" />}</Route>
        <Route path="/admin/equipo">{() => <SoftRedirect to="/talento/equipo" />}</Route>

        <RoleProtectedRoute path="/admin/correos" component={AdminEmailAutomationPage} roles={["admin"]} />
        <RoleProtectedRoute path="/admin/aliados" component={AdminAlliesPage} roles={["admin"]} />
        <RoleProtectedRoute path="/admin/paises" component={AdminCountriesPage} roles={["admin"]} />
        <RoleProtectedRoute path="/admin/qr" component={AdminQrPage} roles={["admin"]} />
        <RoleProtectedRoute path="/admin/textos" component={AdminSiteContentPage} roles={["admin"]} />
        <RoleProtectedRoute path="/admin/biblioteca" component={AdminMediaLibraryPage} roles={["admin"]} />
        <RoleProtectedRoute path="/admin/programas/:slug/contenido" component={AdminProgramContentPage} roles={["admin"]} />
        <RoleProtectedRoute path="/admin/:section" component={AdminPage} roles={["admin"]} />
        <RoleProtectedRoute path="/admin" component={AdminDashboardPage} roles={["admin"]} />


        {/* Talento: hub + miembros + organigrama + INÉDITO + formularios */}
        <RoleProtectedRoute
          path="/talento/inedito/reto"
          component={TalentoIneditoRetoPage}
          roles={["talento"]}
        />
        <RoleProtectedRoute
          path="/talento/inedito/landing"
          component={TalentoIneditoLandingPage}
          roles={["talento"]}
        />
        <RoleProtectedRoute
          path="/talento/inedito"
          component={TalentoIneditoHubPage}
          roles={["talento"]}
        />
        <RoleProtectedRoute
          path="/talento/organigrama"
          component={TalentoOrganigramaPage}
          roles={["talento"]}
        />
        <RoleProtectedRoute
          path="/talento/equipo"
          component={TalentoEquipoPage}
          roles={["talento"]}
        />
        <RoleProtectedRoute
          path="/talento/tarjetas/:id/editar"
          component={AdminCardEditorPage}
          roles={["talento"]}
        />
        <RoleProtectedRoute
          path="/talento/tarjetas"
          component={AdminCardsPage}
          roles={["talento"]}
        />
        <RoleProtectedRoute
          path="/talento/formularios/:slug/editar"
          component={TalentoFormEditorPage}
          roles={["talento"]}
        />
        <RoleProtectedRoute
          path="/talento/formularios/editar"
          component={TalentoFormEditorPage}
          roles={["talento"]}
        />
        <RoleProtectedRoute
          path="/talento/formularios/:slug"
          component={TalentoPage}
          roles={["talento"]}
        />
        <RoleProtectedRoute
          path="/talento/formularios"
          component={TalentoDashboardPage}
          roles={["talento"]}
        />
        <RoleProtectedRoute path="/talento" component={TalentoHubPage} roles={["talento"]} />
        <RoleProtectedRoute
          path="/operaciones/convenios"
          component={OperacionesConveniosPage}
          roles={["operaciones"]}
        />
        <RoleProtectedRoute
          path="/operaciones/actas"
          component={OperacionesActasPage}
          roles={["operaciones"]}
        />
        <RoleProtectedRoute path="/operaciones" component={OperacionesHubPage} roles={["operaciones"]} />

        {/* Compatibilidad con URLs antiguas de Talento */}
        <Route path="/talento/reto-inedito">
          {() => <SoftRedirect to="/talento/inedito/reto" />}
        </Route>
        <Route path="/talento/:slug/editar">
          {(params) => <SoftRedirect to={`/talento/formularios/${params.slug}/editar`} />}
        </Route>
        <Route path="/talento/editar">
          {() => <SoftRedirect to="/talento/formularios/integracion/editar" />}
        </Route>
        <Route path="/talento/:slug">
          {(params) => <SoftRedirect to={`/talento/formularios/${params.slug}`} />}
        </Route>

        <Route path="/:slug" component={CardPublicPage} />
        <Route component={NotFound} />
      </Switch>
    </PageTransition>
  );
}

function removeDonorboxWidgets() {
  document.getElementById("donorbox-popup-button-installer")?.remove();
  document.querySelectorAll("iframe[src*='donorbox']").forEach((el) => el.remove());
  document.querySelectorAll("a[href*='donorbox.org']").forEach((el) => el.remove());
  document.querySelectorAll("[style*='rotate(-90deg)']").forEach((el) => {
    const href = (el as HTMLElement).getAttribute("href") || "";
    const text = el.textContent || "";
    if (href.includes("donorbox") || text.includes("Apóyanos")) {
      el.remove();
    }
  });
}

function DonorboxButton() {
  useEffect(() => {
    if (document.getElementById("donorbox-popup-button-installer")) return;
    const script = document.createElement("script");
    script.id = "donorbox-popup-button-installer";
    script.src = "https://donorbox.org/install-popup-button.js";
    script.defer = true;
    script.setAttribute("data-href", "https://donorbox.org/juntos-por-la-educacion-tecnologica?");
    script.setAttribute("data-style", "background: #87b1e0; color: #fff; text-decoration: none; font-family: Verdana, sans-serif; display: flex; gap: 8px; width: fit-content; font-size: 16px; border-radius: 5px 5px 0 0; line-height: 24px; position: fixed; top: 50%; transform-origin: center; z-index: 9999; overflow: hidden; padding: 8px 22px 8px 18px; right: 20px; transform: translate(+50%, -50%) rotate(-90deg)");
    script.setAttribute("data-button-cta", "Apóyanos");
    script.setAttribute("data-img-src", "https://donorbox.org/images/white_logo.svg");
    document.body.appendChild(script);
    return () => {
      script.remove();
      removeDonorboxWidgets();
    };
  }, []);
  return null;
}

function App() {
  useDynamicTitle();
  const [location] = useLocation();
  // Ocultar en /programs/:slug/learn y en el registro en vivo
  const pathSlug = location.replace(/^\//, "").split("/")[0] || "";
  const hideDonorbox =
    /^\/programs\/[^/]+\/(learn|inscripcion)$/.test(location) ||
    location === "/inedito" ||
    location === "/organigrama" ||
    location === "/integracion" ||
    location.startsWith("/f/") ||
    location.startsWith("/reto/") ||
    location.startsWith("/talento") ||
    location.startsWith("/operaciones") ||
    location.startsWith("/admin") ||
    (typeof window !== "undefined" && window.location.hostname.toLowerCase().startsWith("organigrama.")) ||
    (!!pathSlug && !pathSlug.includes("/") && !isReservedCardSlug(pathSlug) && location === `/${pathSlug}`) ||
    location.includes("registro-en-vivo") ||
    location.includes("live-course-registration");

  useEffect(() => {
    if (hideDonorbox) {
      removeDonorboxWidgets();
    }
  }, [hideDonorbox]);
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <TooltipProvider>
            <PageLoader />
            <GoogleAnalytics />
            <MetaPixel />
            <RecruitmentInviteModal />
            <Toaster />
            {!hideDonorbox && <DonorboxButton />}
            <Router />
          </TooltipProvider>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
