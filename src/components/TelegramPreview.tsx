import React from 'react';
import { ExternalLink, Send } from 'lucide-react';
import { RenderedInlineButton } from '../lib/template';

interface TelegramPreviewProps {
  channelTitle: string;
  channelUsername: string;
  text: string;
  inlineKeyboard: RenderedInlineButton[][];
  timestampLabel?: string;
}

function sanitizeHref(raw: string): string | null {
  try {
    const decoded = raw
      .replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"');
    const url = new URL(decoded);
    if (url.protocol === 'https:' || url.protocol === 'http:' || url.protocol === 'tg:') {
      return url.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function decodeBasicEntities(s: string): string {
  return s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&');
}

/**
 * Safe lightweight parser for the Telegram HTML subset (b, strong, i, em, u, s, code, pre, a).
 * Renders React elements directly — zero dangerouslySetInnerHTML.
 */
function renderSafeTelegramHtml(html: string): React.ReactNode[] {
  const tokenRegex = /(<\/?(?:b|strong|i|em|u|s|code|pre|blockquote)>|<a\s+href="([^"]*)"\s*>|<\/a>)/gi;
  const output: React.ReactNode[] = [];
  const stack: Array<{ tag: string; href?: string; children: React.ReactNode[] }> = [
    { tag: 'root', children: output },
  ];

  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyCounter = 0;

  while ((match = tokenRegex.exec(html)) !== null) {
    if (match.index > lastIndex) {
      const textChunk = decodeBasicEntities(html.slice(lastIndex, match.index));
      stack[stack.length - 1].children.push(
        <React.Fragment key={`t-${keyCounter++}`}>{textChunk}</React.Fragment>
      );
    }

    const rawTag = match[0].toLowerCase();
    if (rawTag.startsWith('<a ')) {
      const href = sanitizeHref(match[2] || '') || '#';
      stack.push({ tag: 'a', href, children: [] });
    } else if (rawTag.startsWith('</')) {
      const closeTag = rawTag.slice(2, -1).trim();
      const idx = stack.map((s) => s.tag).lastIndexOf(closeTag);
      if (idx > 0) {
        const node = stack.pop()!;
        const key = `n-${keyCounter++}`;
        const element = wrapTag(node.tag, node.children, key, node.href);
        stack[stack.length - 1].children.push(element);
      }
    } else {
      const openTag = rawTag.slice(1, -1).trim();
      stack.push({ tag: openTag, children: [] });
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < html.length) {
    const tail = decodeBasicEntities(html.slice(lastIndex));
    stack[stack.length - 1].children.push(
      <React.Fragment key={`t-${keyCounter++}`}>{tail}</React.Fragment>
    );
  }

  // Unwind any unclosed tags safely
  while (stack.length > 1) {
    const node = stack.pop()!;
    const key = `u-${keyCounter++}`;
    stack[stack.length - 1].children.push(wrapTag(node.tag, node.children, key, node.href));
  }

  return output;
}

function wrapTag(
  tag: string,
  children: React.ReactNode[],
  key: string,
  href?: string
): React.ReactNode {
  switch (tag) {
    case 'b':
    case 'strong':
      return (
        <strong key={key} className="font-semibold text-slate-900 dark:text-slate-50">
          {children}
        </strong>
      );
    case 'i':
    case 'em':
      return (
        <em key={key} className="italic">
          {children}
        </em>
      );
    case 'u':
      return (
        <span key={key} className="underline">
          {children}
        </span>
      );
    case 's':
      return (
        <span key={key} className="line-through opacity-75">
          {children}
        </span>
      );
    case 'code':
      return (
        <code
          key={key}
          dir="ltr"
          className="inline-block rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[12px] text-sky-700 dark:bg-slate-800 dark:text-sky-300"
        >
          {children}
        </code>
      );
    case 'pre':
      return (
        <pre
          key={key}
          dir="ltr"
          className="my-1.5 overflow-x-auto rounded-lg bg-slate-100 p-2.5 font-mono text-xs text-slate-800 dark:bg-slate-800 dark:text-slate-200"
        >
          {children}
        </pre>
      );
    case 'blockquote':
      return (
        <blockquote
          key={key}
          className="my-1 rounded bg-slate-50 px-3 py-1.5 text-slate-700 dark:bg-slate-800/60 dark:text-slate-300"
        >
          {children}
        </blockquote>
      );
    case 'a':
      return (
        <a
          key={key}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sky-600 underline decoration-sky-400/50 underline-offset-2 hover:text-sky-700 dark:text-sky-400 dark:hover:text-sky-300"
        >
          {children}
        </a>
      );
    default:
      return <React.Fragment key={key}>{children}</React.Fragment>;
  }
}

export const TelegramPreview: React.FC<TelegramPreviewProps> = ({
  channelTitle,
  channelUsername,
  text,
  inlineKeyboard,
  timestampLabel = '09:00',
}) => {
  const displayTitle = channelTitle || 'قناتك على تلكرام';
  const displayHandle = channelUsername
    ? channelUsername.startsWith('@')
      ? channelUsername
      : `@${channelUsername}`
    : '@your_channel';

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100/80 dark:border-slate-800 dark:bg-slate-950">
      {/* Telegram Channel Header Mock */}
      <div className="flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sky-600 text-white">
          <Send className="h-4 w-4 -rotate-45" />
        </div>
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
            {displayTitle}
          </div>
          <div className="truncate text-xs text-slate-500 dark:text-slate-400" dir="ltr">
            {displayHandle}
          </div>
        </div>
      </div>

      {/* Chat Background */}
      <div className="p-4 sm:p-5">
        <div className="max-w-lg rounded-xl border border-slate-200/90 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="whitespace-pre-wrap break-words text-[13.5px] leading-relaxed text-slate-800 dark:text-slate-200">
            {renderSafeTelegramHtml(text)}
          </div>
          <div className="mt-2.5 flex items-center justify-end gap-2 text-[11px] text-slate-400 tabular-nums">
            <span>{timestampLabel}</span>
            <span aria-hidden="true">·</span>
            <span>معاينة حية</span>
          </div>
        </div>

        {/* Inline Buttons */}
        {inlineKeyboard.length > 0 && (
          <div className="mt-2 max-w-lg space-y-1.5">
            {inlineKeyboard.map((row, rIdx) => (
              <div
                key={rIdx}
                className="grid gap-1.5"
                style={{ gridTemplateColumns: `repeat(${row.length}, minmax(0, 1fr))` }}
              >
                {row.map((btn, bIdx) => (
                  <a
                    key={bIdx}
                    href={sanitizeHref(btn.url) || '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white/95 px-2.5 py-2 text-center text-xs font-medium text-sky-700 transition-colors hover:bg-sky-50 dark:border-slate-700 dark:bg-slate-800/90 dark:text-sky-300 dark:hover:bg-slate-800"
                  >
                    <span className="truncate">{btn.text}</span>
                    <ExternalLink className="h-3 w-3 shrink-0 opacity-60" />
                  </a>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
