import { Pool } from "pg";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

async function main() {
  const db = new Pool({ connectionString: process.env.DATABASE_URL });
  const directory =
    process.env.MIGRATIONS_PATH ||
    path.resolve(__dirname, "../../../database/migrations");
  try {
    await db.query(
      "CREATE TABLE IF NOT EXISTS schema_migrations(version text PRIMARY KEY,applied_at timestamptz NOT NULL DEFAULT now())",
    );
    const files = (await readdir(directory))
      .filter((name) => /^\d+_.*\.sql$/.test(name))
      .sort();
    for (const name of files) {
      const applied = await db.query(
        "SELECT 1 FROM schema_migrations WHERE version=$1",
        [name],
      );
      if (applied.rowCount) {
        console.log(`Migration ${name} already applied.`);
        continue;
      }
      const sql = await readFile(path.join(directory, name), "utf8");
      const client = await db.connect();
      try {
        await client.query("BEGIN");
        await client.query(sql);
        await client.query(
          "INSERT INTO schema_migrations(version) VALUES($1)",
          [name],
        );
        await client.query("COMMIT");
        console.log(`Migration ${name} applied.`);
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    }
  } finally {
    await db.end();
  }
}
main().catch((error) => {
  console.error("Migration failed:", error.message);
  process.exit(1);
});
