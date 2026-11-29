import { FirecrawlClient } from "firecrawl";

const client = new FirecrawlClient();

export interface WebSearchResult {
  url: string;
  title: string;
  description: string;
}

export const searchWeb = async (query: string, limit: number = 5): Promise<WebSearchResult[]> => {
  const data = await client.search(query, { limit });

  return (data.web ?? [])
    .slice(0, limit)
    .map((r) => ({
      url: r.url ?? "",
      title: r.title ?? "",
      description: r.description ?? "",
    }))
    .filter((r) => r.url);
};
