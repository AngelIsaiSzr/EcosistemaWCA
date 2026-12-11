import type { Express } from "express";
import { storage } from "./storage";
import { hashPassword } from "./auth";

const OPERACIONES_ROLE = "operaciones";
const OPERACIONES_EMAIL = "operaciones@ecosistemawca.com";
const OPERACIONES_PASSWORD = "OperacionesWCA@0";

export async function ensureOperacionesAccount() {
  const hashedPassword = await hashPassword(OPERACIONES_PASSWORD);
  const existing = await storage.getUserByEmail(OPERACIONES_EMAIL);

  if (existing) {
    await storage.updateUser(existing.id, {
      password: hashedPassword,
      role: OPERACIONES_ROLE,
      username: existing.username || "operaciones",
      name: existing.name || "Operaciones y Logística",
    });
    return;
  }

  const usernameTaken = await storage.getUserByUsername("operaciones");
  const username = usernameTaken ? "operaciones-wca" : "operaciones";

  await storage.createUser({
    email: OPERACIONES_EMAIL,
    username,
    name: "Operaciones y Logística",
    password: hashedPassword,
    role: OPERACIONES_ROLE,
    profileImage:
      "https://raw.githubusercontent.com/AngelIsaiSzr/Resources/refs/heads/main/images/icon-wca.png",
    bio: "Cuenta de Dirección de Operaciones y Logística.",
  });
  console.log("Created operaciones user: operaciones@ecosistemawca.com");
}

export function registerOperacionesRoutes(_app: Express) {
  ensureOperacionesAccount().catch((error) => {
    console.error("No se pudo inicializar Operaciones y Logística:", error);
  });
}
