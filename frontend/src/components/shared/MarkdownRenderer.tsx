import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';

interface MarkdownRendererProps {
  content: string;
}

function renderInline(text: string): React.ReactNode[] {
  const tokens: React.ReactNode[] = [];
  const pattern = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('`') && token.endsWith('`')) {
      tokens.push(
        <code
          key={match.index}
          className="px-1.5 py-0.5 mx-0.5 rounded bg-white/10 border border-white/10 font-mono text-[12px] text-blue-200"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('**') && token.endsWith('**')) {
      tokens.push(
        <strong key={match.index} className="font-semibold text-white">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      tokens.push(
        <em key={match.index} className="italic text-slate-200">
          {token.slice(1, -1)}
        </em>
      );
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }
  return tokens;
}

function CodeBlock({ language, code }: { language: string; code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="my-3 rounded-lg overflow-hidden border border-white/10 bg-[#020205]/90">
      <div className="flex items-center justify-between px-3 py-1.5 bg-white/[0.04] border-b border-white/10">
        <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest">
          {language || 'code'}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center gap-1 text-[11px] font-mono text-slate-400 hover:text-white transition-colors cursor-pointer"
        >
          {copied ? <Check size={12} className="text-blue-300" /> : <Copy size={12} />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre className="p-3.5 overflow-x-auto text-[12.5px] leading-relaxed font-mono text-slate-100">
        <code>{code}</code>
      </pre>
    </div>
  );
}

export default function MarkdownRenderer({ content }: MarkdownRendererProps) {
  const segments = content.split(/(```[\s\S]*?```)/g);

  return (
    <div className="space-y-2.5 text-[14px] leading-relaxed text-slate-200">
      {segments.map((segment, segIdx) => {
        if (segment.startsWith('```') && segment.endsWith('```')) {
          const inner = segment.slice(3, -3);
          const firstNewline = inner.indexOf('\n');
          const language = firstNewline !== -1 ? inner.slice(0, firstNewline).trim() : '';
          const code = firstNewline !== -1 ? inner.slice(firstNewline + 1) : inner;
          return (
            <React.Fragment key={segIdx}>
              <CodeBlock language={language} code={code.trimEnd()} />
            </React.Fragment>
          );
        }

        const lines = segment.split('\n');
        const elements: React.ReactNode[] = [];
        let listItems: { ordered: boolean; text: string }[] = [];

        const flushList = (keyPrefix: string) => {
          if (listItems.length === 0) return;
          const ordered = listItems[0].ordered;
          const Tag = ordered ? 'ol' : 'ul';
          elements.push(
            <Tag
              key={`${keyPrefix}-list-${elements.length}`}
              className={`space-y-1.5 pl-5 ${ordered ? 'list-decimal' : 'list-disc'} text-slate-200`}
            >
              {listItems.map((item, idx) => (
                <li key={idx} className="leading-relaxed">
                  {renderInline(item.text)}
                </li>
              ))}
            </Tag>
          );
          listItems = [];
        };

        lines.forEach((rawLine, lineIdx) => {
          const line = rawLine.trim();
          if (!line) {
            flushList(`${segIdx}-${lineIdx}`);
            return;
          }

          if (line.startsWith('### ')) {
            flushList(`${segIdx}-${lineIdx}`);
            elements.push(
              <h4
                key={`${segIdx}-${lineIdx}`}
                className="text-sm font-sans font-bold uppercase tracking-wide text-white pt-1"
              >
                {renderInline(line.slice(4))}
              </h4>
            );
          } else if (line.startsWith('## ')) {
            flushList(`${segIdx}-${lineIdx}`);
            elements.push(
              <h3
                key={`${segIdx}-${lineIdx}`}
                className="text-base font-sans font-bold uppercase tracking-wide text-white pt-1"
              >
                {renderInline(line.slice(3))}
              </h3>
            );
          } else if (line.startsWith('> ')) {
            flushList(`${segIdx}-${lineIdx}`);
            elements.push(
              <blockquote
                key={`${segIdx}-${lineIdx}`}
                className="px-3.5 py-2 rounded-md bg-white/[0.03] border border-white/10 text-xs font-mono text-slate-400"
              >
                {renderInline(line.slice(2))}
              </blockquote>
            );
          } else if (/^[-*]\s+/.test(line)) {
            if (listItems.length > 0 && listItems[0].ordered) flushList(`${segIdx}-${lineIdx}`);
            listItems.push({ ordered: false, text: line.replace(/^[-*]\s+/, '') });
          } else if (/^\d+\.\s+/.test(line)) {
            if (listItems.length > 0 && !listItems[0].ordered) flushList(`${segIdx}-${lineIdx}`);
            listItems.push({ ordered: true, text: line.replace(/^\d+\.\s+/, '') });
          } else {
            flushList(`${segIdx}-${lineIdx}`);
            elements.push(
              <p key={`${segIdx}-${lineIdx}`} className="leading-relaxed">
                {renderInline(line)}
              </p>
            );
          }
        });

        flushList(`${segIdx}-end`);
        return <React.Fragment key={segIdx}>{elements}</React.Fragment>;
      })}
    </div>
  );
}
