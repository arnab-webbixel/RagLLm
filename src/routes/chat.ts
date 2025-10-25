import { Router } from "express";
import { index } from "../services/pinecone";
import { saveMessage, getHistory } from "../services/redis";
import { saveTranscript } from "../services/db"; // 👈 add this
import axios from "axios";
import dotenv from "dotenv";

dotenv.config();
const router = Router();

router.post("/", async (req, res) => {
  const { sessionId, message } = req.body;
  const userId = (req as any).userId; // from auth middleware

  try {
    // 1. Retrieve relevant docs
    const queryEmbedding = await (await import("../services/embeddings")).getEmbedding(message);
    const search = await index.query({
      topK: 5,
      vector: queryEmbedding,
      includeMetadata: true
    });

    const context = search.matches.map(m => m.metadata?.title).join("\n");

    // 2. Prompt
    const prompt = `Answer the question using the following news context:\n${context}\n\nQuestion: ${message}`;

    // 3. Call Gemini
    const geminiResp = await axios.post(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent", 
      { contents: [{ parts: [{ text: prompt }] }] },
      {
        headers: {
          "Content-Type": "application/json",
          "X-goog-api-key": process.env.GEMINI_API_KEY
        }
      }
    );

    const answer = geminiResp.data.candidates[0].content.parts[0].text;

    // 4. Save to Redis
    await saveMessage(sessionId, "user", message);
    await saveMessage(sessionId, "bot", answer);

    // 5. Fetch full history & save transcript to Postgres
    const history = await getHistory(sessionId);
    await saveTranscript(userId, sessionId, history);

    res.json({ answer });

  } catch (err: any) {
    console.error("Chat error:", err.response?.data || err.message);
    res.status(500).json({ error: "Chat failed" });
  }
});

export default router;
