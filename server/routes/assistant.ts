import { Request, Response } from "express";
import {
  generateAssistantReply,
  PortfolioKnowledgeLanguageModelProvider,
} from "../integrations/languageModelProvider.ts";
import { generatePortfolioAnswer } from "../../src/utils/portfolioAssistantEngine.ts";

/**
 * Authoritative deterministic answer generator grounded strictly in Sayam Mukherjee's
 * verified portfolio data. Handles all specific queries and multilingual requests cleanly.
 */
export function generateDeterministicAnswer(query: string): string {
  return generatePortfolioAnswer(query, null);
}

/**
 * Express Route Handler: POST /api/assistant/chat (with /api/assistant & /api/gemini/chat aliases)
 * Handles both SSE streaming and standard JSON responses using the provider-neutral
 * language-model boundary grounded in verified portfolio records.
 */
export async function assistantHandler(req: Request, res: Response) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { message, history, stream = true } = req.body ?? {};

  if (typeof message !== "string" || message.trim().length === 0) {
    return res.status(400).json({ error: "Message is required" });
  }

  if (message.length > 4000) {
    return res.status(413).json({ error: "Message is too long" });
  }

  const safeHistory = Array.isArray(history)
    ? history
        .filter(
          (entry: any) =>
            entry &&
            (entry.role === "user" || entry.role === "assistant") &&
            typeof entry.content === "string"
        )
        .slice(-12)
    : [];

  const result = await generateAssistantReply({
    message,
    history: safeHistory,
    stream: Boolean(stream),
  });

  if (stream) {
    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders?.();

    res.write(`data: ${JSON.stringify({ text: result.text })}\n\n`);
    res.write("data: [DONE]\n\n");
    return res.end();
  }

  return res.json({ text: result.text, provider: result.providerId });
}

export { PortfolioKnowledgeLanguageModelProvider };
