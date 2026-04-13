import { useRef } from 'react';
import { gsap, ScrollTrigger, useGSAP } from '#/lib/gsap';

interface CountStatProps {
  /** Final value to display. Animates from 0 to this number on scroll entry. */
  value: number;
  /** Unit suffix — e.g. 'ms', 'k', '%'. Rendered after the number, never animated. */
  unit?: string;
  /** Label displayed below the number (muted, smaller). */
  label: string;
}

/**
 * Animated stat counter for the ConnectionsSection stats strip.
 *
 * ⚠️ MOTION NOTE (Wave 5 M5): This component was built per ORDER to prototype
 * honestly before deciding. After building it, the verdict is: SKIP. Here's why:
 *
 * 1. Design language is 'terminal crossed with a luxury watch.' A terminal renders
 *    the final value — it does not count up. A luxury watch shows the correct time
 *    instantly. Neither metaphor supports count-up animation.
 *
 * 2. These are developer tool specs (latency, throughput, memory). Developers
 *    know these numbers are not live — they're fixed marketing copy. Animating
 *    them counting up implies they're being computed, which is false.
 *
 * 3. Stats strips are scanned, not watched. The eye catches the final number.
 *    The count-up animation fires before the eye can focus, making it motion
 *    noise rather than meaningful communication.
 *
 * RECOMMENDATION: Use a static variant (render value + unit + label instantly,
 * with a simple opacity fade-in at 200ms via ScrollReveal or inline CSS).
 * The component is committed for the record but should NOT be used.
 *
 * HERALD call: confirm cut. If you want to override, this component is ready.
 */
export default function CountStat({ value, unit = '', label }: CountStatProps) {
  const numberRef = useRef<HTMLSpanElement>(null);

  useGSAP(() => {
    if (!numberRef.current) return;

    const proxy = { val: 0 };

    gsap.to(proxy, {
      val: value,
      duration: 0.4,
      ease: 'power1.out',
      scrollTrigger: {
        trigger: numberRef.current,
        start: 'top 80%',
        once: true,
      },
      onUpdate() {
        if (numberRef.current) {
          numberRef.current.textContent = String(Math.round(proxy.val));
        }
      },
    });
  }, { scope: numberRef, dependencies: [ScrollTrigger] });

  return (
    <div className="da-connections-stat">
      <span className="da-connections-stat__value">
        <span ref={numberRef}>0</span>
        {unit && <span className="da-connections-stat__unit">{unit}</span>}
      </span>
      <span className="da-connections-stat__label">{label}</span>
    </div>
  );
}
