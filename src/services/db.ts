import { Pool } from "pg";
import dotenv from "dotenv";
dotenv.config();

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

export async function saveTranscript(userId: number, sessionId: string, history: any[]) {
  const client = await pool.connect();
  try {
    await client.query(
            'INSERT INTO "Transcript" ("userId", "sessionId", "history") VALUES ($1, $2, $3)',
      [userId, sessionId, JSON.stringify(history)]
    );
  } finally {
    client.release();
  }
}

export async function getTranscripts(userId: number, sessionId: string) {
  const client = await pool.connect();
  try {
    const res = await client.query(
      'SELECT * FROM "Transcript" WHERE "userId" = $1 AND "sessionId" = $2 ORDER BY "createdAt" DESC',
      [userId, sessionId]
    );
    return res.rows;
  } finally {
    client.release();
  }
}