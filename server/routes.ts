import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, hashPassword, verifyPassword } from "./auth";
import {
  insertAllySchema,
  insertContactSchema,
  insertCountrySchema,
  insertCourseSchema,
  insertLiveCourseRegistrationSchema,
  insertModuleSchema,
  insertQrCodeSchema,
  insertSectionSchema,
  insertTeamSchema,
  insertTestimonialSchema,
  User,
} from "@shared/schema";
import { sendEmail, EmailData } from "./services/email";
import { saveRegistrationToSheet } from './services/google-sheets';
import { registerTalentoRoutes } from "./routes-talento";
import { ensureOperacionesAccount, registerOperacionesRoutes } from "./routes-operaciones";
import { registerCardRoutes } from "./routes-cards";
import { registerEmailAutomationRoutes } from "./routes-email-automation";
import { registerMediaProxyRoutes } from "./routes-media-proxy";
import { registerMediaLibraryRoutes } from "./routes-media-library";
import { registerIneditoRetoRoutes } from "./routes-inedito-reto";
import { registerIneditoLandingRoutes } from "./routes-inedito-landing";
import { registerOrgChartRoutes } from "./routes-org-chart";
import { registerLearningRoutes } from "./routes-learning";
import { registerCertificateRoutes } from "./routes-certificates";
import { registerSiteContentRoutes } from "./routes-site-content";
import { ensureTeamColumns } from "./db/ensure-team-columns";
import { ensureAlliesAndCountriesTables } from "./db/ensure-allies-countries";
import { ensureQrCodesTable } from "./db/ensure-qr-codes";
import { ensureModuleLearningTables } from "./db/ensure-module-learning";
import { ensureCertificatesAndEnrollmentActivity } from "./db/ensure-certificates";
import { canReadUserRegistrations } from "./authorization";
import { z } from "zod";

function validationMessage(error: { issues: Array<{ message: string }> }) {
  return error.issues[0]?.message || "Invalid request data";
}

const profileUpdateSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(254),
  username: z.string().trim().min(1).max(60),
  profileImage: z.string().max(10 * 1024 * 1024).nullable().optional(),
  bio: z.string().max(2_000).nullable().optional(),
});

const passwordUpdateSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: z.string().min(8, "La nueva contraseña debe tener al menos 8 caracteres").max(128),
});

const ADMIN_EMAIL = "admin@ecosistemawca.com";
const ADMIN_PASSWORD = "EcosistemaWCA@0";
const LEGACY_ADMIN_EMAIL = "admin@webcodeacademy.com";

async function ensureAdminAccount() {
  const hashedPassword = await hashPassword(ADMIN_PASSWORD);
  const existing = await storage.getUserByEmail(ADMIN_EMAIL);
  const legacy = await storage.getUserByEmail(LEGACY_ADMIN_EMAIL);

  if (legacy && (!existing || legacy.id === existing.id)) {
    await storage.updateUser(legacy.id, {
      email: ADMIN_EMAIL,
      password: hashedPassword,
      role: "admin",
      username: legacy.username || "admin",
      name: legacy.name || "Administrador",
    });
    console.log(`Admin migrado/actualizado: ${ADMIN_EMAIL}`);
    return;
  }

  if (legacy && existing && legacy.id !== existing.id) {
    await storage.updateUser(existing.id, {
      password: hashedPassword,
      role: "admin",
    });
    console.log(`Admin sincronizado: ${ADMIN_EMAIL}`);
    return;
  }

  if (!existing) {
    await storage.createUser({
      email: ADMIN_EMAIL,
      username: "admin",
      name: "Administrador",
      password: hashedPassword,
      role: "admin",
      profileImage:
        "https://raw.githubusercontent.com/AngelIsaiSzr/Resources/refs/heads/main/images/icon-wca.png",
      bio: "Administrador principal del Ecosistema WCA.",
    });
    console.log(`Created admin user: ${ADMIN_EMAIL}`);
    return;
  }

  await storage.updateUser(existing.id, {
    password: hashedPassword,
    role: "admin",
  });
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Setup authentication routes
  setupAuth(app);
  registerTalentoRoutes(app);
  registerOperacionesRoutes(app);
  registerCardRoutes(app);
  registerEmailAutomationRoutes(app);
  registerMediaProxyRoutes(app);
  registerMediaLibraryRoutes(app);
  registerIneditoRetoRoutes(app);
  registerIneditoLandingRoutes(app);
  registerOrgChartRoutes(app);
  registerLearningRoutes(app);
  registerCertificateRoutes(app);
  registerSiteContentRoutes(app);
  ensureAdminAccount().catch((error) => {
    console.error("No se pudo asegurar la cuenta admin:", error);
  });
  ensureModuleLearningTables().catch((error) => {
    console.error("No se pudieron asegurar tablas de learning:", error);
  });
  ensureCertificatesAndEnrollmentActivity().catch((error) => {
    console.error("No se pudieron asegurar certificados:", error);
  });

  // Programs routes (API)
  app.get("/api/programs", async (req, res) => {
    try {
      const programs = await storage.getAllCourses();
      res.json(programs);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch programs" });
    }
  });

  app.get("/api/programs/:slug", async (req, res) => {
    try {
      const program = await storage.getCourseBySlug(req.params.slug);
      if (!program) {
        return res.status(404).json({ message: "Program not found" });
      }
      res.json(program);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch program" });
    }
  });

  // Modules routes
  app.get("/api/programs/:courseId/modules", async (req, res) => {
    try {
      await ensureModuleLearningTables();
      const courseId = parseInt(req.params.courseId);
      const modules = await storage.getModulesByCourseId(courseId);
      res.json(modules);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch modules" });
    }
  });

  app.get("/api/programs/:courseId/progress", async (req, res) => {
    try {
      const courseId = parseInt(req.params.courseId);
      if (!req.isAuthenticated()) {
        return res.json({ completedSections: [] });
      }
      const enrollment = await storage.getEnrollmentByCourseAndUser(courseId, req.user.id);
      if (!enrollment) {
        return res.json({ completedSections: [] });
      }
      // Return enrollment progress; client may extend with section-level progress later
      res.json({ completedSections: [] });
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch progress" });
    }
  });

  app.get("/api/modules/:id", async (req, res) => {
    try {
      const moduleId = parseInt(req.params.id);
      const module = await storage.getModule(moduleId);
      if (!module) {
        return res.status(404).json({ message: "Module not found" });
      }
      res.json(module);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch module" });
    }
  });

  // Sections routes
  app.get("/api/modules/:moduleId/sections", async (req, res) => {
    try {
      const moduleId = parseInt(req.params.moduleId);
      const sections = await storage.getSectionsByModuleId(moduleId);
      res.json(sections);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch sections" });
    }
  });

  // Enrollment routes
  app.post("/api/enroll", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "You must be logged in to enroll" });
      }

      const courseId = Number(req.body?.courseId);
      if (!Number.isInteger(courseId) || courseId <= 0) {
        return res.status(400).json({ message: "Program ID is required" });
      }

      const course = await storage.getCourse(courseId);
      if (!course) {
        return res.status(404).json({ message: "Program not found" });
      }

      // Check if user is already enrolled
      const existingEnrollment = await storage.getEnrollmentByCourseAndUser(
        courseId, 
        req.user.id
      );
      
      if (existingEnrollment) {
        return res.status(400).json({ message: "You are already enrolled in this program" });
      }

      const enrollment = await storage.createEnrollment({
        userId: req.user.id,
        courseId,
        progress: 0,
        completed: false
      });

      res.status(201).json(enrollment);
    } catch (error) {
      res.status(500).json({ message: "Failed to enroll in program" });
    }
  });

  app.get("/api/enrollments", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "You must be logged in to view enrollments" });
      }

      const enrollments = await storage.getEnrollmentsByUserId(req.user.id);
      
      // Get program details for each enrollment
      const enrollmentsWithPrograms = await Promise.all(
        enrollments.map(async (enrollment) => {
          const program = await storage.getCourse(enrollment.courseId);
          return {
            ...enrollment,
            program
          };
        })
      );

      res.json(enrollmentsWithPrograms);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch enrollments" });
    }
  });

  app.patch("/api/enrollments/:id/progress", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "You must be logged in to update progress" });
      }

      const enrollmentId = Number(req.params.id);
      const { progress, completed } = req.body;

      if (!Number.isInteger(enrollmentId) || enrollmentId <= 0) {
        return res.status(400).json({ message: "Invalid enrollment ID" });
      }

      if (!Number.isInteger(progress) || progress < 0 || progress > 100) {
        return res.status(400).json({ message: "Progress must be an integer between 0 and 100" });
      }

      const enrollment = await storage.getEnrollment(enrollmentId);
      if (!enrollment || enrollment.userId !== req.user.id) {
        return res.status(404).json({ message: "Enrollment not found" });
      }

      const updatedEnrollment = await storage.updateEnrollmentProgress(
        enrollmentId,
        progress,
        typeof completed === "boolean" ? completed : progress === 100
      );

      res.json(updatedEnrollment);
    } catch (error) {
      res.status(500).json({ message: "Failed to update progress" });
    }
  });
  
  app.delete("/api/enrollments/:id", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "You must be logged in to unenroll from a program" });
      }
      
      const enrollmentId = Number(req.params.id);
      if (!Number.isInteger(enrollmentId) || enrollmentId <= 0) {
        return res.status(400).json({ message: "Invalid enrollment ID" });
      }

      const enrollment = await storage.getEnrollment(enrollmentId);
      if (!enrollment || enrollment.userId !== req.user.id) {
        return res.status(404).json({ message: "Enrollment not found" });
      }
      
      const success = await storage.deleteEnrollment(enrollmentId);
      
      if (!success) {
        return res.status(404).json({ message: "Enrollment not found" });
      }
      
      res.status(200).json({ message: "Successfully unenrolled from program" });
    } catch (error) {
      res.status(500).json({ message: "Failed to unenroll from program" });
    }
  });

  // Team members routes
  app.get("/api/team", async (req, res) => {
    try {
      await ensureTeamColumns();
      const team = await storage.getAllTeamMembers();
      res.json(team);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch team members" });
    }
  });

  // Testimonials routes
  app.get("/api/testimonials", async (req, res) => {
    try {
      const testimonials = await storage.getAllTestimonials();
      res.json(testimonials);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch testimonials" });
    }
  });

  // Contact form route
  app.post("/api/contact", async (req, res) => {
    try {
      const validation = insertContactSchema.safeParse(req.body);
      
      if (!validation.success) {
        return res.status(400).json({ 
          message: "Por favor completa todos los campos correctamente", 
          errors: validation.error.format()
        });
      }

      // Preparar los datos del correo
      const emailData = {
        to: "contacto@ecosistemawca.com",
        from: validation.data.email,
        name: validation.data.name,
        subject: `Nuevo mensaje de contacto de ${validation.data.name}`,
        text: validation.data.message,
      };

      // Guardar en la base de datos
      const contact = await storage.createContact(validation.data);

      // Enviar el correo
      try {
        await sendEmail(emailData);
      } catch (emailError) {
        console.error("Error al enviar el correo:", emailError);
        // No devolvemos el error al cliente, pero lo registramos
      }

      res.status(201).json({ 
        message: "Mensaje enviado correctamente",
        contact 
      });
    } catch (error) {
      console.error("Error en el formulario de contacto:", error);
      res.status(500).json({ 
        message: "Hubo un error al enviar tu mensaje. Por favor intenta de nuevo más tarde." 
      });
    }
  });

  // Live Course Registration routes
  app.post("/api/live-course-registrations", async (req, res) => {
    try {
      const validation = insertLiveCourseRegistrationSchema.safeParse(req.body);

      if (!validation.success) {
        return res.status(400).json({
          message: "Por favor completa todos los campos correctamente",
          errors: validation.error.format()
        });
      }

      const userIdToUse = req.isAuthenticated() && req.user ? (req.user as User).id : null;
      const registrationData = { ...validation.data, userId: userIdToUse };

      // Verificar si ya existe un registro para este usuario y programa
      if (userIdToUse !== null && registrationData.courseId) {
        const existingRegistrations = await storage.getLiveCourseRegistrationsByUserIdAndCourseId(userIdToUse, registrationData.courseId);
        if (existingRegistrations && existingRegistrations.length > 0) {
          return res.status(409).json({ message: "Ya estás registrado en este programa en vivo." });
        }
      }

      // Guardar en la base de datos
      const registration = await storage.createLiveCourseRegistration(registrationData);

      // Obtener el programa para el slug
      const course = await storage.getCourse(registration.courseId);
      if (!course) {
        throw new Error("Programa no encontrado");
      }

      // Guardar en Google Sheets
      try {
        await saveRegistrationToSheet(registration, course.slug);
      } catch (sheetsError) {
        console.error("Error al guardar en Google Sheets:", sheetsError);
        // No devolvemos el error al cliente, pero lo registramos
      }

      const courseName = course ? course.title : "Programa Desconocido";

      const emailToUser: EmailData = {
        to: registration.email,
        from: "contacto@ecosistemawca.com",
        name: `${registration.firstName} ${registration.lastName}`,
        subject: `Confirmación de registro al programa: ${courseName}`,
        text: `¡Muchas gracias por registrarte en el programa! Días antes de iniciar el programa se te enviará un mensaje confirmando tu asistencia y modalidad. Para dudas o aclaraciones: +52 784 110 0108 - Ecosistema WCA`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f8f9fa; border-radius: 8px;">
            <div style="text-align: center; margin-bottom: 30px;">
              <h1 style="color: #87b1e0; margin-bottom: 20px;">¡Gracias por registrarte!</h1>
              <p style="font-size: 18px; color: #333; margin-bottom: 15px;">Tu registro al programa <strong>${courseName}</strong> ha sido confirmado.</p>
            </div>
            
            <div style="background-color: white; padding: 20px; border-radius: 8px; margin-bottom: 20px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
              <h2 style="color: #87b1e0; margin-bottom: 15px;">Próximos pasos:</h2>
              <p style="color: #555; line-height: 1.6;">Días antes de iniciar el programa recibirás un mensaje confirmando tu asistencia y la modalidad del programa.</p>
            </div>

            <div style="background-color: white; padding: 20px; border-radius: 8px; margin-bottom: 20px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
              <h2 style="color: #87b1e0; margin-bottom: 15px;">¿Tienes dudas?</h2>
              <p style="color: #555; line-height: 1.6;">Estamos aquí para ayudarte. Contáctanos a través de:</p>
              <p style="color: #555; line-height: 1.6;">📞 Teléfono: <a href="tel:+527841100108" style="color: #87b1e0; text-decoration: none;">+52 784 110 0108</a></p>
            </div>

            <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee;">
              <p style="color: #666; margin-bottom: 10px;">Síguenos en nuestras redes sociales:</p>
              <div style="margin-bottom: 20px;">
                <a href="https://facebook.com/ecosistemawca" style="color: #87b1e0; text-decoration: none; margin: 0 10px;">Facebook</a>
                <a href="https://instagram.com/ecosistemawca" style="color: #87b1e0; text-decoration: none; margin: 0 10px;">Instagram</a>
                <a href="https://linkedin.com/in/ecosistemawca" style="color: #87b1e0; text-decoration: none; margin: 0 10px;">Linkedin</a>
              </div>
              <p style="color: #666; font-size: 14px;">© 2025 Ecosistema WCA. Todos los derechos reservados.</p>
            </div>
          </div>
        `
      };

      const emailToAdmin: EmailData = {
        to: "contacto@ecosistemawca.com",
        from: registration.email,
        name: `Registro de ${registration.firstName} ${registration.lastName}`,
        subject: `Nuevo registro desde la plataforma a programa en vivo: ${registration.firstName} ${registration.lastName}`,
        text: `Nuevo registro para programa en vivo:\n          Nombre: ${registration.firstName} ${registration.lastName}\n          Correo: ${registration.email}\n          Teléfono: ${registration.phoneNumber}\n          Edad: ${registration.age}\n          Modalidad preferida: ${registration.preferredModality}\n          Tiene laptop: ${registration.hasLaptop ? 'Sí' : 'No'}\n          ${registration.guardianFirstName ? `Nombre del tutor: ${registration.guardianFirstName} ${registration.guardianLastName}` : ''}\n          ${registration.guardianPhoneNumber ? `Teléfono del tutor: ${registration.guardianPhoneNumber}` : ''}\n          Programa: ${courseName}\n        `,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f8f9fa; border-radius: 8px;">
            <div style="text-align: center; margin-bottom: 30px;">
              <h1 style="color: #87b1e0; margin-bottom: 20px;">¡Nuevo Registro!</h1>
              <p style="font-size: 18px; color: #333;">Se ha registrado un nuevo estudiante para el programa <strong>${courseName}</strong></p>
            </div>
            
            <div style="background-color: white; padding: 20px; border-radius: 8px; margin-bottom: 20px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
              <h2 style="color: #87b1e0; margin-bottom: 15px;">Información del Registro:</h2>
              <ul style="list-style: none; padding: 0; margin: 0;">
                <li style="margin-bottom: 10px; color: #555;"><strong>Nombre:</strong> ${registration.firstName} ${registration.lastName}</li>
                <li style="margin-bottom: 10px; color: #555;"><strong>Correo:</strong> <a href="mailto:${registration.email}" style="color: #87b1e0; text-decoration: none;">${registration.email}</a></li>
                <li style="margin-bottom: 10px; color: #555;"><strong>Teléfono:</strong> <a href="tel:${registration.phoneNumber}" style="color: #87b1e0; text-decoration: none;">${registration.phoneNumber}</a></li>
                <li style="margin-bottom: 10px; color: #555;"><strong>Edad:</strong> ${registration.age}</li>
                ${registration.guardianFirstName ? `<li style="margin-bottom: 10px; color: #555;"><strong>Nombre del tutor:</strong> ${registration.guardianFirstName} ${registration.guardianLastName}</li>` : ''}
                ${registration.guardianPhoneNumber ? `<li style="margin-bottom: 10px; color: #555;"><strong>Teléfono del tutor:</strong> ${registration.guardianPhoneNumber}</li>` : ''}
                <li style="margin-bottom: 10px; color: #555;"><strong>Modalidad preferida:</strong> ${registration.preferredModality}</li>
                <li style="margin-bottom: 10px; color: #555;"><strong>Tiene laptop:</strong> ${registration.hasLaptop ? 'Sí' : 'No'}</li>
              </ul>
            </div>

            <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee;">
              <p style="color: #666; font-size: 14px;">© 2025 Ecosistema WCA. Todos los derechos reservados.</p>
            </div>
          </div>
        `
      };

      try {
        await sendEmail(emailToUser);
        await sendEmail(emailToAdmin);
      } catch (emailError) {
        console.error("Error al enviar correo de registro de programa en vivo:", emailError);
      }

      res.status(201).json({ message: "Registro exitoso", registration });
    } catch (error) {
      console.error("Error en el registro de programa en vivo:", error);
      res.status(500).json({ message: "Error al registrarse en el programa." });
    }
  });

  app.get("/api/live-course-registrations", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Debes iniciar sesión para ver los registros de programas en vivo" });
      }

      const userId = parseInt(req.query.userId as string);
      const courseId = parseInt(req.query.courseId as string);

      if (isNaN(userId) || isNaN(courseId)) {
        return res.status(400).json({ message: "ID de usuario y ID de programa son requeridos y deben ser números válidos." });
      }

      if (!canReadUserRegistrations(req.user, userId)) {
        return res.status(403).json({ message: "No puedes ver los registros de otro usuario" });
      }

      // Asumo que storage tiene un método para obtener registros por userId y courseId
      const registrations = await storage.getLiveCourseRegistrationsByUserIdAndCourseId(userId, courseId);
      res.json(registrations);
    } catch (error) {
      console.error("Error al obtener registros de programas en vivo:", error);
      res.status(500).json({ message: "Error al obtener registros de programas en vivo." });
    }
  });

  // Admin routes
  app.post("/api/programs", async (req, res) => {
    try {
      if (!req.isAuthenticated() || req.user.role !== "admin") {
        return res.status(403).json({ message: "Unauthorized: Admin access required" });
      }
      const parsed = insertCourseSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: validationMessage(parsed.error) });
      }
      const program = await storage.createCourse(parsed.data);
      res.status(201).json(program);
    } catch (error) {
      res.status(500).json({ message: "Failed to create program" });
    }
  });
  
  app.patch("/api/programs/:id", async (req, res) => {
    try {
      if (!req.isAuthenticated() || req.user.role !== "admin") {
        return res.status(403).json({ message: "Unauthorized: Admin access required" });
      }
      
      const programId = parseInt(req.params.id);
      const parsed = insertCourseSchema.partial().safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: validationMessage(parsed.error) });
      }
      const updatedProgram = await storage.updateCourse(programId, parsed.data);
      
      if (!updatedProgram) {
        return res.status(404).json({ message: "Program not found" });
      }
      
      res.status(200).json(updatedProgram);
    } catch (error) {
      res.status(500).json({ message: "Failed to update program" });
    }
  });

  app.delete("/api/programs/:id", async (req, res) => {
    try {
      if (!req.isAuthenticated() || req.user.role !== "admin") {
        return res.status(403).json({ message: "Unauthorized: Admin access required" });
      }
      
      const programId = parseInt(req.params.id);
      const success = await storage.deleteCourse(programId);
      
      if (!success) {
        return res.status(404).json({ message: "Program not found" });
      }
      
      res.status(200).json({ message: "Program deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete program" });
    }
  });

  app.post("/api/team", async (req, res) => {
    try {
      if (!req.isAuthenticated() || (req.user.role !== "admin" && req.user.role !== "talento")) {
        return res.status(403).json({ message: "Unauthorized: Admin o Talento requerido" });
      }
      await ensureTeamColumns();
      const parsed = insertTeamSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: validationMessage(parsed.error) });
      }
      const teamMember = await storage.createTeamMember(parsed.data);
      res.status(201).json(teamMember);
    } catch (error) {
      res.status(500).json({ message: "Failed to create team member" });
    }
  });
  
  app.patch("/api/team/:id", async (req, res) => {
    try {
      if (!req.isAuthenticated() || (req.user.role !== "admin" && req.user.role !== "talento")) {
        return res.status(403).json({ message: "Unauthorized: Admin o Talento requerido" });
      }
      
      await ensureTeamColumns();
      const teamId = parseInt(req.params.id);
      const parsed = insertTeamSchema.partial().safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: validationMessage(parsed.error) });
      }
      const updatedTeamMember = await storage.updateTeamMember(teamId, parsed.data);
      
      if (!updatedTeamMember) {
        return res.status(404).json({ message: "Team member not found" });
      }
      
      res.status(200).json(updatedTeamMember);
    } catch (error) {
      res.status(500).json({ message: "Failed to update team member" });
    }
  });

  app.delete("/api/team/:id", async (req, res) => {
    try {
      if (!req.isAuthenticated() || (req.user.role !== "admin" && req.user.role !== "talento")) {
        return res.status(403).json({ message: "Unauthorized: Admin o Talento requerido" });
      }
      
      const teamId = parseInt(req.params.id);
      const success = await storage.deleteTeamMember(teamId);
      
      if (!success) {
        return res.status(404).json({ message: "Team member not found" });
      }
      
      res.status(200).json({ message: "Team member deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete team member" });
    }
  });

  app.post("/api/testimonials", async (req, res) => {
    try {
      if (!req.isAuthenticated() || req.user.role !== "admin") {
        return res.status(403).json({ message: "Unauthorized: Admin access required" });
      }
      const parsed = insertTestimonialSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: validationMessage(parsed.error) });
      }
      const testimonial = await storage.createTestimonial(parsed.data);
      res.status(201).json(testimonial);
    } catch (error) {
      res.status(500).json({ message: "Failed to create testimonial" });
    }
  });
  
  app.patch("/api/testimonials/:id", async (req, res) => {
    try {
      if (!req.isAuthenticated() || req.user.role !== "admin") {
        return res.status(403).json({ message: "Unauthorized: Admin access required" });
      }
      
      const testimonialId = parseInt(req.params.id);
      const parsed = insertTestimonialSchema.partial().safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: validationMessage(parsed.error) });
      }
      const updatedTestimonial = await storage.updateTestimonial(testimonialId, parsed.data);
      
      if (!updatedTestimonial) {
        return res.status(404).json({ message: "Testimonial not found" });
      }
      
      res.status(200).json(updatedTestimonial);
    } catch (error) {
      res.status(500).json({ message: "Failed to update testimonial" });
    }
  });

  app.delete("/api/testimonials/:id", async (req, res) => {
    try {
      if (!req.isAuthenticated() || req.user.role !== "admin") {
        return res.status(403).json({ message: "Unauthorized: Admin access required" });
      }
      
      const testimonialId = parseInt(req.params.id);
      const success = await storage.deleteTestimonial(testimonialId);
      
      if (!success) {
        return res.status(404).json({ message: "Testimonial not found" });
      }
      
      res.status(200).json({ message: "Testimonial deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete testimonial" });
    }
  });

  // Allies (logos carousel)
  app.get("/api/allies", async (req, res) => {
    try {
      await ensureAlliesAndCountriesTables();
      const items = await storage.getAllAllies();
      res.json(items);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch allies" });
    }
  });

  app.post("/api/allies", async (req, res) => {
    try {
      if (!req.isAuthenticated() || req.user.role !== "admin") {
        return res.status(403).json({ message: "Unauthorized: Admin access required" });
      }
      await ensureAlliesAndCountriesTables();
      const parsed = insertAllySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: validationMessage(parsed.error) });
      }
      const ally = await storage.createAlly(parsed.data);
      res.status(201).json(ally);
    } catch (error) {
      res.status(500).json({ message: "Failed to create ally" });
    }
  });

  app.patch("/api/allies/:id", async (req, res) => {
    try {
      if (!req.isAuthenticated() || req.user.role !== "admin") {
        return res.status(403).json({ message: "Unauthorized: Admin access required" });
      }
      await ensureAlliesAndCountriesTables();
      const id = parseInt(req.params.id);
      const parsed = insertAllySchema.partial().safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: validationMessage(parsed.error) });
      }
      const updated = await storage.updateAlly(id, parsed.data);
      if (!updated) {
        return res.status(404).json({ message: "Ally not found" });
      }
      res.json(updated);
    } catch (error) {
      res.status(500).json({ message: "Failed to update ally" });
    }
  });

  app.delete("/api/allies/:id", async (req, res) => {
    try {
      if (!req.isAuthenticated() || req.user.role !== "admin") {
        return res.status(403).json({ message: "Unauthorized: Admin access required" });
      }
      await ensureAlliesAndCountriesTables();
      const id = parseInt(req.params.id);
      const success = await storage.deleteAlly(id);
      if (!success) {
        return res.status(404).json({ message: "Ally not found" });
      }
      res.json({ message: "Ally deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete ally" });
    }
  });

  // Public short links for QR codes
  app.get("/r/:code", async (req, res) => {
    try {
      await ensureQrCodesTable();
      const code = String(req.params.code || "").trim();
      if (!code || code.length > 32) {
        return res.status(404).send("Enlace no encontrado");
      }
      const qr = await storage.getQrCodeByShortCode(code);
      if (!qr?.targetUrl) {
        return res.status(404).send("Enlace no encontrado");
      }
      return res.redirect(302, qr.targetUrl);
    } catch {
      return res.status(500).send("Error al resolver el enlace");
    }
  });

  // QR codes (admin)
  app.get("/api/admin/qr-codes", async (req, res) => {
    try {
      if (!req.isAuthenticated() || req.user.role !== "admin") {
        return res.status(403).json({ message: "Unauthorized: Admin access required" });
      }
      await ensureQrCodesTable();
      const items = await storage.getAllQrCodes();
      res.json(items);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch QR codes" });
    }
  });

  app.post("/api/admin/qr-codes", async (req, res) => {
    try {
      if (!req.isAuthenticated() || req.user.role !== "admin") {
        return res.status(403).json({ message: "Unauthorized: Admin access required" });
      }
      await ensureQrCodesTable();
      const parsed = insertQrCodeSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Datos inválidos", errors: parsed.error.flatten() });
      }
      const qr = await storage.createQrCode(parsed.data);
      res.status(201).json(qr);
    } catch (error) {
      res.status(500).json({ message: "Failed to create QR code" });
    }
  });

  app.patch("/api/admin/qr-codes/:id", async (req, res) => {
    try {
      if (!req.isAuthenticated() || req.user.role !== "admin") {
        return res.status(403).json({ message: "Unauthorized: Admin access required" });
      }
      await ensureQrCodesTable();
      const id = parseInt(req.params.id);
      const parsed = insertQrCodeSchema.partial().safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Datos inválidos" });
      }
      const updated = await storage.updateQrCode(id, parsed.data);
      if (!updated) {
        return res.status(404).json({ message: "QR code not found" });
      }
      res.json(updated);
    } catch (error) {
      res.status(500).json({ message: "Failed to update QR code" });
    }
  });

  app.delete("/api/admin/qr-codes/:id", async (req, res) => {
    try {
      if (!req.isAuthenticated() || req.user.role !== "admin") {
        return res.status(403).json({ message: "Unauthorized: Admin access required" });
      }
      await ensureQrCodesTable();
      const id = parseInt(req.params.id);
      const success = await storage.deleteQrCode(id);
      if (!success) {
        return res.status(404).json({ message: "QR code not found" });
      }
      res.json({ message: "QR code deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete QR code" });
    }
  });

  // Countries (flags carousel)
  app.get("/api/countries", async (req, res) => {
    try {
      await ensureAlliesAndCountriesTables();
      const items = await storage.getAllCountries();
      res.json(items);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch countries" });
    }
  });

  app.post("/api/countries", async (req, res) => {
    try {
      if (!req.isAuthenticated() || req.user.role !== "admin") {
        return res.status(403).json({ message: "Unauthorized: Admin access required" });
      }
      await ensureAlliesAndCountriesTables();
      const parsed = insertCountrySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: validationMessage(parsed.error) });
      }
      const country = await storage.createCountry(parsed.data);
      res.status(201).json(country);
    } catch (error) {
      res.status(500).json({ message: "Failed to create country" });
    }
  });

  app.patch("/api/countries/:id", async (req, res) => {
    try {
      if (!req.isAuthenticated() || req.user.role !== "admin") {
        return res.status(403).json({ message: "Unauthorized: Admin access required" });
      }
      await ensureAlliesAndCountriesTables();
      const id = parseInt(req.params.id);
      const parsed = insertCountrySchema.partial().safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: validationMessage(parsed.error) });
      }
      const updated = await storage.updateCountry(id, parsed.data);
      if (!updated) {
        return res.status(404).json({ message: "Country not found" });
      }
      res.json(updated);
    } catch (error) {
      res.status(500).json({ message: "Failed to update country" });
    }
  });

  app.delete("/api/countries/:id", async (req, res) => {
    try {
      if (!req.isAuthenticated() || req.user.role !== "admin") {
        return res.status(403).json({ message: "Unauthorized: Admin access required" });
      }
      await ensureAlliesAndCountriesTables();
      const id = parseInt(req.params.id);
      const success = await storage.deleteCountry(id);
      if (!success) {
        return res.status(404).json({ message: "Country not found" });
      }
      res.json({ message: "Country deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete country" });
    }
  });
  
  app.post("/api/modules", async (req, res) => {
    try {
      if (!req.isAuthenticated() || req.user.role !== "admin") {
        return res.status(403).json({ message: "Unauthorized: Admin access required" });
      }
      const parsed = insertModuleSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: validationMessage(parsed.error) });
      }
      const module = await storage.createModule(parsed.data);
      res.status(201).json(module);
    } catch (error) {
      res.status(500).json({ message: "Failed to create module" });
    }
  });
  
  app.patch("/api/modules/:id", async (req, res) => {
    try {
      if (!req.isAuthenticated() || req.user.role !== "admin") {
        return res.status(403).json({ message: "Unauthorized: Admin access required" });
      }

      await ensureModuleLearningTables();
      const moduleId = parseInt(req.params.id);

      if (!req.body || Object.keys(req.body).length === 0) {
        return res.status(400).json({ message: "Invalid request body" });
      }

      const module = await storage.getModule(moduleId);
      if (!module) {
        return res.status(404).json({ message: "Module not found" });
      }

      const parsed = insertModuleSchema.partial().safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: validationMessage(parsed.error) });
      }
      const updatedModule = await storage.updateModule(moduleId, parsed.data);
      return res.status(200).json(updatedModule);
    } catch (error) {
      console.error("Error updating module:", error);
      return res.status(500).json({
        message: "Failed to update module",
        error: error instanceof Error ? error.message : String(error),
      });
    }
  });
  
  app.delete("/api/modules/:id", async (req, res) => {
    try {
      if (!req.isAuthenticated() || req.user.role !== "admin") {
        return res.status(403).json({ message: "Unauthorized: Admin access required" });
      }
      
      const moduleId = parseInt(req.params.id);
      
      // Primero obtener las secciones del módulo
      const sections = await storage.getSectionsByModuleId(moduleId);
      
      // Eliminar todas las secciones del módulo
      for (const section of sections) {
        await storage.deleteSection(section.id);
      }
      
      // Ahora sí eliminar el módulo
      const success = await storage.deleteModule(moduleId);
      
      if (!success) {
        return res.status(404).json({ message: "Module not found" });
      }
      
      res.status(200).json({ message: "Module and its sections deleted successfully" });
    } catch (error) {
      console.error("Error deleting module:", error);
      res.status(500).json({ message: "Failed to delete module" });
    }
  });
  
  app.post("/api/sections", async (req, res) => {
    try {
      if (!req.isAuthenticated() || req.user.role !== "admin") {
        return res.status(403).json({ message: "Unauthorized: Admin access required" });
      }
      const parsed = insertSectionSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: validationMessage(parsed.error) });
      }
      const section = await storage.createSection(parsed.data);
      res.status(201).json(section);
    } catch (error) {
      res.status(500).json({ message: "Failed to create section" });
    }
  });
  
  app.patch("/api/sections/:id", async (req, res) => {
    try {
      if (!req.isAuthenticated() || req.user.role !== "admin") {
        return res.status(403).json({ message: "Unauthorized: Admin access required" });
      }
      
      const sectionId = parseInt(req.params.id);
      console.log("Updating section with id:", sectionId);
      console.log("Update data:", req.body);
      console.log("Request headers:", req.headers);
      console.log("Request content type:", req.headers['content-type']);
      
      if (!req.body || Object.keys(req.body).length === 0) {
        console.log("Empty request body or not parsed correctly");
        return res.status(400).json({ message: "Invalid request body" });
      }
      
      // Check if section exists
      const section = await storage.getSection(sectionId);
      
      if (!section) {
        console.log("Section not found:", sectionId);
        return res.status(404).json({ message: "Section not found" });
      }
      
      // Update the section
      const parsed = insertSectionSchema.partial().safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: validationMessage(parsed.error) });
      }
      const updatedSection = await storage.updateSection(sectionId, parsed.data);
      console.log("Updated section:", updatedSection);
      
      return res.status(200).json(updatedSection);
    } catch (error) {
      console.error("Error updating section:", error);
      if (error instanceof Error) {
        console.error("Error name:", error.name);
        console.error("Error message:", error.message);
        console.error("Error stack:", error.stack);
      }
      return res.status(500).json({ message: "Failed to update section", error: error instanceof Error ? error.message : String(error) });
    }
  });

  app.delete("/api/sections/:id", async (req, res) => {
    try {
      if (!req.isAuthenticated() || req.user.role !== "admin") {
        return res.status(403).json({ message: "Unauthorized: Admin access required" });
      }
      
      const sectionId = parseInt(req.params.id);
      const success = await storage.deleteSection(sectionId);
      
      if (!success) {
        return res.status(404).json({ message: "Section not found" });
      }
      
      res.status(200).json({ message: "Section deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete section" });
    }
  });
  
  // Special route to fix Web Dev program modules (temporary)
  app.post("/api/fix-web-dev", async (req, res) => {
    try {
      if (!req.isAuthenticated() || req.user.role !== "admin") {
        return res.status(403).json({ message: "Unauthorized: Admin access required" });
      }
      
      // Import program modules data
      const { webDevModules } = await import("@/data/programs");
      
      // Get Web Dev program
      const webDevProgram = await storage.getCourseBySlug("web-development");
      if (!webDevProgram) {
        return res.status(404).json({ message: "Web Dev program not found" });
      }
      // Get all current modules for Web Dev program
      const existingModules = await storage.getModulesByCourseId(webDevProgram.id);
      // Delete all existing modules
      for (const module of existingModules) {
        await storage.deleteModule(module.id);
      }
      // Add the three basic modules
      const newModules = [];
      for (const moduleData of webDevModules) {
        const module = await storage.createModule({
          ...moduleData,
          courseId: webDevProgram.id,
          videoUrl: "",
          presentationUrl: "",
          resourcesUrl: "",
        });
        newModules.push(module);
      }
      res.status(200).json({
        message: "Web Dev program modules fixed successfully",
        deleted: existingModules.length,
        added: newModules.length
      });
    } catch (error) {
      console.error("Error fixing Web Dev modules:", error);
      res.status(500).json({ message: "Failed to fix Web Dev modules" });
    }
  });

  // User profile routes
  app.patch("/api/user/profile", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Debes iniciar sesión para actualizar tu perfil" });
      }

      const parsed = profileUpdateSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: validationMessage(parsed.error) });
      }
      const { name, email, username, profileImage, bio } = parsed.data;
      
      // Check if email is already taken by another user
      if (email !== req.user.email) {
        const existingEmail = await storage.getUserByEmail(email);
        if (existingEmail && existingEmail.id !== req.user.id) {
          return res.status(400).json({ message: "Email is already in use" });
        }
      }
      
      // Check if username is already taken by another user
      if (username !== req.user.username) {
        const existingUsername = await storage.getUserByUsername(username);
        if (existingUsername && existingUsername.id !== req.user.id) {
          return res.status(400).json({ message: "Username is already in use" });
        }
      }
      
      // Update user in database
      // Note: We would need to add an updateUser method to the storage interface
      const updatedUser = {
        ...req.user,
        name,
        email,
        username,
        profileImage,
        bio
      };
      
      // Update user in the database
      const savedUser = await storage.updateUser(req.user.id, {
        name,
        email,
        username,
        profileImage,
        bio
      });
      
      if (!savedUser) {
        return res.status(404).json({ message: "User not found" });
      }
      const { password: _password, ...safeUser } = savedUser;
      res.json(safeUser);
    } catch (error) {
      res.status(500).json({ message: "Failed to update profile" });
    }
  });
  
  app.patch("/api/user/password", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "You must be logged in to change your password" });
      }

      if (req.user.role === "admin" || req.user.role === "talento" || req.user.role === "operaciones") {
        return res.status(403).json({
          message: "Las cuentas oficiales no pueden cambiar la contraseña desde el perfil.",
        });
      }
      
      const parsed = passwordUpdateSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: validationMessage(parsed.error) });
      }

      const storedUser = await storage.getUser(req.user.id);
      if (!storedUser || !(await verifyPassword(parsed.data.currentPassword, storedUser.password))) {
        return res.status(400).json({ message: "La contraseña actual no es correcta" });
      }

      const password = await hashPassword(parsed.data.newPassword);
      const updatedUser = await storage.updateUser(storedUser.id, { password });
      if (!updatedUser) {
        return res.status(404).json({ message: "User not found" });
      }

      await new Promise<void>((resolve, reject) => {
        req.login(updatedUser, (error) => (error ? reject(error) : resolve()));
      });

      res.json({ message: "Password updated successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to update password" });
    }
  });

  // Delete user account
  app.delete("/api/user", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Debes iniciar sesión para eliminar tu cuenta" });
      }

      // Eliminar inscripciones del usuario
      const enrollments = await storage.getEnrollmentsByUserId(req.user.id);
      for (const enrollment of enrollments) {
        await storage.deleteEnrollment(enrollment.id);
      }

      // Eliminar el usuario
      const success = await storage.deleteUser(req.user.id);
      
      if (!success) {
        return res.status(404).json({ message: "Usuario no encontrado" });
      }

      // Cerrar la sesión
      req.logout((err) => {
        if (err) {
          console.error("Error al cerrar sesión:", err);
        }
        req.session.destroy(() => {
          res.sendStatus(200);
        });
      });
    } catch (error) {
      console.error("Error al eliminar la cuenta:", error);
      res.status(500).json({ message: "Error al eliminar la cuenta" });
    }
  });

  // Seed data route (for development purposes)
  app.post("/api/seed", async (req, res) => {
    try {
      if (process.env.NODE_ENV === "production") {
        return res.status(404).json({ message: "Not found" });
      }

      if (!req.isAuthenticated() || req.user.role !== "admin") {
        return res.status(403).json({ message: "Unauthorized: Admin access required" });
      }

      // Verificar que sea una llamada explícita
      if (!req.body.explicitCall) {
        return res.status(403).json({ message: "Esta ruta solo puede ser llamada explícitamente" });
      }

      // Create / sync admin user
      await ensureAdminAccount();

      const existingTalento = await storage.getUserByEmail("talento@ecosistemawca.com");
      if (!existingTalento) {
        const hashedPassword = await hashPassword("TalentoWCA@0");
        await storage.createUser({
          email: "talento@ecosistemawca.com",
          username: "talento",
          name: "Talento y Bienestar",
          password: hashedPassword,
          role: "talento"
        });
        console.log("Created talento user: talento@ecosistemawca.com");
      } else {
        await storage.updateUser(existingTalento.id, {
          password: await hashPassword("TalentoWCA@0"),
          role: "talento",
        });
      }

      await ensureOperacionesAccount();
      
      // Import program data
      const { initialPrograms, webDevModules, webDevSections } = await import("@/data/programs");
      
      // Seed programs
      for (const programData of initialPrograms) {
        // Check if program already exists
        const existingProgram = await storage.getCourseBySlug(programData.slug);
        if (!existingProgram) {
          await storage.createCourse(programData);
          console.log(`Created program: ${programData.title}`);
        }
      }
      
      res.status(200).json({ message: "Data seeded successfully" });
    } catch (error) {
      console.error("Seeding error:", error);
      res.status(500).json({ message: "Failed to seed data" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
