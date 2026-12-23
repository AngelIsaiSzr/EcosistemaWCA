import type { NextFunction, Request, RequestHandler, Response } from "express";

type RateLimitOptions = {
  windowMs: number;
  max: number;
  message: string;
  keyPrefix: string;
  keyGenerator?: (req: Request) => string;
  skip?: (req: Request) => boolean;
};

type Bucket = {
  count: number;
  resetAt: number;
};

const buckets = new Map<string, Bucket>();
const MAX_BUCKETS = 10_000;
let requestsUntilSweep = 500;

function clientAddress(req: Request) {
  return req.ip || req.socket.remoteAddress || "unknown";
}

function sweepExpired(now: number) {
  buckets.forEach((bucket, key) => {
    if (bucket.resetAt <= now) buckets.delete(key);
  });

  while (buckets.size > MAX_BUCKETS) {
    const oldest = buckets.keys().next().value;
    if (typeof oldest !== "string") break;
    buckets.delete(oldest);
  }
}

/**
 * Limitador en memoria para un único proceso. Evita añadir infraestructura a la
 * aplicación actual; si se escala a varias instancias deberá moverse a Redis.
 */
export function rateLimit(options: RateLimitOptions): RequestHandler {
  return (req, res, next) => {
    if (options.skip?.(req)) return next();

    const now = Date.now();
    requestsUntilSweep -= 1;
    if (requestsUntilSweep <= 0 || buckets.size > MAX_BUCKETS) {
      sweepExpired(now);
      requestsUntilSweep = 500;
    }

    const rawKey = options.keyGenerator?.(req) || clientAddress(req);
    const key = `${options.keyPrefix}:${rawKey}`;
    const current = buckets.get(key);
    const bucket = !current || current.resetAt <= now
      ? { count: 0, resetAt: now + options.windowMs }
      : current;

    bucket.count += 1;
    buckets.delete(key);
    buckets.set(key, bucket);

    const remaining = Math.max(0, options.max - bucket.count);
    const resetSeconds = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
    res.setHeader("RateLimit-Limit", String(options.max));
    res.setHeader("RateLimit-Remaining", String(remaining));
    res.setHeader("RateLimit-Reset", String(resetSeconds));

    if (bucket.count > options.max) {
      res.setHeader("Retry-After", String(resetSeconds));
      return res.status(429).json({ message: options.message });
    }

    next();
  };
}

export function securityHeaders(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=()",
  );

  if (process.env.NODE_ENV === "production" && req.secure) {
    res.setHeader(
      "Strict-Transport-Security",
      "max-age=31536000; includeSubDomains",
    );
  }

  next();
}

/**
 * Mantiene el límite de 50 MB para imágenes, pero evita estructuras JSON con
 * millones de elementos que disparen trabajo desproporcionado en validadores.
 */
export function requestComplexityGuard(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  if (req.body == null || typeof req.body !== "object") return next();

  const stack: Array<{ value: unknown; depth: number }> = [{ value: req.body, depth: 0 }];
  const seen = new Set<object>();
  let nodes = 0;

  while (stack.length > 0) {
    const current = stack.pop()!;
    if (current.depth > 40) {
      return res.status(413).json({ message: "La estructura enviada es demasiado profunda" });
    }
    if (current.value == null || typeof current.value !== "object") continue;

    const objectValue = current.value as object;
    if (seen.has(objectValue)) continue;
    seen.add(objectValue);

    const values = Array.isArray(current.value)
      ? current.value
      : Object.values(current.value as Record<string, unknown>);
    if (values.length > 5_000) {
      return res.status(413).json({ message: "La colección enviada es demasiado grande" });
    }

    nodes += values.length;
    if (nodes > 50_000) {
      return res.status(413).json({ message: "La solicitud contiene demasiados elementos" });
    }

    for (const value of values) {
      if (value != null && typeof value === "object") {
        stack.push({ value, depth: current.depth + 1 });
      }
    }
  }

  next();
}

export function applyRateLimits(app: import("express").Express) {
  const onlyMutations = (req: Request) => !["POST", "PUT", "PATCH", "DELETE"].includes(req.method);

  app.use(
    "/api/login",
    rateLimit({
      windowMs: 15 * 60_000,
      max: 25,
      keyPrefix: "login-ip",
      message: "Demasiados intentos de inicio de sesión. Intenta nuevamente más tarde.",
      skip: onlyMutations,
    }),
    rateLimit({
      windowMs: 15 * 60_000,
      max: 10,
      keyPrefix: "login-account",
      keyGenerator: (req) => `${clientAddress(req)}:${String(req.body?.email || "").trim().toLowerCase()}`,
      message: "Demasiados intentos para esta cuenta. Intenta nuevamente más tarde.",
      skip: onlyMutations,
    }),
  );

  app.use(
    "/api/register",
    rateLimit({
      windowMs: 60 * 60_000,
      max: 10,
      keyPrefix: "register",
      message: "Demasiados registros desde esta conexión. Intenta nuevamente más tarde.",
      skip: onlyMutations,
    }),
  );

  app.use(
    "/api/route-applications",
    rateLimit({
      windowMs: 15 * 60_000,
      max: 10,
      keyPrefix: "route-application",
      message: "Demasiadas solicitudes enviadas. Intenta nuevamente más tarde.",
      skip: onlyMutations,
    }),
  );

  app.use(
    "/api/contact",
    rateLimit({
      windowMs: 15 * 60_000,
      max: 10,
      keyPrefix: "contact",
      message: "Demasiados mensajes enviados. Intenta nuevamente más tarde.",
      skip: onlyMutations,
    }),
  );

  app.use(
    "/api/live-course-registrations",
    rateLimit({
      windowMs: 60 * 60_000,
      max: 15,
      keyPrefix: "live-registration",
      message: "Demasiados registros enviados. Intenta nuevamente más tarde.",
      skip: onlyMutations,
    }),
  );

  const publicSubmissionLimiter = rateLimit({
    windowMs: 15 * 60_000,
    max: 30,
    keyPrefix: "public-form",
    message: "Demasiadas solicitudes. Intenta nuevamente más tarde.",
  });
  app.use((req, res, next) => {
    if (
      req.method === "POST" &&
      (/^\/api\/integration\/public\/[^/]+\/submit$/.test(req.path) ||
        /^\/api\/reto\/[^/]+\/(open|complete)$/.test(req.path))
    ) {
      return publicSubmissionLimiter(req, res, next);
    }
    next();
  });
}
