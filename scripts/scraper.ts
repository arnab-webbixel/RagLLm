import puppeteer from "puppeteer";

// scrape one page for clean text
export async function scrapeWebsite(url: string): Promise<string[]> {
  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();
  await page.goto(url, { waitUntil: "domcontentloaded" });

  // extract headings + paragraphs
  const data = await page.evaluate(() => {
    const texts: string[] = [];
    document.querySelectorAll("h1,h2,h3,p").forEach((el) => {
      const txt = el.textContent?.trim();
      if (txt) texts.push(txt);
    });
    return texts;
  });

  await browser.close();
  return data;
}

// helper to chunk text for embeddings
export function chunkText(texts: string[], chunkSize = 500): string[] {
  const chunks: string[] = [];
  let current: string[] = [];
  let len = 0;

  for (const t of texts) {
    if (len + t.length > chunkSize) {
      chunks.push(current.join(" "));
      current = [];
      len = 0;
    }
    current.push(t);
    len += t.length;
  }

  if (current.length > 0) chunks.push(current.join(" "));
  return chunks;
}
