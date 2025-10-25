import { Router } from "express";
import { registerUser, loginUser } from "../services/auth";

const router = Router();

// Register route
router.post("/register", async (req, res) => {
  try {
    const { email, password, name } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const user = await registerUser(email, password, name);
    res.status(201).json({
      message: "✅ Registration successful. You can now log in.",
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        createdAt: user.createdAt,
      },
    });
  } catch (err: any) {
    res.status(400).json({
      error: "❌ Registration failed",
      details: err.message,
    });
  }
});

// Login route
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const { token, user } = await loginUser(email, password);

    res.status(200).json({
      message: "✅ Login successful.",
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
      },
    });
  } catch (err: any) {
    res.status(401).json({
      error: "❌ Login failed",
      details: err.message,
    });
  }
});

export default router;
