import Razorpay from "razorpay";
import dotenv from "dotenv";

dotenv.config();

export const razorpayInstance =
  process.env.Razorpay_Key && process.env.Razorpay_Secret
    ? new Razorpay({
        key_id: process.env.Razorpay_Key,
        key_secret: process.env.Razorpay_Secret,
      })
    : null;
