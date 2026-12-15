import { Fragment } from 'react';
import { Link } from '@/components/LocalizedLink';
import { parseArticle, parseInline } from '@/lib/articleMarkup.js';

function Inline({ text }: { text: string }) {
  return (
    <>
      {parseInline(text).map((piece, i) => {
        if (piece.t === 'b') return <strong key={i}>{piece.v}</strong>;
        if (piece.t === 'a') {
          return piece.href.startsWith('/') ? (
            <Link key={i} to={piece.href}>{piece.v}</Link>
          ) : (
            <a key={i} href={piece.href} target="_blank" rel="noopener noreferrer">{piece.v}</a>
          );
        }
        return <Fragment key={i}>{piece.v}</Fragment>;
      })}
    </>
  );
}

/** Renders article text written in the editor's format (see src/lib/articleMarkup.js). */
export default function ArticleBody({ source }: { source: string | null | undefined }) {
  return (
    <div className="article-body">
      {parseArticle(source).map((block, i) => {
        if ('items' in block) {
          const List = block.type;
          return (
            <List key={i}>
              {block.items.map((item, j) => (
                <li key={j}><Inline text={item} /></li>
              ))}
            </List>
          );
        }
        const Tag = block.type;
        return <Tag key={i}><Inline text={block.text} /></Tag>;
      })}
    </div>
  );
}
