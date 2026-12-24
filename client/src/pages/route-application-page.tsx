import { Helmet } from "react-helmet";
import { Link, useRoute } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { z } from "zod";
import { ArrowLeft, CalendarDays, Check, Clock3, CreditCard, Monitor, Ticket, Users } from "lucide-react";
import Navbar from "@/components/layout/navbar";
import { getNetworkRoute, getRouteFormPath } from "@shared/network-routes";
import { insertRouteApplicationSchema } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { SITE_URL } from "@/utils/titles";
import { useToast } from "@/hooks/use-toast";
import NotFound from "@/pages/not-found";
import {
  ChoiceCard,
  FormField,
  FormSection,
  applicationInputClass,
  applicationTextareaClass,
} from "@/components/forms/application-form-ui";

const formSchema = insertRouteApplicationSchema.omit({ routeSlug: true, formKind: true });
type FormValues = z.infer<typeof formSchema>;

export default function RouteApplicationPage() {
  const [, params] = useRoute("/routes/:slug/inscripcion");
  const route = params?.slug ? getNetworkRoute(params.slug) : undefined;
  const { toast } = useToast();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      organization: "",
      role: "",
      preferredModality: "Presencial",
      message: "",
    },
  });

  const mutation = useMutation({
    mutationFn: async (data: FormValues) => {
      if (!route) throw new Error("Ruta no encontrada");
      const res = await apiRequest("POST", "/api/route-applications", {
        ...data,
        routeSlug: route.slug,
        formKind: route.formKind,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "No se pudo enviar el formulario");
      return json;
    },
    onSuccess: () => {
      toast({
        title: "Solicitud enviada",
        description: "Recibimos tu solicitud. El equipo de Network te contactará para continuar.",
      });
      form.reset();
    },
    onError: (error: Error) => {
      toast({
        title: "No se pudo enviar",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  if (!route) return <NotFound />;

  const isEnrollment = route.formKind === "enrollment";
  const preferredModality = form.watch("preferredModality");

  return (
    <>
      <Helmet>
        <title>{isEnrollment ? "Inscripción" : "Lista de interés"} · {route.title} | Ecosistema WCA</title>
        <link rel="canonical" href={`${SITE_URL}${getRouteFormPath(route)}`} />
      </Helmet>
      <div className="flex min-h-screen flex-col bg-primary-900">
        <Navbar />
        <main className="flex-grow">
          <section className="container mx-auto grid gap-8 px-4 py-24 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
            <aside className="min-w-0 overflow-hidden rounded-3xl border border-black/10 bg-primary-800 dark:border-white/10">
              <div className="relative h-56 shrink-0">
                <img src={route.image} alt="" className="h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-primary-800 via-primary-800/25 to-black/20" />
                <span className="absolute left-5 top-5 rounded-full bg-[#FF3333] px-3 py-1 text-xs font-semibold text-white">
                  {route.statusLabel}
                </span>
              </div>
              <div className="p-6">
                <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#FF3333]">WCA | Network</p>
                <h1 className="mb-3 font-heading text-3xl font-bold">{route.title}</h1>
                <p className="mb-3 text-sm italic leading-relaxed text-muted">{route.summary}</p>
                <p className="mb-6 text-justify text-sm leading-relaxed text-muted">{route.description}</p>
                <dl className="grid grid-cols-2 gap-3 text-sm [overflow-wrap:anywhere] sm:gap-x-5">
                  <div className="flex items-start gap-3">
                    <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-[#FF3333]" />
                    <div>
                      <dt className="text-muted">Inicio</dt>
                      <dd className="font-medium">{route.startLabel}</dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-[#FF3333]" />
                    <div>
                      <dt className="text-muted">Duración</dt>
                      <dd className="font-medium">{route.duration}</dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Monitor className="mt-0.5 h-4 w-4 shrink-0 text-[#FF3333]" />
                    <div>
                      <dt className="text-muted">Modalidad</dt>
                      <dd className="font-medium">{route.modality}</dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Users className="mt-0.5 h-4 w-4 shrink-0 text-[#FF3333]" />
                    <div>
                      <dt className="text-muted">Público</dt>
                      <dd className="font-medium">{route.audience}</dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <CreditCard aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#FF3333]" />
                    <div>
                      <dt className="text-muted">Inversión</dt>
                      <dd className="font-medium">{route.investment}</dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <dt className="shrink-0">
                      <Ticket aria-hidden="true" className="mt-0.5 h-4 w-4 text-[#FF3333]" />
                      <span className="sr-only">Disponibilidad</span>
                    </dt>
                    <dd className="font-medium">Cupo limitado</dd>
                  </div>
                </dl>
                <div className="mt-6 hidden border-t border-black/10 pt-5 dark:border-white/10 sm:block">
                  <h2 className="mb-3 font-heading text-base font-semibold">Qué incluye la ruta</h2>
                  <ul className="space-y-2.5 text-sm text-muted">
                    {route.highlights.slice(0, 4).map((highlight) => (
                      <li key={highlight} className="flex items-start gap-2">
                        <Check aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#FF3333]" />
                        {highlight}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="mt-6 border-t border-black/10 pt-4 dark:border-white/10">
                  <Link href={`/routes/${route.slug}`} className="inline-flex items-center gap-2 text-sm font-medium text-red-700 hover:underline dark:text-[#FF3333]">
                    <ArrowLeft aria-hidden="true" className="h-4 w-4" />
                    Volver a la ruta
                  </Link>
                </div>
              </div>
            </aside>

            <form
              onSubmit={form.handleSubmit((data) => mutation.mutate(data))}
              className="min-w-0 space-y-8 rounded-3xl border border-black/10 bg-primary-800 p-6 md:p-8 dark:border-white/10"
            >
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#FF3333]">
                  {isEnrollment ? "Inscripción" : "Lista de interés"}
                </p>
                <h2 className="font-heading text-2xl font-bold">
                  {isEnrollment ? "Solicitud de lugar" : "Quiero enterarme primero"}
                </h2>
                <p className="mt-2 text-sm text-muted">
                  {isEnrollment
                    ? "Completa la solicitud y el equipo de Network te contactará para continuar con la inscripción."
                    : `${route.title} está en desarrollo. Déjanos tus datos y te avisaremos cuando abra la convocatoria.`}
                </p>
              </div>

              <FormSection accent="red" step="1" title="Datos de contacto">
                <div className="grid gap-4 md:grid-cols-2">
                  <FormField label="Nombre completo" error={form.formState.errors.name?.message}>
                    <input className={`${applicationInputClass} focus:border-[#FF3333]`} {...form.register("name")} />
                  </FormField>
                  <FormField label="Correo" error={form.formState.errors.email?.message}>
                    <input type="email" className={`${applicationInputClass} focus:border-[#FF3333]`} {...form.register("email")} />
                  </FormField>
                  <FormField label="Teléfono" error={form.formState.errors.phone?.message}>
                    <input className={`${applicationInputClass} focus:border-[#FF3333]`} {...form.register("phone")} />
                  </FormField>
                  <FormField label="Cargo o rol" error={form.formState.errors.role?.message}>
                    <input className={`${applicationInputClass} focus:border-[#FF3333]`} {...form.register("role")} />
                  </FormField>
                </div>
              </FormSection>

              <FormSection accent="red" step="2" title="Organización">
                <FormField label="Organización o emprendimiento" error={form.formState.errors.organization?.message}>
                  <input className={`${applicationInputClass} focus:border-[#FF3333]`} {...form.register("organization")} />
                </FormField>
              </FormSection>

              <FormSection accent="red" step="3" title="Modalidad preferida">
                <div className="grid gap-3 sm:grid-cols-2">
                  <ChoiceCard
                    accent="red"
                    selected={preferredModality === "Presencial"}
                    title="Presencial"
                    description="Participar en sede"
                    onSelect={() => form.setValue("preferredModality", "Presencial", { shouldValidate: true })}
                  />
                  <ChoiceCard
                    accent="red"
                    selected={preferredModality === "Virtual"}
                    title="Virtual"
                    description="Participar en línea"
                    onSelect={() => form.setValue("preferredModality", "Virtual", { shouldValidate: true })}
                  />
                </div>
                {form.formState.errors.preferredModality && (
                  <p className="text-xs text-red-500">{form.formState.errors.preferredModality.message}</p>
                )}
              </FormSection>

              <FormSection
                accent="red"
                step="4"
                title={isEnrollment ? "Contexto de tu operación" : "Motivo de interés"}
                description={isEnrollment ? "Cuéntanos qué proceso o necesidad quieres trabajar." : "Cuéntanos por qué te interesa esta ruta."}
              >
                <FormField label={isEnrollment ? "Proceso o necesidad" : "Por qué te interesa"} error={form.formState.errors.message?.message}>
                  <textarea className={`${applicationTextareaClass} focus:border-[#FF3333]`} {...form.register("message")} />
                </FormField>
              </FormSection>

              <button
                type="submit"
                disabled={mutation.isPending}
                className="h-12 w-full rounded-xl bg-[#FF3333] text-sm font-medium text-white hover:opacity-90 disabled:opacity-60"
              >
                {mutation.isPending ? "Enviando..." : isEnrollment ? "Enviar solicitud" : "Unirme a la lista"}
              </button>
            </form>
          </section>
        </main>
      </div>
    </>
  );
}
