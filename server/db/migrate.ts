import dotenv from "dotenv";
import { pool } from "../db";
import { migrateDatabase } from "./migration-runner";

dotenv.config();

async function main() {
  console.log("⏳ Verificando migraciones canónicas...");
  await migrateDatabase();
  console.log("✅ Base de datos actualizada");
}

main()
  .catch((error) => {
    console.error("❌ No se pudieron aplicar las migraciones", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
