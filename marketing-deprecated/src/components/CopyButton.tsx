import { useState } from 'react';

interface CopyButtonProps {
  text: string;
  className?: string;
}

/**
 * One-shot clipboard copy with a brief checkmark confirmation state.
 * Used in install command blocks on /start and the Quick Start section.
 * Resets to copy icon after 2 seconds.
 */
export default function CopyButton({ text, className = 'da-cmd__copy' }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <button className={className} onClick={copy} title="Copy command">
      {copied ? (
        <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="var(--da-green)" strokeWidth="2">
          <path d="M20 6L9 17l-5-5" />
        </svg>
      ) : (
        <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <rect x="9" y="9" width="13" height="13" rx="2" />
          <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
        </svg>
      )}
    </button>
  );
}
