import JSZip from "jszip";

export const ACTA_AREAS = [
  "Academia y de Innovación Educativa",
  "Comunicación y Experiencia",
  "Desarrollo Tecnológico e Innovación",
  "Estrategia y Finanzas",
  "Investigación e Información",
  "Operaciones y Logística",
  "Talento y Bienestar",
] as const;

export const ACTA_CHECKLIST = [
  "Informe breve del estado de la Dirección y proyectos activos.",
  "Pendientes, fechas, acuerdos y responsables registrados.",
  "Archivos editables y documentos guardados en espacios institucionales.",
  "Accesos, permisos y cuentas institucionales transferidos o revocados.",
  "Recursos entregados y grupos, contactos o colaboraciones activas debidamente informados.",
  "Copias no autorizadas de información confidencial eliminadas.",
] as const;

const MONTHS = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
];
const DAYS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

const NAME = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ'.-]+(\s+[A-Za-zÁÉÍÓÚÜÑáéíóúüñ'.-]+)+$/;

function storageGet(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function storageSet(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* el navegador puede bloquear el almacenamiento */
  }
}

/** Última acta registrada. En 2026 el generador parte de la 0004. */
export function lastActaNumber(year: number) {
  const stored = storageGet(`wca_baja_last_${year}`);
  if (stored != null && stored !== "") return Number(stored) || 0;
  return year === 2026 ? 4 : 0;
}

export function sedeCode(sede: string) {
  const normalized = sede
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z]/g, "")
    .toUpperCase();
  if (normalized === "MONTERREY" || normalized === "MTY") return "MTY";
  return (normalized.slice(0, 3) || "SED").toUpperCase();
}

export function suggestedFolio(sede: string, year = new Date().getFullYear()) {
  const next = lastActaNumber(year) + 1;
  return `WCA-${sedeCode(sede)}-BAJA-${year}-${String(next).padStart(4, "0")}`;
}

export function rememberFolio(folio: string) {
  const year = folio.slice(-9, -5);
  const num = Number(folio.slice(-4));
  if (!/^\d{4}$/.test(year) || !Number.isFinite(num)) return;
  const current = lastActaNumber(Number(year));
  if (num > current) storageSet(`wca_baja_last_${year}`, String(num));
}

export function parseActaDate(value: string) {
  return new Date(`${value}T12:00:00`);
}

export function formatActaShort(value: string) {
  const d = parseActaDate(value);
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
}

export function formatActaLong(value: string) {
  const d = parseActaDate(value);
  return `${DAYS[d.getDay()]} ${d.getDate()} de ${MONTHS[d.getMonth()]} de ${d.getFullYear()}`;
}

export function daysBetween(aviso: string, efectiva: string) {
  if (!aviso || !efectiva) return null;
  return Math.round((parseActaDate(efectiva).getTime() - parseActaDate(aviso).getTime()) / 86400000);
}

function collapse(value: string) {
  return value.trim().replace(/\s+/g, " ");
}

export type ActaField =
  | "folio"
  | "sede"
  | "lugar"
  | "nombre"
  | "receptora"
  | "convenio"
  | "rep"
  | "aviso"
  | "efectiva"
  | "firma"
  | "xa"
  | "xf"
  | "pend";

export function validateActaField(
  id: ActaField,
  raw: string,
  ctx: { aviso: string; efectiva: string; exception: boolean },
): { value: string; error: string | null } {
  let value = id === "pend" ? raw.trim() : collapse(raw);
  if (id === "folio") value = value.toUpperCase();

  let error: string | null = null;
  if (id === "folio" && !/^WCA-[A-Z]{2,4}-BAJA-\d{4}-\d{4}$/.test(value)) {
    error = "Formato: WCA-MTY-BAJA-2026-0005.";
  } else if (id === "sede" && !/^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ ]{3,}$/.test(value)) {
    error = "Nombre de sede no válido.";
  } else if ((id === "lugar" || id === "pend") && value.length <= 1) {
    error = id === "pend" ? 'Escribe los pendientes o "Ninguno".' : "Campo obligatorio.";
  } else if (id === "nombre" && !NAME.test(value)) {
    error = "Escribe nombre y apellidos (solo letras).";
  } else if (id === "receptora" && value.length <= 2) {
    error = "Indica nombre completo o cargo designado.";
  } else if (id === "convenio" && value.length < 4) {
    error = "Indica fecha o folio del convenio.";
  } else if (id === "rep" && !NAME.test(value)) {
    error = "Nombre completo de quien firma.";
  } else if ((id === "aviso" || id === "efectiva" || id === "firma" || id === "xf") && !value) {
    if (id !== "xf" || ctx.exception) error = "Selecciona una fecha.";
  } else if (id === "efectiva" && ctx.aviso && value < ctx.aviso) {
    error = "No puede ser anterior al aviso.";
  } else if (id === "firma" && ctx.efectiva && value < ctx.efectiva) {
    error = "La firma es después de la fecha efectiva.";
  } else if (id === "xa" && ctx.exception && value.length <= 3) {
    error = "Indica quién autorizó la excepción.";
  }

  return { value, error };
}

function xmlEscape(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function fillActaXml(template: string, values: Record<string, string>) {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => xmlEscape(values[key] ?? ""));
}

const FILE_UNSAFE = /[<>:"/\\|?*\u0000-\u001F]/g;

function sanitizeActaFilePart(value: string) {
  return value.replace(FILE_UNSAFE, "").replace(/\s+/g, " ").trim().replace(/[. ]+$/g, "");
}

export function actaFileName(nombre: string, folio: string) {
  const numero = folio.trim().slice(-4);
  return `Acta de Baja - ${sanitizeActaFilePart(nombre)} - ${sanitizeActaFilePart(numero)}.docx`;
}

export async function buildActaDocx(base64: string, documentXml: string) {
  const zip = await JSZip.loadAsync(base64, { base64: true });
  zip.file("word/document.xml", documentXml);
  return zip.generateAsync({
    type: "blob",
    mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  });
}
