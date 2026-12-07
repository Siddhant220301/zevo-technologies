import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { cookies, headers } from "next/headers";
import { LOCAL_DATA_DIR } from "@/lib/cms/localPaths";

const DATA_DIR = LOCAL_DATA_DIR;
const ADMIN_FILE = path.join(DATA_DIR, "admin.json");
const SECRET_FILE = path.join(DATA_DIR, ".session-secret");
export const LOCAL_SESSION_COOKIE = "zevo-local-session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

async function getSessionSecret() {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const existing = (await fs.readFile(SECRET_FILE, "utf8")).trim();
    if (existing.length >= 32) return existing;
  } catch {
    // Generate once
  }
  const secret = crypto.randomBytes(32).toString("hex");
  await fs.writeFile(SECRET_FILE, secret, "utf8");
  return secret;
}

function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function verifyPasswordHash(password, stored) {
  const [salt, expectedHex] = String(stored || "").split(":");
  if (!salt || !expectedHex) return false;
  const actual = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, "hex");
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

function safeEqualString(a, b) {
  const bufA = Buffer.from(String(a || ""), "utf8");
  const bufB = Buffer.from(String(b || ""), "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function readLocalAdminRecord() {
  try {
    const raw = await fs.readFile(ADMIN_FILE, "utf8");
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function hasLocalAdminConfigured() {
  const envEmail = (process.env.ADMIN_EMAIL || "").trim();
  const envPass = (process.env.ADMIN_PASSWORD || "").trim();
  if (envEmail && envPass) return true;
  const record = await readLocalAdminRecord();
  return Boolean(record && record.email && record.passwordHash);
}

export async function createFirstLocalAdmin(email, password) {
  const already = await hasLocalAdminConfigured();
  if (already) {
    return { ok: false, error: "An admin account already exists. Please sign in." };
  }
  const cleanEmail = String(email || "").trim().toLowerCase();
  const cleanPass = String(password || "");
  if (!cleanEmail.includes("@")) {
    return { ok: false, error: "Please enter a valid email address." };
  }
  if (cleanPass.length < 6) {
    return { ok: false, error: "Password must be at least 6 characters." };
  }

  await fs.mkdir(DATA_DIR, { recursive: true });
  const record = {
    id: crypto.randomUUID(),
    email: cleanEmail,
    display_name: "Local Admin",
    role: "owner",
    passwordHash: hashPassword(cleanPass),
    created_at: new Date().toISOString(),
  };
  await fs.writeFile(ADMIN_FILE, JSON.stringify(record, null, 2), "utf8");
  await issueLocalSessionCookie({ id: record.id, email: record.email, display_name: record.display_name, role: record.role });
  return { ok: true, admin: record };
}

export async function verifyLocalAdminCredentials(email, password) {
  const cleanEmail = String(email || "").trim().toLowerCase();
  const cleanPass = String(password || "");

  const envEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const envPass = (process.env.ADMIN_PASSWORD || "").trim();

  if (envEmail && envPass) {
    if (safeEqualString(cleanEmail, envEmail) && safeEqualString(cleanPass, envPass)) {
      const admin = { id: "env-admin", email: envEmail, display_name: "Studio Admin", role: "owner" };
      await issueLocalSessionCookie(admin);
      return { ok: true, admin };
    }
    return { ok: false, error: "Invalid email or password." };
  }

  const record = await readLocalAdminRecord();
  if (!record) {
    return { ok: false, error: "No admin account has been created yet." };
  }

  if (!safeEqualString(cleanEmail, record.email.toLowerCase()) || !verifyPasswordHash(cleanPass, record.passwordHash)) {
    return { ok: false, error: "Invalid email or password." };
  }

  const admin = {
    id: record.id,
    email: record.email,
    display_name: record.display_name || "Local Admin",
    role: record.role || "owner",
  };
  await issueLocalSessionCookie(admin);
  return { ok: true, admin };
}

async function signPayload(payloadB64) {
  const secret = await getSessionSecret();
  return crypto.createHmac("sha256", secret).update(payloadB64).digest("base64url");
}

export async function issueLocalSessionCookie(admin) {
  const payload = {
    id: admin.id,
    email: admin.email,
    display_name: admin.display_name,
    role: admin.role,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = await signPayload(payloadB64);
  const token = `${payloadB64}.${sig}`;
  const cookieStore = await cookies();
  const hdrs = await headers();
  const isHttps = hdrs.get("x-forwarded-proto") === "https";
  cookieStore.set(LOCAL_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: isHttps,
    maxAge: SESSION_TTL_MS / 1000,
  });
}

export async function verifyLocalTokenString(token) {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, sig] = parts;
  const expectedSig = await signPayload(payloadB64);
  if (!safeEqualString(sig, expectedSig)) return null;

  try {
    const payload = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8"));
    if (!payload?.email || !payload?.exp || Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function getLocalAdminFromCookies() {
  const cookieStore = await cookies();
  const token = cookieStore.get(LOCAL_SESSION_COOKIE)?.value;
  return verifyLocalTokenString(token);
}

export async function clearLocalSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(LOCAL_SESSION_COOKIE);
}
