const { chromium } = require('playwright');
const { JSDOM } = require('jsdom');
const axios = require('axios');
const cheerio = require('cheerio');
const { Pinecone } = require("@pinecone-database/pinecone");
const dotenv = require("dotenv");

// Load environment variables from the .env file
dotenv.config();

// Initializes the Pinecone client and creates a connection to the specified index.
const pinecone = new Pinecone({
  apiKey: process.env.PINECONE_API_KEY,
});

const index = pinecone.Index(process.env.PINECONE_INDEX);

// Generates a vector embedding for a given text using the Jina AI embeddings API.
async function getEmbedding(text) {
  try {
    const response = await axios.post(
      "https://api.jina.ai/v1/embeddings",
      {
        input: text,
        model: "jina-embeddings-v3"
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.JINA_API_KEY}`,
          "Content-Type": "application/json"
        }
      }
    );
    return response.data.data[0].embedding;
  } catch (error) {
    console.error("Error generating embedding:", error.response?.data || error.message);
    throw new Error("Failed to generate embedding.");
  }
}

// Queries the Pinecone index with a vector to find the top k most similar matches.
async function retrieveTopK(vector, topK = 4) {
  try {
    const res = await index.query({ vector, topK, includeMetadata: true });
    return res.matches ?? [];
  } catch (error) {
    console.error("Error retrieving top K matches from Pinecone:", error.response?.data || error.message);
    throw new Error("Failed to retrieve top K matches from Pinecone.");
  }
}

class AdvancedScraper {
  constructor(config = {}) {
    this.config = {
      usePlaywright: true,
      useJSDOM: true,
      useCheerio: true,
      timeout: 30000,
      maxArticles: 50,
      minTextLength: 100,
      ...config,
    };
  }

  // Use dynamic imports for ES Modules like fetch-blob
  async polyfillFileAndBlob() {
    const { default: Blob } = await import('fetch-blob');
    const { File } = await import('fetch-blob/file.js');
    global.File = File;
    global.Blob = Blob;
  }

  cleanText(text) {
    return text.replace(/\s+/g, ' ').replace(/\n+/g, ' ').trim().substring(0, 3000);
  }

  extractMetadata(element, document) {
    const metadata = {};
    const authorSelectors = ['.author', '.byline', '[rel="author"]', '.post-author', '.writer'];
    for (const selector of authorSelectors) {
      const authorEl = element.querySelector ? element.querySelector(selector) : document?.querySelector(selector);
      if (authorEl?.textContent?.trim()) {
        metadata.author = authorEl.textContent.trim();
        break;
      }
    }
    const dateSelectors = ['.date', '.published', '.post-date', 'time', '[datetime]', '.timestamp'];
    for (const selector of dateSelectors) {
      const dateEl = element.querySelector ? element.querySelector(selector) : document?.querySelector(selector);
      if (dateEl) {
        const dateText = dateEl.textContent?.trim() || dateEl.getAttribute('datetime');
        if (dateText) {
          metadata.publishedDate = dateText;
          break;
        }
      }
    }
    return metadata;
  }

  async scrapeWithPlaywright(url) {
    if (!this.config.usePlaywright) return [];
    console.log('🎭 Trying Playwright scraper...');
    const browser = await chromium.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });
    const context = await browser.newContext({
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    });
    const page = await context.newPage();
    try {
      await page.goto(url, { waitUntil: 'networkidle', timeout: this.config.timeout });
      // Expanded selector list for more robust scraping
      const allSelectors = 'article, .post, .entry, [class*="article"], main, .content, .main-content, .body-text, [role="main"]';
      await page.waitForSelector(allSelectors, { timeout: 10000 });
      const articles = await page.evaluate((minLength, allSelectors) => {
        const selectors = allSelectors.split(',').map(s => s.trim());
        for (const selector of selectors) {
          const elements = document.querySelectorAll(selector);
          if (elements.length === 0) continue;
          return Array.from(elements)
            .map((el, idx) => {
              const titleEl = el.querySelector('h1, h2, h3, .title, .headline, .entry-title');
              const title = titleEl?.textContent?.trim() || `Article ${idx + 1}`;
              const linkEl = el.querySelector('a[href]');
              const url = linkEl?.href || window.location.href;
              const textEls = el.querySelectorAll('p, .content, .excerpt, .description');
              const text = Array.from(textEls)
                .map((p) => p.textContent?.trim())
                .filter(Boolean)
                .join(' ');
              const imgEl = el.querySelector('img[src]');
              const imageUrl = imgEl?.src || '';
              const tagEls = el.querySelectorAll('.tag, .category, .tags a');
              const tags = Array.from(tagEls)
                .map((tag) => tag.textContent?.trim())
                .filter(Boolean);
              const authorEl = el.querySelector('.author, .byline, [rel="author"]');
              const author = authorEl?.textContent?.trim() || '';
              const dateEl = el.querySelector('.date', '.published', 'time', '[datetime]');
              const publishedDate = dateEl?.textContent?.trim() || dateEl?.getAttribute('datetime') || '';
              return {
                title,
                url,
                text: text.substring(0, 3000),
                description: text.substring(0, 200),
                imageUrl,
                tags,
                author,
                publishedDate,
                wordCount: text.split(' ').length,
              };
            })
            .filter((article) => article.text.length >= minLength && !article.title.toLowerCase().includes('cookie'));
        }
        return [];
      }, this.config.minTextLength || 100, allSelectors);
      console.log(`🎭 Playwright found ${articles.length} articles`);
      return articles;
    } catch (error) {
      console.error('❌ Playwright error:', error);
      return [];
    } finally {
      await browser.close();
    }
  }

  async scrapeWithJSDOM(url) {
    if (!this.config.useJSDOM) return [];
    console.log('🌐 Trying JSDOM scraper...');
    try {
      const response = await axios.get(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        },
        timeout: this.config.timeout,
      });
      const dom = new JSDOM(response.data);
      const document = dom.window.document;
      const selectors = ['article', '.post', '.entry', '.blog-post', '.content-item', '[class*="article"]', '[class*="post"]'];
      for (const selector of selectors) {
        const elements = document.querySelectorAll(selector);
        if (elements.length === 0) continue;
        const articles = Array.from(elements)
          .map((el, idx) => {
            const titleEl = el.querySelector('h1, h2, h3, .title, .headline');
            const title = titleEl?.textContent?.trim() || `Article ${idx + 1}`;
            const linkEl = el.querySelector('a[href]');
            const articleUrl = linkEl?.href ? new URL(linkEl.href, url).href : url;
            const textEls = el.querySelectorAll('p, .content, .excerpt');
            const text = this.cleanText(
              Array.from(textEls)
                .map((p) => p.textContent?.trim())
                .filter(Boolean)
                .join(' ')
            );
            const imgEl = el.querySelector('img[src]');
            const imageUrl = imgEl?.src ? new URL(imgEl.src, url).href : '';
            const metadata = this.extractMetadata(el);
            return {
              title,
              url: articleUrl,
              text,
              description: text.substring(0, 200),
              imageUrl,
              wordCount: text.split(' ').length,
              ...metadata,
            };
          })
          .filter((article) => article.text.length >= (this.config.minTextLength || 100));
        if (articles.length > 0) {
          console.log(`🌐 JSDOM found ${articles.length} articles`);
          return articles;
        }
      }
      return [];
    } catch (error) {
      console.error('❌ JSDOM error:', error);
      return [];
    }
  }

  async scrapeWithCheerio(url) {
    if (!this.config.useCheerio) return [];
    console.log('🧭 Trying Cheerio scraper...');
    try {
      const { data: html } = await axios.get(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        },
        timeout: this.config.timeout,
      });
      const $ = cheerio.load(html);
      const articles = [];
      const selectors = ['article', '.post', '.entry', '.blog-post'];
      for (const selector of selectors) {
        if ($(selector).length === 0) continue;
        $(selector).each((i, el) => {
          const $el = $(el);
          const title = $el.find('h1, h2, h3, .title').first().text().trim() || `Article ${i + 1}`;
          const articleUrl = $el.find('a').first().attr('href') || url;
          const text = this.cleanText($el.find('p, .content, .excerpt').text());
          const imageUrl = $el.find('img').first().attr('src') || '';
          const author = $el.find('.author, .byline').first().text().trim();
          const publishedDate = $el.find('.date, .published, time').first().text().trim();
          if (text.length >= (this.config.minTextLength || 100)) {
            articles.push({
              title,
              url: new URL(articleUrl, url).href,
              text,
              description: text.substring(0, 200),
              imageUrl: imageUrl ? new URL(imageUrl, url).href : '',
              author: author || undefined,
              publishedDate: publishedDate || undefined,
              wordCount: text.split(' ').length,
            });
          }
        });
        if (articles.length > 0) {
          console.log(`🧭 Cheerio found ${articles.length} articles`);
          return articles;
        }
      }
      return articles;
    } catch (error) {
      console.error('❌ Cheerio error:', error);
      return [];
    }
  }

  async scrapeUrl(url) {
    console.log(`\n🎯 Starting multi-strategy scrape of: ${url}`);
    const strategies = [() => this.scrapeWithPlaywright(url), () => this.scrapeWithJSDOM(url), () => this.scrapeWithCheerio(url)];
    for (const strategy of strategies) {
      try {
        const articles = await strategy();
        if (articles.length > 0) {
          return articles.slice(0, this.config.maxArticles);
        }
      } catch (error) {
        console.error('Strategy failed:', error);
        continue;
      }
    }
    console.log('⚠️ All scraping strategies failed');
    return [];
  }

  async ingestArticles(urls) {
    await this.polyfillFileAndBlob();
    let allArticles = [];
    for (const url of urls) {
      const articles = await this.scrapeUrl(url);
      allArticles = [...allArticles, ...articles];
      if (urls.length > 1) {
        await new Promise((resolve) => setTimeout(resolve, 3000));
      }
    }
    if (allArticles.length === 0) {
      console.log('❌ No articles found to ingest');
      return;
    }
    console.log(`\n🔄 Processing ${allArticles.length} articles for embedding and indexing...`);
    for (const [i, article] of allArticles.entries()) {
      try {
        const embeddingText = [article.title, article.description, article.author, ...(article.tags || []), article.text]
          .filter(Boolean)
          .join(' ')
          .substring(0, 8000);
        console.log(`🧮 [${i + 1}/${allArticles.length}] Embedding: "${article.title.substring(0, 60)}..."`);
        const embedding = await getEmbedding(embeddingText);
        await index.upsert([
          {
            id: `advanced-scraper-${Date.now()}-${i}`,
            values: embedding,
            metadata: {
              title: article.title,
              url: article.url,
              description: article.description || '',
              imageUrl: article.imageUrl || '',
              tags: (article.tags || []).join(', '),
              author: article.author || '',
              publishedDate: article.publishedDate || '',
              textPreview: article.text.substring(0, 300),
              wordCount: article.wordCount || 0,
              scrapedAt: new Date().toISOString(),
              source: 'advanced-multi-strategy-scraper',
            },
          },
        ]);
        console.log(`✅ [${i + 1}/${allArticles.length}] Successfully indexed: "${article.title}"`);
        await new Promise((resolve) => setTimeout(resolve, 1200));
      } catch (err) {
        console.error(`❌ Error processing "${article.title}":`, err.message);
      }
    }
    console.log(`\n🎉 Ingestion completed!`);
    console.log(`📊 Summary:`);
    console.log(`   - Total articles processed: ${allArticles.length}`);
    console.log(
      `   - Average word count: ${Math.round(
        allArticles.reduce((sum, a) => sum + (a.wordCount || 0), 0) / allArticles.length
      )}`
    );
    console.log(`   - Articles with authors: ${allArticles.filter((a) => a.author).length}`);
    console.log(`   - Articles with dates: ${allArticles.filter((a) => a.publishedDate).length}`);
    console.log(`   - Articles with images: ${allArticles.filter((a) => a.imageUrl).length}`);
  }
}
async function runMultiSiteScraper() {
  console.log('🚀 Starting comprehensive multi-site scraping...');
  const configs = [
    {
      urls: ['https://vais.co.in'],
      config: { usePlaywright: true, useJSDOM: true, maxArticles: 20 },
    },
  ];
  for (const { urls, config } of configs) {
    console.log(`\n📡 Processing site group: ${urls.join(', ')}`);
    const scraper = new AdvancedScraper(config);
    await scraper.ingestArticles(urls);
    await new Promise((resolve) => setTimeout(resolve, 5000));
  }
  console.log('\n🏁 All site groups processed!');
}
runMultiSiteScraper().catch(console.error);
