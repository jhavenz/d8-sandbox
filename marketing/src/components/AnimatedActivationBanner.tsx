import { useRef } from 'react';
import type { ReactNode } from 'react';
import { gsap, useGSAP } from '#/lib/gsap';

interface AnimatedActivationBannerProps {
  children: ReactNode;
}

/**
 * Thin GSAP entrance wrapper for the Pro activation banner.
 *
 * ROUTER renders this around banner content after a successful Stripe
 * checkout redirect. CANVAS styles .da-pro-activation-banner when online.
 * This component owns only the entrance animation — no layout, no copy.
 *
 * Animation: fade in + slight slide-down from y -12, 400ms power2.out.
 * One-shot on mount. useGSAP handles cleanup automatically on unmount.
 */
export default function AnimatedActivationBanner({ children }: AnimatedActivationBannerProps) {
  const bannerRef = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    if (!bannerRef.current) return;

    gsap.fromTo(
      bannerRef.current,
      { opacity: 0, y: -12 },
      { opacity: 1, y: 0, duration: 0.4, ease: 'power2.out' },
    );
  }, { scope: bannerRef });

  return (
    <div ref={bannerRef} className="da-pro-activation-banner">
      {children}
    </div>
  );
}
