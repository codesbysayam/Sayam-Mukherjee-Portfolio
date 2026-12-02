import fs from "fs";
import path from "path";
import { generatePortfolioAnswer } from "../../src/utils/portfolioAssistantEngine.ts";
import type {
  LanguageModelProvider,
  LanguageModelRequest,
  LanguageModelResponse,
} from "./languageModelTypes.ts";

function getLiveGitHubSummary(): any {
  try {
    const paths = [
      path.join(process.cwd(), "public", "data", "github.json"),
      path.join(process.cwd(), "public", "github-data.json"),
    ];
    for (const p of paths) {
      if (fs.existsSync(p)) {
        const raw = fs.readFileSync(p, "utf8");
        const parsed = JSON.parse(raw);
        if (parsed?.profile) {
          return {
            username: parsed.profile.login || "codesbysayam",
            publicRepos: parsed.publicRepos ?? parsed.profile.public_repos ?? 11,
            followers: parsed.profile.followers ?? 1,
            following: parsed.profile.following ?? 0,
            totalStars: parsed.totalStars ?? parsed.stats?.totalStars ?? 6,
            totalForks: parsed.totalForks ?? parsed.stats?.totalForks ?? 0,
            repositories: Array.isArray(parsed.repositories)
              ? parsed.repositories.slice(0, 11).map((r: any) => ({
                  name: r.name,
                  description: r.description,
                  language: r.language,
                  stars: r.stars ?? r.stargazers_count ?? 0,
                  forks: r.forks ?? r.forks_count ?? 0,
                  url: r.url ?? r.html_url,
                  updatedAt: r.updatedAt ?? r.updated_at,
                }))
              : [],
            syncedAt: parsed.syncedAt,
          };
        }
      }
    }
  } catch {
    // Continue cleanly with bundled verified data
  }
  return null;
}

export class PortfolioKnowledgeLanguageModelProvider implements LanguageModelProvider {
  readonly id = "portfolio-knowledge-engine";

  async generateReply(request: LanguageModelRequest): Promise<LanguageModelResponse> {
    const liveStats = getLiveGitHubSummary();
    const text = generatePortfolioAnswer(request.message, liveStats);
    return {
      text,
      providerId: this.id,
    };
  }
}

const defaultProvider = new PortfolioKnowledgeLanguageModelProvider();

export function getDefaultLanguageModelProvider(): LanguageModelProvider {
  return defaultProvider;
}

export async function generateAssistantReply(
  request: LanguageModelRequest
): Promise<LanguageModelResponse> {
  return defaultProvider.generateReply(request);
}
