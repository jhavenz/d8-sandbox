import { useRef, useEffect, useState, type ReactNode } from 'react';

export function ScrollReveal({
  children,
  delay = 0,
  className = '',
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  // Survives StrictMode double-mounts so a remounted observer doesn't miss its trigger.
  const revealedRef = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Users who prefer reduced motion see content immediately — no scroll animation.
    // The .da-scroll-reveal CSS class also collapses the transition to none via @media.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || revealedRef.current) {
      revealedRef.current = true;
      setVisible(true);
      return;
    }

    const rect = el.getBoundingClientRect();
    const alreadyInView = rect.top < window.innerHeight && rect.bottom > 0;
    if (alreadyInView) {
      revealedRef.current = true;
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          revealedRef.current = true;
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.05, rootMargin: '0px 0px -8px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={className ? `da-scroll-reveal ${className}` : 'da-scroll-reveal'}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? 'translateY(0)' : 'translateY(24px)',
        transition: `opacity 0.8s cubic-bezier(0.33,1,0.68,1) ${delay}s, transform 0.8s cubic-bezier(0.33,1,0.68,1) ${delay}s`,
      }}
    >
      {children}
    </div>
  );
}
