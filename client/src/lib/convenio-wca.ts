import JSZip from "jszip";

export type ConvenioRole = "miembro" | "director";
export type AreaKey = "acad" | "comu" | "dtec" | "estr" | "inve" | "oper" | "tale";
export type PersonGender = "F" | "M";

export const CONVENIO_AREAS: Record<AreaKey, string> = {
  acad: "Academia y de Innovación Educativa",
  comu: "Comunicación y Experiencia",
  dtec: "Desarrollo Tecnológico e Innovación",
  estr: "Estrategia y Finanzas",
  inve: "Investigación e Información",
  oper: "Operaciones y Logística",
  tale: "Talento y Bienestar",
};

export const AREA_KEYS = Object.keys(CONVENIO_AREAS) as AreaKey[];

/** Director/a de cada área, para el convenio de miembro. */
export const AREA_DIRECTORS: Record<AreaKey, { name: string; gender: PersonGender }> = {
  acad: { name: "Paola Silva Esparza", gender: "F" },
  comu: { name: "Lia Montserrat Mirón Pavón", gender: "F" },
  dtec: { name: "Paola Vanessa Cárdenas Gómez", gender: "F" },
  estr: { name: "Rodrigo Flores Manríquez", gender: "M" },
  inve: { name: "Alessia García Vázquez", gender: "F" },
  oper: { name: "Duly Alexandra Hernández Morales", gender: "F" },
  tale: { name: "Diana Goretti Fonseca Gallardo", gender: "F" },
};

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

const NAME =
  /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ'.-]+(\s+[A-Za-zÁÉÍÓÚÜÑáéíóúüñ'.-]+)+$/;

export function convenioYears(now = new Date()) {
  const y0 = now.getFullYear();
  const years: number[] = [];
  for (let y = y0 - 1; y <= y0 + 3; y++) years.push(y);
  return { years, selected: y0 + 1 };
}

export function formatConvenioDate(date: Date, withWeekday = false) {
  const base = `${date.getDate()} de ${MONTHS[date.getMonth()]} de ${date.getFullYear()}`;
  return withWeekday ? `${DAYS[date.getDay()]} ${base}` : base;
}

export function convenioPeriod(role: ConvenioRole, year: number, semester: "1" | "2") {
  const start =
    role === "director" || semester === "1" ? new Date(year, 0, 1) : new Date(year, 6, 1);
  const end =
    role === "director" || semester === "2" ? new Date(year, 11, 31) : new Date(year, 5, 30);
  const label =
    role === "director"
      ? `Vigencia: del ${formatConvenioDate(start, true)} al ${formatConvenioDate(end, true)} (año completo)`
      : `Vigencia: del ${formatConvenioDate(start, true)} al ${formatConvenioDate(end, true)} (semestre)`;
  const iso = convenioVigenciaIso(role, year, semester);
  return { start, end, label, startIso: iso?.start ?? "", endIso: iso?.end ?? "" };
}

/** Fechas de vigencia en AAAA-MM-DD, sin conversión a UTC. */
export function convenioVigenciaIso(
  role: ConvenioRole,
  year: number,
  semester: "1" | "2",
): { start: string; end: string } | null {
  if (!Number.isInteger(year) || year < 2000 || year > 2100) return null;
  if (role === "director") return { start: `${year}-01-01`, end: `${year}-12-31` };
  if (semester === "1") return { start: `${year}-01-01`, end: `${year}-06-30` };
  if (semester === "2") return { start: `${year}-07-01`, end: `${year}-12-31` };
  return null;
}

export function isConvenioIsoDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const year = Number(value.slice(0, 4));
  const month = Number(value.slice(5, 7));
  const day = Number(value.slice(8, 10));
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

export function validateConvenioVigencia(startIso: string, endIso: string) {
  if (!isConvenioIsoDate(startIso) || !isConvenioIsoDate(endIso)) {
    return "Las fechas de vigencia no son válidas.";
  }
  if (startIso > endIso) return "La vigencia debe iniciar antes de terminar.";
  return null;
}

/** Cargo oficial para el nombre del archivo, según rol, género y área. */
export function convenioOfficialCargo(role: ConvenioRole, area: AreaKey, gender: PersonGender) {
  const areaName = CONVENIO_AREAS[area];
  if (role === "director") {
    return `${gender === "F" ? "Directora" : "Director"} de ${areaName}`;
  }
  return `Integrante de ${areaName}`;
}

function collapse(value: string) {
  return value.trim().replace(/\s+/g, " ");
}

export type ConvenioField = "nombre" | "matricula" | "correo" | "telefono" | "rep" | "dirn";

export function normalizeConvenioField(
  id: ConvenioField,
  raw: string,
  role: ConvenioRole,
): { value: string; error: string | null } {
  let value = collapse(raw);
  if (id === "matricula") value = value.toUpperCase();
  if (id === "telefono") {
    const digits = value.replace(/\D/g, "");
    if (digits.length === 10) {
      value = `+52 ${digits.slice(0, 2)} ${digits.slice(2, 6)} ${digits.slice(6)}`;
    } else if (digits.length === 12 && digits.startsWith("52")) {
      value = `+52 ${digits.slice(2, 4)} ${digits.slice(4, 8)} ${digits.slice(8)}`;
    }
  }

  let error: string | null = null;
  if (id === "nombre" || id === "rep") {
    if (!NAME.test(value)) error = id === "rep" ? "Nombre completo de quien firma." : "Escribe nombre y apellidos (solo letras).";
  } else if (id === "matricula") {
    if (value !== "" && !/^[A-Z0-9-]{4,15}$/.test(value)) error = "Solo letras y números (4 a 15).";
  } else if (id === "correo") {
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(value)) error = "Correo no válido.";
  } else if (id === "telefono") {
    const digits = value.replace(/\D/g, "");
    if (!(/^\+?[\d\s()-]+$/.test(value) && digits.length >= 10 && digits.length <= 13)) {
      error = "Teléfono de 10 dígitos (con lada; +52 opcional).";
    }
  } else if (id === "dirn") {
    if (role === "miembro" && !NAME.test(value)) error = "Nombre completo del Director/a.";
  }

  return { value, error };
}

function xmlEscape(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function fillConvenioXml(
  template: string,
  input: {
    role: ConvenioRole;
    nombre: string;
    matricula: string;
    correo: string;
    telefono: string;
    directorName: string;
    directorGender: PersonGender;
    personGender: PersonGender;
    repName: string;
    repGender: PersonGender;
    firma: Date;
    inicio: Date;
    fin: Date;
  },
) {
  const F = input.personGender === "F";
  const DF = input.directorGender === "F";
  const matricula = input.matricula.trim() ? input.matricula : "No aplica";
  const values: Record<string, string> = {
    NOMBRE: input.nombre,
    MATRICULA: matricula,
    CORREO: input.correo.trim(),
    TELEFONO: input.telefono,
    DIRN: input.directorName,
    el_dir: DF ? "la Directora" : "el Director",
    al_dir: DF ? "a la Directora" : "al Director",
    del_dir: DF ? "de la Directora" : "del Director",
    su_dir: DF ? "su Directora" : "su Director",
    Dirx: DF ? "Directora" : "Director",
    REP: input.repName.trim(),
    REP_CARGO: input.repGender === "F" ? "Subdirectora" : "Subdirector",
    FECHA_FIRMA: formatConvenioDate(input.firma),
    INICIO: formatConvenioDate(input.inicio, true),
    FIN: formatConvenioDate(input.fin, true),
    al_col: F ? "a la Colaboradora" : "al Colaborador",
    del_col: F ? "de la Colaboradora" : "del Colaborador",
    El_col: F ? "La Colaboradora" : "El Colaborador",
    el_col: F ? "la Colaboradora" : "el Colaborador",
    Col: F ? "Colaboradora" : "Colaborador",
    del_miembro: F ? "de la Miembro" : "del Miembro",
    Dir: F ? "Directora" : "Director",
  };

  const withoutMatricula = matricula === "No aplica";
  return template
    .replace(withoutMatricula ? "con matrícula {{MATRICULA}}, " : "\u0000", "con ")
    .replace(/\{\{(\w+)\}\}/g, (_, token: string) => xmlEscape(values[token] ?? ""));
}

const FILE_UNSAFE = /[<>:"/\\|?*\u0000-\u001F]/g;

function sanitizeConvenioFilePart(value: string) {
  return value.replace(FILE_UNSAFE, "").replace(/\s+/g, " ").trim().replace(/[. ]+$/g, "");
}

export function convenioFileName(input: {
  role: ConvenioRole;
  area: AreaKey;
  gender: PersonGender;
  nombre: string;
  startIso: string;
  endIso: string;
}) {
  const nombre = sanitizeConvenioFilePart(input.nombre);
  const cargo = sanitizeConvenioFilePart(convenioOfficialCargo(input.role, input.area, input.gender));
  return `Convenio - ${nombre} - ${cargo} - ${input.startIso} a ${input.endIso}.docx`;
}

export async function buildConvenioDocx(base64: string, documentXml: string) {
  const zip = await JSZip.loadAsync(base64, { base64: true });
  zip.file("word/document.xml", documentXml);
  return zip.generateAsync({
    type: "blob",
    mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  });
}
