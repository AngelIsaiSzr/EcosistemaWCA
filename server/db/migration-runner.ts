import { createHash } from "crypto";
import fs from "fs";
import path from "path";
import { pool } from "../db";

export type MigrationClient = {
  query: <T extends Record<string, unknown> = Record<string, unknown>>(
    text: string,
    values?: unknown[],
  ) => Promise<{ rows: T[] }>;
};

type RunOptions = {
  migrationsDir?: string;
  quiet?: boolean;
};

type AppliedMigration = {
  filename: string;
  checksum: string;
};

function migrationFiles(dir: string) {
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && /^\d+_.+\.sql$/.test(entry.name))
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b, "en"));
}

function checksum(sql: string) {
  return createHash("sha256").update(sql).digest("hex");
}

function statements(sql: string) {
  return sql
    .split("--> statement-breakpoint")
    .flatMap((group) => group.split(";"))
    .map((statement) => statement.trim())
    .filter(Boolean);
}

export async function runCanonicalMigrations(
  client: MigrationClient,
  options: RunOptions = {},
) {
  const dir = options.migrationsDir ?? path.resolve(process.cwd(), "migrations", "canonical");
  if (!fs.existsSync(dir)) {
    throw new Error(`No se encontró el directorio de migraciones canónicas: ${dir}`);
  }

  await client.query(`
    CREATE TABLE IF NOT EXISTS app_schema_migrations (
      filename TEXT PRIMARY KEY,
      checksum TEXT NOT NULL,
      applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  const files = migrationFiles(dir);
  if (files.length === 0) throw new Error("No hay migraciones canónicas para ejecutar");

  const appliedResult = await client.query<AppliedMigration>(
    "SELECT filename, checksum FROM app_schema_migrations ORDER BY filename",
  );
  const applied = new Map(appliedResult.rows.map((row) => [row.filename, row.checksum]));

  // Instalaciones anteriores ya tienen `users`, pero no el registro canónico.
  // Se marca solamente el baseline; el puente idempotente se ejecuta normalmente.
  if (applied.size === 0) {
    const existing = await client.query<{ table_name: string | null }>(
      "SELECT to_regclass('public.users')::text AS table_name",
    );
    if (existing.rows[0]?.table_name) {
      const baseline = files[0];
      const baselineSql = fs.readFileSync(path.join(dir, baseline), "utf8");
      const baselineChecksum = checksum(baselineSql);
      await client.query(
        "INSERT INTO app_schema_migrations (filename, checksum) VALUES ($1, $2)",
        [baseline, baselineChecksum],
      );
      applied.set(baseline, baselineChecksum);
      if (!options.quiet) console.log(`[db:migrate] Baseline existente registrado: ${baseline}`);
    }
  }

  for (const filename of files) {
    const sql = fs.readFileSync(path.join(dir, filename), "utf8");
    const nextChecksum = checksum(sql);
    const previousChecksum = applied.get(filename);
    if (previousChecksum) {
      if (previousChecksum !== nextChecksum) {
        throw new Error(`La migración aplicada ${filename} fue modificada; crea una migración nueva.`);
      }
      continue;
    }

    await client.query("BEGIN");
    try {
      await client.query("LOCK TABLE app_schema_migrations IN EXCLUSIVE MODE");
      const alreadyApplied = await client.query<AppliedMigration>(
        "SELECT filename, checksum FROM app_schema_migrations WHERE filename = $1",
        [filename],
      );
      if (alreadyApplied.rows[0]) {
        if (alreadyApplied.rows[0].checksum !== nextChecksum) {
          throw new Error(`Checksum distinto para ${filename}`);
        }
        await client.query("COMMIT");
        continue;
      }

      for (const statement of statements(sql)) await client.query(statement);
      await client.query(
        "INSERT INTO app_schema_migrations (filename, checksum) VALUES ($1, $2)",
        [filename, nextChecksum],
      );
      await client.query("COMMIT");
      if (!options.quiet) console.log(`[db:migrate] Aplicada: ${filename}`);
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    }
  }
}

export async function migrateDatabase(options: RunOptions = {}) {
  const client = await pool.connect();
  try {
    await runCanonicalMigrations(client as unknown as MigrationClient, options);
  } finally {
    client.release();
  }
}
