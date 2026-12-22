import { useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet";
import { Link } from "wouter";
import { FileDown, Lock } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import Navbar from "@/components/layout/navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  AREA_DIRECTORS,
  AREA_KEYS,
  CONVENIO_AREAS,
  buildConvenioDocx,
  convenioFileName,
  convenioPeriod,
  convenioVigenciaIso,
  convenioYears,
  validateConvenioVigencia,
  formatConvenioDate,
  fillConvenioXml,
  normalizeConvenioField,
  type AreaKey,
  type ConvenioField,
  type ConvenioRole,
  type PersonGender,
} from "@/lib/convenio-wca";

const FIELDS: ConvenioField[] = ["nombre", "matricula", "correo", "telefono", "rep", "dirn"];

const LOCKED_ROLES = [
  { id: "chief", label: "Chief of Staff" },
  { id: "subdireccion", label: "Subdirección" },
] as const;

function todayIso() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function FieldError({ message }: { message?: string }) {
  return <span className="mt-1 block min-h-4 text-xs text-destructive">{message ?? ""}</span>;
}

function PreviewValue({ value, empty }: { value: string; empty: string }) {
  const text = value.trim();
  if (!text) return <span className="text-slate-400">{empty}</span>;
  return <>{text}</>;
}

function ConvenioPreview({
  role,
  area,
  gender,
  nombre,
  matricula,
  telefono,
  correo,
  directorName,
  directorGender,
  firma,
  repGender,
  repName,
  inicio,
  fin,
}: {
  role: ConvenioRole;
  area: AreaKey;
  gender: PersonGender;
  nombre: string;
  matricula: string;
  telefono: string;
  correo: string;
  directorName: string;
  directorGender: PersonGender;
  firma: string;
  repGender: PersonGender;
  repName: string;
  inicio: Date;
  fin: Date;
}) {
  const areaName = CONVENIO_AREAS[area];
  const personTitle = gender === "F" ? "Colaboradora" : "Colaborador";
  const personArticle = gender === "F" ? "La Colaboradora" : "El Colaborador";
  const roleTitle = gender === "F" ? "Directora" : "Director";
  const directorTitle = directorGender === "F" ? "Directora" : "Director";
  const repTitle = repGender === "F" ? "Subdirectora" : "Subdirector";
  const cargo =
    role === "miembro"
      ? `Miembro de ${areaName} de la Sede Monterrey del Ecosistema WCA`
      : `${roleTitle} de ${areaName} de la Sede Monterrey del Ecosistema WCA`;
  const firmaDate = firma ? formatConvenioDate(new Date(`${firma}T12:00:00`)) : "";
  const rows: { label: string; value: string; empty: string }[] = [
    { label: personTitle, value: nombre, empty: "Nombre de la persona" },
    { label: "Matrícula", value: matricula.trim() ? matricula : "No aplica", empty: "No aplica" },
    { label: "Correo electrónico", value: correo, empty: "correo@ejemplo.com" },
    { label: "Teléfono", value: telefono, empty: "+52 …" },
    { label: "Cargo", value: cargo, empty: "" },
  ];
  if (role === "miembro") {
    rows.push({
      label: directorTitle,
      value: directorName,
      empty: "Nombre del Director/a",
    });
  }
  rows.push(
    {
      label: "Representante de WCA",
      value: `${repName.trim() || "Quien firma por WCA"}, ${repTitle} de la Sede Monterrey del Ecosistema WCA`,
      empty: "",
    },
    { label: "Fecha de firma", value: firmaDate, empty: "Fecha de firma" },
    {
      label: "Vigencia",
      value: `Del ${formatConvenioDate(inicio, true)} al ${formatConvenioDate(fin, true)}`,
      empty: "",
    },
  );

  return (
    <aside className="flex min-h-0 flex-col">
      <p className="mb-2 shrink-0 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        Vista previa
      </p>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain">
        <div className="my-auto w-full shrink-0 rounded-2xl border bg-white px-6 py-7 text-slate-800 shadow-sm sm:px-8">
          <img
            src="/media/logo-wca-oficial-transparent.png"
            alt="Ecosistema WCA"
            className="mx-auto h-16 w-auto object-contain"
            draggable={false}
          />
          <p className="mt-5 text-center text-[13px] font-bold uppercase leading-snug tracking-wide text-[#559BE1]">
            Convenio de colaboración voluntaria, confidencialidad y responsabilidades
          </p>
          <p className="mt-3 text-center text-sm font-semibold">Dirección de {areaName}</p>
          <p className="mt-1 text-center text-xs text-slate-500">
            World Community Academy · Ecosistema WCA
          </p>

          <dl className="mt-6 space-y-2.5 border-y border-slate-200 py-4 text-[13px] leading-snug">
            {rows.map((row) => (
              <div key={row.label} className="grid grid-cols-[8.75rem_minmax(0,1fr)] gap-2">
                <dt className="text-slate-500">{row.label}</dt>
                <dd className="font-medium">
                  <PreviewValue value={row.value} empty={row.empty} />
                </dd>
              </div>
            ))}
          </dl>

          <p className="mt-4 text-[11px] leading-relaxed text-slate-500">
            Ubicación operativa: Edificio de Emprendimiento Tec, Centrales Norte, 4.º piso, Campus
            Monterrey. Contacto oficial +52 784 110 0108 · contacto@ecosistemawca.com
          </p>
          <p className="mt-4 text-[12px] leading-relaxed">
            Celebrado en Monterrey, Nuevo León. Por una parte,{" "}
            <PreviewValue value={repName} empty="quien firma por WCA" />, en su carácter de {repTitle}{" "}
            de la Sede Monterrey. Y por la otra,{" "}
            <PreviewValue value={nombre} empty="la persona colaboradora" />, quien participará como{" "}
            {cargo.charAt(0).toLowerCase() + cargo.slice(1)}, a quien se le denominará “{personArticle}”.
          </p>
          <p className="mt-4 text-[11px] leading-relaxed text-slate-400">
            Maqueta de la primera hoja. El archivo Word conserva el diseño oficial completo.
          </p>
        </div>
      </div>
    </aside>
  );
}

export default function OperacionesConveniosPage() {
  const { user, isLoading } = useAuth();
  const yearOptions = useMemo(() => convenioYears(), []);
  const [templates, setTemplates] = useState<Record<string, string> | null>(null);
  const [docxBase, setDocxBase] = useState<string | null>(null);
  const [assetError, setAssetError] = useState("");
  const [role, setRole] = useState<ConvenioRole>("miembro");
  const [area, setArea] = useState<AreaKey>("acad");
  const [gender, setGender] = useState<PersonGender>("F");
  const [nombre, setNombre] = useState("");
  const [matricula, setMatricula] = useState("");
  const [telefono, setTelefono] = useState("");
  const [correo, setCorreo] = useState("");
  const [directorName, setDirectorName] = useState(AREA_DIRECTORS.acad.name);
  const [directorGender, setDirectorGender] = useState<PersonGender>(AREA_DIRECTORS.acad.gender);
  const [year, setYear] = useState(String(yearOptions.selected));
  const [semester, setSemester] = useState<"1" | "2">("1");
  const [firma, setFirma] = useState(todayIso);
  const [repGender, setRepGender] = useState<PersonGender>("F");
  const [repName, setRepName] = useState("Sofía Alejandra Pacheco Herrera");
  const [errors, setErrors] = useState<Partial<Record<ConvenioField, string>>>({});
  const [message, setMessage] = useState("");
  const [generating, setGenerating] = useState(false);

  const values: Record<ConvenioField, string> = {
    nombre,
    matricula,
    correo,
    telefono,
    rep: repName,
    dirn: directorName,
  };

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetch("/convenios/templates.json").then((res) => {
        if (!res.ok) throw new Error("plantillas");
        return res.json() as Promise<Record<string, string>>;
      }),
      fetch("/convenios/docx-base.b64").then((res) => {
        if (!res.ok) throw new Error("base");
        return res.text();
      }),
    ])
      .then(([nextTemplates, base]) => {
        if (cancelled) return;
        setTemplates(nextTemplates);
        setDocxBase(base.trim());
      })
      .catch(() => {
        if (!cancelled) setAssetError("No se pudieron cargar las plantillas del convenio.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!templates) return;
    if (templates[`${role}|${area}`]) return;
    const next = AREA_KEYS.find((key) => templates[`${role}|${key}`]);
    if (next) setArea(next);
  }, [role, area, templates]);

  useEffect(() => {
    const director = AREA_DIRECTORS[area];
    setDirectorName(director.name);
    setDirectorGender(director.gender);
  }, [area]);

  const period = useMemo(
    () => convenioPeriod(role, Number(year), semester),
    [role, year, semester],
  );

  if (isLoading || !user || user.role !== "operaciones") {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <LoadingSpinner size="lg" text="Cargando..." />
      </div>
    );
  }

  const setField = (id: ConvenioField, value: string) => {
    if (id === "nombre") setNombre(value);
    if (id === "matricula") setMatricula(value);
    if (id === "correo") setCorreo(value);
    if (id === "telefono") setTelefono(value);
    if (id === "rep") setRepName(value);
    if (id === "dirn") setDirectorName(value);
  };

  const validateField = (id: ConvenioField, raw = values[id]) => {
    const result = normalizeConvenioField(id, raw, role);
    setField(id, result.value);
    setErrors((prev) => ({ ...prev, [id]: result.error ?? undefined }));
    return result.error == null;
  };

  const generate = async () => {
    const checked = FIELDS.map((id) => ({ id, ...normalizeConvenioField(id, values[id], role) }));
    const nextErrors: Partial<Record<ConvenioField, string>> = {};
    for (const item of checked) {
      setField(item.id, item.value);
      if (item.error) nextErrors[item.id] = item.error;
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0 || !templates || !docxBase) {
      setMessage("Revisa los campos marcados en rojo.");
      return;
    }
    if (!firma) {
      setMessage("Selecciona la fecha de firma.");
      return;
    }
    const vigencia = convenioVigenciaIso(role, Number(year), semester);
    const vigenciaError = vigencia
      ? validateConvenioVigencia(vigencia.start, vigencia.end)
      : "Las fechas de vigencia no son válidas.";
    if (!vigencia || vigenciaError) {
      setMessage(vigenciaError ?? "Las fechas de vigencia no son válidas.");
      return;
    }
    const template = templates[`${role}|${area}`];
    if (!template) {
      setMessage("Esa dirección no tiene plantilla para el rol elegido.");
      return;
    }
    const byId = Object.fromEntries(checked.map((item) => [item.id, item.value])) as Record<
      ConvenioField,
      string
    >;
    const normalized = {
      nombre: byId.nombre,
      matricula: byId.matricula,
      correo: byId.correo,
      telefono: byId.telefono,
      directorName: byId.dirn,
      repName: byId.rep,
    };
    try {
      setGenerating(true);
      setMessage("Generando…");
      const xml = fillConvenioXml(template, {
        role,
        ...normalized,
        directorGender,
        personGender: gender,
        repGender,
        firma: new Date(`${firma}T12:00:00`),
        inicio: period.start,
        fin: period.end,
      });
      const blob = await buildConvenioDocx(docxBase, xml);
      const filename = convenioFileName({
        role,
        area,
        gender,
        nombre: normalized.nombre,
        startIso: vigencia.start,
        endIso: vigencia.end,
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      link.click();
      URL.revokeObjectURL(url);
      setMessage(`Listo: ${filename}`);
    } catch (error) {
      const detail = error instanceof Error ? error.message : "error desconocido";
      setMessage(`No se pudo generar: ${detail}`);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <>
      <Helmet>
        <title>Generar convenios | Operaciones</title>
      </Helmet>
      <div className="flex h-dvh flex-col overflow-hidden bg-background">
        <Navbar />
        <main className="mx-auto flex h-full min-h-0 w-full max-w-6xl flex-col px-4 pb-4 pt-24">
          <div className="mb-4 shrink-0">
            <p className="text-sm text-muted-foreground">
              <Link href="/operaciones" className="hover:text-foreground">
                Inicio
              </Link>
              {" › "}
              Generar convenios
            </p>
            <h1 className="mt-1 font-heading text-4xl font-bold">Generar convenios</h1>
            <p className="mt-2 text-muted-foreground">
              Arma el convenio de colaboración de cualquier miembro o director de las direcciones
              de la sede y descárgalo en Word con el formato oficial. Sede Monterrey.
            </p>
          </div>

          {assetError ? (
            <p className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
              {assetError}
            </p>
          ) : (
            <div className="grid min-h-0 flex-1 grid-rows-2 gap-4 lg:grid-cols-2 lg:grid-rows-1">
            <div className="min-h-0 space-y-4 overflow-y-auto overscroll-contain pr-1">
              <section className="rounded-2xl border bg-card p-5">
                <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Rol
                </h2>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: "miembro", label: "Miembro" },
                      { id: "director", label: "Director/a" },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setRole(item.id)}
                      className={cn(
                        "rounded-xl border px-3 py-2.5 text-sm font-medium transition",
                        role === item.id
                          ? "border-[#5b8fd4] bg-[#5b8fd4]/10 text-foreground ring-2 ring-[#5b8fd4]/30"
                          : "bg-background hover:border-muted-foreground/30",
                      )}
                    >
                      {item.label}
                    </button>
                  ))}
                  {LOCKED_ROLES.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      disabled
                      title="Requiere firma y autorización previa del Director de Sede"
                      className="inline-flex cursor-not-allowed items-center justify-center gap-1.5 rounded-xl border bg-muted/40 px-3 py-2.5 text-sm font-medium text-muted-foreground opacity-70"
                    >
                      <Lock className="h-3.5 w-3.5" />
                      {item.label}
                    </button>
                  ))}
                </div>
                <p className="mt-3 text-sm text-center text-muted-foreground">
                  Subdirección y CoS se tramitan directamente con el Director de Sede.
                </p>
              </section>

              <section className="rounded-2xl border bg-card p-5">
                <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Dirección y persona
                </h2>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <Label>Dirección</Label>
                    <Select value={area} onValueChange={(value) => setArea(value as AreaKey)}>
                      <SelectTrigger className="mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {AREA_KEYS.map((key) => {
                          const available = !!templates?.[`${role}|${key}`];
                          return (
                            <SelectItem key={key} value={key} disabled={!available && !!templates}>
                              Dirección de {CONVENIO_AREAS[key]}
                              {!available && templates ? " (sin plantilla)" : ""}
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Se denomina</Label>
                    <Select value={gender} onValueChange={(value) => setGender(value as PersonGender)}>
                      <SelectTrigger className="mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="F">La Colaboradora</SelectItem>
                        <SelectItem value="M">El Colaborador</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="nombre">Nombre completo</Label>
                    <Input
                      id="nombre"
                      className={cn("mt-1", errors.nombre && "border-destructive")}
                      value={nombre}
                      autoComplete="off"
                      onChange={(e) => setNombre(e.target.value)}
                      onBlur={() => nombre.trim() && validateField("nombre")}
                    />
                    <FieldError message={errors.nombre} />
                  </div>
                  <div>
                    <Label htmlFor="matricula">Matrícula (opcional)</Label>
                    <Input
                      id="matricula"
                      className={cn("mt-1", errors.matricula && "border-destructive")}
                      value={matricula}
                      placeholder="Solo si aplica"
                      maxLength={15}
                      onChange={(e) => setMatricula(e.target.value)}
                      onBlur={() => matricula.trim() && validateField("matricula")}
                    />
                    <FieldError message={errors.matricula} />
                  </div>
                  <div>
                    <Label htmlFor="telefono">Teléfono</Label>
                    <Input
                      id="telefono"
                      type="tel"
                      className={cn("mt-1", errors.telefono && "border-destructive")}
                      value={telefono}
                      placeholder="+52 81 1234 5678"
                      onChange={(e) => setTelefono(e.target.value)}
                      onBlur={() => telefono.trim() && validateField("telefono")}
                    />
                    <FieldError message={errors.telefono} />
                  </div>
                  <div className="sm:col-span-2">
                    <Label htmlFor="correo">Correo electrónico</Label>
                    <Input
                      id="correo"
                      type="email"
                      className={cn("mt-1", errors.correo && "border-destructive")}
                      value={correo}
                      placeholder="nombre@ejemplo.com"
                      onChange={(e) => setCorreo(e.target.value)}
                      onBlur={() => correo.trim() && validateField("correo")}
                    />
                    <FieldError message={errors.correo} />
                  </div>
                </div>
              </section>

              {role === "miembro" && (
                <section className="rounded-2xl border bg-card p-5">
                  <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Director/a del área
                  </h2>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div>
                      <Label htmlFor="dirn">Nombre del Director/a</Label>
                      <Input
                        id="dirn"
                        className={cn("mt-1", errors.dirn && "border-destructive")}
                        value={directorName}
                        autoComplete="off"
                        onChange={(e) => setDirectorName(e.target.value)}
                        onBlur={() => directorName.trim() && validateField("dirn")}
                      />
                      <FieldError message={errors.dirn} />
                    </div>
                    <div>
                      <Label>Cargo</Label>
                      <Select
                        value={directorGender}
                        onValueChange={(value) => setDirectorGender(value as PersonGender)}
                      >
                        <SelectTrigger className="mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="F">Directora</SelectItem>
                          <SelectItem value="M">Director</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <p className="text-sm text-center text-muted-foreground">
                    Se llena con el organigrama actual. Cámbialo si es necesario.
                  </p>
                </section>
              )}

              <section className="rounded-2xl border bg-card p-5">
                <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Periodo y firma
                </h2>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div className={role === "director" ? "sm:col-span-2" : undefined}>
                    <Label>Año</Label>
                    <Select value={year} onValueChange={setYear}>
                      <SelectTrigger className="mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {yearOptions.years.map((item) => (
                          <SelectItem key={item} value={String(item)}>
                            {item}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  {role === "miembro" && (
                    <div>
                      <Label>Semestre</Label>
                      <Select value={semester} onValueChange={(value) => setSemester(value as "1" | "2")}>
                        <SelectTrigger className="mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="1">1 ene – 30 jun</SelectItem>
                          <SelectItem value="2">1 jul – 31 dic</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                  <div>
                    <Label htmlFor="firma">Fecha de firma</Label>
                    <Input
                      id="firma"
                      type="date"
                      className="mt-1"
                      value={firma}
                      onChange={(e) => setFirma(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label>Firma por WCA</Label>
                    <Select value={repGender} onValueChange={(value) => setRepGender(value as PersonGender)}>
                      <SelectTrigger className="mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="F">Subdirectora</SelectItem>
                        <SelectItem value="M">Subdirector</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="sm:col-span-2">
                    <Label htmlFor="rep">Nombre de quien firma por WCA</Label>
                    <Input
                      id="rep"
                      className={cn("mt-1", errors.rep && "border-destructive")}
                      value={repName}
                      onChange={(e) => setRepName(e.target.value)}
                      onBlur={() => repName.trim() && validateField("rep")}
                    />
                    <FieldError message={errors.rep} />
                  </div>
                </div>
                <p className="text-sm text-center text-muted-foreground">{period.label}</p>
              </section>

              <Button
                className="h-11 w-full bg-[#5b8fd4] hover:bg-[#4a7fc4]"
                disabled={generating || !templates || !docxBase || !firma}
                onClick={() => void generate()}
              >
                <FileDown className="h-4 w-4" />
                {generating ? "Generando…" : "Generar contrato (.docx)"}
              </Button>
              <p className="min-h-5 text-sm text-muted-foreground">{message}</p>
            </div>
            <ConvenioPreview
              role={role}
              area={area}
              gender={gender}
              nombre={nombre}
              matricula={matricula}
              telefono={telefono}
              correo={correo}
              directorName={directorName}
              directorGender={directorGender}
              firma={firma}
              repGender={repGender}
              repName={repName}
              inicio={period.start}
              fin={period.end}
            />
            </div>
          )}
        </main>
      </div>
    </>
  );
}
