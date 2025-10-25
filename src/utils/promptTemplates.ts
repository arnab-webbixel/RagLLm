export function buildPrompt(question: string, passages: {text?:string, metadata?:any}[]) {
  // Put a short system instruction then include top-k passages
  const sources = passages.map((p,i) => `PASSAGE ${i+1}:\n${p.text ?? p.metadata?.title ?? ""}\nSOURCE: ${p.metadata?.url ?? "unknown"}`).join("\n\n");
  return `You are a helpful assistant. Use ONLY the provided passages to answer the user. If the answer is not present, say "I don't know."\n\nCONTEXT:\n${sources}\n\nQuestion: ${question}\n\nAnswer concisely and cite sources inline.`;
}
