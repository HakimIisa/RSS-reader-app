/**
 * Provisions the first admin user account directly in the database.
 * Run with: npx tsx src/db/seed.js
 *
 * Customize via env vars:
 *   SEED_EMAIL    (default: admin@aura.local)
 *   SEED_PASSWORD (default: change-me-immediately)
 *   SEED_NAME     (default: Admin)
 */

import { db } from './index.js';
import { user, account } from './schema.js';
import { eq } from 'drizzle-orm';
import { hashPassword } from 'better-auth/crypto';
import { generateId } from 'better-auth';

const EMAIL = process.env.SEED_EMAIL || 'admin@aura.local';
const PASSWORD = process.env.SEED_PASSWORD || 'change-me-immediately';
const NAME = process.env.SEED_NAME || 'Admin';

async function main() {
  // Check if user already exists
  const existing = await db.select().from(user).where(eq(user.email, EMAIL));
  if (existing.length > 0) {
    console.log(`User ${EMAIL} already exists. Skipping.`);
    process.exit(0);
  }

  const now = new Date();
  const userId = generateId();
  const accountId = generateId();
  const hashedPassword = await hashPassword(PASSWORD);

  // Insert user
  await db.insert(user).values({
    id: userId,
    name: NAME,
    email: EMAIL,
    emailVerified: true,
    image: null,
    createdAt: now,
    updatedAt: now,
    role: 'admin',
    banned: false,
    banReason: null,
    banExpires: null,
  });

  // Insert account (credential provider)
  await db.insert(account).values({
    id: accountId,
    accountId: userId,
    providerId: 'credential',
    userId: userId,
    password: hashedPassword,
    createdAt: now,
    updatedAt: now,
  });

  console.log(`✓ Created admin user: ${EMAIL}`);
  console.log(`  Password: ${PASSWORD}`);
  console.log(`  Change your password after first login.`);
}

main().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
