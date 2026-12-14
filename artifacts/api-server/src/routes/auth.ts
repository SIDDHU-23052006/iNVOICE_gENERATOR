import { Router } from "express";
import { getDb, profilesTable, preferencesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { hashPassword, issueSession, needsPasswordUpgrade, sessionSecret, verifyPassword } from "../lib/session";
import { publicProfile } from "../middlewares/auth";
import { logger } from "../lib/logger";

const router = Router();

router.use("/auth", (_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});

router.post("/auth/signup", async (req, res) => {
  const { type, name, email, password, contactName, country, state, city } = req.body ?? {};
  if (typeof email !== "string" || !email.trim() || typeof name !== "string" || !name.trim() ||
      typeof password !== "string" || password.length < 6 || password.length > 256 ||
      (type !== "organization" && type !== "individual")) {
    res.status(400).json({ error: "Check the name, email, account type and password" });
    return;
  }

  const secret = sessionSecret();
  if (!secret) {
    logger.error("SESSION_SECRET must be configured before enabling accounts");
    res.status(503).json({ error: "The account service is temporarily unavailable" });
    return;
  }

  try {
    const db = getDb();
    const address = email.trim();
    const [profile] = await db.insert(profilesTable).values({
      email: address, password: await hashPassword(password), type, name: name.trim(),
      contactName, country, state, city,
    }).onConflictDoNothing({ target: profilesTable.email }).returning();

    if (!profile) {
      res.status(409).json({ error: "A user with this email already exists" });
      return;
    }
    await db.insert(preferencesTable).values({ profileId: profile.id });
    issueSession(res, profile.id, secret);
    res.json(publicProfile(profile));
  } catch {
    logger.error("Signup could not access the account database");
    res.status(503).json({ error: "The account service is temporarily unavailable" });
  }
});

router.post("/auth/signin", async (req, res) => {
  const { email, password } = req.body ?? {};
  if (typeof email !== "string" || !email.trim() || typeof password !== "string" ||
      !password || password.length > 256) {
    res.status(400).json({ error: "Email and password are required" });
    return;
  }

  const secret = sessionSecret();
  if (!secret) {
    logger.error("SESSION_SECRET must be configured before enabling accounts");
    res.status(503).json({ error: "The account service is temporarily unavailable" });
    return;
  }

  try {
    const db = getDb();
    const [profile] = await db.select().from(profilesTable).where(eq(profilesTable.email, email.trim())).limit(1);
    if (!profile || !await verifyPassword(password, profile.password)) {
      res.status(401).json({ error: "Invalid email or password" });
      return;
    }
    if (needsPasswordUpgrade(profile.password)) {
      await db.update(profilesTable).set({ password: await hashPassword(password) }).where(eq(profilesTable.id, profile.id));
    }
    // Also recover accounts whose earlier signup saved the profile but not its defaults.
    await db.insert(preferencesTable).values({ profileId: profile.id }).onConflictDoNothing();
    issueSession(res, profile.id, secret);
    res.json(publicProfile(profile));
  } catch {
    logger.error("Sign-in could not access the account database");
    res.status(503).json({ error: "The account service is temporarily unavailable" });
  }
});

export default router;
