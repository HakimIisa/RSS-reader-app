import { NextResponse } from 'next/server';
import { OllamaService } from '@/lib/ollama';
import { auth } from '@/lib/auth.js';
import { db } from '@/db/index.js';
import { userArticleTags } from '@/db/schema.js';
import { eq, and } from 'drizzle-orm';
import { generateId } from 'better-auth';
import { headers } from 'next/headers';

function generateMockTags(title) {
  const commonTags = ["Technology", "AI", "Shopping", "Fitness", "Debate", "Open-source", "Hardware", "Policy", "Science", "Startup"];
  let hash = 0;
  for (let i = 0; i < title.length; i++) hash = title.charCodeAt(i) + ((hash << 5) - hash);
  const count = (Math.abs(hash) % 2) + 2;
  const tags = [];
  for (let i = 0; i < count; i++) {
    const tag = commonTags[Math.abs(hash + i * 13) % commonTags.length];
    if (!tags.includes(tag)) tags.push(tag);
  }
  return tags;
}

export async function POST(req) {
  try {
    const h = await headers();
    const session = await auth.api.getSession({ headers: h });
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { articles } = await req.json();
    if (!articles || articles.length === 0) {
      return NextResponse.json({ tagsMapping: {} });
    }

    // Check which articles already have cached tags in DB
    const urls = articles.map((a) => a.link);
    const cachedRows = await db
      .select({ articleUrl: userArticleTags.articleUrl, tags: userArticleTags.tags })
      .from(userArticleTags)
      .where(eq(userArticleTags.userId, session.user.id));

    const cachedMap = {};
    for (const row of cachedRows) {
      if (urls.includes(row.articleUrl)) {
        try { cachedMap[row.articleUrl] = JSON.parse(row.tags); } catch { /* skip */ }
      }
    }

    const untagged = articles.filter((a) => !cachedMap[a.link]);
    let newTagsMapping = {};

    if (untagged.length > 0) {
      const payloadPrompt = untagged
        .map((a) => `ID: ${a.link}\nTitle: ${a.title}\nSnippet: ${a.contentSnippet}`)
        .join('\n\n');

      try {
        const isRunning = await OllamaService.checkStatus();
        if (!isRunning) await OllamaService.spawnOllama();
        const availableModels = await OllamaService.getModels();
        const modelToUse = availableModels.find((m) => m.includes('llama3')) || availableModels[0] || 'llama3';
        newTagsMapping = await OllamaService.generateTags(payloadPrompt, modelToUse);
      } catch (error) {
        console.warn('Ollama unavailable, using mock tags.', error.message);
        untagged.forEach((a) => {
          newTagsMapping[a.link] = generateMockTags(a.title);
        });
      }

      // Persist new tags to DB
      const now = new Date();
      for (const [articleUrl, tags] of Object.entries(newTagsMapping)) {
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
    }

    const tagsMapping = { ...cachedMap, ...newTagsMapping };
    return NextResponse.json({ tagsMapping });
  } catch (error) {
    console.error('Analyze Tags Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
