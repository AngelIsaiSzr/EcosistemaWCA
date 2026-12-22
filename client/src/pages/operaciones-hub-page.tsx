import { Helmet } from "react-helmet";
import { useLocation } from "wouter";
import { FileSignature, FileText } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import Navbar from "@/components/layout/navbar";
import { cn } from "@/lib/utils";

type OperacionesOption = {
  id: string;
  title: string;
  description: string;
  href?: string;
  icon: typeof FileSignature;
  disabled?: boolean;
};

export default function OperacionesHubPage() {
  const { user, isLoading } = useAuth();
  const [, navigate] = useLocation();

  if (isLoading || !user || user.role !== "operaciones") {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <LoadingSpinner size="lg" text="Cargando..." />
      </div>
    );
  }

  const options: OperacionesOption[] = [
    {
      id: "convenios",
      title: "Generar convenios",
      description:
        "Arma y descarga convenios de cualquier miembro o director de área en el formato oficial.",
      href: "/operaciones/convenios",
      icon: FileSignature,
    },
    {
      id: "actas",
      title: "Actas de baja",
      description:
        "Arma y descarga el acta de baja y cierre de responsabilidades directivas en el formato oficial.",
      href: "/operaciones/actas",
      icon: FileText,
    },
  ];

  return (
    <>
      <Helmet>
        <title>Operaciones y Logística | Ecosistema WCA</title>
      </Helmet>
      <div className="min-h-screen bg-background">
        <Navbar />
        <main className="container mx-auto px-4 pb-16 pt-24">
          <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Inicio</p>
              <h1 className="mt-1 font-heading text-4xl font-bold">Operaciones y Logística</h1>
              <p className="mt-2 text-muted-foreground">
                Panel de la Dirección de Operaciones y Logística. Elige una sección para continuar.
              </p>
            </div>
          </div>

          <div className="mb-6">
            <div className="inline-flex rounded-full border bg-card px-4 py-1.5 text-sm font-medium">
              Secciones
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {options.map((option) => {
              const Icon = option.icon;
              const disabled = !!option.disabled;

              return (
                <button
                  key={option.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    if (!disabled && option.href) navigate(option.href);
                  }}
                  className={cn(
                    "group relative flex items-start gap-3 rounded-2xl border bg-card p-5 text-left transition",
                    disabled
                      ? "cursor-not-allowed opacity-55"
                      : "hover:border-[#5b8fd4]/40 hover:shadow-sm",
                  )}
                >
                  <div
                    className={cn(
                      "flex h-11 w-11 shrink-0 items-center justify-center rounded-full ring-1",
                      disabled
                        ? "bg-muted text-muted-foreground ring-border"
                        : "bg-[#5b8fd4]/15 text-[#5b8fd4] ring-[#5b8fd4]/25",
                    )}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1 pt-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-heading text-base font-semibold leading-snug tracking-tight">
                        {option.title}
                      </h2>
                      {disabled && (
                        <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] uppercase tracking-wide text-muted-foreground">
                          Próximamente
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-sm text-muted-foreground">{option.description}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </main>
      </div>
    </>
  );
}
