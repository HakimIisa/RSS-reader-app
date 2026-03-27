import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth.js';
import { db } from '@/db/index.js';
import { userSavedArticles } from '@/db/schema.js';
import { eq, and, inArray } from 'drizzle-orm';
import { generateId } from 'better-auth';
import { headers } from 'next/headers';

async function getSession() {
  const h = await headers();
  return auth.api.getSession({ headers: h });
}

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const saved = await db
    .select({
      articleUrl: userSavedArticles.articleUrl,
      articleTitle: userSavedArticles.articleTitle,
      articleSource: userSavedArticles.articleSource,
    })
    .from(userSavedArticles)
    .where(eq(userSavedArticles.userId, session.user.id))
    .orderBy(userSavedArticles.savedAt);

  return NextResponse.json({ saved });
}

export async function POST(request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();

  // Bulk import: { articles: [{articleUrl, articleTitle, articleSource}] }
  if (body.articles) {
    const rows = body.articles
      .filter((a) => a.articleUrl)
      .map((a) => ({
        id: generateId(),
        userId: session.user.id,
        articleUrl: a.articleUrl,
        articleTitle: a.articleTitle || null,
        articleSource: a.articleSource || null,
        savedAt: new Date(),
      }));

    if (rows.length > 0) {
      // Insert, ignoring duplicates
      for (const row of rows) {
        const exists = await db
          .select({ id: userSavedArticles.id })
          .from(userSavedArticles)
          .where(
            and(
              eq(userSavedArticles.userId, session.user.id),
              eq(userSavedArticles.articleUrl, row.articleUrl)
            )
          );
        if (exists.length === 0) await db.insert(userSavedArticles).values(row);
      }
    }
    return NextResponse.json({ ok: true, count: rows.length });
  }

  // Toggle single article: { articleUrl, articleTitle, articleSource }
  const { articleUrl, articleTitle, articleSource } = body;
  if (!articleUrl) return NextResponse.json({ error: 'articleUrl required' }, { status: 400 });

  const existing = await db
    .select({ id: userSavedArticles.id })
    .from(userSavedArticles)
    .where(
      and(
        eq(userSavedArticles.userId, session.user.id),
        eq(userSavedArticles.articleUrl, articleUrl)
      )
    );

  if (existing.length > 0) {
    // Un-save
    await db
      .delete(userSavedArticles)
      .where(
        and(
          eq(userSavedArticles.userId, session.user.id),
          eq(userSavedArticles.articleUrl, articleUrl)
        )
      );
    return NextResponse.json({ saved: false });
  } else {
    // Save
    await db.insert(userSavedArticles).values({
      id: generateId(),
      userId: session.user.id,
      articleUrl,
      articleTitle: articleTitle || null,
      articleSource: articleSource || null,
      savedAt: new Date(),
    });
    return NextResponse.json({ saved: true });
  }
}
