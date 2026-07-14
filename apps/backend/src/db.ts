import pg from "pg";
import {
  normalizeForStorage,
  type CreatePalindromeInput,
  type Palindrome,
  type PalindromeRepository,
} from "./palindromes.js";

const { Pool } = pg;
const DEFAULT_PALINDROMES = ["Kayak", "Racecar"];

export function createPool(connectionString = process.env.DATABASE_URL): pg.Pool {
  if (!connectionString) {
    throw new Error("DATABASE_URL is required.");
  }

  return new Pool({ connectionString });
}

export async function initializeDatabase(pool: pg.Pool): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS palindromes (
      id uuid PRIMARY KEY DEFAULT uuidv7(),
      word text NOT NULL,
      normalized_word text NOT NULL UNIQUE,
      created_at timestamptz NOT NULL DEFAULT now()
    );
  `);

  await pool.query(`
    ALTER TABLE palindromes
      ALTER COLUMN id SET DEFAULT uuidv7();
  `);

  await seedDefaultPalindromes(pool);
}

export class PostgresPalindromeRepository implements PalindromeRepository {
  constructor(private readonly pool: pg.Pool) {}

  async insert(input: CreatePalindromeInput): Promise<Palindrome> {
    const result = await this.pool.query<PalindromeRow>(
      `
        INSERT INTO palindromes (word, normalized_word)
        VALUES ($1, $2)
        RETURNING id, word, normalized_word, created_at
      `,
      [input.word, input.normalizedWord],
    );

    return mapRow(result.rows[0]);
  }

  async list(limit: number, offset: number): Promise<{ items: Palindrome[]; total: number }> {
    const result = await this.pool.query<PalindromeRow & { total_count: string }>(
      `
        SELECT id, word, normalized_word, created_at, count(*) OVER() AS total_count
        FROM palindromes
        ORDER BY created_at DESC
        LIMIT $1 OFFSET $2
      `,
      [limit, offset],
    );

    const items = result.rows.map(mapRow);
    const total = result.rows.length > 0 ? Number(result.rows[0].total_count) : await this.count();

    return { items, total };
  }

  private async count(): Promise<number> {
    const result = await this.pool.query<{ count: string }>("SELECT count(*) FROM palindromes");
    return Number(result.rows[0].count);
  }
}

interface PalindromeRow {
  id: string;
  word: string;
  normalized_word: string;
  created_at: Date;
}

function mapRow(row: PalindromeRow): Palindrome {
  return {
    id: row.id,
    word: row.word,
    normalizedWord: row.normalized_word,
    createdAt: row.created_at.toISOString(),
  };
}

async function seedDefaultPalindromes(pool: pg.Pool): Promise<void> {
  for (const word of DEFAULT_PALINDROMES) {
    await pool.query(
      `
        INSERT INTO palindromes (word, normalized_word)
        VALUES ($1, $2)
        ON CONFLICT (normalized_word) DO NOTHING
      `,
      [word, normalizeForStorage(word)],
    );
  }
}
