import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AlertCircle, CheckCircle } from "lucide-react";
import { Helmet } from "react-helmet";
import { Link, Redirect, useRoute } from "wouter";
import type { Course } from "@shared/schema";
import { LiveProgramRegistrationForm } from "@/components/forms/LiveProgramRegistrationForm";
import Navbar from "@/components/layout/navbar";
import { Button } from "@/components/ui/button";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { useAuth } from "@/hooks/use-auth";
import {
  getProgramRegistrationPath,
  liveProgramRegistrationsOptions,
  PROGRAM_REGISTRATION_ROUTE,
} from "@/lib/program-registration";
import NotFound from "@/pages/not-found";
import { SITE_URL } from "@/utils/titles";

export default function ProgramRegistrationPage() {
  const [, params] = useRoute(PROGRAM_REGISTRATION_ROUTE);
  const slug = params?.slug;
  const { user } = useAuth();
  const [registeredProgramId, setRegisteredProgramId] = useState<number>();

  const { data: program, isLoading: isLoadingProgram } = useQuery<Course>({
    queryKey: [`/api/programs/${slug}`],
    enabled: !!slug,
  });
  const registrations = useQuery(
    liveProgramRegistrationsOptions(user?.id, program?.isLive ? program.id : undefined),
  );

  if (isLoadingProgram || registrations.isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <LoadingSpinner size="lg" text="Cargando inscripción..." />
      </div>
    );
  }

  if (!program) return <NotFound />;

  const programPath = `/programs/${program.slug}`;
  if (!program.isLive) return <Redirect to={programPath} replace />;

  const justRegistered = registeredProgramId === program.id;
  const hasRegistered = !!registrations.data?.length;
  const isRegistrationClosed = program.isDisabled || program.comingSoon || program.techHumanSpecialization;
  const contact = (program.liveDetails as { contact?: string } | null)?.contact || "+52 784 110 0108";
  let content;

  if (justRegistered || hasRegistered) {
    content = (
      <div className="mx-auto max-w-lg px-4 py-24 text-center">
        <CheckCircle aria-hidden="true" className="mx-auto mb-4 h-16 w-16 text-green-500" />
        <h1 className="mb-2 text-2xl font-bold">
          {justRegistered ? "¡Muchas gracias por registrarte!" : "¡Ya estás inscrito en este programa en vivo!"}
        </h1>
        <p className="mb-4 text-muted">
          Días antes de iniciar el programa te enviaremos un mensaje para confirmar tu asistencia y modalidad.{" "}
          Para dudas, comunícate al <span className="font-semibold text-accent-blue">{contact}</span>.
        </p>
        <Button asChild><Link href={programPath}>Volver al programa</Link></Button>
      </div>
    );
  } else if (isRegistrationClosed || registrations.isError) {
    content = (
      <div className="mx-auto max-w-lg px-4 py-24 text-center">
        <AlertCircle aria-hidden="true" className="mx-auto mb-4 h-12 w-12 text-destructive" />
        <h1 className="mb-4 text-2xl font-bold">
          {isRegistrationClosed ? "La inscripción no está disponible" : "No pudimos consultar tu inscripción"}
        </h1>
        <div className="flex flex-wrap justify-center gap-3">
          <Button asChild variant="outline"><Link href={programPath}>Volver al programa</Link></Button>
          {!isRegistrationClosed && (
            <Button onClick={() => registrations.refetch()} disabled={registrations.isFetching}>
              Intentar de nuevo
            </Button>
          )}
        </div>
      </div>
    );
  } else {
    content = (
      <LiveProgramRegistrationForm
        key={program.id}
        program={program}
        onSuccessRegistration={() => setRegisteredProgramId(program.id)}
      />
    );
  }

  return (
    <>
      <Helmet>
        <title>Inscripción · {program.title} | Ecosistema WCA</title>
        <link rel="canonical" href={`${SITE_URL}${getProgramRegistrationPath(program.slug)}`} />
      </Helmet>
      <div className="flex min-h-screen flex-col bg-primary-900">
        <Navbar />
        <main className="flex flex-1 flex-col justify-center">{content}</main>
      </div>
    </>
  );
}
