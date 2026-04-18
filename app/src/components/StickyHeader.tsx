import { useState, useEffect } from 'react'
import { Link } from '@tanstack/react-router'
import { Wordmark } from './Wordmark'
import { Menu, X } from 'lucide-react'

export function StickyHeader({ loggedIn }: { loggedIn: boolean }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 80)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <>
      {menuOpen && (
        <div
          className="fixed inset-0 z-40 bg-d8-bg/70 backdrop-blur-[8px] md:hidden"
          onClick={() => setMenuOpen(false)}
        />
      )}

      <header
        className={`fixed top-0 left-0 right-0 z-50 border-b border-d8-border bg-d8-bg/90 backdrop-blur-[6px] transition-all duration-200 ${
          visible ? 'opacity-100 translate-y-0 pointer-events-auto' : 'opacity-0 -translate-y-1 pointer-events-none'
        }`}
      >
        <div className="mx-auto max-w-[960px] px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <Link to="/"><Wordmark size="sm" /></Link>
            <nav className="hidden md:flex items-center gap-6">
              <a href="#pricing" className="text-[14px] text-d8-text-muted hover:text-d8-text tracking-[0.02em] transition-colors duration-200">Pricing</a>
              <Link to="/docs" className="text-[14px] text-d8-text-muted hover:text-d8-text tracking-[0.02em] transition-colors duration-200">Docs</Link>
              <a href="#contact" className="text-[14px] text-d8-text-muted hover:text-d8-text tracking-[0.02em] transition-colors duration-200">Contact</a>
            </nav>
          </div>
          <div className="flex items-center gap-3">
            {loggedIn ? (
              <Link to="/dashboard" className="hidden md:inline-flex px-4 py-2 bg-d8-primary text-d8-bg rounded-[4px] text-[14px] tracking-[0.02em] hover:opacity-90 transition-opacity duration-200" style={{ fontWeight: 600 }}>
                Dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="hidden md:inline-flex px-4 py-2 border border-d8-border-bright text-d8-text rounded-[4px] text-[14px] tracking-[0.02em] hover:bg-d8-surface-1 transition-colors duration-200">
                  Sign In
                </Link>
                <Link to="/start" className="hidden md:inline-flex px-4 py-2 bg-d8-primary text-d8-bg rounded-[4px] text-[14px] tracking-[0.02em] hover:opacity-90 transition-opacity duration-200" style={{ fontWeight: 600 }}>
                  Get Started
                </Link>
              </>
            )}
            <button onClick={() => setMenuOpen(!menuOpen)} className="md:hidden text-d8-text-muted hover:text-d8-text transition-colors duration-200">
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </header>

      {menuOpen && (
        <div className="fixed top-16 left-0 right-0 z-50 md:hidden border-b border-d8-border bg-d8-bg/95 backdrop-blur-[6px]">
          <div className="px-5 py-5 flex flex-col gap-4">
            <a href="#pricing" onClick={() => setMenuOpen(false)} className="text-[15px] text-d8-text-muted hover:text-d8-text transition-colors duration-200">Pricing</a>
            <Link to="/docs" onClick={() => setMenuOpen(false)} className="text-[15px] text-d8-text-muted hover:text-d8-text transition-colors duration-200">Docs</Link>
            <a href="#contact" onClick={() => setMenuOpen(false)} className="text-[15px] text-d8-text-muted hover:text-d8-text transition-colors duration-200">Contact</a>
            <div className="h-px bg-d8-border my-1" />
            {loggedIn ? (
              <Link to="/dashboard" onClick={() => setMenuOpen(false)} className="inline-flex items-center justify-center px-4 py-2.5 bg-d8-primary text-d8-bg rounded-[4px] text-[14px] tracking-[0.02em] hover:opacity-90 transition-opacity duration-200" style={{ fontWeight: 600 }}>Dashboard</Link>
            ) : (
              <>
                <Link to="/login" onClick={() => setMenuOpen(false)} className="text-[15px] text-d8-text-muted hover:text-d8-text transition-colors duration-200">Sign In</Link>
                <Link to="/start" onClick={() => setMenuOpen(false)} className="inline-flex items-center justify-center px-4 py-2.5 bg-d8-primary text-d8-bg rounded-[4px] text-[14px] tracking-[0.02em] hover:opacity-90 transition-opacity duration-200" style={{ fontWeight: 600 }}>Get Started</Link>
              </>
            )}
          </div>
        </div>
      )}
    </>
  )
}
