import { Router } from "express";
import { getHistory, resetSession } from "../services/redis";
import { saveTranscript, getTranscripts } from "../services/db";
import { authMiddleware, AuthRequest } from "../middleware/auth";

const router = Router();

// Fetch session history (Redis + DB)
router.get("/:sessionId/history", authMiddleware, async (req: AuthRequest, res) => {
  const { sessionId } = req.params;
  const userId = req.userId!;

  const redisHistory = await getHistory(sessionId);
  const dbTranscripts = await getTranscripts(userId, sessionId);

  res.json({ redisHistory, dbTranscripts });
});

// Reset session (clear Redis + persist to DB)
router.post("/:sessionId/reset", authMiddleware, async (req: AuthRequest, res) => {
  const { sessionId } = req.params;
  const userId = req.userId!;

  const history = await getHistory(sessionId);
  if (history.length > 0) {
    await saveTranscript(userId, sessionId, history);
  }
  await resetSession(sessionId);

  res.json({ message: "Session reset and transcript saved" });
});

export default router;
