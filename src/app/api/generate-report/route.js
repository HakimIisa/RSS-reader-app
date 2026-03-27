import { NextResponse } from 'next/server';
import { OllamaService } from '@/lib/ollama';

export async function POST(req) {
  try {
    const { articles, tags } = await req.json();
    if (!articles || articles.length === 0) {
      return NextResponse.json({ error: "No articles provided for the report." }, { status: 400 });
    }

    try {
      const isRunning = await OllamaService.checkStatus();
      if (!isRunning) await OllamaService.spawnOllama();
      const availableModels = await OllamaService.getModels();
      const modelToUse = availableModels.find(m => m.includes("llama3")) || availableModels[0] || "llama3";

      if (tags && tags.length > 0) {
        articles.push({ title: "User Interest Context", contentSnippet: `Focus specifically on evaluating aspects related to these topics: ${tags.join(", ")}.` });
      }

      const report = await OllamaService.generateDailyReport(articles, modelToUse);
      return NextResponse.json({ report });
    } catch(error) {
      console.warn("Ollama unavailable. Falling back to mock report.", error.message);
      const activeTagsStr = tags && tags.length > 0 ? tags.join(", ") : "Technology and General News";
      const mockReport = `### Aura Daily Briefing (Simulated)\n\nToday's tracked stories heavily feature major cascading developments prominently within **${activeTagsStr}**. We note aggressive industry shifts as organizations implement broad-scale restructuring elements while optimizing foundational environments.\n\n*(Note: This is a robust UI fallback generated because your local Ollama daemon was inaccessible. To test genuine analysis, verify 'ollama serve' is active on your host).*`;
      return NextResponse.json({ report: mockReport });
    }
  } catch (error) {
    console.error("Report Generation Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
