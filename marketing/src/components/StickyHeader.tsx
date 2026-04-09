import { useState, useEffect } from 'react';

export function StickyHeader() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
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
        <a href="/" className="da-header__brand" aria-label="Daemon8">
          <img src="/wordmark.svg" alt="Daemon8" className="da-header__logo-img" />
        </a>
        <nav className="da-header__nav">
          <a href="#pricing" className="da-header__nav-link">Pricing</a>
          <a href="https://github.com/havy-tech/daemon8" className="da-header__nav-link">GitHub</a>
        </nav>
      </div>
      <a href="/login" className="da-header__cta">
        Try It Out
      </a>
    </header>
  );
}
