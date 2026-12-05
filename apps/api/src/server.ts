import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import multer from "multer";
import { Pool, PoolClient } from "pg";
import { createClient } from "redis";
import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import pino from "pino";
import pinoHttp from "pino-http";
import swaggerUi from "swagger-ui-express";
import { z, ZodError } from "zod";
import { assertTransition } from "./domain/claims";
import {
  identityVerificationSandbox,
  notificationSandbox,
  paymentSandbox,
  verifyWebhook,
  withRetry,
} from "./integrations/sandbox";

const logger = pino({
  redact: ["req.headers.authorization", "password", "password_hash"],
});
const app = express();
const port = Number(process.env.PORT || 4000);
const db = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 15,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});
const cache = createClient({
  url: process.env.REDIS_URL || "redis://localhost:6379",
});
cache.on("error", (err) => logger.warn({ err }, "Redis cache unavailable"));
void cache
  .connect()
  .catch((err) =>
    logger.warn(
      { err },
      "Redis cache connection failed; API will use PostgreSQL directly",
    ),
  );
const jwtSecret = process.env.JWT_SECRET || "";
if (jwtSecret.length < 32)
  throw new Error("JWT_SECRET must contain at least 32 characters");
if (
  process.env.NODE_ENV === "production" &&
  (process.env.DEMO_MODE === "true" ||
    /local_only|replace_with/i.test(jwtSecret))
)
  throw new Error(
    "Demo mode and local placeholder secrets are forbidden in production",
  );
const docRoot = path.resolve(process.env.DOCUMENT_ROOT || "./.local-documents");

type Role =
  | "policyholder"
  | "insurance_agent"
  | "underwriter"
  | "claims_officer"
  | "finance_officer"
  | "administrator";
type Principal = { sub: string; role: Role; email: string; partyId?: string };
type AuthRequest = Request & { principal?: Principal; requestId?: string };
const asyncRoute =
  (
    fn: (
      req: AuthRequest,
      res: Response,
      next: NextFunction,
    ) => Promise<unknown>,
  ) =>
  (req: Request, res: Response, next: NextFunction) =>
    Promise.resolve(fn(req as AuthRequest, res, next)).catch(next);
app.disable("x-powered-by");
app.use(helmet());
app.use(
  cors({
    origin: (process.env.WEB_ORIGIN || "http://localhost:3000")
      .split(",")
      .map((x) => x.trim()),
    credentials: false,
  }),
);
app.use(express.json({ limit: "1mb" }));
app.use(
  pinoHttp({
    logger,
    genReqId: (req) => String(req.headers["x-request-id"] || randomUUID()),
    customProps: (req) => ({ requestId: (req as AuthRequest).id }),
  }),
);
app.use((req: Request, _res, next) => {
  (req as AuthRequest).requestId = String(
    (req as Request & { id?: string }).id || "",
  );
  next();
});
app.use(
  "/api/auth",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false,
  }),
);
const roles: Role[] = [
  "policyholder",
  "insurance_agent",
  "underwriter",
  "claims_officer",
  "finance_officer",
  "administrator",
];
function auth(req: AuthRequest, res: Response, next: NextFunction) {
  const value = req.headers.authorization;
  if (!value?.startsWith("Bearer "))
    return res.status(401).json({ error: "Authentication required" });
  try {
    req.principal = jwt.verify(value.slice(7), jwtSecret, {
      issuer: "insurecore",
      algorithms: ["HS256"],
    }) as Principal;
    next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired session" });
  }
}
function allow(...allowed: Role[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.principal)
      return res.status(401).json({ error: "Authentication required" });
    if (!allowed.includes(req.principal.role))
      return res
        .status(403)
        .json({ error: "This role cannot perform that action" });
    next();
  };
}
function principal(req: AuthRequest) {
  if (!req.principal)
    throw Object.assign(new Error("Authentication required"), { status: 401 });
  return req.principal;
}
function dateKey(value: unknown): string {
  return value instanceof Date
    ? value.toISOString().slice(0, 10)
    : String(value).slice(0, 10);
}
async function audit(
  client: PoolClient,
  actor: string | undefined,
  action: string,
  type: string,
  id: string,
  requestId?: string,
  details: Record<string, unknown> = {},
) {
  await client.query(
    "INSERT INTO audit_events(actor_id,action,entity_type,entity_id,request_id,details) VALUES($1,$2,$3,$4,$5,$6)",
    [
      actor || null,
      action,
      type,
      id,
      requestId || null,
      JSON.stringify(details),
    ],
  );
}
async function transaction<T>(
  fn: (client: PoolClient) => Promise<T>,
): Promise<T> {
  const c = await db.connect();
  try {
    await c.query("BEGIN");
    const v = await fn(c);
    await c.query("COMMIT");
    return v;
  } catch (e) {
    await c.query("ROLLBACK");
    throw e;
  } finally {
    c.release();
  }
}
const openapi = {
  openapi: "3.0.3",
  info: {
    title: "InsureCore API",
    version: "1.0.0",
    description:
      "Synthetic-data insurance learning API. See docs for roles and sandbox boundaries.",
  },
  servers: [{ url: "http://localhost:4000" }],
  components: {
    securitySchemes: {
      bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
    },
  },
  paths: {
    "/health/live": { get: { summary: "Liveness probe" } },
    "/health/ready": { get: { summary: "Database readiness probe" } },
    "/api/auth/login": {
      post: { summary: "Create a short-lived role session" },
    },
    "/api/me": {
      get: {
        summary: "Get the current account",
        security: [{ bearerAuth: [] }],
      },
    },
    "/api/integrations/identity/verify": {
      post: {
        summary: "Check a synthetic identity fixture",
        security: [{ bearerAuth: [] }],
      },
    },
    "/api/webhooks/sandbox": {
      post: { summary: "Receive a timestamped HMAC-signed sandbox event" },
    },
    "/api/products": { get: { summary: "List active products" } },
    "/api/quotes": {
      post: {
        summary: "Calculate and create a synthetic quote",
        security: [{ bearerAuth: [] }],
      },
      get: { summary: "List quotes", security: [{ bearerAuth: [] }] },
    },
    "/api/policies": {
      get: {
        summary: "List authorized policies",
        security: [{ bearerAuth: [] }],
      },
    },
    "/api/policies/issue": {
      post: {
        summary: "Issue an accepted quote",
        security: [{ bearerAuth: [] }],
      },
    },
    "/api/policies/{id}/renew": {
      post: {
        summary: "Renew an eligible expired policy",
        security: [{ bearerAuth: [] }],
      },
    },
    "/api/policies/{id}/endorsements": {
      post: {
        summary: "Request a policy change for review",
        security: [{ bearerAuth: [] }],
      },
    },
    "/api/endorsements/{id}/review": {
      post: {
        summary: "Approve or reject an endorsement",
        security: [{ bearerAuth: [] }],
      },
    },
    "/api/claims": {
      get: { summary: "List claims", security: [{ bearerAuth: [] }] },
      post: { summary: "Submit a claim", security: [{ bearerAuth: [] }] },
    },
    "/api/claims/{id}/transition": {
      post: {
        summary: "Review, appeal or settle with state checks",
        security: [{ bearerAuth: [] }],
      },
    },
    "/api/claims/{id}/decisions": {
      get: {
        summary: "Read the claim decision trail",
        security: [{ bearerAuth: [] }],
      },
    },
    "/api/claims/{id}/documents": {
      post: {
        summary: "Upload private evidence for a claim",
        security: [{ bearerAuth: [] }],
      },
    },
    "/api/claims/{id}/documents/{documentId}": {
      get: {
        summary: "Download authorized claim evidence",
        security: [{ bearerAuth: [] }],
      },
    },
    "/api/admin/summary": {
      get: {
        summary: "Read the role-scoped operations summary",
        security: [{ bearerAuth: [] }],
      },
    },
    "/api/analytics/summary": {
      get: {
        summary: "Synthetic claims metrics",
        security: [{ bearerAuth: [] }],
      },
    },
  },
};
app.get("/health/live", (_req, res) => res.json({ status: "ok" }));
app.get(
  "/health/ready",
  asyncRoute(async (_req, res) => {
    await db.query("SELECT 1");
    res.json({ status: "ready", database: "ok" });
  }),
);
app.use("/docs", swaggerUi.serve, swaggerUi.setup(openapi));
app.get(
  "/api/products",
  asyncRoute(async (_req, res) => {
    try {
      if (cache.isReady) {
        const hit = await cache.get("products:v1");
        if (hit) return res.json({ data: JSON.parse(hit), cache: "hit" });
      }
    } catch (err) {
      logger.warn({ err }, "Product cache read failed");
    }
    const r = await db.query(
      "SELECT id,code,name,description,base_rate,coverage_limit,deductible,rule_version FROM products WHERE active=true ORDER BY name",
    );
    try {
      if (cache.isReady)
        await cache.setEx("products:v1", 60, JSON.stringify(r.rows));
    } catch (err) {
      logger.warn({ err }, "Product cache write failed");
    }
    res.json({ data: r.rows, cache: "miss" });
  }),
);
app.post(
  "/api/auth/login",
  asyncRoute(async (req, res) => {
    const body = z
      .object({
        email: z.string().email().max(255),
        password: z.string().min(1).max(200),
      })
      .parse(req.body);
    const q = await db.query(
      "SELECT u.id,u.email,u.password_hash,u.full_name,u.role,u.active,p.id AS party_id FROM users u LEFT JOIN insured_parties p ON p.user_id=u.id WHERE lower(u.email)=lower($1)",
      [body.email],
    );
    const user = q.rows[0];
    if (
      !user ||
      !user.active ||
      !(await bcrypt.compare(body.password, user.password_hash))
    )
      return res.status(401).json({ error: "Email or password is incorrect" });
    const token = jwt.sign(
      {
        sub: user.id,
        role: user.role,
        email: user.email,
        partyId: user.party_id || undefined,
      } satisfies Principal,
      jwtSecret,
      { expiresIn: "30m", issuer: "insurecore" },
    );
    res.json({
      accessToken: token,
      tokenType: "Bearer",
      expiresIn: 1800,
      user: {
        id: user.id,
        email: user.email,
        name: user.full_name,
        role: user.role,
      },
    });
  }),
);
app.get(
  "/api/me",
  auth,
  asyncRoute(async (req, res) => {
    const p = principal(req as AuthRequest);
    const r = await db.query(
      "SELECT id,email,full_name,role FROM users WHERE id=$1 AND active=true",
      [p.sub],
    );
    if (!r.rowCount)
      return res.status(401).json({ error: "Account unavailable" });
    res.json({ data: r.rows[0] });
  }),
);
app.post(
  "/api/integrations/identity/verify",
  auth,
  allow("insurance_agent", "administrator"),
  asyncRoute(async (req, res) => {
    const p = principal(req as AuthRequest);
    const b = z
      .object({
        syntheticSubject: z.string().regex(/^SYN-[A-Za-z0-9-]{1,60}$/),
      })
      .parse(req.body);
    const result = await identityVerificationSandbox.verify(b.syntheticSubject);
    await db.query(
      "INSERT INTO audit_events(actor_id,action,entity_type,entity_id,details) VALUES($1,'identity.mock_checked','synthetic_identity',$2,$3)",
      [
        p.sub,
        b.syntheticSubject,
        JSON.stringify({
          provider: result.provider,
          verified: result.verified,
        }),
      ],
    );
    res.json({ data: result });
  }),
);
app.post(
  "/api/webhooks/sandbox",
  asyncRoute(async (req, res) => {
    const secret = process.env.WEBHOOK_SECRET || "";
    const signature = String(req.headers["x-insurecore-signature"] || "");
    const body = z
      .object({
        eventId: z.string().min(1).max(120),
        eventType: z.enum([
          "payment.sandbox.succeeded",
          "identity.mock.completed",
        ]),
        occurredAt: z.string().datetime(),
      })
      .parse(req.body);
    const age = Date.now() - new Date(body.occurredAt).getTime();
    if (
      secret.length < 32 ||
      age > 300000 ||
      age < -60000 ||
      !verifyWebhook(JSON.stringify(body), signature, secret)
    )
      return res
        .status(401)
        .json({ error: "Webhook signature or timestamp is invalid" });
    const receipt = await db.query(
      "INSERT INTO webhook_receipts(event_id,event_type,payload) VALUES($1,$2,$3) ON CONFLICT(event_id) DO NOTHING RETURNING event_id",
      [body.eventId, body.eventType, JSON.stringify(body)],
    );
    if (!receipt.rowCount)
      return res.status(202).json({ accepted: true, idempotentReplay: true });
    await db.query(
      "INSERT INTO audit_events(action,entity_type,entity_id,details) VALUES('webhook.received','webhook',$1,$2)",
      [
        body.eventId,
        JSON.stringify({
          eventType: body.eventType,
          occurredAt: body.occurredAt,
        }),
      ],
    );
    res.status(202).json({ accepted: true, idempotentReplay: false });
  }),
);
const quoteSchema = z.object({
  productId: z.string().uuid(),
  riskFactor: z.number().min(0.1).max(10).default(1),
  termDays: z.number().int().min(30).max(365).default(365),
});
app.post(
  "/api/quotes",
  auth,
  allow("policyholder", "insurance_agent", "underwriter", "administrator"),
  asyncRoute(async (req, res) => {
    const p = principal(req as AuthRequest);
    const input = quoteSchema.parse(req.body);
    const partyId = p.role === "policyholder" ? p.partyId : req.body.partyId;
    if (!partyId || !z.string().uuid().safeParse(partyId).success)
      return res
        .status(400)
        .json({ error: "A valid insured party is required" });
    const product = (
      await db.query("SELECT * FROM products WHERE id=$1 AND active=true", [
        input.productId,
      ])
    ).rows[0];
    if (!product) return res.status(404).json({ error: "Product not found" });
    const calculation = await fetch(
      `${process.env.ANALYTICS_URL || "http://localhost:8000"}/v1/premium/calculate`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          base_rate: Number(product.base_rate),
          coverage_limit: Number(product.coverage_limit),
          risk_factor: input.riskFactor,
          deductible: Number(product.deductible),
          term_days: input.termDays,
          rule_version: product.rule_version,
        }),
      },
    );
    if (!calculation.ok)
      throw Object.assign(new Error("Premium service is unavailable"), {
        status: 503,
      });
    const premium = (await calculation.json()) as {
      annual_premium: string;
      rule_version: string;
    };
    const r = await db.query(
      "INSERT INTO quotes(insured_party_id,product_id,risk_factor,annual_premium,rule_version,created_by,expires_at) VALUES($1,$2,$3,$4,$5,$6,now()+interval '30 days') RETURNING *",
      [
        partyId,
        input.productId,
        input.riskFactor,
        premium.annual_premium,
        premium.rule_version,
        p.sub,
      ],
    );
    await db.query(
      "INSERT INTO audit_events(actor_id,action,entity_type,entity_id,details) VALUES($1,'quote.created','quote',$2,$3)",
      [
        p.sub,
        r.rows[0].id,
        JSON.stringify({ ruleVersion: premium.rule_version }),
      ],
    );
    res.status(201).json({ data: r.rows[0] });
  }),
);
app.get(
  "/api/quotes",
  auth,
  asyncRoute(async (req, res) => {
    const p = principal(req as AuthRequest);
    const own = p.role === "policyholder";
    const r = await db.query(
      `SELECT q.*,pr.name AS product_name FROM quotes q JOIN products pr ON pr.id=q.product_id ${own ? "WHERE q.insured_party_id=$1" : ""} ORDER BY q.created_at DESC LIMIT 100`,
      own ? [p.partyId] : [],
    );
    res.json({ data: r.rows });
  }),
);
app.post(
  "/api/policies/issue",
  auth,
  allow("policyholder", "insurance_agent", "administrator"),
  asyncRoute(async (req, res) => {
    const p = principal(req as AuthRequest);
    const input = z
      .object({ quoteId: z.string().uuid(), startDate: z.string().date() })
      .parse(req.body);
    const policy = await transaction(async (c) => {
      const q = await c.query(
        "SELECT q.*,pr.coverage_limit,pr.deductible FROM quotes q JOIN products pr ON pr.id=q.product_id WHERE q.id=$1 FOR UPDATE",
        [input.quoteId],
      );
      const quote = q.rows[0];
      if (
        !quote ||
        quote.status !== "quoted" ||
        new Date(quote.expires_at) < new Date()
      )
        throw Object.assign(
          new Error("Quote is missing, expired, or already issued"),
          { status: 409 },
        );
      if (p.role === "policyholder" && quote.insured_party_id !== p.partyId)
        throw Object.assign(new Error("Quote not found"), { status: 404 });
      const end = new Date(input.startDate);
      end.setUTCDate(end.getUTCDate() + 365);
      const created = await c.query(
        "INSERT INTO policies(insured_party_id,product_id,quote_id,start_date,end_date,coverage_limit,deductible,annual_premium) VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *",
        [
          quote.insured_party_id,
          quote.product_id,
          quote.id,
          input.startDate,
          end.toISOString().slice(0, 10),
          quote.coverage_limit,
          quote.deductible,
          quote.annual_premium,
        ],
      );
      await c.query("UPDATE quotes SET status='accepted' WHERE id=$1", [
        quote.id,
      ]);
      await audit(
        c,
        p.sub,
        "policy.issued",
        "policy",
        created.rows[0].id,
        (req as AuthRequest).requestId,
      );
      return created.rows[0];
    });
    res.status(201).json({ data: policy });
  }),
);
app.get(
  "/api/policies",
  auth,
  asyncRoute(async (req, res) => {
    const p = principal(req as AuthRequest);
    const own = p.role === "policyholder";
    const r = await db.query(
      `SELECT pol.*,prod.name AS product_name,ip.display_name AS insured_name FROM policies pol JOIN products prod ON prod.id=pol.product_id JOIN insured_parties ip ON ip.id=pol.insured_party_id ${own ? "WHERE pol.insured_party_id=$1" : ""} ORDER BY pol.created_at DESC LIMIT 100`,
      own ? [p.partyId] : [],
    );
    res.json({ data: r.rows });
  }),
);
app.post(
  "/api/policies/:id/renew",
  auth,
  allow("policyholder", "insurance_agent", "administrator"),
  asyncRoute(async (req, res) => {
    const p = principal(req as AuthRequest);
    const id = z.string().uuid().parse(req.params.id);
    const next = await transaction(async (c) => {
      const q = await c.query("SELECT * FROM policies WHERE id=$1 FOR UPDATE", [
        id,
      ]);
      const old = q.rows[0];
      if (
        !old ||
        (p.role === "policyholder" && old.insured_party_id !== p.partyId)
      )
        throw Object.assign(new Error("Policy not found"), { status: 404 });
      if (old.status !== "active" || new Date(old.end_date) >= new Date())
        throw Object.assign(
          new Error("Only expired active policies may be renewed"),
          { status: 409 },
        );
      const start = new Date(old.end_date);
      start.setUTCDate(start.getUTCDate() + 1);
      const end = new Date(start);
      end.setUTCDate(end.getUTCDate() + 365);
      const r = await c.query(
        "INSERT INTO policies(insured_party_id,product_id,start_date,end_date,coverage_limit,deductible,annual_premium) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING *",
        [
          old.insured_party_id,
          old.product_id,
          start.toISOString().slice(0, 10),
          end.toISOString().slice(0, 10),
          old.coverage_limit,
          old.deductible,
          old.annual_premium,
        ],
      );
      await c.query(
        "UPDATE policies SET status='expired',updated_at=now(),version=version+1 WHERE id=$1",
        [old.id],
      );
      await audit(c, p.sub, "policy.renewed", "policy", r.rows[0].id);
      return r.rows[0];
    });
    res.status(201).json({ data: next });
  }),
);
const endorsementSchema = z.object({
  changes: z
    .object({
      coverageLimit: z.number().positive().max(1000000000).optional(),
      deductible: z.number().nonnegative().max(100000000).optional(),
    })
    .refine(
      (v) => Object.keys(v).length > 0,
      "At least one change is required",
    ),
  reason: z.string().min(3).max(1000),
});
app.post(
  "/api/policies/:id/endorsements",
  auth,
  allow("policyholder", "insurance_agent", "administrator"),
  asyncRoute(async (req, res) => {
    const p = principal(req as AuthRequest);
    const id = z.string().uuid().parse(req.params.id);
    const b = endorsementSchema.parse(req.body);
    const created = await transaction(async (c) => {
      const pol = await c.query("SELECT * FROM policies WHERE id=$1", [id]);
      const row = pol.rows[0];
      if (
        !row ||
        (p.role === "policyholder" && row.insured_party_id !== p.partyId)
      )
        throw Object.assign(new Error("Policy not found"), { status: 404 });
      if (row.status !== "active")
        throw Object.assign(new Error("Only active policies may be endorsed"), {
          status: 409,
        });
      const r = await c.query(
        "INSERT INTO endorsements(policy_id,requested_by,changes,status) VALUES($1,$2,$3,'pending') RETURNING *",
        [id, p.sub, JSON.stringify({ ...b.changes, reason: b.reason })],
      );
      await audit(
        c,
        p.sub,
        "endorsement.requested",
        "endorsement",
        r.rows[0].id,
      );
      return r.rows[0];
    });
    res.status(201).json({ data: created });
  }),
);
app.post(
  "/api/endorsements/:id/review",
  auth,
  allow("underwriter", "administrator"),
  asyncRoute(async (req, res) => {
    const p = principal(req as AuthRequest);
    const id = z.string().uuid().parse(req.params.id);
    const b = z
      .object({
        decision: z.enum(["approve", "reject"]),
        reason: z.string().min(3).max(1000),
      })
      .parse(req.body);
    const result = await transaction(async (c) => {
      const q = await c.query(
        "SELECT e.*,pol.coverage_limit AS current_limit,pol.deductible AS current_deductible,pol.status AS policy_status,pol.version FROM endorsements e JOIN policies pol ON pol.id=e.policy_id WHERE e.id=$1 FOR UPDATE OF e,pol",
        [id],
      );
      const e = q.rows[0];
      if (!e)
        throw Object.assign(new Error("Endorsement not found"), {
          status: 404,
        });
      if (e.status !== "pending" || e.policy_status !== "active")
        throw Object.assign(new Error("Endorsement is no longer reviewable"), {
          status: 409,
        });
      if (b.decision === "approve") {
        const changes = e.changes as {
          coverageLimit?: number;
          deductible?: number;
        };
        const limit = changes.coverageLimit ?? Number(e.current_limit);
        const deductible = changes.deductible ?? Number(e.current_deductible);
        if (deductible >= limit)
          throw Object.assign(
            new Error("Deductible must be below coverage limit"),
            { status: 422 },
          );
        await c.query(
          "UPDATE policies SET coverage_limit=$1,deductible=$2,version=version+1,updated_at=now() WHERE id=$3",
          [limit, deductible, e.policy_id],
        );
      }
      const r = await c.query(
        "UPDATE endorsements SET status=$1,reviewed_by=$2,reviewed_at=now() WHERE id=$3 RETURNING *",
        [b.decision === "approve" ? "approved" : "rejected", p.sub, id],
      );
      await audit(
        c,
        p.sub,
        `endorsement.${b.decision}`,
        "endorsement",
        id,
        (req as AuthRequest).requestId,
        { reason: b.reason },
      );
      return r.rows[0];
    });
    res.json({ data: result });
  }),
);
const claimSchema = z.object({
  policyId: z.string().uuid(),
  incidentDate: z.string().date(),
  description: z.string().min(10).max(2000),
  requestedAmount: z.number().positive().max(100000000),
  idempotencyKey: z.string().min(8).max(100),
});
app.post(
  "/api/claims",
  auth,
  allow("policyholder", "insurance_agent", "administrator"),
  asyncRoute(async (req, res) => {
    const p = principal(req as AuthRequest);
    const b = claimSchema.parse(req.body);
    const result = await transaction(async (c) => {
      const existing = await c.query(
        "SELECT * FROM claims WHERE idempotency_key=$1",
        [b.idempotencyKey],
      );
      if (existing.rowCount) return { row: existing.rows[0], duplicate: true };
      const pol = await c.query("SELECT * FROM policies WHERE id=$1", [
        b.policyId,
      ]);
      const policy = pol.rows[0];
      if (
        !policy ||
        (p.role === "policyholder" && policy.insured_party_id !== p.partyId)
      )
        throw Object.assign(new Error("Policy not found"), { status: 404 });
      if (
        policy.status !== "active" ||
        b.incidentDate < dateKey(policy.start_date) ||
        b.incidentDate > dateKey(policy.end_date)
      )
        throw Object.assign(
          new Error("Policy is not eligible for the incident date"),
          { status: 422 },
        );
      if (b.requestedAmount > Number(policy.coverage_limit))
        throw Object.assign(
          new Error("Requested amount exceeds the policy limit"),
          { status: 422 },
        );
      const r = await c.query(
        "INSERT INTO claims(policy_id,claimant_id,incident_date,description,requested_amount,idempotency_key) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(idempotency_key) DO NOTHING RETURNING *",
        [
          policy.id,
          policy.insured_party_id,
          b.incidentDate,
          b.description,
          b.requestedAmount,
          b.idempotencyKey,
        ],
      );
      if (!r.rowCount) {
        const replay = await c.query(
          "SELECT * FROM claims WHERE idempotency_key=$1",
          [b.idempotencyKey],
        );
        return { row: replay.rows[0], duplicate: true };
      }
      await audit(
        c,
        p.sub,
        "claim.submitted",
        "claim",
        r.rows[0].id,
        (req as AuthRequest).requestId,
      );
      return { row: r.rows[0], duplicate: false };
    });
    res
      .status(result.duplicate ? 200 : 201)
      .json({ data: result.row, idempotentReplay: result.duplicate });
  }),
);
app.get(
  "/api/claims",
  auth,
  asyncRoute(async (req, res) => {
    const p = principal(req as AuthRequest);
    const own = p.role === "policyholder";
    const r = await db.query(
      `SELECT c.*,pol.policy_number,ip.display_name AS claimant_name FROM claims c JOIN policies pol ON pol.id=c.policy_id JOIN insured_parties ip ON ip.id=c.claimant_id ${own ? "WHERE c.claimant_id=$1" : ""} ORDER BY c.created_at DESC LIMIT 100`,
      own ? [p.partyId] : [],
    );
    res.json({ data: r.rows });
  }),
);
const transitions: Record<
  string,
  { to: string; roles: Role[]; action: string }
> = {
  review: {
    to: "under_review",
    roles: ["claims_officer", "administrator"],
    action: "assign",
  },
  approve: {
    to: "approved",
    roles: ["underwriter", "claims_officer", "administrator"],
    action: "approve",
  },
  reject: {
    to: "rejected",
    roles: ["underwriter", "claims_officer", "administrator"],
    action: "reject",
  },
  appeal: {
    to: "appealed",
    roles: ["policyholder", "insurance_agent", "administrator"],
    action: "appeal",
  },
  settle: {
    to: "settled",
    roles: ["finance_officer", "administrator"],
    action: "settle",
  },
};
app.post(
  "/api/claims/:id/transition",
  auth,
  asyncRoute(async (req, res) => {
    const p = principal(req as AuthRequest);
    const id = z.string().uuid().parse(req.params.id);
    const b = z
      .object({
        action: z.enum(["review", "approve", "reject", "appeal", "settle"]),
        reason: z.string().min(3).max(1000),
        amount: z.number().positive().optional(),
        expectedVersion: z.number().int().positive(),
        idempotencyKey: z.string().min(8).max(100).optional(),
      })
      .parse(req.body);
    const t = transitions[b.action];
    if (!t) return res.status(400).json({ error: "Unsupported claim action" });
    if (!t.roles.includes(p.role))
      return res
        .status(403)
        .json({ error: "This role cannot perform that action" });
    const result = await transaction(async (c) => {
      if (b.action === "settle" && b.idempotencyKey) {
        const old = await c.query(
          "SELECT * FROM payments WHERE idempotency_key=$1",
          [b.idempotencyKey],
        );
        if (old.rowCount)
          return {
            claim: (await c.query("SELECT * FROM claims WHERE id=$1", [id]))
              .rows[0],
            payment: old.rows[0],
            duplicate: true,
          };
      }
      const q = await c.query(
        "SELECT c.*,pol.coverage_limit,pol.deductible,pol.status AS policy_status FROM claims c JOIN policies pol ON pol.id=c.policy_id WHERE c.id=$1 FOR UPDATE OF c",
        [id],
      );
      const claim = q.rows[0];
      if (
        !claim ||
        (p.role === "policyholder" && claim.claimant_id !== p.partyId)
      )
        throw Object.assign(new Error("Claim not found"), { status: 404 });
      if (claim.version !== b.expectedVersion)
        throw Object.assign(
          new Error("Claim changed; reload before retrying"),
          { status: 409 },
        );
      let next: string;
      try {
        next = assertTransition(claim.status, b.action);
      } catch (e) {
        throw Object.assign(e as Error, { status: 409 });
      }
      if (t.to !== next)
        throw new Error("Claim workflow configuration mismatch");
      let payment = null;
      if (b.action === "settle") {
        if (claim.policy_status !== "active")
          throw Object.assign(new Error("Policy is not active"), {
            status: 422,
          });
        const amount = b.amount ?? Number(claim.requested_amount);
        if (
          amount > Number(claim.requested_amount) ||
          amount > Number(claim.coverage_limit) - Number(claim.deductible)
        )
          throw Object.assign(
            new Error("Settlement exceeds claim or covered amount"),
            { status: 422 },
          );
        const key = b.idempotencyKey || `claim-${id}-settlement`;
        const pay = await c.query(
          "INSERT INTO payments(claim_id,idempotency_key,amount,status,provider_reference) VALUES($1,$2,$3,'succeeded',$4) ON CONFLICT(idempotency_key) DO NOTHING RETURNING *",
          [
            id,
            key,
            amount,
            (await paymentSandbox.charge(amount, key)).providerReference,
          ],
        );
        payment = pay.rows[0];
        if (!payment)
          throw Object.assign(new Error("Settlement already exists"), {
            status: 409,
          });
      }
      const updated = await c.query(
        "UPDATE claims SET status=$1::claim_status,version=version+1,updated_at=now(),assigned_to=CASE WHEN $4::boolean THEN $2::uuid ELSE assigned_to END WHERE id=$3 AND version=$5 RETURNING *",
        [next, p.sub, id, b.action === "review", b.expectedVersion],
      );
      if (!updated.rowCount)
        throw Object.assign(new Error("Claim changed concurrently"), {
          status: 409,
        });
      await c.query(
        "INSERT INTO decisions(claim_id,actor_id,action,reason,amount) VALUES($1,$2,$3,$4,$5)",
        [
          id,
          p.sub,
          t.action,
          b.reason,
          b.action === "settle" ? (b.amount ?? claim.requested_amount) : null,
        ],
      );
      await audit(
        c,
        p.sub,
        `claim.${b.action}`,
        "claim",
        id,
        (req as AuthRequest).requestId,
        { from: claim.status, to: next },
      );
      await c.query(
        "INSERT INTO outbox_events(event_type,aggregate_id,payload) VALUES($1,$2,$3)",
        [
          `claim.${b.action}`,
          id,
          JSON.stringify({ claimId: id, status: next }),
        ],
      );
      return { claim: updated.rows[0], payment, duplicate: false };
    });
    res.json({
      data: result.claim,
      payment: result.payment,
      idempotentReplay: result.duplicate,
    });
  }),
);
app.get(
  "/api/claims/:id/decisions",
  auth,
  asyncRoute(async (req, res) => {
    const p = principal(req as AuthRequest);
    const id = z.string().uuid().parse(req.params.id);
    const q = await db.query("SELECT claimant_id FROM claims WHERE id=$1", [
      id,
    ]);
    if (
      !q.rowCount ||
      (p.role === "policyholder" && q.rows[0].claimant_id !== p.partyId)
    )
      return res.status(404).json({ error: "Claim not found" });
    const r = await db.query(
      "SELECT d.id,d.action,d.reason,d.amount,d.created_at,u.full_name AS actor FROM decisions d JOIN users u ON u.id=d.actor_id WHERE d.claim_id=$1 ORDER BY d.created_at",
      [id],
    );
    res.json({ data: r.rows });
  }),
);
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) =>
    cb(
      null,
      ["application/pdf", "image/png", "image/jpeg"].includes(file.mimetype),
    ),
});
app.post(
  "/api/claims/:id/documents",
  auth,
  allow("policyholder", "insurance_agent", "claims_officer", "administrator"),
  upload.single("file"),
  asyncRoute(async (req, res) => {
    const p = principal(req as AuthRequest);
    const id = z.string().uuid().parse(req.params.id);
    if (!req.file)
      return res
        .status(400)
        .json({ error: "Provide a PDF, PNG, or JPEG file up to 10 MB" });
    const c = await db.query(
      "SELECT claimant_id,policy_id FROM claims WHERE id=$1",
      [id],
    );
    if (
      !c.rowCount ||
      (p.role === "policyholder" && c.rows[0].claimant_id !== p.partyId)
    )
      return res.status(404).json({ error: "Claim not found" });
    const key = randomUUID();
    await mkdir(docRoot, { recursive: true, mode: 0o700 });
    await writeFile(path.join(docRoot, key), req.file.buffer, {
      mode: 0o600,
      flag: "wx",
    });
    try {
      const r = await db.query(
        "INSERT INTO documents(owner_party_id,policy_id,claim_id,original_name,storage_key,content_type,size_bytes,sha256,uploaded_by) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id,claim_id,original_name,content_type,size_bytes,created_at",
        [
          c.rows[0].claimant_id,
          c.rows[0].policy_id,
          id,
          path.basename(req.file.originalname).slice(0, 200),
          key,
          req.file.mimetype,
          req.file.size,
          createHash("sha256").update(req.file.buffer).digest("hex"),
          p.sub,
        ],
      );
      await db.query(
        "INSERT INTO audit_events(actor_id,action,entity_type,entity_id,details) VALUES($1,'document.uploaded','document',$2,$3)",
        [
          p.sub,
          r.rows[0].id,
          JSON.stringify({ claimId: id, size: req.file.size }),
        ],
      );
      return res.status(201).json({ data: r.rows[0] });
    } catch (e) {
      await import("node:fs/promises").then((fs) =>
        fs.unlink(path.join(docRoot, key)).catch(() => {}),
      );
      throw e;
    }
  }),
);
app.get(
  "/api/claims/:id/documents/:documentId",
  auth,
  asyncRoute(async (req, res) => {
    const p = principal(req as AuthRequest);
    const id = z.string().uuid().parse(req.params.id),
      did = z.string().uuid().parse(req.params.documentId);
    const q = await db.query(
      "SELECT d.*,c.claimant_id FROM documents d JOIN claims c ON c.id=d.claim_id WHERE d.id=$1 AND d.claim_id=$2",
      [did, id],
    );
    const d = q.rows[0];
    if (!d || (p.role === "policyholder" && d.claimant_id !== p.partyId))
      return res.status(404).json({ error: "Document not found" });
    const data = await readFile(
      path.join(docRoot, path.basename(d.storage_key)),
    );
    res.setHeader("Content-Type", d.content_type);
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${path.basename(d.original_name).replace(/[\r\n"]/g, "_")}"`,
    );
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.send(data);
  }),
);
app.get(
  "/api/admin/summary",
  auth,
  allow("administrator", "claims_officer", "underwriter", "finance_officer"),
  asyncRoute(async (_req, res) => {
    const r = await db.query(
      "SELECT (SELECT count(*) FROM policies WHERE status='active') AS active_policies,(SELECT count(*) FROM claims WHERE status IN ('submitted','under_review','appealed')) AS open_claims,(SELECT count(*) FROM claims WHERE status='settled') AS settled_claims,(SELECT coalesce(sum(amount),0) FROM payments WHERE status='succeeded') AS synthetic_settlements",
    );
    res.json({ data: r.rows[0] });
  }),
);
app.get(
  "/api/analytics/summary",
  auth,
  allow("administrator", "claims_officer", "underwriter"),
  asyncRoute(async (_req, res) => {
    const url = process.env.ANALYTICS_URL || "http://localhost:8000";
    const response = await fetch(`${url}/v1/claims/summary`);
    if (!response.ok)
      return res
        .status(503)
        .json({ error: "Analytics service is unavailable" });
    res.json(await response.json());
  }),
);
app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof ZodError)
    return res.status(400).json({
      error: "Request validation failed",
      issues: err.issues.map((i) => ({ path: i.path, message: i.message })),
    });
  const e = err as Error & { status?: number; code?: string };
  if (e.code === "23505")
    return res
      .status(409)
      .json({ error: "A record with that identifier already exists" });
  if (e.code === "23503" || e.code === "23514")
    return res.status(422).json({
      error: "The request conflicts with current records or business rules",
    });
  const status = e.status && e.status >= 400 && e.status < 600 ? e.status : 500;
  if (status === 500)
    logger.error(
      { err, requestId: (req as AuthRequest).id },
      "Unhandled request failure",
    );
  return res.status(status).json({
    error:
      status === 500
        ? "An unexpected error occurred"
        : "Request could not be completed",
  });
});
app.use((_req, res) => res.status(404).json({ error: "Route not found" }));
const server = app.listen(port, () =>
  logger.info({ port }, "InsureCore API listening"),
);
let pumping = false;
async function pumpOutbox() {
  if (pumping) return;
  pumping = true;
  const c = await db.connect().catch(() => null);
  if (!c) {
    pumping = false;
    return;
  }
  try {
    await c.query("BEGIN");
    const events = await c.query(
      "SELECT * FROM outbox_events WHERE published_at IS NULL AND next_attempt_at<=now() ORDER BY id FOR UPDATE SKIP LOCKED LIMIT 10",
    );
    for (const event of events.rows) {
      try {
        const delivery = await withRetry(
          () => notificationSandbox.send(String(event.id), event.event_type),
          { attempts: 3, baseDelayMs: 100, maxDelayMs: 1000 },
        );
        await c.query(
          "INSERT INTO webhook_deliveries(event_id,target,attempt,delivered_at) VALUES($1,'local-notification-sandbox',1,now())",
          [event.id],
        );
        await c.query(
          "UPDATE outbox_events SET published_at=now(),attempts=attempts+1,last_error=NULL WHERE id=$1",
          [event.id],
        );
        logger.info(
          { eventId: event.id, deliveryId: delivery.deliveryId },
          "Sandbox notification delivered",
        );
      } catch (error) {
        const delay = Math.min(
          300,
          2 ** Math.min(Number(event.attempts) || 0, 8),
        );
        await c.query(
          "UPDATE outbox_events SET attempts=attempts+1,next_attempt_at=now()+($2 * interval '1 second'),last_error=$3 WHERE id=$1",
          [
            event.id,
            delay,
            error instanceof Error
              ? error.message.slice(0, 500)
              : "delivery failed",
          ],
        );
      }
    }
    await c.query("COMMIT");
  } catch (err) {
    await c.query("ROLLBACK").catch(() => {});
    logger.error({ err }, "Outbox processing failed");
  } finally {
    c.release();
    pumping = false;
  }
}
const outboxTimer = setInterval(() => void pumpOutbox(), 5000);
outboxTimer.unref();
async function shutdown(signal: string) {
  logger.info({ signal }, "Shutting down");
  server.close(async () => {
    await db.end();
    if (cache.isOpen) await cache.quit().catch(() => {});
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000).unref();
}
process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT"));
