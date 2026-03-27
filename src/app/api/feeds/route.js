import Parser from 'rss-parser';
import { NextResponse } from 'next/server';
import { z } from 'zod';

const parser = new Parser({
  timeout: 5000,
  headers: {
    Accept: 'application/rss+xml, application/xml, text/xml; q=0.1',
  },
});

// Zod schema for incoming request
const RequestSchema = z.object({
  feeds: z.array(z.string().url()),
});

// Zod schema to ensure raw items don't crash our UI
const ItemSchema = z.object({
  title: z.string().optional().default("Untitled"),
  link: z.string().url().optional().default("#"),
  pubDate: z.string().optional().default(new Date().toISOString()),
  contentSnippet: z.string().optional().default("No preview available."),
  source: z.string().optional().default("Unknown Source"),
});

// Simple in-memory cache to prevent rate limiting (1 minute TTL)
const cache = new Map();
const CACHE_TTL_MS = 60 * 1000;

export async function POST(req) {
  try {
    const body = await req.json();
    
    // 1. Validation
    const parsedData = RequestSchema.safeParse(body);
    if (!parsedData.success) {
      return NextResponse.json({ error: "Invalid feed URLs provided." }, { status: 400 });
    }
    
    const { feeds } = parsedData.data;
    if (feeds.length === 0) {
      return NextResponse.json({ items: [] });
    }

    // Checking cache key using sorted feeds to maximize cache hits
    const cacheKey = JSON.stringify([...feeds].sort());
    const cachedEntry = cache.get(cacheKey);
    
    if (cachedEntry && Date.now() - cachedEntry.timestamp < CACHE_TTL_MS) {
      return NextResponse.json({ items: cachedEntry.data, cached: true });
    }

    // 2. Fetching
    const fetchPromises = feeds.map(async (url) => {
      try {
        const feed = await parser.parseURL(url);
        return feed.items.map(item => ({
          ...item,
          source: feed.title || new URL(url).hostname,
        }));
      } catch (error) {
        console.error(`Error parsing feed ${url}:`, error);
        return []; // Ignore failing feeds gracefully
      }
    });

    const results = await Promise.allSettled(fetchPromises);
    
    // 3. Aggregating
    let allItems = [];
    results.forEach(result => {
      if (result.status === 'fulfilled') {
        allItems.push(...result.value);
      }
    });

    // 4. Transforming and Validating with Zod
    const sanitizedItems = allItems.map(item => {
      const validated = ItemSchema.safeParse({
        title: item.title,
        link: item.link,
        pubDate: item.isoDate || item.pubDate,
        contentSnippet: item.contentSnippet || item.content,
        source: item.source,
      });
      return validated.success ? validated.data : null;
    });

    // Remove any items that failed validation (should be null based on map)
    const filteredItems = sanitizedItems.filter(Boolean);

    // 5. Sorting globally by date
    const sortedItems = filteredItems.sort((a, b) => {
      return new Date(b.pubDate) - new Date(a.pubDate);
    });

    // 6. Caching
    cache.set(cacheKey, { timestamp: Date.now(), data: sortedItems });

    return NextResponse.json({ items: sortedItems, cached: false });
  } catch (error) {
    console.error("API Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
