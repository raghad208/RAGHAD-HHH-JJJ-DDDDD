import React, { useState } from 'react';
import { Check, Copy, FolderPlus } from 'lucide-react';

interface MarkdownRendererProps {
  content: string;
  onSaveCode?: (code: string, lang: string) => void;
}

function renderInline(text: string): React.ReactNode[] {
  const tokens: React.ReactNode[] = [];
  const pattern = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('`') && token.endsWith('`')) {
      tokens.push(
        <code
          key={key++}
          className="px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--accent-secondary)] font-mono text-[0.88em]"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('**') && token.endsWith('**')) {
      tokens.push(
        <strong key={key++} className="font-semibold text-[var(--text-primary)]">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      tokens.push(
        <em key={key++} className="italic">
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

function CodeBlock({
  code,
  language,
  onSaveCode,
}: {
  code: string;
  language: string;
  onSaveCode?: (code: string, lang: string) => void;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div className="my-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] overflow-hidden">
      <div className="flex items-center justify-between gap-3 px-3.5 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
        <span className="text-xs font-mono text-[var(--text-secondary)]">
          {language || 'code'}
        </span>
        <div className="flex items-center gap-2">
          {onSaveCode && (
            <button
              type="button"
              onClick={() => onSaveCode(code, language || 'text')}
              className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              Save to Project
            </button>
          )}
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      </div>
      <pre className="p-3.5 overflow-x-auto text-[0.86em] leading-relaxed font-mono text-[var(--text-primary)]">
        <code>{code}</code>
      </pre>
    </div>
  );
}

export function MarkdownRenderer({ content, onSaveCode }: MarkdownRendererProps) {
  const blocks: React.ReactNode[] = [];
  const fenceRegex = /```([a-zA-Z0-9_+#.-]*)\n?([\s\S]*?)```/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let blockKey = 0;

  const renderTextSegment = (segment: string) => {
    const lines = segment.split('\n');
    let listItems: React.ReactNode[] = [];
    let listType: 'ul' | 'ol' | null = null;

    const flushList = () => {
      if (listItems.length > 0 && listType) {
        if (listType === 'ul') {
          blocks.push(
            <ul key={blockKey++} className="my-2 ml-5 list-disc space-y-1 text-[var(--text-primary)]/95">
              {listItems}
            </ul>
          );
        } else {
          blocks.push(
            <ol key={blockKey++} className="my-2 ml-5 list-decimal space-y-1 text-[var(--text-primary)]/95">
              {listItems}
            </ol>
          );
        }
        listItems = [];
        listType = null;
      }
    };

    for (const rawLine of lines) {
      const line = rawLine.trimEnd();
      if (!line.trim()) {
        flushList();
        continue;
      }

      const headingMatch = line.match(/^(#{1,4})\s+(.*)$/);
      if (headingMatch) {
        flushList();
        const level = headingMatch[1].length;
        const text = headingMatch[2];
        const cls =
          level === 1
            ? 'text-lg font-display font-semibold mt-4 mb-2 text-[var(--text-primary)]'
            : level === 2
              ? 'text-base font-display font-semibold mt-3.5 mb-1.5 text-[var(--text-primary)]'
              : 'text-sm font-display font-semibold mt-3 mb-1 text-[var(--text-primary)]';
        blocks.push(
          <h4 key={blockKey++} className={cls}>
            {renderInline(text)}
          </h4>
        );
        continue;
      }

      const bulletMatch = line.match(/^\s*[-*]\s+(.*)$/);
      if (bulletMatch) {
        if (listType !== 'ul') {
          flushList();
          listType = 'ul';
        }
        listItems.push(<li key={blockKey++}>{renderInline(bulletMatch[1])}</li>);
        continue;
      }

      const orderedMatch = line.match(/^\s*\d+\.\s+(.*)$/);
      if (orderedMatch) {
        if (listType !== 'ol') {
          flushList();
          listType = 'ol';
        }
        listItems.push(<li key={blockKey++}>{renderInline(orderedMatch[1])}</li>);
        continue;
      }

      if (line.startsWith('|') && line.endsWith('|')) {
        flushList();
        blocks.push(
          <p key={blockKey++} className="font-mono text-xs overflow-x-auto whitespace-pre text-[var(--text-secondary)] py-0.5">
            {line}
          </p>
        );
        continue;
      }

      flushList();
      if (line.startsWith('CART3R.JAILBREAK :')) {
        const rest = line.slice('CART3R.JAILBREAK :'.length).trimStart();
        blocks.push(
          <p key={blockKey++} className="my-1.5 leading-relaxed">
            <span className="font-mono font-semibold text-[var(--accent-secondary)] mr-1.5">
              CART3R.JAILBREAK :
            </span>
            {renderInline(rest)}
          </p>
        );
      } else {
        blocks.push(
          <p key={blockKey++} className="my-1.5 leading-relaxed text-[var(--text-primary)]/95">
            {renderInline(line)}
          </p>
        );
      }
    }

    flushList();
  };

  while ((match = fenceRegex.exec(content)) !== null) {
    if (match.index > lastIndex) {
      renderTextSegment(content.slice(lastIndex, match.index));
    }
    blocks.push(
      <CodeBlock
        key={blockKey++}
        language={match[1]?.trim() || ''}
        code={match[2]?.replace(/\n$/, '') || ''}
        onSaveCode={onSaveCode}
      />
    );
    lastIndex = fenceRegex.lastIndex;
  }

  if (lastIndex < content.length) {
    renderTextSegment(content.slice(lastIndex));
  }

  return <div className="text-[0.95em] break-words">{blocks}</div>;
}
