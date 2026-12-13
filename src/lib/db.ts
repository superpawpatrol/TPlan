import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "@/db/schema";
import { lireUrlBase } from "@/lib/config";

let pool: Pool | undefined;

export function obtenirPool(): Pool {
  pool ??= new Pool({ connectionString: lireUrlBase(), max: 5 });
  return pool;
}

export function obtenirDb() {
  return drizzle(obtenirPool(), { schema });
}

export async function verifierBase(): Promise<boolean> {
  try {
    await obtenirPool().query("SELECT 1");
    return true;
  } catch {
    return false;
  }
}
