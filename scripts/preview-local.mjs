import { join } from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import { build } from "vite";
import viteConfig from "../vite.config.ts";

const host = "127.0.0.1";
const port = 5000;
const outputDir = fileURLToPath(new URL("../dist/preview-local/", import.meta.url));
const user = { id: 1, name: "Vista previa", username: "vista-previa", email: "vista-previa@example.test", role: "student" };
const demoProgram = {
  id: 1,
  slug: "web-development",
  title: "Desarrollo Web (vista previa)",
  shortDescription: "Crea una página web con HTML, CSS y JavaScript.",
  description: "En este programa de muestra construirás una página desde cero. Empezarás por organizar el contenido en HTML, usarás CSS para adaptar el diseño a distintos tamaños de pantalla y añadirás interacciones con JavaScript.",
  level: "Principiante",
  category: "Desarrollo Web",
  duration: 16,
  modules: 4,
  instructor: "Equipo de muestra",
  image: "/media/back1-sngqjn.jpg",
  isLive: true,
  liveDetails: {
    liveDuration: "4 semanas",
    schedule: "Lunes y miércoles de 16:00 a 18:00",
    modality: "Mixta",
    address: "Sede de ejemplo",
    contact: "vista-previa@example.test",
  },
};

await build({
  ...viteConfig,
  configFile: false,
  build: { ...viteConfig.build, outDir: outputDir },
});

const app = express();
app.disable("x-powered-by");
app.use((req, res, next) => {
  res.set("Content-Security-Policy", "script-src 'self' 'unsafe-inline'; connect-src 'self'");
  next();
});
app.get("/api/user", (_req, res) => res.json(user));
app.get("/api/site-content", (_req, res) => res.json({ content: {}, meta: {} }));
app.get("/api/programs", (_req, res) => res.json([]));
app.get("/api/programs/:slug", (req, res) => {
  if (req.params.slug !== demoProgram.slug) {
    return res.status(404).json({ message: "Programa no encontrado en la vista previa local" });
  }
  res.json(demoProgram);
});
app.get(
  ["/api/programs/:id/modules", "/api/enrollments", "/api/live-course-registrations", "/api/testimonials"],
  (_req, res) => res.json([]),
);
app.use("/api", (_req, res) => res.status(501).json({ message: "Esta operación no está disponible en la vista previa local." }));
app.use(express.static(outputDir));
app.get("*", (_req, res) => res.sendFile(join(outputDir, "index.html")));

const server = app.listen(port, host, () => {
  console.log(`Vista previa local con datos de muestra en http://${host}:${port}`);
});
server.on("error", (error) => {
  console.error(error.code === "EADDRINUSE" ? `El puerto ${port} ya está ocupado.` : error.message);
  process.exitCode = 1;
});
