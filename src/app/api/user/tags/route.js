import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth.js';
import { db } from '@/db/index.js';
import { userArticleTags } from '@/db/schema.js';
import { eq, and, inArray } from 'drizzle-orm';
import { generateId } from 'better-auth';
import { headers } from 'next/headers';

async function getSession() {
  const h = await headers();
  return auth.api.getSession({ headers: h });
}

// GET /api/user/tags?urls=url1,url2,...
export async function GET(request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const urlsParam = searchParams.get('urls');
  if (!urlsParam) return NextResponse.json({ tagsMapping: {} });

  const urls = urlsParam.split(',').filter(Boolean);
  if (urls.length === 0) return NextResponse.json({ tagsMapping: {} });

  const rows = await db
    .select({ articleUrl: userArticleTags.articleUrl, tags: userArticleTags.tags })
    .from(userArticleTags)
    .where(
      and(
        eq(userArticleTags.userId, session.user.id),
        inArray(userArticleTags.articleUrl, urls)
      )
    );

  const tagsMapping = {};
  for (const row of rows) {
    try {
      tagsMapping[row.articleUrl] = JSON.parse(row.tags);
    } catch {
      tagsMapping[row.articleUrl] = [];
    }
  }

  return NextResponse.json({ tagsMapping });
}

// POST /api/user/tags  body: { tagsMapping: { [url]: string[] } }
export async function POST(request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { tagsMapping } = await request.json();
  if (!tagsMapping) return NextResponse.json({ error: 'tagsMapping required' }, { status: 400 });

  const now = new Date();

  for (const [articleUrl, tags] of Object.entries(tagsMapping)) {
    const existing = await db
      .select({ id: userArticleTags.id })
      .from(userArticleTags)
      .where(
        and(
          eq(userArticleTags.userId, session.user.id),
          eq(userArticleTags.articleUrl, articleUrl)
        )
      );

    if (existing.length > 0) {
      await db
        .update(userArticleTags)
        .set({ tags: JSON.stringify(tags), updatedAt: now })
        .where(
          and(
            eq(userArticleTags.userId, session.user.id),
            eq(userArticleTags.articleUrl, articleUrl)
          )
        );
    } else {
      await db.insert(userArticleTags).values({
        id: generateId(),
        userId: session.user.id,
        articleUrl,
        tags: JSON.stringify(tags),
        updatedAt: now,
      });
    }
  }

  return NextResponse.json({ ok: true });
}
