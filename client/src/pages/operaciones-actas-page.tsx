import { useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet";
import { Link } from "wouter";
import { FileDown } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import Navbar from "@/components/layout/navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  ACTA_AREAS,
  ACTA_CHECKLIST,
  actaFileName,
  buildActaDocx,
  daysBetween,
  fillActaXml,
  formatActaLong,
  formatActaShort,
  rememberFolio,
  suggestedFolio,
  validateActaField,
  type ActaField,
} from "@/lib/acta-baja";

function todayIso() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function FieldError({ message }: { message?: string }) {
  return <span className="mt-1 block min-h-4 text-xs text-destructive">{message ?? ""}</span>;
}

export default function OperacionesActasPage() {
  const { user, isLoading } = useAuth();
  const [template, setTemplate] = useState<string | null>(null);
  const [docxBase, setDocxBase] = useState<string | null>(null);
  const [assetError, setAssetError] = useState("");
  const [folio, setFolio] = useState(() => suggestedFolio("Monterrey"));
  const [folioTouched, setFolioTouched] = useState(false);
  const [sede, setSede] = useState("Monterrey");
  const [lugar, setLugar] = useState("Monterrey, Nuevo León, México");
  const [area, setArea] = useState<string>(ACTA_AREAS[0]);
  const [nombre, setNombre] = useState("");
  const [gender, setGender] = useState<"F" | "M">("F");
  const [receptora, setReceptora] = useState("");
  const [motivo, setMotivo] = useState("");
  const [convenio, setConvenio] = useState("");
  const [rep, setRep] = useState("Sofía Alejandra Pacheco Herrera");
  const [repGender, setRepGender] = useState<"F" | "M">("F");
  const [aviso, setAviso] = useState("");
  const [efectiva, setEfectiva] = useState("");
  const [firma, setFirma] = useState(todayIso);
  const [exception, setException] = useState(false);
  const [excMotivo, setExcMotivo] = useState("");
  const [excAuth, setExcAuth] = useState("");
  const [excDate, setExcDate] = useState("");
  const [checks, setChecks] = useState<Array<"Sí" | "N/A">>(() => ACTA_CHECKLIST.map(() => "Sí"));
  const [pend, setPend] = useState("Ninguno.");
  const [errors, setErrors] = useState<Partial<Record<ActaField, string>>>({});
  const [message, setMessage] = useState("");
  const [generating, setGenerating] = useState(false);

  const days = useMemo(() => daysBetween(aviso, efectiva), [aviso, efectiva]);
  const ordinaryOk = days == null || days >= 15;

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetch("/actas/document.xml").then((res) => {
        if (!res.ok) throw new Error("plantilla");
        return res.text();
      }),
      fetch("/actas/docx-base.b64").then((res) => {
        if (!res.ok) throw new Error("base");
        return res.text();
      }),
    ])
      .then(([xml, base]) => {
        if (cancelled) return;
        setTemplate(xml);
        setDocxBase(base.trim());
      })
      .catch(() => {
        if (!cancelled) setAssetError("No se pudieron cargar las plantillas del acta.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!folioTouched) setFolio(suggestedFolio(sede));
  }, [sede, folioTouched]);

  useEffect(() => {
    if (days != null && days < 15) setException(true);
  }, [days]);

  if (isLoading || !user || user.role !== "operaciones") {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <LoadingSpinner size="lg" text="Cargando..." />
      </div>
    );
  }

  const values: Record<ActaField, string> = {
    folio,
    sede,
    lugar,
    nombre,
    receptora,
    convenio,
    rep,
    aviso,
    efectiva,
    firma,
    xa: excAuth,
    xf: excDate,
    pend,
  };

  const setters: Record<ActaField, (value: string) => void> = {
    folio: setFolio,
    sede: setSede,
    lugar: setLugar,
    nombre: setNombre,
    receptora: setReceptora,
    convenio: setConvenio,
    rep: setRep,
    aviso: setAviso,
    efectiva: setEfectiva,
    firma: setFirma,
    xa: setExcAuth,
    xf: setExcDate,
    pend: setPend,
  };

  const checkField = (id: ActaField) => {
    const result = validateActaField(id, values[id], { aviso, efectiva, exception });
    setters[id](result.value);
    setErrors((prev) => ({ ...prev, [id]: result.error ?? undefined }));
    return result.error == null;
  };

  const generate = async () => {
    const fields = Object.keys(values) as ActaField[];
    const checked = fields.map((id) => ({
      id,
      ...validateActaField(id, values[id], { aviso, efectiva, exception }),
    }));
    const nextErrors: Partial<Record<ActaField, string>> = {};
    for (const item of checked) {
      setters[item.id](item.value);
      if (item.error) nextErrors[item.id] = item.error;
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0 || !template || !docxBase) {
      setMessage("Revisa los campos marcados en rojo.");
      return;
    }
    const byId = Object.fromEntries(checked.map((item) => [item.id, item.value])) as Record<ActaField, string>;
    const ex = exception;
    const payload: Record<string, string> = {
      FOLIO: byId.folio,
      AREA: area,
      SEDE: byId.sede,
      SEDE_UP: byId.sede.toUpperCase(),
      NOMBRE: byId.nombre,
      REP: byId.rep,
      REP_CARGO: repGender === "F" ? "Subdirectora" : "Subdirector",
      AVISO: formatActaShort(byId.aviso),
      EFECTIVA: formatActaShort(byId.efectiva),
      FIRMA: formatActaShort(byId.firma),
      FECHA_LARGA: formatActaLong(byId.firma),
      LUGAR: byId.lugar,
      RECEPTORA: byId.receptora,
      MOTIVO: motivo.trim() || "No se especifica",
      CONVENIO: byId.convenio,
      Dirx: gender === "F" ? "Directora" : "Director",
      CHK_ORD: ex ? "☐" : "☒",
      CHK_EXC: ex ? "☒" : "☐",
      EXC_MOTIVO: ex && excMotivo.trim() ? excMotivo.trim() : "N/A",
      EXC_AUT: ex ? byId.xa : "N/A",
      EXC_FECHA: ex ? formatActaShort(byId.xf) : "N/A",
      PEND: byId.pend,
    };
    checks.forEach((value, index) => {
      payload[`R${index + 1}`] = value === "Sí" ? "☒ Sí   ☐ N/A" : "☐ Sí   ☒ N/A";
    });

    try {
      setGenerating(true);
      setMessage("Generando…");
      const xml = fillActaXml(template, payload);
      const blob = await buildActaDocx(docxBase, xml);
      const filename = actaFileName(byId.nombre, byId.folio);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      link.click();
      URL.revokeObjectURL(url);
      rememberFolio(byId.folio);
      const next = suggestedFolio(byId.sede);
      setFolio(next);
      setFolioTouched(false);
      setMessage(`Listo: ${filename} · siguiente folio sugerido ${next}`);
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
        <title>Actas de baja | Operaciones</title>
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
              Actas de baja
            </p>
            <h1 className="mt-1 font-heading text-4xl font-bold">Actas de baja</h1>
            <p className="mt-2 text-muted-foreground">
              Arma el acta de baja y cierre de responsabilidades directivas, y descárgala en Word con
              el formato oficial.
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
                    Folio y sede
                  </h2>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div>
                      <Label htmlFor="folio">Folio interno</Label>
                      <Input
                        id="folio"
                        className={cn("mt-1", errors.folio && "border-destructive")}
                        value={folio}
                        onChange={(e) => {
                          setFolioTouched(true);
                          setFolio(e.target.value);
                        }}
                        onBlur={() => checkField("folio")}
                      />
                      <FieldError message={errors.folio} />
                    </div>
                    <div>
                      <Label htmlFor="sede">Sede</Label>
                      <Input
                        id="sede"
                        className={cn("mt-1", errors.sede && "border-destructive")}
                        value={sede}
                        onChange={(e) => {
                          setSede(e.target.value);
                          setFolioTouched(false);
                        }}
                        onBlur={() => checkField("sede")}
                      />
                      <FieldError message={errors.sede} />
                    </div>
                    <div className="sm:col-span-2">
                      <Label htmlFor="lugar">Lugar del acta</Label>
                      <Input
                        id="lugar"
                        className={cn("mt-1", errors.lugar && "border-destructive")}
                        value={lugar}
                        onChange={(e) => setLugar(e.target.value)}
                        onBlur={() => checkField("lugar")}
                      />
                      <FieldError message={errors.lugar} />
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    El consecutivo parte de la última acta (0004 para 2026) y avanza al generar. Puedes
                    corregir el folio.
                  </p>
                </section>

                <section className="rounded-2xl border bg-card p-5">
                  <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Persona directora saliente
                  </h2>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <Label>Dirección</Label>
                      <Select value={area} onValueChange={setArea}>
                        <SelectTrigger className="mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {ACTA_AREAS.map((item) => (
                            <SelectItem key={item} value={item}>
                              Dirección de {item}
                            </SelectItem>
                          ))}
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
                        onBlur={() => nombre.trim() && checkField("nombre")}
                      />
                      <FieldError message={errors.nombre} />
                    </div>
                    <div>
                      <Label>Cargo que tenía</Label>
                      <Select value={gender} onValueChange={(value) => setGender(value as "F" | "M")}>
                        <SelectTrigger className="mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="F">Directora</SelectItem>
                          <SelectItem value="M">Director</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="receptora">Persona receptora del cierre</Label>
                      <Input
                        id="receptora"
                        className={cn("mt-1", errors.receptora && "border-destructive")}
                        value={receptora}
                        placeholder="Nombre completo o cargo designado"
                        onChange={(e) => setReceptora(e.target.value)}
                        onBlur={() => receptora.trim() && checkField("receptora")}
                      />
                      <FieldError message={errors.receptora} />
                    </div>
                    <div>
                      <Label htmlFor="motivo">Motivo general (opcional)</Label>
                      <Input
                        id="motivo"
                        className="mt-1"
                        value={motivo}
                        placeholder="Ej. Motivos personales"
                        onChange={(e) => setMotivo(e.target.value)}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <Label htmlFor="convenio">Convenio relacionado (fecha o folio)</Label>
                      <Input
                        id="convenio"
                        className={cn("mt-1", errors.convenio && "border-destructive")}
                        value={convenio}
                        placeholder="09/10/2026"
                        onChange={(e) => setConvenio(e.target.value)}
                        onBlur={() => convenio.trim() && checkField("convenio")}
                      />
                      <FieldError message={errors.convenio} />
                    </div>
                  </div>
                </section>

                <section className="rounded-2xl border bg-card p-5">
                  <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Representante de WCA y fechas
                  </h2>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div>
                      <Label htmlFor="rep">Nombre de quien firma por WCA</Label>
                      <Input
                        id="rep"
                        className={cn("mt-1", errors.rep && "border-destructive")}
                        value={rep}
                        onChange={(e) => setRep(e.target.value)}
                        onBlur={() => checkField("rep")}
                      />
                      <FieldError message={errors.rep} />
                    </div>
                    <div>
                      <Label>Cargo</Label>
                      <Select value={repGender} onValueChange={(value) => setRepGender(value as "F" | "M")}>
                        <SelectTrigger className="mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="F">Subdirectora</SelectItem>
                          <SelectItem value="M">Subdirector</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="aviso">Fecha de aviso de salida</Label>
                      <Input
                        id="aviso"
                        type="date"
                        className={cn("mt-1", errors.aviso && "border-destructive")}
                        value={aviso}
                        onChange={(e) => setAviso(e.target.value)}
                      />
                      <FieldError message={errors.aviso} />
                    </div>
                    <div>
                      <Label htmlFor="efectiva">Fecha efectiva de baja</Label>
                      <Input
                        id="efectiva"
                        type="date"
                        className={cn("mt-1", errors.efectiva && "border-destructive")}
                        value={efectiva}
                        onChange={(e) => {
                          setEfectiva(e.target.value);
                          if (e.target.value) setFirma(e.target.value);
                        }}
                      />
                      <FieldError message={errors.efectiva} />
                    </div>
                    <div>
                      <Label htmlFor="firma">Fecha de firma</Label>
                      <Input
                        id="firma"
                        type="date"
                        className={cn("mt-1", errors.firma && "border-destructive")}
                        value={firma}
                        onChange={(e) => setFirma(e.target.value)}
                      />
                      <FieldError message={errors.firma} />
                    </div>
                  </div>
                </section>

                <section className="rounded-2xl border bg-card p-5">
                  <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Periodo de transición
                  </h2>
                  <div className="mt-3 grid gap-2">
                    <label className="flex cursor-pointer items-start gap-3 rounded-xl border bg-background px-3 py-3">
                      <input
                        type="radio"
                        className="mt-1"
                        name="periodo"
                        checked={!exception}
                        disabled={!ordinaryOk}
                        onChange={() => setException(false)}
                      />
                      <span>
                        <span className="block text-sm font-medium">Periodo ordinario</span>
                        <span className="text-xs text-muted-foreground">
                          Al menos 15 días naturales entre aviso y baja.
                        </span>
                      </span>
                    </label>
                    <label className="flex cursor-pointer items-start gap-3 rounded-xl border bg-background px-3 py-3">
                      <input
                        type="radio"
                        className="mt-1"
                        name="periodo"
                        checked={exception}
                        onChange={() => setException(true)}
                      />
                      <span className="text-sm font-medium">Excepción extraordinaria o urgente</span>
                    </label>
                  </div>
                  {exception && (
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <div>
                        <Label htmlFor="xm">Motivo general (opcional)</Label>
                        <Input
                          id="xm"
                          className="mt-1"
                          value={excMotivo}
                          onChange={(e) => setExcMotivo(e.target.value)}
                        />
                      </div>
                      <div>
                        <Label htmlFor="xa">Autorizó (nombre y cargo)</Label>
                        <Input
                          id="xa"
                          className={cn("mt-1", errors.xa && "border-destructive")}
                          value={excAuth}
                          onChange={(e) => setExcAuth(e.target.value)}
                          onBlur={() => checkField("xa")}
                        />
                        <FieldError message={errors.xa} />
                      </div>
                      <div>
                        <Label htmlFor="xf">Fecha de autorización</Label>
                        <Input
                          id="xf"
                          type="date"
                          className={cn("mt-1", errors.xf && "border-destructive")}
                          value={excDate}
                          onChange={(e) => setExcDate(e.target.value)}
                        />
                        <FieldError message={errors.xf} />
                      </div>
                    </div>
                  )}
                  {days != null && (
                    <p className="mt-3 text-sm text-muted-foreground">
                      {days} días naturales entre aviso y baja.{" "}
                      {ordinaryOk
                        ? "Cumple el periodo ordinario."
                        : "Es menor a 15 días: requiere excepción autorizada."}
                    </p>
                  )}
                </section>

                <section className="rounded-2xl border bg-card p-5">
                  <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Anexo de verificación
                  </h2>
                  <div className="mt-3 space-y-2">
                    {ACTA_CHECKLIST.map((item, index) => (
                      <div
                        key={item}
                        className="flex items-center justify-between gap-3 border-t pt-2 first:border-t-0 first:pt-0"
                      >
                        <p className="text-sm">{item}</p>
                        <Select
                          value={checks[index]}
                          onValueChange={(value) =>
                            setChecks((prev) =>
                              prev.map((current, i) => (i === index ? (value as "Sí" | "N/A") : current)),
                            )
                          }
                        >
                          <SelectTrigger className="w-24 shrink-0">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Sí">Sí</SelectItem>
                            <SelectItem value="N/A">N/A</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3">
                    <Label htmlFor="pend">Pendientes o excepciones expresamente registrados</Label>
                    <Textarea
                      id="pend"
                      className={cn("mt-1", errors.pend && "border-destructive")}
                      rows={2}
                      value={pend}
                      onChange={(e) => setPend(e.target.value)}
                      onBlur={() => checkField("pend")}
                    />
                    <FieldError message={errors.pend} />
                  </div>
                </section>

                <Button
                  className="h-11 w-full bg-[#5b8fd4] hover:bg-[#4a7fc4]"
                  disabled={generating || !template || !docxBase}
                  onClick={() => void generate()}
                >
                  <FileDown className="h-4 w-4" />
                  {generating ? "Generando…" : "Generar acta (.docx)"}
                </Button>
                <p className="min-h-5 text-sm text-muted-foreground">{message}</p>
              </div>

              <aside className="flex min-h-0 flex-col">
                <p className="mb-2 shrink-0 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Vista previa
                </p>
                <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain">
                  <div className="my-auto w-full shrink-0 rounded-2xl border bg-white px-6 py-7 text-slate-800 shadow-sm sm:px-8">
                    <img
                      src="/media/logo-wca-oficial-transparent.png"
                      alt="Ecosistema WCA"
                      className="mx-auto h-14 w-auto object-contain"
                      draggable={false}
                    />
                    <p className="mt-4 text-center text-[13px] font-bold uppercase leading-snug tracking-wide text-[#5A9DE1]">
                      Acta de baja y cierre de responsabilidades directivas
                    </p>
                    <p className="mt-2 text-center text-xs text-slate-500">
                      World Community Academy · Ecosistema WCA
                    </p>
                    <dl className="mt-5 space-y-2 border-y border-slate-200 py-4 text-[13px]">
                      <PreviewRow label="Folio" value={folio} />
                      <PreviewRow label="Dirección" value={`Dirección de ${area}`} />
                      <PreviewRow
                        label={gender === "F" ? "Directora" : "Director"}
                        value={nombre}
                        empty="Nombre de la persona saliente"
                      />
                      <PreviewRow label="Receptora" value={receptora} empty="Persona o cargo" />
                      <PreviewRow
                        label="Representante"
                        value={`${rep}, ${repGender === "F" ? "Subdirectora" : "Subdirector"}`}
                      />
                      <PreviewRow label="Aviso" value={aviso ? formatActaLong(aviso) : ""} empty="Fecha de aviso" />
                      <PreviewRow
                        label="Baja"
                        value={efectiva ? formatActaLong(efectiva) : ""}
                        empty="Fecha efectiva"
                      />
                      <PreviewRow label="Firma" value={firma ? formatActaLong(firma) : ""} empty="Fecha de firma" />
                    </dl>
                    <p className="mt-4 text-[11px] leading-relaxed text-slate-400">
                      Maqueta de la primera hoja. El archivo Word conserva el diseño oficial completo.
                    </p>
                  </div>
                </div>
              </aside>
            </div>
          )}
        </main>
      </div>
    </>
  );
}

function PreviewRow({ label, value, empty }: { label: string; value: string; empty?: string }) {
  const text = value.trim();
  return (
    <div className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-2">
      <dt className="text-slate-500">{label}</dt>
      <dd className="font-medium">{text || <span className="text-slate-400">{empty ?? "—"}</span>}</dd>
    </div>
  );
}
