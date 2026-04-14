import { useRef } from 'react';
import type { ReactNode } from 'react';
import { gsap, useGSAP } from '#/lib/gsap';

interface PulseBadgeProps {
  children: ReactNode;
  className?: string;
}

/**
 * One-shot scale pulse for the past_due license status badge.
 *
 * Renders on mount, pulses once (scale 1 → 1.08 → 1), then stays static.
 * No looping. Used only for past_due state — payment failure warrants
 * drawing attention, but not a persistent animation.
 *
 * ROUTER wraps the .da-status-past-due badge with this component.
 * CANVAS styles .da-status-past-due. This component owns only the pulse.
 */
export default function PulseBadge({ children, className }: PulseBadgeProps) {
  const badgeRef = useRef<HTMLSpanElement>(null);

  useGSAP(() => {
    if (!badgeRef.current) return;

    // Single pulse: scale up then back to rest. ease power1.inOut for a
    // smooth, non-aggressive draw — this signals 'action required', not alarm.
    gsap.to(badgeRef.current, {
      keyframes: [
        { scale: 1.08, duration: 0.3, ease: 'power1.inOut' },
        { scale: 1,    duration: 0.3, ease: 'power1.inOut' },
      ],
    });
  }, { scope: badgeRef });

  return (
    <span ref={badgeRef} className={className}>
      {children}
    </span>
  );
}
