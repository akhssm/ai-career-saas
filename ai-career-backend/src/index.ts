import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import axios from "axios";
import connectDB, { isDbConnected } from "./config/db.js";
import userRoutes from "./routes/user.js";
import aiRoutes from "./routes/ai.js";
import paymentRoutes from "./routes/payment.js";
import historyRoutes from "./routes/history.js";
import applicationRoutes from "./routes/application.js";
import shareRoutes from "./routes/share.js";
import { razorpayWebhook } from "./controllers/payment.js";
import { prewarmGoogleCerts } from "./config/googleconfig.js";

dotenv.config();

const keepAliveUrl = process.env.KEEP_ALIVE_URL;
const interval = 30000;

if (keepAliveUrl) {
  setInterval(() => {
    axios
      .get(keepAliveUrl)
      .then(() => {
        console.log("website reloded");
      })
      .catch((error) => {
        console.error(`Error : ${error.message}`);
      });
  }, interval);
}

const allowedOrigins = (
  process.env.FRONTEND_URL || "http://localhost:5173,http://localhost:5174"
)
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

const app = express();

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`Origin ${origin} not allowed by CORS`));
      }
    },
    credentials: true,
  })
);

// Razorpay webhook requires raw body BEFORE express.json() parses the stream.
app.post(
  "/api/payment/webhook",
  express.raw({ type: "application/json" }),
  razorpayWebhook
);

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

app.get("/health", (_req, res) => {
  const dbConnected = isDbConnected();
  res.status(dbConnected ? 200 : 503).json({
    status: dbConnected ? "ok" : "degraded",
    dbConnected,
    uptimeSeconds: Math.round(process.uptime()),
  });
});

app.use("/api/user", userRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/payment", paymentRoutes);
app.use("/api/history", historyRoutes);
app.use("/api/applications", applicationRoutes);
app.use("/api/share", shareRoutes);

const port = process.env.PORT || 5000;

const dbReadyPromise = connectDB()
  .then(() => {
    console.log("DB connected");
  })
  .catch((error) => {
    console.error("Failed to connect to MongoDB:", error.message);
    process.exit(1);
  });

app.use("/api", async (_req, res, next) => {
  if (!isDbConnected()) {
    try {
      await dbReadyPromise;
    } catch {
      return res.status(503).json({ message: "Database connecting, please retry" });
    }
  }
  next();
});

app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
  prewarmGoogleCerts();
});
