import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { Request, Response, NextFunction } from 'express';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Load Firebase projectId safely for stateless ID token verification (requires no IAM)
let firebaseProjectId = '';
try {
  const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  if (fs.existsSync(configPath)) {
    const raw = JSON.parse(fs.readFileSync(configPath, 'utf-8')) as { projectId?: string };
    if (raw.projectId && raw.projectId !== 'remixed-project-id') {
      firebaseProjectId = raw.projectId;
    }
  }
} catch (err) {
  console.error('Failed to parse firebase-applet-config.json:', err);
}

const adminApp = firebaseProjectId
  ? getApps().length > 0
    ? getApp()
    : initializeApp({ projectId: firebaseProjectId })
  : null;

interface AuthedRequest extends Request {
  uid?: string;
  userEmail?: string;
  emailVerified?: boolean;
}

async function requireFirebaseAuth(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  if (!adminApp) {
    res.status(503).json({ error: 'Firebase authentication verification is not configured.' });
    return;
  }
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Missing Authorization Bearer token.' });
    return;
  }
  const idToken = authHeader.slice(7).trim();
  if (!idToken || idToken.length > 4096) {
    res.status(401).json({ error: 'Invalid authentication token.' });
    return;
  }
  try {
    const decoded = await getAuth(adminApp).verifyIdToken(idToken);
    req.uid = decoded.uid;
    req.userEmail = decoded.email || '';
    req.emailVerified = Boolean(decoded.email_verified);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired Firebase session token.' });
  }
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '256kb' }));

  // Capability check (exposes configuration availability only, never secrets)
  app.get('/api/capabilities', (_req: Request, res: Response) => {
    const razorpayConfigured = Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
    const emailConfigured = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
    res.json({
      razorpayConfigured,
      razorpayKeyId: razorpayConfigured ? process.env.RAZORPAY_KEY_ID : null,
      emailConfigured,
      whatsappNumber: '916388915193',
    });
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, brand: 'Ankush Bind Cafe' });
  });

  // Create Razorpay Order on server
  app.post('/api/payments/razorpay/order', requireFirebaseAuth, async (req: AuthedRequest, res: Response) => {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) {
      res.status(503).json({
        error: 'Online payment gateway credentials (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET) are not configured on the server.',
        code: 'GATEWAY_NOT_CONFIGURED',
      });
      return;
    }

    const body = req.body as { amountInr?: unknown; receipt?: unknown };
    const amountInr = Number(body.amountInr);
    const receipt = typeof body.receipt === 'string' ? body.receipt.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) : '';

    if (!Number.isFinite(amountInr) || amountInr < 1 || amountInr > 500000 || !receipt) {
      res.status(400).json({ error: 'Invalid payment amount or order receipt reference.' });
      return;
    }

    try {
      const authString = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
      const rzpResponse = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${authString}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: Math.round(amountInr * 100),
          currency: 'INR',
          receipt,
          notes: {
            uid: req.uid || '',
            cafe: 'Ankush Bind Cafe',
          },
        }),
      });

      const data = (await rzpResponse.json()) as { id?: string; amount?: number; currency?: string; error?: { description?: string } };
      if (!rzpResponse.ok || !data.id) {
        res.status(502).json({ error: data.error?.description || 'Failed to initiate Razorpay order.' });
        return;
      }

      res.json({
        orderId: data.id,
        amount: data.amount,
        currency: data.currency || 'INR',
        keyId,
      });
    } catch {
      res.status(502).json({ error: 'Unable to reach Razorpay payment gateway.' });
    }
  });

  // Verify Razorpay Payment Signature using HMAC-SHA256
  app.post('/api/payments/razorpay/verify', requireFirebaseAuth, (req: AuthedRequest, res: Response) => {
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret) {
      res.status(503).json({
        error: 'Payment verification secret is not configured on the server.',
        code: 'GATEWAY_NOT_CONFIGURED',
      });
      return;
    }

    const body = req.body as {
      razorpay_order_id?: unknown;
      razorpay_payment_id?: unknown;
      razorpay_signature?: unknown;
    };

    const orderId = typeof body.razorpay_order_id === 'string' ? body.razorpay_order_id.trim() : '';
    const paymentId = typeof body.razorpay_payment_id === 'string' ? body.razorpay_payment_id.trim() : '';
    const signature = typeof body.razorpay_signature === 'string' ? body.razorpay_signature.trim() : '';

    if (!orderId || !paymentId || !signature || orderId.length > 100 || paymentId.length > 100 || signature.length > 200) {
      res.status(400).json({ error: 'Missing required payment verification fields.' });
      return;
    }

    const expectedHex = crypto
      .createHmac('sha256', keySecret)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    const expectedBuf = Buffer.from(expectedHex, 'utf8');
    const actualBuf = Buffer.from(signature, 'utf8');

    const isValid = expectedBuf.length === actualBuf.length && crypto.timingSafeEqual(expectedBuf, actualBuf);
    if (!isValid) {
      res.status(400).json({ verified: false, error: 'Payment signature verification failed.' });
      return;
    }

    res.json({
      verified: true,
      orderId,
      paymentId,
      verifiedAt: new Date().toISOString(),
    });
  });

  // Static/SPA Serving
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Ankush Bind Cafe server listening on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server startup failure:', err);
  process.exit(1);
});
