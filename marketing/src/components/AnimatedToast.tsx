import { useRef } from 'react';
import type { ReactNode } from 'react';
import { gsap, useGSAP } from '#/lib/gsap';

interface AnimatedToastProps {
  children: ReactNode;
  className?: string;
}

/**
 * GSAP entrance wrapper for ephemeral toast notifications.
 *
 * Eliminates the jarring pop-in that occurs when React state-toggles a toast
 * into existence with no CSS transition. One-shot on mount — fades and
 * slides in from slightly above, then stays static. No exit animation
 * (toast unmounts instantly on dismiss, which is correct UX).
 *
 * ROUTER applies the className (e.g. 'da-verify-toast') — this component
 * owns only the entrance motion, not the toast's visual identity.
 */
export default function AnimatedToast({ children, className }: AnimatedToastProps) {
  const toastRef = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    if (!toastRef.current) return;

    gsap.fromTo(
      toastRef.current,
      { opacity: 0, y: -8 },
      { opacity: 1, y: 0, duration: 0.15, ease: 'power2.out' },
    );
  }, { scope: toastRef });

  return (
    <div ref={toastRef} className={className}>
      {children}
    </div>
  );
}
