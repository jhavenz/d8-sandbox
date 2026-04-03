import { useState, useEffect } from 'react';
import { useRouterState } from '@tanstack/react-router';
import { Daemon8Icon } from './Daemon8Logo';

const STRIPE_CHECKOUT_URL = '/api/stripe/checkout';

export function StickyHeader() {
  const [visible, setVisible] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const onWaitlist = pathname.startsWith('/waitlist');

  useEffect(() => {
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
          <Daemon8Icon size={20} />
          <span className="da-header__wordmark">DAEMON<span>8</span></span>
        </a>
        {!onWaitlist && (
          <nav className="da-header__nav">
            <a href="#install" className="da-header__nav-link">Install</a>
            <a href="#pricing" className="da-header__nav-link">Pricing</a>
            <a href="https://daemon8.ai/docs" className="da-header__nav-link">Docs</a>
          </nav>
        )}
      </div>
      {!onWaitlist && (
        <form action={STRIPE_CHECKOUT_URL} method="POST">
          <button type="submit" className="da-header__cta">
            Start Free Trial
          </button>
        </form>
      )}
    </header>
  );
}
