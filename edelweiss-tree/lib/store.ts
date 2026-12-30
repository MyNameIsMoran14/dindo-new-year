import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import postgres from "postgres";
import type { Ornament, OrnamentInput } from "@/lib/ornaments";

let database: ReturnType<typeof postgres> | undefined;
const directory = join(process.cwd(), ".data");
const localFile = join(directory, "ornaments.json");

function connection() {
  const url = process.env.EDELWEISS_DATABASE_URL;
  if (url) return database ??= postgres(url, { max: 1, prepare: false, idle_timeout: 15 });
  if (process.env.NODE_ENV === "development") return null;
  throw new Error("EDELWEISS_DATABASE_URL is required in production");
}

function readLocal(): Ornament[] {
  try {
    const stored = JSON.parse(readFileSync(localFile, "utf8")) as Ornament[];
    return stored.map((item) => ({ ...item, shape: item.shape ?? "ball" }));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}

export async function listOrnaments(): Promise<Ornament[]> {
  const sql = connection();
  if (!sql) return readLocal();
  return sql<Ornament[]>`
    SELECT id, nickname, wish, color, shape, x, y, z, created_at AS "createdAt"
    FROM ornaments ORDER BY created_at DESC, id DESC
  `;
}

export async function addOrnament(input: OrnamentInput): Promise<Ornament> {
  const sql = connection();
  if (!sql) {
    const ornaments = readLocal();
    const existing = ornaments.find(({ id }) => id === input.id);
    if (existing) return existing;

    const ornament = { ...input, createdAt: new Date().toISOString() };
    mkdirSync(directory, { recursive: true });
    const temporaryFile = localFile + ".tmp";
    writeFileSync(temporaryFile, JSON.stringify([ornament, ...ornaments]), "utf8");
    renameSync(temporaryFile, localFile);
    return ornament;
  }

  const [created] = await sql<Ornament[]>`
    INSERT INTO ornaments (id, nickname, wish, color, shape, x, y, z)
    VALUES (${input.id}, ${input.nickname}, ${input.wish}, ${input.color}, ${input.shape}, ${input.x}, ${input.y}, ${input.z})
    ON CONFLICT (id) DO NOTHING
    RETURNING id, nickname, wish, color, shape, x, y, z, created_at AS "createdAt"
  `;
  if (created) return created;

  const [existing] = await sql<Ornament[]>`
    SELECT id, nickname, wish, color, shape, x, y, z, created_at AS "createdAt"
    FROM ornaments WHERE id = ${input.id}
  `;
  if (!existing) throw new Error("Ornament disappeared after insert");
  return existing;
}
