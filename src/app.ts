import express from "express";
import dotenv from "dotenv";
import chatRoutes from "./routes/chat";
import sessionRoutes from "./routes/session";
import {logServerAddresses} from "./utils/networking";
import { authMiddleware } from "./middleware/auth";
import authRoutes from "./routes/auth";
import cors from "cors";


dotenv.config();
const app = express();

app.use(cors());

app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/chat",  chatRoutes);
app.use("/api/session",  sessionRoutes);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  logServerAddresses(PORT);
});
