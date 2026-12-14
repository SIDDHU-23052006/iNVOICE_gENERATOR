import { createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import type { Response } from "express";

const derive = promisify(scrypt);
const prefix = "scrypt-v1";
const sessionSeconds = 8 * 60 * 60;
export const sessionCookie = "yasi_session";
const bytes = (value: string) => Buffer.from(value, "utf8");
const constantEqual = (a: Buffer, b: Buffer) => a.length === b.length && timingSafeEqual(a, b);

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const key = await derive(password, salt, 64) as Buffer;
  return [prefix, salt.toString("hex"), key.toString("hex")].join("$");
}

export function needsPasswordUpgrade(stored: string) {
  return !stored.startsWith(prefix + "$");
}

export async function verifyPassword(password: string, stored: string) {
  if (needsPasswordUpgrade(stored)) return constantEqual(bytes(password), bytes(stored));
  const [, salt, key, extra] = stored.split("$");
  if (extra !== undefined || !/^[0-9a-f]{32}$/.test(salt) || !/^[0-9a-f]{128}$/.test(key)) return false;
  return constantEqual(await derive(password, Buffer.from(salt, "hex"), 64) as Buffer, Buffer.from(key, "hex"));
}

export function sessionSecret() {
  const secret = process.env.SESSION_SECRET;
  return secret && bytes(secret).length >= 32 ? secret : null;
}

const sign = (payload: string, secret: string) => createHmac("sha256", secret).update(payload).digest("base64url");

export function issueSession(res: Response, profileId: number, secret: string) {
  const payload = profileId + "." + (Math.floor(Date.now() / 1000) + sessionSeconds);
  res.cookie(sessionCookie, payload + "." + sign(payload, secret), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production" || process.env.VERCEL === "1",
    sameSite: "strict",
    path: "/api",
    maxAge: sessionSeconds * 1000,
  });
}

export function readSession(value: unknown, secret: string, now = Date.now()) {
  if (typeof value !== "string" || !/^\d{1,10}\.\d{10}\.[A-Za-z0-9_-]{43}$/.test(value)) return null;
  const [id, expiry, signature] = value.split(".");
  if (Number(id) < 1 || Number(expiry) <= Math.floor(now / 1000)) return null;
  return constantEqual(bytes(signature), bytes(sign(id + "." + expiry, secret))) ? Number(id) : null;
}
