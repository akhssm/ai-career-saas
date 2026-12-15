import express from "express";
import dotenv from "dotenv";
import connectDB from "./config/db.js";
import userRoutes from "./routes/user.js";
import aiRoutes from "./routes/ai.js";
import paymentRoutes from "./routes/payment.js";
import cors from "cors";
import Razorpay from "razorpay";
import axios from "axios";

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

connectDB().then(() => console.log("DB connected"));

export const instance =
  process.env.Razorpay_Key && process.env.Razorpay_Secret
    ? new Razorpay({
        key_id: process.env.Razorpay_Key,
        key_secret: process.env.Razorpay_Secret,
      })
    : null;

const app = express();

app.use(cors());

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

app.use("/api/user", userRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/payment", paymentRoutes);

const port = process.env.PORT || 5000;

app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
