import { useState, useEffect } from 'react';
import { useRouterState } from '@tanstack/react-router';
import { usePlatform } from '../lib/platform';

export function StickyHeader() {
  // `isMac` comes from the root route loader (server-side UA sniff), so
  // the CTA button is correct on the first server render -- no flip
  // after hydration, no layout shift.
  const { isMac } = usePlatform();

  // `visible` must start as false: the server has no concept of scroll
  // position, so any other initial value would be a guess. We fix the
  // post-hydration flicker by checking the real scroll position inside
  // the mount effect (synchronously, before paint) rather than waiting
  // for the first scroll event.
  const [visible, setVisible] = useState(false);

  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const onWaitlist = pathname.startsWith('/waitlist');

  useEffect(() => {
    // Initial state from the actual scroll position. If the user landed
    // deep in the page (anchor link, refresh mid-scroll), we flip to
    // visible immediately during hydration instead of waiting for the
    // first scroll event.
    setVisible(window.scrollY > 500);

    function onScroll() {
      setVisible(window.scrollY > 500);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className={`da-header${visible ? ' da-header--visible' : ''}`}>
      <div className="da-header__left">
        <a href="/" className="da-header__brand">
          <img src="/wordmark.png" alt="Daemon8" className="da-header__logo-img" />
        </a>
        {!onWaitlist && (
          <nav className="da-header__nav">
            <a href="#pricing" className="da-header__nav-link">Pricing</a>
            <a href="https://github.com/havy-tech/daemon8" className="da-header__nav-link">GitHub</a>
          </nav>
        )}
      </div>
      {!onWaitlist && (
        isMac ? (
          <a href="/login" className="da-header__cta">
            Start Free Trial
          </a>
        ) : (
          <a href="/waitlist" className="da-header__cta">
            Join Mailing List
          </a>
        )
      )}
    </header>
  );
}
