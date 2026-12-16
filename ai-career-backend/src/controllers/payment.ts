import { Request, Response } from "express";
import { razorpayInstance } from "../config/razorpay.js";
import { AuthenticatedRequest } from "../middlewares/isAuth.js";
import TryCatch from "../middlewares/trycatch.js";
import Payment from "../models/Payment.js";
import User from "../models/User.js";
import {
  computeExpiryDate,
  verifyRazorpaySignature,
  verifyWebhookSignature,
} from "../utils/paymentHelpers.js";

/** Idempotently mark payment paid and activate user subscription. */
async function activateSubscription(params: {
  userId: string;
  durationMonths: number;
  orderId: string;
  paymentId: string;
}) {
  const { userId, durationMonths, orderId, paymentId } = params;

  const existing = await Payment.findOne({ orderId });
  if (existing?.status === "paid") {
    const currentUser = await User.findById(userId);
    return currentUser;
  }

  const expiryDate = computeExpiryDate(durationMonths);

  await Payment.findOneAndUpdate(
    { orderId },
    {
      $set: {
        paymentId,
        status: "paid",
      },
    }
  );

  return User.findByIdAndUpdate(
    userId,
    { subscription: expiryDate },
    { new: true }
  );
}

export const checkOut = TryCatch(async (req: AuthenticatedRequest, res) => {
  const user_id = req.user?._id;
  if (!user_id) {
    return res.status(400).json({ message: "No User Id" });
  }

  const user = await User.findById(user_id);
  const subTime = user?.subscription
    ? new Date(user.subscription).getTime()
    : 0;

  if (subTime > Date.now()) {
    return res.status(400).json({ message: "User already subscribed" });
  }

  if (!razorpayInstance) {
    return res.status(503).json({ message: "Razorpay is not configured" });
  }

  const duration = Number(req.body.duration) === 1 ? 1 : 6;
  const amount = duration === 1 ? 299 * 100 : 1499 * 100;

  const order = await razorpayInstance.orders.create({
    amount,
    currency: "INR",
    notes: {
      user_id: user_id.toString(),
      duration: duration.toString(),
    },
  });

  await Payment.create({
    userId: user_id,
    orderId: order.id,
    amount,
    currency: "INR",
    durationMonths: duration,
    status: "created",
  });

  res.status(201).json({ order });
});

export const paymentVerification = TryCatch(
  async (req: AuthenticatedRequest, res) => {
    const user = req.user;
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } =
      req.body;

    const isAuthentic = verifyRazorpaySignature(
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      process.env.Razorpay_Secret || ""
    );

    if (!isAuthentic) {
      return res.status(400).json({ message: "Payment Failed" });
    }

    if (!razorpayInstance) {
      return res.status(503).json({ message: "Razorpay is not configured" });
    }

    const order = await razorpayInstance.orders.fetch(razorpay_order_id);
    if (order.status !== "paid") {
      return res.status(400).json({ message: "Order is not paid yet" });
    }

    const duration = Number(order.notes?.duration) === 1 ? 1 : 6;
    const updatedUser = await activateSubscription({
      userId: String(user?._id),
      durationMonths: duration,
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
    });

    res.json({
      message: "Subscription Purchased Successfully",
      updatedUser,
    });
  }
);

export const razorpayWebhook = async (req: Request, res: Response) => {
  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || "";
    const signature = String(req.headers["x-razorpay-signature"] || "");
    const rawBody = req.body as Buffer;

    if (!webhookSecret) {
      return res
        .status(503)
        .json({ message: "Razorpay webhook secret not configured" });
    }

    if (!verifyWebhookSignature(rawBody, signature, webhookSecret)) {
      return res.status(400).json({ message: "Invalid webhook signature" });
    }

    const event = JSON.parse(rawBody.toString("utf8"));
    const paymentEntity = event?.payload?.payment?.entity;

    if (event?.event === "payment.captured" && paymentEntity) {
      const orderId = paymentEntity.order_id as string;
      const paymentId = paymentEntity.id as string;
      const paymentRecord = await Payment.findOne({ orderId });

      if (paymentRecord) {
        await activateSubscription({
          userId: String(paymentRecord.userId),
          durationMonths: paymentRecord.durationMonths,
          orderId,
          paymentId,
        });
      }
    } else if (event?.event === "payment.failed" && paymentEntity) {
      await Payment.findOneAndUpdate(
        { orderId: paymentEntity.order_id, status: "created" },
        { $set: { status: "failed", paymentId: paymentEntity.id } }
      );
    }

    res.json({ status: "ok" });
  } catch (error: any) {
    console.error("Webhook error:", error.message);
    res.status(500).json({ message: "Webhook processing failed" });
  }
};

export const getPaymentHistory = TryCatch(
  async (req: AuthenticatedRequest, res) => {
    const userId = req.user?._id;
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const payments = await Payment.find({ userId })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    res.json({ payments });
  }
);
