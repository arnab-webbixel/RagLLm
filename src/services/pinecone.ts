import { Pinecone } from "@pinecone-database/pinecone";
import dotenv from "dotenv";
dotenv.config();
const pinecone = new Pinecone({
  apiKey: process.env.PINECONE_API_KEY!,
});

export async function retrieveTopK(vector:number[], topK=4) {
  const res = await index.query({ vector, topK, includeMetadata: true });
  return res.matches ?? [];
}

export const index = pinecone.Index(process.env.PINECONE_INDEX!);
