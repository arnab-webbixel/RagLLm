import axios from "axios";
import dotenv from "dotenv";
dotenv.config();

export async function callGemini(prompt: string) {
  const res = await axios.post(
    `https://generativelanguage.googleapis.com/v1beta/models/${process.env.GEMINI_MODEL ?? "gemini-pro"}:generateText`,
    { prompt: { text: prompt } },
    { headers: { Authorization: `Bearer ${process.env.GEMINI_API_KEY}` } }
  );
  // adjust path based on real Gemini response schema
  return res.data?.candidates?.[0]?.content ?? res.data;
}
