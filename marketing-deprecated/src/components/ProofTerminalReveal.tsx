import { useRef } from 'react';
import type { ReactNode } from 'react';
import { gsap, ScrollTrigger, useGSAP } from '#/lib/gsap';

interface ProofTerminalRevealProps {
  children: ReactNode;
}

/**
 * ScrollTrigger wrapper for the ProofSection terminal transcript.
 *
 * Each .da-proof-line child fades in and drops into place as the terminal
 * scrolls into view — one line at a time, staggered 80ms. The vertical
 * movement (y: 6px → 0) gives a top-to-bottom printing feel that matches
 * how a real terminal renders output. No horizontal slide — terminals don't
 * animate sideways.
 *
 * ROUTER wraps <ProofTerminalReveal> around the .da-proof-terminal element.
 * CANVAS marks each terminal line with class .da-proof-line.
 * This component owns only the reveal timing — no layout, no styling.
 *
 * ScrollTrigger is registered in src/lib/gsap.ts (SSR-guarded).
 */
export default function ProofTerminalReveal({ children }: ProofTerminalRevealProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    if (!containerRef.current) return;

    const lines = gsap.utils.toArray<Element>('.da-proof-line', containerRef.current);
    if (lines.length === 0) return;

    const triggerEl = containerRef.current;

    // Safety check: if the section is already at or above the 75% trigger point
    // on mount (e.g. user navigated directly to the bottom of the page), skip
    // hiding lines. Leaving them at CSS default (opacity:1) is a better fallback
    // than permanently hiding content if ScrollTrigger never fires.
    const rect = triggerEl.getBoundingClientRect();
    const alreadyVisible = rect.top < window.innerHeight * 0.75;

    if (!alreadyVisible) {
      gsap.set(lines, { opacity: 0, y: 6 });
    }

    gsap.to(lines, {
      opacity: 1,
      y: 0,
      duration: 0.25,
      ease: 'power2.out',
      stagger: 0.08,
      scrollTrigger: {
        trigger: triggerEl,
        start: 'top 75%',
        // Once triggered, stay revealed — no reverse on scroll-back.
        once: true,
      },
    });
  }, { scope: containerRef, dependencies: [ScrollTrigger] });

  return (
    <div ref={containerRef}>
      {children}
    </div>
  );
}
