import { getEmbedding } from "./embeddings";
import { retrieveTopK } from "./pinecone";
import { buildPrompt } from "../utils/promptTemplates";
import { callGemini } from "./llm";

export async function answerQuestion(question:string, topK=4) {
  const qemb = await getEmbedding(question);
  const matches = await retrieveTopK(qemb, topK);
  // convert matches -> passages
  const passages = matches.map(m => ({ text: m.metadata?.text ?? m.metadata?.title, metadata: m.metadata }));
  const prompt = buildPrompt(question, passages);
  const answer = await callGemini(prompt);
  return { answer, sources: passages.map(p => p.metadata?.url) };
}
