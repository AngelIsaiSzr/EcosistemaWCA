import { DIRECTOR_EMAIL_CONTACT } from "@shared/director-emails";
import type { NetworkRoute } from "@shared/network-routes";
import type { RouteApplication } from "@shared/schema";
import type { RegistrationEmails } from "./email";
import { buildRegistrationEmail } from "./registration-email";

export function buildRouteApplicationEmails(
  route: Pick<NetworkRoute, "slug" | "title" | "formKind">,
  application: RouteApplication,
): RegistrationEmails {
  const isEnrollment = route.formKind === "enrollment";
  const { name, email, phone, organization, role, preferredModality, message } = application;
  const common = {
    brand: "network" as const,
    title: route.title,
    link: { label: "Ver la ruta", href: "https://ecosistemawca.com/routes/" + encodeURIComponent(route.slug) },
  };
  const folio = "#" + application.id;

  return {
    notification: buildRegistrationEmail({
      ...common,
      to: DIRECTOR_EMAIL_CONTACT,
      replyTo: email,
      heading: isEnrollment ? "Nueva solicitud de inscripción" : "Nuevo registro en la lista de interés",
      introduction: "Estos son los datos enviados desde el formulario de la ruta.",
      fields: [
        ["Folio", folio],
        ["Nombre", name],
        ["Correo electrónico", email],
        ["Teléfono", phone],
        ["Organización", organization],
        ["Cargo o rol", role],
        ["Modalidad preferida", preferredModality],
      ],
      context: [isEnrollment ? "Contexto de tu operación" : "Motivo de interés", message],
      nextStep: "Puedes responder a este correo para contactar a la persona que llenó el formulario.",
    }),
    confirmation: buildRegistrationEmail({
      ...common,
      to: email,
      replyTo: DIRECTOR_EMAIL_CONTACT,
      heading: isEnrollment ? "Recibimos tu solicitud de inscripción" : "Ya estás en la lista de interés",
      introduction: isEnrollment
        ? "Gracias por solicitar un lugar en esta ruta de WCA | Network."
        : "Gracias por tu interés en esta ruta de WCA | Network.",
      fields: [
        ["Folio", folio],
        ["Modalidad preferida", preferredModality],
      ],
      nextStep: isEnrollment
        ? "El equipo de Network se pondrá en contacto contigo para confirmar la disponibilidad y compartir los pasos para completar la inscripción."
        : "Te avisaremos cuando abra la convocatoria y puedas consultar las fechas y el proceso de inscripción.",
    }),
  };
}
