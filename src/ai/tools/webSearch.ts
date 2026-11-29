import { FirecrawlClient } from "firecrawl";
import type { WebSearchResult } from "../../services/firecrawlService.js";

const client = new FirecrawlClient();

/**
 * Search the web for a single query. Returns up to 5 results.
 */
export const toolWebSearch = async (query: string): Promise<WebSearchResult[]> => {
  const data = await client.search(query, { limit: 5 });

  return (data.web ?? [])
    .slice(0, 5)
    .map((r) => ({
      url: r.url ?? "",
      title: r.title ?? "",
      description: r.description ?? "",
    }))
    .filter((r) => r.url);
};

/**
 * Scrape and return the main markdown content from a URL.
 */
export const toolScrapeUrl = async (url: string): Promise<string> => {
  const result = await client.scrapeUrl(url, { formats: ["markdown"] });
  const markdown = (result as { markdown?: string }).markdown ?? "";
  return markdown.slice(0, 8000); // cap at 8k chars to avoid context blowup
};
