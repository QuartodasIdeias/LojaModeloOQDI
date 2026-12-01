import crypto from 'node:crypto';

const SCRYPT_PARAMS = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const KEY_LENGTH = 64;

const COMMON_WEAK_PASSWORDS = new Set([
  '123456', '12345678', '123456789', 'password', 'password123',
  'senha123', 'senha123!', 'lojamodelo', 'qwerty123', 'admin123', 'admin123!'
]);

export function hashPassword(plainPassword) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto.scryptSync(String(plainPassword), salt, KEY_LENGTH, SCRYPT_PARAMS);
  return { hash: derivedKey.toString('hex'), salt };
}

export function verifyPassword(plainPassword, storedHash, storedSalt) {
  if (!plainPassword || !storedHash || !storedSalt) return false;
  const derivedKey = crypto.scryptSync(String(plainPassword), storedSalt, KEY_LENGTH, SCRYPT_PARAMS);
  const storedBuf = Buffer.from(storedHash, 'hex');
  if (derivedKey.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derivedKey, storedBuf);
}

export function validateStrongPassword(password, email = '') {
  const pwd = String(password || '');
  const issues = [];
  if (pwd.length < 8) issues.push('Mínimo de 8 caracteres');
  if (pwd.length > 128) issues.push('Máximo de 128 caracteres');
  if (!/[A-Z]/.test(pwd)) issues.push('Pelo menos 1 letra maiúscula');
  if (!/[a-z]/.test(pwd)) issues.push('Pelo menos 1 letra minúscula');
  if (!/[0-9]/.test(pwd)) issues.push('Pelo menos 1 número');
  if (!/[^A-Za-z0-9]/.test(pwd)) issues.push('Pelo menos 1 caractere especial');
  const normalized = pwd.toLowerCase();
  if (COMMON_WEAK_PASSWORDS.has(normalized)) issues.push('Senha muito comum');
  const emailPrefix = String(email || '').split('@')[0]?.toLowerCase();
  if (emailPrefix && emailPrefix.length >= 4 && normalized.includes(emailPrefix)) {
    issues.push('A senha não deve conter seu e-mail');
  }
  return { valid: issues.length === 0, issues };
}

export function generateSessionToken() {
  const raw = crypto.randomBytes(32).toString('base64url');
  return { raw, hash: hashToken(raw) };
}

export function hashToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken || '')).digest('hex');
}

export function timingSafeSecretMatch(provided, expected) {
  const a = Buffer.from(String(provided || ''), 'utf8');
  const b = Buffer.from(String(expected || ''), 'utf8');
  if (a.length === 0 || b.length === 0 || a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function signCrossChannelToken(payload, secret, ttlMs = 7 * 24 * 3600_000) {
  const data = {
    ...payload,
    exp: Date.now() + ttlMs
  };
  const body = Buffer.from(JSON.stringify(data), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', String(secret || 'dev-secret')).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export function verifyCrossChannelToken(token, secret) {
  const parts = String(token || '').split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', String(secret || 'dev-secret')).update(body).digest('base64url');
  if (!timingSafeSecretMatch(sig, expectedSig)) return null;
  try {
    const data = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!data || (data.exp && Date.now() > Number(data.exp))) return null;
    return data;
  } catch {
    return null;
  }
}

export function createRateLimiter({ windowMs = 60_000, max = 60, message = 'Muitas requisições. Aguarde um instante.' } = {}) {
  const buckets = new Map();
  return function rateLimiterMiddleware(req, res, next) {
    const now = Date.now();
    if (buckets.size > 5000) {
      for (const [k, v] of buckets.entries()) {
        if (now > v.resetAt) buckets.delete(k);
      }
    }
    const ip = req.headers['x-forwarded-for']?.toString().split(',')[0]?.trim() || req.socket.remoteAddress || 'unknown';
    const key = `${ip}:${req.baseUrl || ''}:${req.path || ''}`;
    const entry = buckets.get(key);
    if (!entry || now > entry.resetAt) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    entry.count += 1;
    if (entry.count > max) {
      res.setHeader('Retry-After', Math.ceil((entry.resetAt - now) / 1000));
      return res.status(429).json({ error: message });
    }
    return next();
  };
}

export function securityHeaders(req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self)');
  if (req.secure || req.headers['x-forwarded-proto'] === 'https') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  res.setHeader(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' https://accounts.google.com https://apis.google.com",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://accounts.google.com",
      "font-src 'self' https://fonts.gstatic.com data:",
      "img-src 'self' data: https: blob:",
      "media-src 'self' https: data: blob:",
      "frame-src 'self' https://accounts.google.com https://www.youtube.com https://www.youtube-nocookie.com https://player.vimeo.com",
      "connect-src 'self' https://viacep.com.br https://accounts.google.com https://oauth2.googleapis.com"
    ].join('; ')
  );
  next();
}

export const FIELD_LIMITS = {
  NAME: 80,
  EMAIL: 120,
  PASSWORD_MIN: 6,
  PASSWORD_MAX: 128,
  PHONE: 24,
  ADDRESS: 220,
  NOTES: 280,
  CHAT_MSG: 800,
  SEARCH: 80,
  TRACK_CODE: 24,
  COUPON_CODE: 24,
  PRODUCT_NAME: 90,
  PRODUCT_DESC: 500,
  PRODUCT_INGREDIENTS: 350,
  PORTION: 50,
  CATEGORY_NAME: 40,
  BANNER_TITLE: 90,
  BANNER_SUBTITLE: 220,
  BANNER_BTN: 36,
  BANNER_BADGE: 32,
  FINANCE_DESC: 140,
  FINANCE_CAT: 40,
  INVENTORY_REASON: 120,
  SOCIAL_CAPTION: 1500,
  URL: 500
};

export function sanitizeText(str, maxLen = 500) {
  return String(str ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLen);
}

export function sanitizeSafeUrl(url, maxLen = FIELD_LIMITS.URL) {
  const cleaned = String(url ?? '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
  if (!cleaned) return '';
  if (cleaned.startsWith('/')) return cleaned;
  if (/^https?:\/\//i.test(cleaned)) return cleaned;
  return '';
}

export function isValidEmail(email) {
  const clean = String(email || '').trim().toLowerCase();
  if (!clean || clean.length > FIELD_LIMITS.EMAIL) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean);
}

export function normalizePhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10 || digits.length === 11) return `55${digits}`;
  return digits.slice(0, 15);
}
