import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import {
  runCanonicalMigrations,
  type MigrationClient,
} from "./migration-runner";

const projectRoot = path.resolve(import.meta.dirname, "..", "..");
const canonicalDir = path.join(projectRoot, "migrations", "canonical");

function pgliteClient(db: PGlite): MigrationClient {
  return {
    async query<T extends Record<string, unknown>>(text: string, values: unknown[] = []) {
      const result = await db.query<T>(text, values);
      return { rows: result.rows };
    },
  };
}

function isCommunityStatement(statement: string) {
  return /community_(comments|posts|votes)/i.test(statement);
}

async function applySqlFile(db: PGlite, relativePath: string) {
  const sql = fs.readFileSync(path.join(projectRoot, relativePath), "utf8");
  for (const statement of sql
    .split("--> statement-breakpoint")
    .map((item) => item.trim())
    .filter(Boolean)) {
    if (isCommunityStatement(statement)) continue;
    await db.exec(statement);
  }
}

test("las migraciones canónicas construyen una base vacía y son idempotentes", async () => {
  const db = new PGlite();
  try {
    const client = pgliteClient(db);
    await runCanonicalMigrations(client, { migrationsDir: canonicalDir, quiet: true });
    await runCanonicalMigrations(client, { migrationsDir: canonicalDir, quiet: true });

    const migrations = await db.query<{ count: number }>(
      "SELECT COUNT(*)::int AS count FROM app_schema_migrations",
    );
    assert.equal(migrations.rows[0]?.count, 4);

    const expected = [
      "users",
      "courses",
      "enrollments",
      "integration_forms",
      "presentation_cards",
      "email_automation_settings",
      "inedito_reto_tokens",
      "org_chart_people",
      "site_content",
    ];
    const tables = await db.query<{ table_name: string }>(
      "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'",
    );
    const names = new Set(tables.rows.map((row) => row.table_name));
    expected.forEach((name) => assert.ok(names.has(name), `falta la tabla ${name}`));
  } finally {
    await db.close();
  }
});

test("el puente conserva datos de una instalación histórica", async () => {
  const db = new PGlite();
  try {
    for (const migration of [
      "migrations/0000_lush_wiccan.sql",
      "migrations/0001_flawless_firelord.sql",
      "migrations/0002_material_amazoness.sql",
      "migrations/0003_update_live_registrations.sql",
      "migrations/0004_moaning_blue_shield.sql",
      "migrations/0005_talento_integration.sql",
      "migrations/0006_talento_multi_forms.sql",
      "migrations/0007_team_role_color.sql",
      "migrations/0008_allies_countries.sql",
      "migrations/0009_presentation_cards.sql",
      "migrations/0010_tech_human_lxp.sql",
    ]) {
      await applySqlFile(db, migration);
    }

    await db.query(
      `INSERT INTO users (username, email, password, name, role)
       VALUES ('legacy', 'legacy@example.com', 'Hola1234', 'Legacy', 'student')`,
    );

    await runCanonicalMigrations(pgliteClient(db), {
      migrationsDir: canonicalDir,
      quiet: true,
    });

    const user = await db.query<{ password: string }>(
      "SELECT password FROM users WHERE username = 'legacy'",
    );
    assert.equal(user.rows[0]?.password, "Hola1234");

    const columns = await db.query<{ column_name: string }>(
      `SELECT column_name FROM information_schema.columns
       WHERE table_schema = 'public' AND table_name = 'integration_forms'`,
    );
    const names = new Set(columns.rows.map((row) => row.column_name));
    assert.ok(names.has("access_mode"));
    assert.ok(names.has("notify_recipients"));

    const migrations = await db.query<{ count: number }>(
      "SELECT COUNT(*)::int AS count FROM app_schema_migrations",
    );
    assert.equal(migrations.rows[0]?.count, 4);
  } finally {
    await db.close();
  }
});
