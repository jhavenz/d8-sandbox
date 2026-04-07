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
  // Once we've revealed, we stay revealed -- even across StrictMode
  // double-mounts. Without this guard, the first mount's cleanup would
  // disconnect the observer; the second mount would create a new one
  // that never fires because the element was already in view (no new
  // intersection event) and `visible` already-revealed state gets lost.
  const revealedRef = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Already revealed on a previous mount -- nothing to do.
    if (revealedRef.current) {
      setVisible(true);
      return;
    }

    // Short-circuit: if the element is already in the viewport on
    // mount (direct navigation, route transition, page reload at scroll
    // position), reveal immediately and skip the observer entirely.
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
      className={className || undefined}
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
