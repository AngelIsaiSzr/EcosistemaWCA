export type NetworkRouteStatus = "open" | "development";
export type NetworkRouteFormKind = "enrollment" | "interest";
export type NetworkRouteModality = "Mixto/Híbrido" | "En Línea";

export type NetworkRouteVideo = {
  videoUrl: string;
  posterUrl?: string;
  captionsUrl?: string;
};

export type NetworkRoute = {
  slug: string;
  title: string;
  domain: string;
  status: NetworkRouteStatus;
  statusLabel: string;
  startLabel: string;
  summary: string;
  description: string;
  investment: string;
  duration: string;
  modality: NetworkRouteModality;
  audience: string;
  audienceShort: string;
  image: string;
  video?: NetworkRouteVideo;
  highlights: string[];
  modules: { title: string; detail: string }[];
  differentiator: string;
  formKind: NetworkRouteFormKind;
};

export const NETWORK_ROUTES: NetworkRoute[] = [
  {
    slug: "productividad-autonomia-operativa",
    title: "Productividad y Autonomía Operativa",
    domain: "Innovación y Tecnología",
    status: "open",
    statusLabel: "Convocatoria Enero 2027",
    startLabel: "Enero 2027",
    summary:
      "Para emprendimientos que no pueden detenerse cuando falta quien siempre resuelve todo.",
    description:
      "Si tu negocio depende de que tú contestes, recuerdes y cierres cada pendiente, trae un proceso que quieras mejorar. En las sesiones vas a identificar dónde se atora, qué información necesita el equipo para seguir y cómo repartir las tareas. La idea es que otra persona pueda retomar el trabajo y sepa qué hacer, incluso cuando tú no estás.",
    investment: "Inscripción con pago",
    duration: "10 sesiones",
    modality: "Mixto/Híbrido",
    audience: "Emprendedores y PyMES",
    audienceShort: "Emprendedores",
    image: "/media/route-productividad.jpg",
    video: {
      videoUrl: "https://ik.imagekit.io/wca/rutas/productividad-autonomia-operativa/presentacion.mp4",
      posterUrl: "/media/rutas/productividad-autonomia-operativa/portada.jpg",
      captionsUrl: "/media/rutas/productividad-autonomia-operativa/subtitulos.vtt",
    },
    highlights: [
      "Trabajas con un proceso real de tu negocio",
      "Acompañamiento práctico, no solo teoría",
      "Herramientas simples que sí puedes sostener",
      "Una forma más clara de delegar y retomar pendientes",
      "Un registro sencillo de los pasos y la información que necesita tu equipo",
    ],
    modules: [
      {
        title: "Ver con claridad",
        detail: "Detecta dónde se pierde tiempo, datos o clientes en tu operación.",
      },
      {
        title: "Ordenar para crecer",
        detail: "Organiza lo urgente sin que todo dependa de una sola persona.",
      },
      {
        title: "Sostener el cambio",
        detail: "Elige herramientas sencillas y deja el proceso listo para continuar.",
      },
    ],
    differentiator:
      "No vienes a llenar plantillas. Vienes a dejar tu negocio más preparado para seguir, incluso cuando tú no estás.",
    formKind: "enrollment",
  },
  {
    slug: "liderazgo-bienestar-4",
    title: "Liderazgo y Bienestar 4.0",
    domain: "Cultura y Personas",
    status: "development",
    statusLabel: "En desarrollo",
    startLabel: "Próximamente",
    summary:
      "Para líderes que quieren resultados sin apagar al equipo en el intento.",
    description:
      "Esta ruta está pensada para directivos y gerentes que necesitan cumplir metas y cuidar al equipo en el día a día. Trabajarás con situaciones habituales, como dar retroalimentación, conversar sobre un desacuerdo y repartir prioridades cuando hay presión. El objetivo es construir hábitos que ayuden al equipo a sostener su trabajo y hablar a tiempo de lo que necesita.",
    investment: "Solicitud empresarial",
    duration: "Por definir",
    modality: "Mixto/Híbrido",
    audience: "Directivos y gerentes",
    audienceShort: "Directivos",
    image: "/media/route-liderazgo.jpg",
    video: {
      videoUrl: "",
      posterUrl: "/media/rutas/liderazgo-bienestar-4/portada.png",
      captionsUrl: "/media/rutas/liderazgo-bienestar-4/subtitulos.vtt",
    },
    highlights: [
      "Liderazgo más cercano y más efectivo",
      "Conversaciones difíciles con más criterio",
      "Equipos con mejor clima y más foco",
      "Una cultura que se puede sostener en el día a día",
      "Criterios para repartir prioridades cuando el equipo trabaja bajo presión",
    ],
    modules: [
      {
        title: "Liderarte primero",
        detail: "Revisa cómo decides, comunicas y sostienes la presión.",
      },
      {
        title: "Mover al equipo",
        detail: "Pasa de mandar tareas a facilitar resultados con las personas.",
      },
      {
        title: "Cuidar el rendimiento",
        detail: "Construye hábitos de liderazgo que no se caen al volver a la oficina.",
      },
    ],
    differentiator:
      "No formamos jefes más duros. Formamos líderes que hacen crecer al equipo y a la operación al mismo tiempo.",
    formKind: "interest",
  },
  {
    slug: "marketing-transformacion-digital",
    title: "Marketing y Transformación Digital",
    domain: "Mercado e Impacto",
    status: "development",
    statusLabel: "En desarrollo",
    startLabel: "Próximamente",
    summary:
      "Para marcas y negocios que quieren verse mejor, vender con más criterio y dejar de improvisar en digital.",
    description:
      "Si cada publicación o campaña de tu negocio se decide sobre la marcha, en esta ruta podrás darle un rumbo a tu presencia digital. Definirás a quién quieres llegar, qué quieres comunicar y qué formatos tienen sentido para tu equipo. También revisarás qué medir para decidir qué ideas vale la pena repetir y cuáles necesitan ajustes.",
    investment: "Solicitud empresarial",
    duration: "Por definir",
    modality: "Mixto/Híbrido",
    audience: "Marketing, PyMES y emprendimientos",
    audienceShort: "Marketing y PyMES",
    image: "/media/route-marketing.jpg",
    video: {
      videoUrl: "",
      posterUrl: "/media/rutas/marketing-transformacion-digital/portada.png",
      captionsUrl: "/media/rutas/marketing-transformacion-digital/subtitulos.vtt",
    },
    highlights: [
      "Una presencia digital con más intención",
      "Ideas creativas con sentido de negocio",
      "Mejor uso de herramientas, sin complicarte de más",
      "Campañas que se pueden explicar y repetir",
      "Criterios para elegir formatos de contenido según tu audiencia",
    ],
    modules: [
      {
        title: "Pensar distinto",
        detail: "Sal de lo predecible y encuentra un ángulo que sí conecte.",
      },
      {
        title: "Hacer que se note",
        detail: "Convierte ideas en contenido, campañas y presencia comercial.",
      },
      {
        title: "Medir para mejorar",
        detail: "Aprende qué está funcionando y qué conviene ajustar.",
      },
    ],
    differentiator:
      "No se trata de publicar más. Se trata de que tu marca se entienda, se recuerde y venda mejor.",
    formKind: "interest",
  },
];

export function getNetworkRoute(slug: string) {
  return NETWORK_ROUTES.find((route) => route.slug === slug);
}

export function getRouteFormPath(route: NetworkRoute) {
  return `/routes/${route.slug}/inscripcion`;
}
