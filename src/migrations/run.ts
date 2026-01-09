import { Client } from "pg";
import fs from "fs";
import path from "path";

const client = new Client({
  connectionString:
    process.env.DATABASE_URL ||
    "postgresql://postgres:postgres@postgres:5432/idempotence_db",
});

async function runMigrations(): Promise<void> {
  try {
    await client.connect();
    console.log("Conectado ao banco de dados");

    const migrationsDir = __dirname;
    const files = fs
      .readdirSync(migrationsDir)
      .filter((file) => file.endsWith(".sql"))
      .sort();

    for (const file of files) {
      console.log(`Executando migration: ${file}`);
      const sql = fs.readFileSync(path.join(migrationsDir, file), "utf8");
      await client.query(sql);
      console.log(`Migration ${file} executada com sucesso`);
    }

    console.log("Todas as migrations foram executadas");
  } catch (error) {
    console.error("Erro ao executar migrations:", error);
    process.exit(1);
  } finally {
    await client.end();
  }
}

runMigrations();

