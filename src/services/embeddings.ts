import axios from "axios";

export async function getEmbedding(text: string): Promise<number[]> {
  const response = await axios.post(
    "https://api.jina.ai/v1/embeddings",
    {
      input: text,
      model: "jina-embeddings-v3"
    },
    {
      headers: {
        Authorization: `Bearer ${process.env.JINA_API_KEY}`,
        "Content-Type": "application/json"
      }
    }
  );

  return response.data.data[0].embedding;
}
