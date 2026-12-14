import type { Request, Response, NextFunction } from "express";
import { getDb, profilesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { readSession, sessionCookie, sessionSecret } from "../lib/session";

export interface AuthenticatedRequest extends Request {
  user?: typeof profilesTable.$inferSelect;
}

export function publicProfile(profile: typeof profilesTable.$inferSelect) {
  const { password, ...safe } = profile;
  return safe;
}

export async function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const secret = sessionSecret();
  const id = secret ? readSession(req.cookies?.[sessionCookie], secret) : null;
  if (id === null) {
    res.status(401).json({ error: "Please sign in again" });
    return;
  }

  try {
    const [profile] = await getDb().select().from(profilesTable).where(eq(profilesTable.id, id)).limit(1);
    if (!profile) {
      res.status(401).json({ error: "Please sign in again" });
      return;
    }
    req.user = profile;
    next();
  } catch {
    res.status(503).json({ error: "The account service is temporarily unavailable" });
  }
}
