"use client";

import { Fragment, type ReactNode } from "react";

/**
 * رندر امن مارک‌داون خروجی هوش مصنوعی.
 *
 * خروجی مدل هرگز به‌صورت HTML تزریق نمی‌شود؛ همه‌چیز به عناصر React تبدیل
 * می‌شود و لینک‌ها فقط با پروتکل http/https/mailto قابل کلیک هستند.
 */

function sanitizeUrl(raw: string): string | null {
  const url = raw.trim();
  if (!url) return null;

  // لینک‌های نسبی و اسکیم‌های خطرناک (javascript:, data:, vbscript:) رد می‌شوند.
  if (!/^(https?:\/\/|mailto:)/i.test(url)) return null;

  return url;
}

const INLINE_PATTERN =
  /(`[^`\n]+`)|(\*\*[^*\n]+\*\*)|(__[^_\n]+__)|(\*[^*\n]+\*)|(_[^_\n]+_)|(\[[^\]\n]+\]\([^)\s]+\))/g;

function renderInline(
  text: string,
  keyPrefix: string,
  depth = 0,
): ReactNode[] {
  if (depth > 4) return [text];

  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let index = 0;

  INLINE_PATTERN.lastIndex = 0;

  while ((match = INLINE_PATTERN.exec(text)) !== null) {
    const start = match.index;

    if (start > lastIndex) {
      nodes.push(
        <Fragment key={`${keyPrefix}-t-${index++}`}>
          {text.slice(lastIndex, start)}
        </Fragment>,
      );
    }

    const token = match[0];
    const key = `${keyPrefix}-i-${index++}`;

    if (match[1]) {
      nodes.push(
        <code
          key={key}
          dir="ltr"
          className="rounded-md bg-slate-900/[0.06] px-1.5 py-0.5 font-mono text-[0.85em] text-indigo-700 dark:bg-white/10 dark:text-indigo-300"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (match[2] || match[3]) {
      const inner = token.slice(2, -2);
      nodes.push(
        <strong key={key} className="font-bold text-gray-900 dark:text-white">
          {renderInline(inner, key, depth + 1)}
        </strong>,
      );
    } else if (match[4] || match[5]) {
      const inner = token.slice(1, -1);
      nodes.push(
        <em key={key} className="italic">
          {renderInline(inner, key, depth + 1)}
        </em>,
      );
    } else if (match[6]) {
      const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      const label = linkMatch?.[1] ?? token;
      const href = linkMatch ? sanitizeUrl(linkMatch[2]) : null;

      if (href) {
        nodes.push(
          <a
            key={key}
            href={href}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="font-medium text-indigo-600 underline decoration-indigo-400/50 underline-offset-2 hover:text-indigo-700 dark:text-indigo-400"
          >
            {label}
          </a>,
        );
      } else {
        nodes.push(<Fragment key={key}>{label}</Fragment>);
      }
    }

    lastIndex = start + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(
      <Fragment key={`${keyPrefix}-t-${index++}`}>
        {text.slice(lastIndex)}
      </Fragment>,
    );
  }

  if (nodes.length === 0) return [text];
  return nodes;
}

function isOrderedItem(line: string) {
  return /^\s*\d+[.)]\s+/.test(line);
}

function isUnorderedItem(line: string) {
  return /^\s*[-*+•]\s+/.test(line);
}

function stripListMarker(line: string) {
  return line.replace(/^\s*(?:[-*+•]|\d+[.)])\s+/, "");
}

function renderBlocks(source: string): ReactNode[] {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let i = 0;
  let key = 0;

  const nextKey = (prefix: string) => `${prefix}-${key++}`;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // بلوک کد
    const fence = /^\s*```/.exec(line);
    if (fence) {
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !/^\s*```\s*$/.test(lines[i])) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1; // خط بستن

      blocks.push(
        <pre
          key={nextKey("code")}
          dir="ltr"
          className="overflow-x-auto rounded-xl bg-slate-900 px-4 py-3 text-left font-mono text-[12px] leading-6 text-slate-100"
        >
          <code>{codeLines.join("\n")}</code>
        </pre>,
      );
      continue;
    }

    // تیترها
    const heading = /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(trimmed);
    if (heading) {
      const level = heading[1].length;
      const content = renderInline(heading[2], nextKey("h"));

      if (level <= 1) {
        blocks.push(
          <h2
            key={nextKey("h")}
            className="mt-1 text-[16px] font-extrabold text-gray-900 dark:text-white"
          >
            {content}
          </h2>,
        );
      } else if (level === 2) {
        blocks.push(
          <h3
            key={nextKey("h")}
            className="mt-2 text-[14.5px] font-extrabold text-gray-900 dark:text-white"
          >
            {content}
          </h3>,
        );
      } else {
        blocks.push(
          <h4
            key={nextKey("h")}
            className="mt-1 text-[13.5px] font-bold text-gray-800 dark:text-gray-100"
          >
            {content}
          </h4>,
        );
      }
      i += 1;
      continue;
    }

    // خط جداکننده
    if (/^(\*\s*){3,}$|^(-\s*){3,}$|^(_\s*){3,}$/.test(trimmed)) {
      blocks.push(
        <hr
          key={nextKey("hr")}
          className="border-gray-200 dark:border-white/10"
        />,
      );
      i += 1;
      continue;
    }

    // نقل‌قول
    if (/^\s*>\s?/.test(line)) {
      const quoteLines: string[] = [];
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
        quoteLines.push(lines[i].replace(/^\s*>\s?/, ""));
        i += 1;
      }
      blocks.push(
        <blockquote
          key={nextKey("quote")}
          className="border-r-[3px] border-indigo-400/70 bg-indigo-500/[0.05] py-1.5 pr-3 text-gray-600 dark:text-gray-300"
        >
          {renderBlocks(quoteLines.join("\n"))}
        </blockquote>,
      );
      continue;
    }

    // لیست نامرتب
    if (isUnorderedItem(line)) {
      const items: string[] = [];
      while (i < lines.length && isUnorderedItem(lines[i])) {
        items.push(stripListMarker(lines[i]));
        i += 1;
      }
      blocks.push(
        <ul key={nextKey("ul")} className="mr-4 list-disc space-y-1">
          {items.map((item, idx) => (
            <li key={idx} className="marker:text-indigo-400">
              {renderInline(item, nextKey("li"))}
            </li>
          ))}
        </ul>,
      );
      continue;
    }

    // لیست مرتب
    if (isOrderedItem(line)) {
      const items: string[] = [];
      while (i < lines.length && isOrderedItem(lines[i])) {
        items.push(stripListMarker(lines[i]));
        i += 1;
      }
      blocks.push(
        <ol
          key={nextKey("ol")}
          className="mr-4 list-decimal space-y-1 marker:font-bold marker:text-indigo-500"
        >
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item, nextKey("li"))}</li>
          ))}
        </ol>,
      );
      continue;
    }

    // پاراگراف (خطوط پشت‌سرهم تا خط خالی یا شروع بلوک دیگر)
    const paragraph: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !/^\s*```/.test(lines[i]) &&
      !/^(#{1,6})\s+/.test(lines[i].trim()) &&
      !/^\s*>\s?/.test(lines[i]) &&
      !isUnorderedItem(lines[i]) &&
      !isOrderedItem(lines[i]) &&
      !/^(\*\s*){3,}$|^(-\s*){3,}$|^(_\s*){3,}$/.test(lines[i].trim())
    ) {
      paragraph.push(lines[i].trim());
      i += 1;
    }

    if (paragraph.length) {
      blocks.push(
        <p
          key={nextKey("p")}
          className="leading-7 text-gray-700 dark:text-gray-200"
        >
          {paragraph.map((part, idx) => (
            <Fragment key={idx}>
              {idx > 0 && <br />}
              {renderInline(part, nextKey("p"))}
            </Fragment>
          ))}
        </p>,
      );
    }
  }

  return blocks;
}

export default function MarkdownRenderer({ content }: { content: string }) {
  if (!content?.trim()) return null;

  return (
    <div className="flex flex-col gap-2.5 text-[13px]">{renderBlocks(content)}</div>
  );
}
