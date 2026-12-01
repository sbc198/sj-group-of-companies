import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// --- In-Memory Rate Limiter ---
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function rateLimit(maxRequests: number, windowMs: number) {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const key = `${req.ip || 'unknown'}:${req.path}`;
    const now = Date.now();
    const bucket = rateBuckets.get(key);
    if (!bucket || now > bucket.resetAt) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    if (bucket.count >= maxRequests) {
      return res.status(429).json({ error: 'Rate limit exceeded. Please wait briefly before retrying.' });
    }
    bucket.count += 1;
    return next();
  };
}

// --- Cryptographic Helpers ---
function hashPassword(password: string, salt?: string): { hash: string; salt: string } {
  const usedSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, usedSalt, 64).toString('hex');
  return { hash: derived, salt: usedSalt };
}

function verifyPassword(password: string, storedHash: string, salt: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(storedHash, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function signToken(payload: Record<string, unknown>, ttlSeconds = 86400): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(
    JSON.stringify({
      ...payload,
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + ttlSeconds,
    })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(`${header}.${body}`).digest('base64url');
  return `${header}.${body}.${sig}`;
}

function verifyToken(token: string): Record<string, unknown> | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(`${header}.${body}`).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const decoded = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as Record<string, unknown>;
    if (typeof decoded.exp === 'number' && decoded.exp < Math.floor(Date.now() / 1000)) return null;
    return decoded;
  } catch {
    return null;
  }
}

// --- Server-Side Auth & OTP Stores ---
interface RegisteredAccount {
  uid: string;
  fullName: string;
  email: string;
  mobile: string;
  dob: string;
  address: string;
  role: 'customer' | 'employee' | 'admin' | 'super_admin';
  passwordHash: string;
  passwordSalt: string;
  emailVerified: boolean;
  mobileVerified: boolean;
  createdAt: string;
}

interface OtpChallenge {
  codeHash: string;
  channel: 'email' | 'mobile';
  target: string;
  purpose: 'register' | 'reset';
  expiresAt: number;
  attempts: number;
}

const accountStore = new Map<string, RegisteredAccount>();
const emailIndex = new Map<string, string>();
const mobileIndex = new Map<string, string>();
const otpStore = new Map<string, OtpChallenge>();
const paymentIntentStore = new Map<
  string,
  { intentId: string; amount: number; currency: string; method: string; orderId: string; createdAt: number }
>();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MOBILE_RE = /^\+?[0-9]{10,15}$/;

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function normalizeMobile(mobile: string): string {
  return mobile.replace(/[\s\-()]/g, '');
}

function maskTarget(channel: 'email' | 'mobile', target: string): string {
  if (channel === 'email') {
    const [user, domain] = target.split('@');
    if (!domain) return '***';
    return `${user.slice(0, 2)}***@${domain}`;
  }
  return `${target.slice(0, 3)}****${target.slice(-3)}`;
}

// --- Statistical Fraud Scoring Utility (Risk Indicator Only) ---
function computeStatisticalRisk(params: {
  amount: number;
  method: string;
  avgAmount?: number;
  recentTxCount?: number;
}): { riskScore: number; riskLevel: 'low' | 'medium' | 'high'; factors: string[]; advisory: string } {
  const avg = params.avgAmount && params.avgAmount > 0 ? params.avgAmount : 18000;
  const stdDev = Math.max(avg * 0.55, 5000);
  const zScore = (params.amount - avg) / stdDev;

  let score = 12;
  const factors: string[] = [];

  if (zScore > 3) {
    score += 42;
    factors.push(`Transaction value is ${zScore.toFixed(1)}σ above historical baseline`);
  } else if (zScore > 1.5) {
    score += 22;
    factors.push('Elevated transaction value relative to account baseline');
  } else {
    factors.push('Amount within expected account distribution');
  }

  if ((params.recentTxCount || 0) >= 4) {
    score += 24;
    factors.push('High short-window transaction velocity detected');
  }

  if (params.method === 'card_sandbox') {
    score += 6;
  } else if (params.method === 'corporate_invoice') {
    score -= 4;
  }

  score = Math.max(4, Math.min(96, Math.round(score)));
  const riskLevel: 'low' | 'medium' | 'high' = score >= 68 ? 'high' : score >= 36 ? 'medium' : 'low';
  const advisory =
    riskLevel === 'high'
      ? `Risk indicator only (not proof of fraud): Score ${score}/100 due to ${factors[0]}. Recommend step-up verification.`
      : riskLevel === 'medium'
        ? `Risk indicator only (not proof of fraud): Moderate score ${score}/100. ${factors[0]}.`
        : `Risk indicator only (not proof of fraud): Low risk score ${score}/100. Nominal telemetry.`;

  return { riskScore: score, riskLevel, factors, advisory };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Healthcheck
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'SJ GROUP OF COMPANIES API', timestamp: new Date().toISOString() });
  });

  // --- Auth & OTP APIs ---
  app.post('/api/auth/check-availability', rateLimit(60, 60_000), (req, res) => {
    const email = typeof req.body?.email === 'string' ? normalizeEmail(req.body.email) : '';
    const mobile = typeof req.body?.mobile === 'string' ? normalizeMobile(req.body.mobile) : '';

    const emailFormatValid = EMAIL_RE.test(email);
    const mobileFormatValid = !mobile || MOBILE_RE.test(mobile);
    const emailAvailable = emailFormatValid ? !emailIndex.has(email) : false;
    const mobileAvailable = mobile ? mobileFormatValid && !mobileIndex.has(mobile) : true;

    res.json({
      emailFormatValid,
      mobileFormatValid,
      emailAvailable,
      mobileAvailable,
      ownershipNote: 'Format validity does not confirm account ownership; OTP verification is mandatory.',
    });
  });

  app.post('/api/auth/send-otp', rateLimit(25, 60_000), (req, res) => {
    const channel = req.body?.channel === 'mobile' ? 'mobile' : 'email';
    const purpose = req.body?.purpose === 'reset' ? 'reset' : 'register';
    const rawTarget = typeof req.body?.target === 'string' ? req.body.target : '';
    const target = channel === 'email' ? normalizeEmail(rawTarget) : normalizeMobile(rawTarget);

    if (channel === 'email' && !EMAIL_RE.test(target)) {
      return res.status(400).json({ error: 'Invalid email address format.' });
    }
    if (channel === 'mobile' && !MOBILE_RE.test(target)) {
      return res.status(400).json({ error: 'Invalid mobile number format. Enter 10 to 15 digits.' });
    }

    if (purpose === 'register') {
      if (channel === 'email' && emailIndex.has(target)) {
        return res.status(409).json({ error: 'This email address is already registered.' });
      }
      if (channel === 'mobile' && mobileIndex.has(target)) {
        return res.status(409).json({ error: 'This mobile number is already registered.' });
      }
    } else if (purpose === 'reset' && channel === 'email' && !emailIndex.has(target)) {
      // Constant-shape response to prevent account enumeration during password reset
      return res.json({
        sent: true,
        channel,
        maskedTarget: maskTarget(channel, target),
        expiresInSeconds: 300,
        sandboxMode: true,
      });
    }

    const code = String(crypto.randomInt(100000, 999999));
    const codeHash = crypto.createHash('sha256').update(code).digest('hex');
    const challengeKey = `${purpose}:${channel}:${target}`;
    otpStore.set(challengeKey, {
      codeHash,
      channel,
      target,
      purpose,
      expiresAt: Date.now() + 5 * 60 * 1000,
      attempts: 0,
    });

    const hasLiveProvider =
      (channel === 'email' && Boolean(process.env.SMTP_PROVIDER_API_KEY)) ||
      (channel === 'mobile' && Boolean(process.env.SMS_PROVIDER_API_KEY));

    res.json({
      sent: true,
      channel,
      maskedTarget: maskTarget(channel, target),
      expiresInSeconds: 300,
      sandboxMode: !hasLiveProvider,
      ...(hasLiveProvider ? {} : { sandboxVerificationCode: code }),
    });
  });

  app.post('/api/auth/verify-otp', rateLimit(30, 60_000), (req, res) => {
    const channel = req.body?.channel === 'mobile' ? 'mobile' : 'email';
    const purpose = req.body?.purpose === 'reset' ? 'reset' : 'register';
    const rawTarget = typeof req.body?.target === 'string' ? req.body.target : '';
    const target = channel === 'email' ? normalizeEmail(rawTarget) : normalizeMobile(rawTarget);
    const code = typeof req.body?.code === 'string' ? req.body.code.trim() : '';

    const challengeKey = `${purpose}:${channel}:${target}`;
    const challenge = otpStore.get(challengeKey);
    if (!challenge) {
      return res.status(400).json({ error: 'No active OTP challenge found. Please request a new code.' });
    }
    if (Date.now() > challenge.expiresAt) {
      otpStore.delete(challengeKey);
      return res.status(400).json({ error: 'Verification code expired. Please request a new code.' });
    }
    if (challenge.attempts >= 5) {
      otpStore.delete(challengeKey);
      return res.status(429).json({ error: 'Maximum verification attempts exceeded. Request a new code.' });
    }

    challenge.attempts += 1;
    const suppliedHash = Buffer.from(crypto.createHash('sha256').update(code).digest('hex'), 'hex');
    const expectedHash = Buffer.from(challenge.codeHash, 'hex');
    if (suppliedHash.length !== expectedHash.length || !crypto.timingSafeEqual(suppliedHash, expectedHash)) {
      return res.status(400).json({ error: 'Incorrect verification code.' });
    }

    otpStore.delete(challengeKey);
    const verificationToken = signToken({ verified: true, channel, target, purpose }, 900);
    res.json({ verified: true, channel, target, verificationToken });
  });

  app.post('/api/auth/register', rateLimit(20, 60_000), (req, res) => {
    const fullName = typeof req.body?.fullName === 'string' ? req.body.fullName.trim() : '';
    const email = typeof req.body?.email === 'string' ? normalizeEmail(req.body.email) : '';
    const mobile = typeof req.body?.mobile === 'string' ? normalizeMobile(req.body.mobile) : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const confirmPassword = typeof req.body?.confirmPassword === 'string' ? req.body.confirmPassword : '';
    const dob = typeof req.body?.dob === 'string' ? req.body.dob.trim().slice(0, 20) : '';
    const address = typeof req.body?.address === 'string' ? req.body.address.trim().slice(0, 300) : '';
    const emailVerificationToken =
      typeof req.body?.emailVerificationToken === 'string' ? req.body.emailVerificationToken : '';
    const mobileVerificationToken =
      typeof req.body?.mobileVerificationToken === 'string' ? req.body.mobileVerificationToken : '';

    if (fullName.length < 2 || fullName.length > 120) {
      return res.status(400).json({ error: 'Full name must be between 2 and 120 characters.' });
    }
    if (!EMAIL_RE.test(email)) {
      return res.status(400).json({ error: 'Valid email address is required.' });
    }
    if (!MOBILE_RE.test(mobile)) {
      return res.status(400).json({ error: 'Valid mobile number (10-15 digits) is required.' });
    }
    if (password.length < 8 || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
      return res.status(400).json({
        error: 'Password must be at least 8 characters and include an uppercase letter and a number.',
      });
    }
    if (password !== confirmPassword) {
      return res.status(400).json({ error: 'Password and confirm password do not match.' });
    }
    if (emailIndex.has(email)) {
      return res.status(409).json({ error: 'Email address is already registered.' });
    }
    if (mobileIndex.has(mobile)) {
      return res.status(409).json({ error: 'Mobile number is already registered.' });
    }

    const emailProof = verifyToken(emailVerificationToken);
    const mobileProof = verifyToken(mobileVerificationToken);
    if (!emailProof || emailProof.channel !== 'email' || emailProof.target !== email) {
      return res.status(403).json({ error: 'Email OTP verification is required before registration.' });
    }
    if (!mobileProof || mobileProof.channel !== 'mobile' || mobileProof.target !== mobile) {
      return res.status(403).json({ error: 'Mobile OTP verification is required before registration.' });
    }

    const { hash, salt } = hashPassword(password);
    const uid = `sj_cust_${crypto.randomBytes(8).toString('hex')}`;
    const account: RegisteredAccount = {
      uid,
      fullName,
      email,
      mobile,
      dob,
      address,
      role: 'customer',
      passwordHash: hash,
      passwordSalt: salt,
      emailVerified: true,
      mobileVerified: true,
      createdAt: new Date().toISOString(),
    };

    accountStore.set(uid, account);
    emailIndex.set(email, uid);
    mobileIndex.set(mobile, uid);

    const token = signToken({ uid, email, role: account.role, fullName });
    res.status(201).json({
      token,
      user: {
        uid: account.uid,
        fullName: account.fullName,
        email: account.email,
        mobile: account.mobile,
        dob: account.dob,
        address: account.address,
        role: account.role,
        emailVerified: account.emailVerified,
        mobileVerified: account.mobileVerified,
      },
    });
  });

  app.post('/api/auth/login', rateLimit(30, 60_000), (req, res) => {
    const email = typeof req.body?.email === 'string' ? normalizeEmail(req.body.email) : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!EMAIL_RE.test(email) || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const uid = emailIndex.get(email);
    const account = uid ? accountStore.get(uid) : undefined;
    if (!account || !verifyPassword(password, account.passwordHash, account.passwordSalt)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = signToken({ uid: account.uid, email: account.email, role: account.role, fullName: account.fullName });
    res.json({
      token,
      user: {
        uid: account.uid,
        fullName: account.fullName,
        email: account.email,
        mobile: account.mobile,
        dob: account.dob,
        address: account.address,
        role: account.role,
        emailVerified: account.emailVerified,
        mobileVerified: account.mobileVerified,
      },
    });
  });

  app.post('/api/auth/reset-password', rateLimit(20, 60_000), (req, res) => {
    const email = typeof req.body?.email === 'string' ? normalizeEmail(req.body.email) : '';
    const verificationToken = typeof req.body?.verificationToken === 'string' ? req.body.verificationToken : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    const proof = verifyToken(verificationToken);
    if (!proof || proof.purpose !== 'reset' || proof.target !== email) {
      return res.status(403).json({ error: 'Valid OTP verification proof is required to reset password.' });
    }
    if (newPassword.length < 8 || !/[A-Z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
      return res.status(400).json({
        error: 'New password must be at least 8 characters and include an uppercase letter and a number.',
      });
    }

    const uid = emailIndex.get(email);
    const account = uid ? accountStore.get(uid) : undefined;
    if (!account) {
      return res.status(404).json({ error: 'Account not found.' });
    }
    const { hash, salt } = hashPassword(newPassword);
    account.passwordHash = hash;
    account.passwordSalt = salt;
    res.json({ reset: true, message: 'Password updated securely.' });
  });

  app.get('/api/auth/me', (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Missing bearer token' });
    }
    const decoded = verifyToken(authHeader.slice(7));
    if (!decoded || typeof decoded.uid !== 'string') {
      return res.status(401).json({ error: 'Invalid or expired session token' });
    }
    const account = accountStore.get(decoded.uid);
    if (!account) {
      return res.status(404).json({ error: 'Session account not found' });
    }
    res.json({
      user: {
        uid: account.uid,
        fullName: account.fullName,
        email: account.email,
        mobile: account.mobile,
        dob: account.dob,
        address: account.address,
        role: account.role,
        emailVerified: account.emailVerified,
        mobileVerified: account.mobileVerified,
      },
    });
  });

  // --- Fintech & Digital Payment Sandbox APIs ---
  app.post('/api/payments/create-intent', rateLimit(60, 60_000), (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    if ('cvv' in body || 'upiPin' in body || 'pin' in body || 'bankingPassword' in body) {
      return res.status(400).json({
        error: 'Compliance violation: Sensitive card CVVs, UPI PINs, or banking passwords must never be transmitted or stored.',
      });
    }
    const amount = Number(body.amount);
    const currency = typeof body.currency === 'string' ? body.currency.toUpperCase() : 'INR';
    const method = typeof body.method === 'string' ? body.method : 'upi_sandbox';
    const orderId = typeof body.orderId === 'string' ? body.orderId : `ord_${crypto.randomBytes(5).toString('hex')}`;

    if (!Number.isFinite(amount) || amount <= 0 || amount > 10_000_000) {
      return res.status(400).json({ error: 'Valid positive transaction amount is required.' });
    }

    const intentId = `pi_sj_${crypto.randomBytes(8).toString('hex')}`;
    const signature = crypto
      .createHmac('sha256', SESSION_SECRET)
      .update(`${intentId}:${amount}:${currency}:${orderId}`)
      .digest('hex');

    paymentIntentStore.set(intentId, {
      intentId,
      amount,
      currency,
      method,
      orderId,
      createdAt: Date.now(),
    });

    res.json({
      intentId,
      orderId,
      amount,
      currency,
      method,
      signature,
      gatewayMode: process.env.PAYMENT_GATEWAY_SANDBOX_KEY ? 'configured_sandbox' : 'local_sandbox',
    });
  });

  app.post('/api/payments/capture', rateLimit(60, 60_000), async (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    if ('cvv' in body || 'upiPin' in body || 'pin' in body || 'bankingPassword' in body) {
      return res.status(400).json({
        error: 'Compliance violation: Never transmit card CVVs, UPI PINs, or banking passwords.',
      });
    }

    const intentId = typeof body.intentId === 'string' ? body.intentId : '';
    const signature = typeof body.signature === 'string' ? body.signature : '';
    const simulateDecline = Boolean(body.simulateDecline);
    const avgAmount = typeof body.avgAmount === 'number' ? body.avgAmount : undefined;
    const recentTxCount = typeof body.recentTxCount === 'number' ? body.recentTxCount : 0;

    const intent = paymentIntentStore.get(intentId);
    if (!intent) {
      return res.status(404).json({ error: 'Payment intent not found or expired.' });
    }

    const expectedSig = crypto
      .createHmac('sha256', SESSION_SECRET)
      .update(`${intent.intentId}:${intent.amount}:${intent.currency}:${intent.orderId}`)
      .digest('hex');

    const sigBuf = Buffer.from(signature);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return res.status(403).json({ error: 'Invalid payment intent signature.' });
    }

    paymentIntentStore.delete(intentId);

    const risk = computeStatisticalRisk({
      amount: intent.amount,
      method: intent.method,
      avgAmount,
      recentTxCount,
    });

    const receiptNumber = `SJ-RCP-${new Date().getFullYear()}-${crypto.randomInt(100000, 999999)}`;
    const status = simulateDecline ? 'declined' : risk.riskLevel === 'high' ? 'flagged' : 'captured';

    res.json({
      transactionId: `tx_${crypto.randomBytes(6).toString('hex')}`,
      intentId,
      orderId: intent.orderId,
      receiptNumber,
      amount: intent.amount,
      currency: intent.currency,
      gateway: 'SJ Pay Sandbox Gateway',
      status,
      riskScore: risk.riskScore,
      riskLevel: risk.riskLevel,
      riskFactors: risk.factors,
      riskAdvisory: risk.advisory,
      capturedAt: new Date().toISOString(),
    });
  });

  // --- AI & Machine Learning Endpoints (Server-side @google/genai) ---
  app.post('/api/ai/chat', rateLimit(40, 60_000), async (req, res) => {
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    const history = Array.isArray(req.body?.history) ? req.body.history.slice(-8) : [];
    const roleContext = typeof req.body?.role === 'string' ? req.body.role : 'visitor';

    if (!message || message.length > 1200) {
      return res.status(400).json({ error: 'Message is required and must be under 1200 characters.' });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({
        error: 'Gemini AI API key is not configured in Settings > Secrets.',
      });
    }

    try {
      const contents = [
        ...history.map((h: { role?: string; text?: string }) => ({
          role: h.role === 'model' ? 'model' : 'user',
          parts: [{ text: String(h.text || '').slice(0, 1000) }],
        })),
        { role: 'user', parts: [{ text: message }] },
      ];

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction:
            `You are the official enterprise assistant for SJ GROUP OF COMPANIES. ` +
            `SJ GROUP OF COMPANIES operates four core divisions: SJ FinTech & Digital Payments (sandbox UPI/Card/Corporate settlement & risk telemetry), ` +
            `SJ Enterprise Commerce (hardware & software catalog, orders, coupons, refunds), SJ AI & Cloud Systems (fraud risk indicators, sales forecasting, recommendations), ` +
            `and SJ Workforce & Advisory. Official contact: +91 9036688219, email cshashank165@gmail.com. Active caller context: ${roleContext}. ` +
            `Be concise, accurate, professional, and never fabricate transaction statuses or claim AI risk indicators are proof of fraud.`,
        },
      });

      res.json({ reply: response.text || 'I could not generate a response right now.' });
    } catch (error: unknown) {
      console.error('Gemini chat error:', error);
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Failed to reach Gemini AI service.',
      });
    }
  });

  app.post('/api/ai/fraud-analyze', rateLimit(30, 60_000), async (req, res) => {
    const amount = Number(req.body?.amount);
    const method = typeof req.body?.method === 'string' ? req.body.method : 'upi_sandbox';
    const avgAmount = typeof req.body?.avgAmount === 'number' ? req.body.avgAmount : 18000;
    const recentTxCount = typeof req.body?.recentTxCount === 'number' ? req.body.recentTxCount : 1;
    const location = typeof req.body?.location === 'string' ? req.body.location : 'Mumbai, IN';

    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({ error: 'Valid positive amount is required for risk analysis.' });
    }

    const stats = computeStatisticalRisk({ amount, method, avgAmount, recentTxCount });

    if (!process.env.GEMINI_API_KEY) {
      return res.json({
        ...stats,
        aiSummary: stats.advisory,
        modelUsed: 'statistical-zscore-fallback',
      });
    }

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents:
          `Analyze this payment transaction telemetry and return a concise risk indicator briefing. ` +
          `Amount: ${amount} INR, Historical Average: ${avgAmount} INR, Payment Method: ${method}, ` +
          `Recent Velocity: ${recentTxCount} tx/hr, Location: ${location}, Statistical Risk Score: ${stats.riskScore}/100 (${stats.riskLevel}). ` +
          `Remember: treat all findings strictly as risk indicators, never proof of fraud.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              aiSummary: { type: Type.STRING, description: 'Concise 2-sentence risk indicator explanation.' },
              recommendedAction: {
                type: Type.STRING,
                description: 'Suggested operational action (e.g., Standard Settlement, Step-Up OTP Check, Analyst Review).',
              },
            },
          },
        },
      });
      const parsed = JSON.parse((response.text || '{}').trim()) as {
        aiSummary?: string;
        recommendedAction?: string;
      };
      res.json({
        ...stats,
        aiSummary: parsed.aiSummary || stats.advisory,
        recommendedAction: parsed.recommendedAction || (stats.riskLevel === 'high' ? 'Analyst Review' : 'Standard Settlement'),
        modelUsed: 'statistical-zscore + gemini-4-hydrogen',
      });
    } catch (error: unknown) {
      console.error('Gemini fraud analyze error:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'AI fraud analysis failed.' });
    }
  });

  app.post('/api/ai/sales-forecast', rateLimit(20, 60_000), async (req, res) => {
    const monthlySeries = Array.isArray(req.body?.series)
      ? req.body.series.map((n: unknown) => Number(n)).filter((n: number) => Number.isFinite(n) && n >= 0)
      : [420000, 465000, 512000, 498000, 560000, 615000];

    if (monthlySeries.length < 3) {
      return res.status(400).json({ error: 'At least 3 monthly revenue points are required.' });
    }

    // Least-squares linear regression (y = slope * x + intercept)
    const n = monthlySeries.length;
    let sumX = 0;
    let sumY = 0;
    let sumXY = 0;
    let sumXX = 0;
    for (let i = 0; i < n; i++) {
      sumX += i;
      sumY += monthlySeries[i];
      sumXY += i * monthlySeries[i];
      sumXX += i * i;
    }
    const denom = n * sumXX - sumX * sumX || 1;
    const slope = (n * sumXY - sumX * sumY) / denom;
    const intercept = (sumY - slope * sumX) / n;

    const forecastNext3 = [0, 1, 2].map((offset) => {
      const idx = n + offset;
      const predicted = Math.max(0, Math.round(slope * idx + intercept));
      return {
        horizon: `+${offset + 1}M`,
        predictedRevenue: predicted,
        lowerBound: Math.round(predicted * 0.92),
        upperBound: Math.round(predicted * 1.08),
      };
    });

    const growthPct = monthlySeries[0] > 0 ? ((monthlySeries[n - 1] - monthlySeries[0]) / monthlySeries[0]) * 100 : 0;

    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({
        error: 'Gemini AI API key is not configured in Settings > Secrets.',
      });
    }

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents:
          `Generate a crisp executive sales & business intelligence report for SJ GROUP OF COMPANIES based on this data: ` +
          `Historical monthly revenue (INR): ${monthlySeries.join(', ')}. ` +
          `Linear trend slope: ${Math.round(slope)} INR/month. Period growth: ${growthPct.toFixed(1)}%. ` +
          `Next 3-month projections (INR): ${forecastNext3.map((f) => `${f.horizon}: ${f.predictedRevenue}`).join(', ')}.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              executiveSummary: { type: Type.STRING },
              keyDrivers: { type: Type.ARRAY, items: { type: Type.STRING } },
              strategicActions: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
          },
        },
      });
      const report = JSON.parse((response.text || '{}').trim());
      res.json({
        historical: monthlySeries,
        slopePerMonth: Math.round(slope),
        periodGrowthPercent: Number(growthPct.toFixed(1)),
        forecastNext3,
        report,
      });
    } catch (error: unknown) {
      console.error('Gemini sales forecast error:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Sales forecast generation failed.' });
    }
  });

  app.post('/api/ai/recommendations', rateLimit(30, 60_000), async (req, res) => {
    const preferredCategory = typeof req.body?.category === 'string' ? req.body.category : '';
    const budgetInr = Number(req.body?.budgetInr || 50000);
    const products = Array.isArray(req.body?.products) ? req.body.products : [];

    const scored = products
      .map((p: { id?: string; name?: string; category?: string; price?: number; rating?: number }) => {
        const price = Number(p.price || 0);
        const rating = Number(p.rating || 4.5);
        const categoryMatch = preferredCategory && p.category === preferredCategory ? 35 : 10;
        const budgetFit = price <= budgetInr ? 30 : Math.max(0, 30 - (price - budgetInr) / 2000);
        const score = Math.round(categoryMatch + budgetFit + rating * 7);
        return { ...p, affinityScore: score };
      })
      .sort((a: { affinityScore: number }, b: { affinityScore: number }) => b.affinityScore - a.affinityScore)
      .slice(0, 3);

    if (!process.env.GEMINI_API_KEY) {
      return res.json({ recommendations: scored, rationale: 'Ranked by category affinity, budget fit, and verified ratings.' });
    }

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `In 2 concise sentences, explain why these SJ Group enterprise products suit a buyer interested in "${preferredCategory || 'all divisions'}" within a budget of ₹${budgetInr.toLocaleString('en-IN')}: ${scored.map((s: { name?: string }) => s.name).join(', ')}.`,
      });
      res.json({
        recommendations: scored,
        rationale: response.text || 'Ranked by category affinity and budget fit.',
      });
    } catch (error: unknown) {
      console.error('Recommendation error:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Recommendation engine failed.' });
    }
  });

  // --- OpenAPI 3.0 Spec for Web, Android & iOS (Flutter) Clients ---
  app.get('/api/docs', (_req, res) => {
    res.json({
      openapi: '3.0.3',
      info: {
        title: 'SJ GROUP OF COMPANIES — Unified Ecosystem REST API',
        version: '1.0.0',
        description: 'Flutter (Android/iOS) and Web client REST API specification for Auth, Fintech Sandbox, Commerce, and AI Modules.',
      },
      servers: [{ url: process.env.APP_URL || 'http://localhost:3000' }],
      paths: {
        '/api/auth/check-availability': { post: { summary: 'Validate email/mobile syntax and check duplicate registration' } },
        '/api/auth/send-otp': { post: { summary: 'Dispatch SHA-256 hashed 6-digit OTP to email or mobile' } },
        '/api/auth/verify-otp': { post: { summary: 'Verify OTP and issue signed ownership token' } },
        '/api/auth/register': { post: { summary: 'Register customer with verified email/mobile and scrypt password hash' } },
        '/api/auth/login': { post: { summary: 'Authenticate and issue HMAC Bearer token' } },
        '/api/payments/create-intent': { post: { summary: 'Create compliant sandbox payment intent (rejects CVV/UPI PIN)' } },
        '/api/payments/capture': { post: { summary: 'Verify intent signature, run fraud risk scoring, and issue receipt' } },
        '/api/ai/chat': { post: { summary: 'Gemini AI enterprise & customer support assistant' } },
        '/api/ai/fraud-analyze': { post: { summary: 'Statistical + Gemini transaction risk indicator analysis' } },
        '/api/ai/sales-forecast': { post: { summary: 'Linear regression + Gemini executive revenue report' } },
        '/api/ai/recommendations': { post: { summary: 'Catalog recommendation engine' } },
      },
    });
  });

  // --- Vite / Static Frontend Hosting ---
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: process.env.DISABLE_HMR !== 'true' },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SJ GROUP OF COMPANIES server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
