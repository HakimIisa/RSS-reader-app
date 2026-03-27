import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth.js';
import { db } from '@/db/index.js';
import { userFeeds } from '@/db/schema.js';
import { eq, and } from 'drizzle-orm';
import { generateId } from 'better-auth';
import { headers } from 'next/headers';

async function getSession(request) {
  const h = await headers();
  return auth.api.getSession({ headers: h });
}

export async function GET(request) {
  const session = await getSession(request);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const feeds = await db
    .select({ feedUrl: userFeeds.feedUrl })
    .from(userFeeds)
    .where(eq(userFeeds.userId, session.user.id))
    .orderBy(userFeeds.addedAt);

  return NextResponse.json({ feeds: feeds.map((f) => f.feedUrl) });
}

export async function POST(request) {
  const session = await getSession(request);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { feedUrl } = await request.json();
  if (!feedUrl) return NextResponse.json({ error: 'feedUrl required' }, { status: 400 });

  // Check for duplicate
  const existing = await db
    .select({ id: userFeeds.id })
    .from(userFeeds)
    .where(and(eq(userFeeds.userId, session.user.id), eq(userFeeds.feedUrl, feedUrl)));

  if (existing.length > 0) {
    return NextResponse.json({ error: 'Feed already added' }, { status: 409 });
  }

  await db.insert(userFeeds).values({
    id: generateId(),
    userId: session.user.id,
    feedUrl,
    addedAt: new Date(),
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(request) {
  const session = await getSession(request);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { feedUrl } = await request.json();
  if (!feedUrl) return NextResponse.json({ error: 'feedUrl required' }, { status: 400 });

  await db
    .delete(userFeeds)
    .where(and(eq(userFeeds.userId, session.user.id), eq(userFeeds.feedUrl, feedUrl)));

  return NextResponse.json({ ok: true });
}
