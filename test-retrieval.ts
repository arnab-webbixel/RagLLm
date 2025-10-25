import { index } from "./src/services/pinecone";
import { getEmbedding } from "./src/services/embeddings";

(async () => {
  const query = "Who won the cricket world cup?";
  const queryEmbedding = await getEmbedding(query);

  const results = await index.query({
    topK: 3,
    vector: queryEmbedding,
    includeMetadata: true
  });

  console.log("🔍 Query:", query);
  console.log("Results:", results.matches.map(m => m.metadata));
})();
