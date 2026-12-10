import { SERVER_URL } from '../config';

// Province article = the same static HTML file the website shows (web/provinces/<CODE>.html).
// GET /api/provinces/:code returns its path in `content_url` (e.g. "/provinces/VNHN.html").
// The app has no HTML renderer, so we pick out the known parts and show them with <Text>:
//   <p data-slot="lead">            -> short description
//   <div data-slot="facts"> .fact   -> 3 info boxes (label, title, text, data-icon)
//   <section class="province-section"> h2 + <li><strong>Name</strong>Text</li>  -> sections

export type ArticleFact = { icon: string; label: string; title: string; text: string };
export type ArticleItem = { name: string; text: string };
export type ArticleSection = { title: string; paragraphs: string[]; items: ArticleItem[] };
export type ProvinceArticle = { lead: string; facts: ArticleFact[]; sections: ArticleSection[] };

// "&amp;" -> "&" ... (only the entities an article can contain)
function decodeEntities(s: string): string {
  return s
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&amp;/g, '&');
}

// Remove tags, decode entities, collapse spaces/new lines
function toText(html: string): string {
  return decodeEntities(html.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
}

// Inner HTML of the first element matching `re` (group 1), or ''
function pick(html: string, re: RegExp): string {
  const m = html.match(re);
  return m ? m[1] : '';
}

export function parseProvinceArticle(raw: string): ProvinceArticle {
  const html = raw.replace(/<!--[\s\S]*?-->/g, ''); // drop the writing instructions at the top

  const lead = toText(pick(html, /<p[^>]*data-slot="lead"[^>]*>([\s\S]*?)<\/p>/));

  // Each fact starts with class="fact"; cut the facts block into pieces at that marker
  const factsBlock = pick(html, /<div[^>]*data-slot="facts"[^>]*>([\s\S]*?)<\/div>\s*(?=<section|$)/);
  const facts = factsBlock
    .split(/<div class="fact">/)
    .slice(1)
    .map((part) => ({
      icon: pick(part, /data-icon="([^"]*)"/),
      label: toText(pick(part, /class="fact-label"[^>]*>([\s\S]*?)<\/p>/)),
      title: toText(pick(part, /class="fact-title"[^>]*>([\s\S]*?)<\/p>/)),
      text: toText(pick(part, /class="fact-text"[^>]*>([\s\S]*?)<\/p>/)),
    }))
    .filter((f) => f.label || f.title || f.text);

  const sections: ArticleSection[] = [];
  const sectionRe = /<section[^>]*province-section[^>]*>([\s\S]*?)<\/section>/g;
  for (let m = sectionRe.exec(html); m; m = sectionRe.exec(html)) {
    const body = m[1];
    const items: ArticleItem[] = [];
    const liRe = /<li[^>]*>([\s\S]*?)<\/li>/g;
    for (let li = liRe.exec(body); li; li = liRe.exec(body)) {
      const name = toText(pick(li[1], /<strong[^>]*>([\s\S]*?)<\/strong>/));
      const text = toText(li[1].replace(/<strong[^>]*>[\s\S]*?<\/strong>/, ''));
      if (name || text) items.push({ name, text });
    }
    const paragraphs: string[] = [];
    const pRe = /<p[^>]*>([\s\S]*?)<\/p>/g;
    for (let p = pRe.exec(body); p; p = pRe.exec(body)) {
      const t = toText(p[1]);
      if (t) paragraphs.push(t);
    }
    sections.push({ title: toText(pick(body, /<h2[^>]*>([\s\S]*?)<\/h2>/)), paragraphs, items });
  }

  return { lead, facts, sections };
}

// Download + parse. Returns null when the province has no article yet (404) or it is empty.
// Throws on network errors so the screen can decide what to show.
export async function loadProvinceArticle(contentUrl: string): Promise<ProvinceArticle | null> {
  const res = await fetch(SERVER_URL + contentUrl);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error('Không tải được bài giới thiệu');
  const article = parseProvinceArticle(await res.text());
  const empty = !article.lead && article.facts.length === 0 && article.sections.length === 0;
  return empty ? null : article;
}
