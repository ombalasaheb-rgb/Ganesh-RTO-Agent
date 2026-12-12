import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { eq, or, sql } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';
import { runWithRetry } from '../shared/scaleGuard.ts';

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  adminRecord?: typeof users.$inferSelect;
}

// Short 30-second cache of verified admin records to eliminate redundant DB round-trips during rapid admin work
const ADMIN_CACHE_TTL_MS = 30_000;
const verifiedAdminCache = new Map<
  string,
  { expiresAt: number; record: typeof users.$inferSelect }
>();

function getAllowedAdminEmails(): Set<string> {
  const configured = (process.env['ADMIN_EMAILS'] || 'ombalasaheb@gmail.com')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return new Set(configured);
}

export const requireAdminAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: Admin sign-in required.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token || token.length > 4096) {
    res.status(401).json({ error: 'Unauthorized: Invalid token.' });
    return;
  }

  let decoded: DecodedIdToken;
  try {
    decoded = await adminAuth.verifyIdToken(token);
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    res.status(401).json({ error: 'Unauthorized: Invalid or expired session.' });
    return;
  }

  const email = (decoded.email || '').toLowerCase();
  if (email && decoded.email_verified === false) {
    res.status(403).json({ error: 'Admin Google account email must be verified.' });
    return;
  }

  const cached = verifiedAdminCache.get(decoded.uid);
  if (cached && cached.expiresAt > Date.now() && cached.record.role === 'admin') {
    req.user = decoded;
    req.adminRecord = cached.record;
    next();
    return;
  }

  const allowed = getAllowedAdminEmails();

  try {
    // Indexed targeted lookup instead of loading the entire users table on every request
    const matchedRows = await runWithRetry(() =>
      db
        .select()
        .from(users)
        .where(email ? or(eq(users.uid, decoded.uid), sql`lower(${users.email}) = ${email}`) : eq(users.uid, decoded.uid))
        .limit(2),
    );
    const existingMatch = matchedRows[0];

    let isAllowed =
      Boolean(email && allowed.has(email)) ||
      Boolean(existingMatch && existingMatch.role === 'admin');

    // Allow first-ever admin bootstrap only when the users table is completely empty
    if (!isAllowed) {
      const countRows = await runWithRetry(() =>
        db.select({ cnt: sql<number>`count(*)::int` }).from(users),
      );
      if ((countRows[0]?.cnt ?? 0) === 0) {
        isAllowed = true;
      }
    }

    if (!isAllowed) {
      res.status(403).json({
        error: 'Access restricted to authorized Viraj Online Services admin accounts.',
      });
      return;
    }

    const [upserted] = await runWithRetry(() =>
      db
        .insert(users)
        .values({
          uid: decoded.uid,
          email: email || `${decoded.uid}@admin.local`,
          name: decoded.name || 'Ganesh Kamble',
          role: 'admin',
        })
        .onConflictDoUpdate({
          target: users.uid,
          set: {
            email: email || `${decoded.uid}@admin.local`,
            name: decoded.name || 'Ganesh Kamble',
          },
        })
        .returning(),
    );

    verifiedAdminCache.set(decoded.uid, {
      record: upserted,
      expiresAt: Date.now() + ADMIN_CACHE_TTL_MS,
    });

    req.user = decoded;
    req.adminRecord = upserted;
    next();
  } catch (error) {
    console.error('Admin verification database error:', error);
    res.status(500).json({ error: 'Unable to verify admin access right now.' });
  }
};

export async function getUserByUid(uid: string) {
  const rows = await runWithRetry(() =>
    db.select().from(users).where(eq(users.uid, uid)).limit(1),
  );
  return rows[0] ?? null;
}
