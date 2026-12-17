import assert from "node:assert/strict";
import crypto from "node:crypto";
import { describe, it } from "node:test";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Application from "../models/Application.js";
import PreferencePair from "../models/PreferencePair.js";
import {
  offerNegotiationPrompt,
  ResumeAnalyserPrompt,
  xyzBulletPrompt,
} from "../config/prompt.js";
import { isAuth } from "../middlewares/isAuth.js";
import { createRateLimiter } from "../middlewares/rateLimit.js";
import {
  computeExpiryDate,
  verifyRazorpaySignature,
  verifyWebhookSignature,
} from "../utils/paymentHelpers.js";
import {
  createResetToken,
  hashPassword,
  hashResetToken,
  validateCredentials,
  verifyPassword,
} from "../utils/password.js";

function createMockRes() {
  const headers = new Map<string, string>();
  const state: { statusCode: number; body: any } = {
    statusCode: 200,
    body: null,
  };
  const res: any = {
    setHeader: (k: string, v: string) => headers.set(k, v),
    getHeader: (k: string) => headers.get(k),
    status: (code: number) => {
      state.statusCode = code;
      return res;
    },
    json: (payload: any) => {
      state.body = payload;
      return res;
    },
  };
  return { res, state, headers };
}

describe("Payment & signature helpers", () => {
  it("verifies valid Razorpay checkout signature and rejects tampered input", () => {
    const secret = "test_secret_123";
    const orderId = "order_ABC123";
    const paymentId = "pay_XYZ789";
    const sig = crypto
      .createHmac("sha256", secret)
      .update(`${orderId}|${paymentId}`)
      .digest("hex");

    assert.equal(verifyRazorpaySignature(orderId, paymentId, sig, secret), true);
    assert.equal(
      verifyRazorpaySignature("order_TAMPERED", paymentId, sig, secret),
      false
    );
    assert.equal(verifyRazorpaySignature("", paymentId, sig, secret), false);
  });

  it("verifies Razorpay webhook signature on raw Buffer payload", () => {
    const secret = "whsec_test";
    const raw = Buffer.from(JSON.stringify({ event: "payment.captured" }));
    const sig = crypto.createHmac("sha256", secret).update(raw).digest("hex");

    assert.equal(verifyWebhookSignature(raw, sig, secret), true);
    assert.equal(verifyWebhookSignature(raw, "bad_sig", secret), false);
  });

  it("computes 30-day and 180-day expiry dates", () => {
    const base = new Date("2026-01-01T00:00:00Z");
    const oneMonth = computeExpiryDate(1, base);
    const sixMonth = computeExpiryDate(6, base);
    assert.equal(
      Math.round((oneMonth.getTime() - base.getTime()) / (24 * 3600 * 1000)),
      30
    );
    assert.equal(
      Math.round((sixMonth.getTime() - base.getTime()) / (24 * 3600 * 1000)),
      180
    );
  });
});

describe("Rate limiter middleware", () => {
  it("allows up to max requests and returns 429 afterwards", () => {
    const limiter = createRateLimiter({
      windowMs: 60_000,
      max: 2,
      message: "Limit reached",
    });

    let nextCalls = 0;
    const req: any = { ip: "127.0.0.1", socket: {} };

    const r1 = createMockRes();
    limiter(req, r1.res, () => {
      nextCalls += 1;
    });
    const r2 = createMockRes();
    limiter(req, r2.res, () => {
      nextCalls += 1;
    });
    const r3 = createMockRes();
    limiter(req, r3.res, () => {
      nextCalls += 1;
    });

    assert.equal(nextCalls, 2);
    assert.equal(r3.state.statusCode, 429);
    assert.equal(r3.state.body.message, "Limit reached");
    assert.ok(r3.headers.get("Retry-After"));
  });
});

describe("isAuth middleware", () => {
  it("returns 401 when Authorization header is missing", async () => {
    const req: any = { headers: {} };
    const { res, state } = createMockRes();
    let nextCalled = false;

    await isAuth(req, res, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, false);
    assert.equal(state.statusCode, 401);
  });

  it("returns 401 for an invalid or expired JWT", async () => {
    process.env.JWT_SEC = "unit_test_jwt_secret";
    const badToken = jwt.sign({ _id: "123" }, "wrong_secret");
    const req: any = { headers: { authorization: `Bearer ${badToken}` } };
    const { res, state } = createMockRes();

    await isAuth(req, res, () => {});

    assert.equal(state.statusCode, 401);
    assert.match(state.body.message, /Session expired/i);
  });
});

describe("User quota methods", () => {
  it("enforces free-tier limit of 3 and allows unlimited when Pro is active", () => {
    const freeUser = new User({
      name: "Test",
      email: "test@example.com",
      image: "https://example.com/a.png",
      freeRequestsUsed: 2,
      subscription: null,
    });
    assert.equal(freeUser.hasProAcess(), false);
    assert.equal(freeUser.canMakeRequest(), true);

    freeUser.freeRequestsUsed = 3;
    assert.equal(freeUser.canMakeRequest(), false);

    freeUser.subscription = new Date(Date.now() + 86_400_000);
    assert.equal(freeUser.hasProAcess(), true);
    assert.equal(freeUser.canMakeRequest(), true);
  });

  it("hides password and defaultResumeBase64 from default schema selection", () => {
    assert.equal(User.schema.path("password").options.select, false);
    assert.equal(User.schema.path("defaultResumeBase64").options.select, false);
  });
});

describe("Password auth helpers", () => {
  it("hashes and verifies passwords with unique salts", () => {
    const h1 = hashPassword("supersecret1");
    const h2 = hashPassword("supersecret1");
    assert.notEqual(h1, h2);
    assert.equal(verifyPassword("supersecret1", h1), true);
    assert.equal(verifyPassword("wrongpassword", h1), false);
    assert.equal(verifyPassword("supersecret1", "malformed"), false);
  });

  it("validates email, name, and minimum password length", () => {
    assert.equal(
      validateCredentials({
        name: "",
        email: "user@example.com",
        password: "password123",
        requireName: true,
      }),
      "Name is required"
    );
    assert.equal(
      validateCredentials({
        email: "bad-email",
        password: "password123",
      }),
      "Please enter a valid email address"
    );
    assert.equal(
      validateCredentials({
        email: "user@example.com",
        password: "123",
      }),
      "Password must be at least 6 characters"
    );
    assert.equal(
      validateCredentials({
        name: "Alex",
        email: "user@example.com",
        password: "password123",
        requireName: true,
      }),
      null
    );
  });

  it("creates unique reset tokens whose SHA-256 hash matches deterministically", () => {
    const t1 = createResetToken();
    const t2 = createResetToken();
    assert.notEqual(t1.rawToken, t2.rawToken);
    assert.equal(t1.rawToken.length, 64);
    assert.equal(hashResetToken(t1.rawToken), t1.tokenHash);
    assert.notEqual(hashResetToken(t2.rawToken), t1.tokenHash);
  });
});

describe("Next-gen prompts and Application schema", () => {
  it("stores optional resumeVariant on Application documents", () => {
    const app = new Application({
      userId: "507f1f77bcf86cd799439011",
      role: "Backend Engineer",
      company: "Acme",
      resumeVariant: "V3 FinTech Tailored",
    });
    assert.equal(app.resumeVariant, "V3 FinTech Tailored");
  });

  it("validates PreferencePair DPO feedback model fields", () => {
    const pair = new PreferencePair({
      userId: "507f1f77bcf86cd799439011",
      sectionLabel: "Experience Bullet",
      beforeText: "Worked on APIs",
      afterText: "Reduced p95 latency 40% via Redis",
      accepted: true,
    });
    assert.equal(pair.accepted, true);
    assert.equal(pair.sectionLabel, "Experience Bullet");
  });

  it("includes atsParserXray in ResumeAnalyserPrompt and enforces non-fabrication in XYZ prompt", () => {
    const analyser = ResumeAnalyserPrompt("Seeking Node.js & Kafka");
    assert.match(analyser, /atsParserXray/);
    assert.match(analyser, /jdMatch/);

    const xyz = xyzBulletPrompt({
      originalBullet: "Improved queries",
      metricOutcome: "1.8s down to 220ms",
      engineeringAction: "PostgreSQL composite indexing",
    });
    assert.match(xyz, /NEVER invent percentages/);
    assert.match(xyz, /1\.8s down to 220ms/);

    const offer = offerNegotiationPrompt({
      role: "SDE-2",
      company: "Razorpay",
      market: "india",
    });
    assert.match(offer, /India CTC/);
  });
});
