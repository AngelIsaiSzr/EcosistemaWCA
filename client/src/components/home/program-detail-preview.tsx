import { motion } from "framer-motion";
import { Check, Coffee, ExternalLink } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

const programElements = [
  {
    title: "Aprendizaje multidisciplinario",
    description: "Conecta conocimientos de distintas disciplinas y desarrolla habilidades técnicas, humanas y sociales.",
    accent: "accent-red",
  },
  {
    title: "Creación con propósito",
    description: "Transforma tus ideas en propuestas y soluciones para desafíos reales.",
    accent: "accent-blue",
  },
  {
    title: "Bienestar y conexión humana",
    description: "Fortalece tu creatividad, empatía, bienestar y capacidad de colaborar con otras personas.",
    accent: "accent-yellow",
  },
  {
    title: "Crecimiento continuo",
    description: "Aprende mediante la experimentación, la reflexión y la retroalimentación.",
    accent: "accent-red",
  },
  {
    title: "Producto Vivo",
    description: "Construye una obra, prototipo o solución que demuestre tu aprendizaje y pueda seguir evolucionando.",
    accent: "accent-blue",
  },
];

const sessionComponents = [
  {
    id: "knowledge",
    title: "Pilar de Conocimiento (PC)",
    description: "Explora conceptos, herramientas y fundamentos que podrás aplicar directamente en tu proyecto.",
    kind: "component",
    accent: "border-accent-red",
  },
  {
    id: "pause-before-creation",
    title: "Momento Vital (MV)",
    description: "Haz una pausa consciente para recuperar energía y concentración.",
    kind: "pause",
  },
  {
    id: "creative-core",
    title: "Núcleo Creativo (NC)",
    description: "Experimenta, construye y transforma tus conocimientos en un proyecto con propósito.",
    kind: "featured",
    accent: "border-accent-blue",
  },
  {
    id: "pause-before-connection",
    title: "Momento Vital (MV)",
    description: "Desconecta, recarga energía y prepárate para conectar con los demás.",
    kind: "pause",
  },
  {
    id: "human-connection",
    title: "Conexión Humana (CH)",
    description: "Comparte, reflexiona y desarrolla habilidades humanas en comunidad.",
    kind: "component",
    accent: "border-accent-yellow",
  },
];

export default function ProgramDetailPreview() {
  return (
    <section className="py-20 bg-primary-800" aria-labelledby="techhuman-program-heading">
      <div className="container mx-auto px-4">
        <div className="flex flex-col md:flex-row items-center">
          <motion.div
            className="w-full md:w-1/2 mb-10 md:mb-0 md:pr-10"
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <h2 id="techhuman-program-heading" className="text-3xl md:text-4xl font-heading font-bold mb-6">
              Así se vive un Programa de Especialización TechHuman
            </h2>
            <p className="text-muted mb-6">
              Nuestros Programas de Especialización TechHuman integran conocimiento, creatividad, bienestar e impacto social mediante nuestra metodología{" "}
              <strong className="font-semibold">Play & Impact Learning</strong>.
            </p>

            <ul className="space-y-4">
              {programElements.map(({ title, description, accent }) => (
                <li key={title} className="flex">
                  <span className={`${accent} mr-3 mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-current`} aria-hidden="true">
                    <Check className="h-3 w-3 text-slate-950" strokeWidth={2.5} />
                  </span>
                  <div>
                    <h3 className="font-semibold text-lg">{title}</h3>
                    <p className="text-muted">{description}</p>
                  </div>
                </li>
              ))}
            </ul>
          </motion.div>

          <motion.div
            className="w-full md:w-1/2"
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <div className="bg-primary-700 rounded-xl p-6 md:p-8">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-xl font-heading font-semibold">Dentro de una sesión TechHuman</h3>
                <span className="rounded-full bg-accent-blue px-3 py-1 text-xs font-semibold text-white">
                  Experiencia de Aprendizaje
                </span>
              </div>

              <ol className="space-y-4">
                {sessionComponents.map(({ id, title, description, kind, accent }) => (
                  kind === "pause" ? (
                    <li key={id} className="px-3 text-center">
                      <h4 className="inline-flex items-center gap-2 text-sm font-medium">
                        <Coffee className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
                        {title}
                      </h4>
                      <p className="mt-1 text-sm leading-snug text-muted">{description}</p>
                    </li>
                  ) : (
                    <li
                      key={id}
                      className={`rounded-lg border-l-4 p-4 ${accent} ${kind === "featured"
                        ? "bg-[hsl(var(--accent-blue)_/_0.1)] ring-1 ring-inset ring-[hsl(var(--accent-blue)_/_0.4)]"
                        : "bg-primary-800"}`}
                    >
                      <h4 className={kind === "featured" ? "font-semibold" : "font-medium"}>{title}</h4>
                      <p className="text-muted text-sm mt-2">{description}</p>
                    </li>
                  )
                ))}
              </ol>

              <div className="mt-6 text-center">
                <Button asChild className="bg-accent-blue text-white hover:bg-accent-blue hover:opacity-90">
                  <Link href="/about#play-impact-learning">
                    Conoce nuestra metodología
                    <ExternalLink aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
