const url = "https://glorious-buck-63981.upstash.io";
const token = "AfntAAIncDEzYzViMTkzM2ZhYTM0MmVhOTIwZTQ5YmVlYjBkOGYyMXAxNjM5ODE";
if (!url || !token) {
  throw new Error("❌ Missing Upstash Redis env vars");
}

// Save message with TTL
export async function saveMessage(sessionId: string, role: string, content: string) {
  const key = `session:${sessionId}:history`;
  const msg = JSON.stringify({ role, content, timestamp: Date.now() });

  // Push message
  await fetch(`${url}/rpush/${key}/${encodeURIComponent(msg)}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` }
  });

  // Set TTL = 24h
  await fetch(`${url}/expire/${key}/86400`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` }
  });
}

// Get full history
export async function getHistory(sessionId: string) {
  const key = `session:${sessionId}:history`;
  const res = await fetch(`${url}/lrange/${key}/0/-1`, {
    headers: { Authorization: `Bearer ${token}` }
  });

  const data = await res.json();
  const items: string[] = data.result ?? [];

  return items.map((i) => JSON.parse(i));
}

// Reset session
export async function resetSession(sessionId: string) {
  const key = `session:${sessionId}:history`;
  await fetch(`${url}/del/${key}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` }
  });
}
