import { DIRECTOR_EMAIL_CONTACT } from "@shared/director-emails";
import type { Course, Enrollment, LiveCourseRegistration, User } from "@shared/schema";
import type { RegistrationEmails } from "./email";
import { buildRegistrationEmail, type EmailField } from "./registration-email";

type Program = Pick<Course, "slug" | "title">;

function programUrl(program: Program) {
  return "https://ecosistemawca.com/programs/" + encodeURIComponent(program.slug);
}

export function buildLiveProgramRegistrationEmails(
  program: Program,
  registration: LiveCourseRegistration,
): RegistrationEmails {
  const { id, firstName, lastName, email, phoneNumber, age, preferredModality, hasLaptop } = registration;
  const common = {
    brand: "learn" as const,
    title: program.title,
    link: { label: "Ver el programa", href: programUrl(program) },
  };
  const folio = "#" + id;
  const participantFields: EmailField[] = [
    ["Folio", folio],
    ["Nombre", firstName + " " + lastName],
    ["Correo electrónico", email],
    ["Teléfono", phoneNumber],
    ["Edad", String(age)],
    ["Modalidad preferida", preferredModality],
    ["Cuenta con laptop", hasLaptop ? "Sí" : "No"],
  ];

  if (age < 18) {
    const guardian = [registration.guardianFirstName, registration.guardianLastName].filter(Boolean).join(" ").trim();
    if (guardian) participantFields.push(["Madre, padre o tutor", guardian]);
    if (registration.guardianPhoneNumber) {
      participantFields.push(["Teléfono del tutor", registration.guardianPhoneNumber]);
    }
  }

  return {
    notification: buildRegistrationEmail({
      ...common,
      to: DIRECTOR_EMAIL_CONTACT,
      replyTo: email,
      heading: "Nuevo registro a un programa en vivo",
      introduction: "Una persona se registró desde el formulario del programa.",
      fields: participantFields,
      nextStep: "Puedes responder a este correo para contactar a la persona inscrita.",
    }),
    confirmation: buildRegistrationEmail({
      ...common,
      to: email,
      replyTo: DIRECTOR_EMAIL_CONTACT,
      heading: "Recibimos tu registro al programa en vivo",
      introduction: "Gracias por inscribirte en este programa de WCA | Learn.",
      fields: [
        ["Folio", folio],
        ["Modalidad preferida", preferredModality],
      ],
      nextStep: "Antes de que inicie el programa te contactaremos para confirmar tu asistencia y modalidad. Si tienes dudas, responde a este correo o comunícate al +52 784 110 0108.",
    }),
  };
}

export function buildOnlineProgramEnrollmentEmails(
  program: Program,
  enrollment: Pick<Enrollment, "id">,
  participant: Pick<User, "name" | "email">,
): RegistrationEmails {
  const href = programUrl(program);
  const common = {
    brand: "learn" as const,
    title: program.title,
  };
  const folio = "#" + enrollment.id;

  return {
    notification: buildRegistrationEmail({
      ...common,
      to: DIRECTOR_EMAIL_CONTACT,
      replyTo: participant.email,
      heading: "Nueva inscripción a un programa en línea",
      introduction: "Una persona se inscribió en la plataforma y ya tiene acceso al aula.",
      fields: [
        ["Folio", folio],
        ["Nombre", participant.name],
        ["Correo electrónico", participant.email],
      ],
      nextStep: "Puedes responder a este correo si necesitas contactar a la persona inscrita.",
      link: { label: "Ver el programa", href },
    }),
    confirmation: buildRegistrationEmail({
      ...common,
      to: participant.email,
      replyTo: DIRECTOR_EMAIL_CONTACT,
      heading: "Tu inscripción al programa en línea está confirmada",
      introduction: "Tu aula de WCA | Learn ya está disponible.",
      fields: [["Folio", folio]],
      nextStep: "Abre el aula e inicia sesión con tu cuenta para empezar a aprender a tu ritmo.",
      link: { label: "Ir al aula", href: href + "/learn" },
    }),
  };
}
