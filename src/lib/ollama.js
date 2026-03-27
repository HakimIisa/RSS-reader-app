import { spawn } from 'child_process';

export const OllamaService = {
  checkStatus: async () => {
    try {
      const res = await fetch('http://127.0.0.1:11434/');
      return res.status === 200;
    } catch {
      return false;
    }
  },

  spawnOllama: async () => {
    return new Promise((resolve, reject) => {
      console.log("Spawning Ollama process in detached frame...");
      const ollamaProcess = spawn('ollama', ['serve'], {
        detached: true,
        stdio: 'ignore'
      });
      ollamaProcess.unref();

      // Wait briefly for the daemon process to bind to its port
      setTimeout(async () => {
        const isUp = await OllamaService.checkStatus();
        if (isUp) {
          console.log("Ollama successfully spawned.");
          resolve(true);
        } else {
          reject(new Error("Spawned Ollama but status check failed."));
        }
      }, 3000);
    });
  },

  getModels: async () => {
    try {
      const res = await fetch('http://127.0.0.1:11434/api/tags');
      if (!res.ok) return [];
      const data = await res.json();
      return data.models.map(m => m.name);
    } catch (e) {
      console.error("Failed to fetch Ollama models:", e);
      return [];
    }
  },

  generateTags: async (articleText, model = 'llama3') => {
    const prompt = `
You are a news categorizer. Analyze the following articles and assign 1 to 2 concise, broad category tags to each (e.g., Tech, Finance, AI, Politics, Science). 
Return ONLY a valid JSON object mapping the article ID to an array of string tags. Do not include markdown formatting, backticks, or explanations.

Articles:
${articleText}
`;
    const res = await fetch('http://127.0.0.1:11434/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: model,
        prompt: prompt,
        stream: false,
        format: "json"
      })
    });
    
    if (!res.ok) throw new Error("Ollama tags generation failed.");
    const data = await res.json();
    return JSON.parse(data.response);
  },

  generateDailyReport: async (articles, model = 'llama3') => {
    const payloadPrompt = articles.map(a => `- ${a.title}: ${a.contentSnippet}`).join("\n");
    
    const prompt = `
You are an expert news analyst preparing a concise Daily Briefing. 
Analyze the following latest news and write a cohesive, well-structured, entirely professional daily summary report.
Do not list them individually; synthesize the trends and major events into 2-3 readable paragraphs. Use markdown for bolding key entities.

News Items:
${payloadPrompt}
`;

    const res = await fetch('http://127.0.0.1:11434/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: model,
        prompt: prompt,
        stream: false
      })
    });

    if (!res.ok) throw new Error("Ollama report generation failed.");
    const data = await res.json();
    return data.response;
  }
};
