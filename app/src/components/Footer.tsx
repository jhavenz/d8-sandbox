import { Link } from '@tanstack/react-router'

export function Footer() {
  return (
    <footer className="border-t border-d8-border py-10 px-4 relative">
      <div className="absolute inset-0 bg-d8-surface-1/20" />
      <div className="mx-auto max-w-[960px] flex flex-col md:flex-row items-center justify-between gap-4 relative z-10">
        <nav className="flex flex-wrap justify-center gap-6 text-[13px] text-d8-text-muted tracking-[0.05em]">
          <a href="/#contact" className="hover:text-d8-text transition-colors duration-200">Contact</a>
          <Link to="/docs" className="hover:text-d8-text transition-colors duration-200">Docs</Link>
          <a href="https://github.com/havy-tech/daemon8-community" target="_blank" rel="noopener noreferrer" className="hover:text-d8-text transition-colors duration-200">GitHub</a>
          <Link to="/privacy" className="hover:text-d8-text transition-colors duration-200">Privacy</Link>
          <Link to="/terms" className="hover:text-d8-text transition-colors duration-200">Terms</Link>
        </nav>
        <p className="text-[13px] text-d8-text-muted tracking-[0.05em]">&copy; 2026 Havy.tech LLC</p>
      </div>
    </footer>
  )
}
