import { Firecrawl } from "firecrawl";

const firecrawl = new Firecrawl();

export interface WebSearchResult {
  url: string;
  title: string;
  description: string;
  category?: string;
  highlights?: string[];
}

export const toolWebSearch = async (query: string) => {
  const result = await firecrawl.search(query, {
    limit: 10,
    sources: ["web"],
  });

  return (result.web ?? []).map((item: any) => ({
    title: item.title,
    url: item.url,
    description: item.description,
    category: item.category,
    highlights: item.highlights,
  }));
};

export const toolWebScrap = async (url: string) => {
  const result = await firecrawl.scrape(url, {
    formats: ["markdown"],
  });

  return {
    url,
    markdown: result.markdown,
    metadata: result.metadata,
  };
};
