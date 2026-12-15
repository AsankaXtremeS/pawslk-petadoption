// The simple text format of articles written at /admin/articles:
//
//   ## A heading            (### for a smaller one)
//   A paragraph. Lines next to each other join into one paragraph.
//   Leave an empty line between paragraphs.
//   - a bullet point        (or * )
//   1. a numbered step
//   **bold text** and [a link](https://example.com) or [a page](/adopt/dogs)
//
// No raw HTML is ever passed through: text is turned into blocks and inline
// pieces, which the app renders as React elements and the server (api/)
// renders with escaping. Plain JavaScript with no imports, so Vercel functions
// can use it. Types: articleMarkup.d.ts.

const escapeHtml = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Only web links and site paths; anything else (javascript:, data:, …) stays plain text. */
const isSafeHref = (href) => /^https?:\/\/[^\s]+$/i.test(href) || /^\/[^\s/][^\s]*$/.test(href) || href === '/';

/** "Some **bold** and [a link](/x)" -> [{ t: 'text', v }, { t: 'b', v }, { t: 'a', v, href }] */
export function parseInline(text) {
  const out = [];
  const re = /\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let m;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push({ t: 'text', v: text.slice(last, m.index) });
    if (m[1] !== undefined) out.push({ t: 'b', v: m[1] });
    else if (isSafeHref(m[3])) out.push({ t: 'a', v: m[2], href: m[3] });
    else out.push({ t: 'text', v: m[0] });
    last = re.lastIndex;
  }
  if (last < text.length) out.push({ t: 'text', v: text.slice(last) });
  return out;
}

/**
 * Article text -> blocks:
 *   { type: 'h2' | 'h3', text } | { type: 'p', text } | { type: 'ul' | 'ol', items: string[] }
 * (text/items are still raw inline text; see parseInline).
 */
export function parseArticle(source) {
  const blocks = [];
  let para = [];
  let list = null;
  const flushPara = () => {
    if (para.length) blocks.push({ type: 'p', text: para.join(' ') });
    para = [];
  };
  const flushList = () => {
    if (list) blocks.push(list);
    list = null;
  };
  for (const raw of String(source || '').replace(/\r\n?/g, '\n').split('\n')) {
    const line = raw.trim();
    if (!line) {
      flushPara();
      flushList();
      continue;
    }
    const heading = /^(#{2,3})\s+(.+)$/.exec(line);
    const bullet = /^[-*]\s+(.+)$/.exec(line);
    const numbered = /^\d+[.)]\s+(.+)$/.exec(line);
    if (heading) {
      flushPara();
      flushList();
      blocks.push({ type: heading[1].length === 2 ? 'h2' : 'h3', text: heading[2] });
    } else if (bullet || numbered) {
      flushPara();
      const type = bullet ? 'ul' : 'ol';
      if (list && list.type !== type) flushList();
      list ??= { type, items: [] };
      list.items.push((bullet || numbered)[1]);
    } else {
      flushList();
      para.push(line);
    }
  }
  flushPara();
  flushList();
  return blocks;
}

function inlineHtml(text) {
  return parseInline(text)
    .map((s) => (s.t === 'b' ? `<strong>${escapeHtml(s.v)}</strong>` : s.t === 'a' ? `<a href="${escapeHtml(s.href)}">${escapeHtml(s.v)}</a>` : escapeHtml(s.v)))
    .join('');
}

/** Blocks -> escaped HTML (server-rendered article pages). */
export function articleHtml(source) {
  return parseArticle(source)
    .map((b) => {
      if (b.type === 'ul' || b.type === 'ol') return `<${b.type}>${b.items.map((i) => `<li>${inlineHtml(i)}</li>`).join('')}</${b.type}>`;
      return `<${b.type}>${inlineHtml(b.text)}</${b.type}>`;
    })
    .join('\n');
}
