import { index } from "../src/services/pinecone";
import { getEmbedding } from "../src/services/embeddings";
import fs from "fs";

async function ingest() {
  const articles = JSON.parse(fs.readFileSync("articles.json", "utf-8"));

  for (const [i, article] of articles.entries()) {
  if (!article.text || article.text.trim() === "") {
    console.error(`❌ Article ${i + 1} missing or empty 'text' field. Skipping.`);
    continue; // Skip this article
  }

  const embedding = await getEmbedding(article.text);
  await index.upsert([
    {
      id: `article-${i}`,
      values: embedding,
      metadata: { title: article.title, url: article.url }
    }
  ]);
  console.log(`✅ Inserted article ${i + 1}`);
}
}

ingest().catch(console.error);
