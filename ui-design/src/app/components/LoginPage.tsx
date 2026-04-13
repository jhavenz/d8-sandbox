import { useState } from 'react';
import { Link } from 'react-router';
import { Wordmark } from './Wordmark';
import { ChevronDown, ChevronUp } from 'lucide-react';

export function LoginPage() {
  const [showEmail, setShowEmail] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('Invalid credentials. Please try again.');
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4">
      <div className="mb-8">
        <Wordmark size="md" />
      </div>
      <div className="w-full max-w-[420px] border border-d8-border rounded-[8px] bg-d8-surface-1 p-6 md:p-8">
        <p className="text-[13px] text-d8-text-muted tracking-[0.05em] mb-1" style={{ fontWeight: 500 }}>ACCOUNT ACCESS</p>
        <h1 className="text-[28px] text-d8-text tracking-[-0.02em] mb-1">Sign In</h1>
        <p className="text-[15px] text-d8-text-muted mb-6">Sign in to access your install command and manage your account.</p>

        <div className="space-y-3">
          <button className="w-full flex items-center justify-center gap-3 px-4 py-3 border border-d8-border-bright rounded-[4px] bg-d8-surface-2 text-d8-text text-[14px] hover:bg-d8-surface-3 transition-colors duration-200" style={{ fontWeight: 500 }}>
            <svg width="18" height="18" viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
            Continue with Google
          </button>
        </div>

        <button
          onClick={() => setShowEmail(!showEmail)}
          className="w-full mt-4 flex items-center justify-center gap-1 text-[13px] text-d8-text-muted hover:text-d8-text transition-colors duration-200"
        >
          Sign in with email instead
          {showEmail ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>

        {showEmail && (
          <>
            <div className="flex items-center gap-3 my-4">
              <div className="flex-1 h-px bg-d8-border" />
              <span className="text-[12px] text-d8-text-muted">or</span>
              <div className="flex-1 h-px bg-d8-border" />
            </div>
            <form onSubmit={handleSubmit} className="space-y-3">
              <input
                type="email"
                placeholder="Email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="w-full px-4 h-12 bg-d8-surface-2 border border-d8-border-bright rounded-[4px] text-d8-text text-[14px] placeholder:text-d8-text-muted/50 focus:outline-none focus:border-d8-primary transition-colors duration-200"
              />
              <input
                type="password"
                placeholder="Password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="w-full px-4 h-12 bg-d8-surface-2 border border-d8-border-bright rounded-[4px] text-d8-text text-[14px] placeholder:text-d8-text-muted/50 focus:outline-none focus:border-d8-primary transition-colors duration-200"
              />
              {error && <p className="text-[13px] text-d8-error">{error}</p>}
              <button type="submit" className="w-full px-4 py-3 bg-d8-primary text-d8-bg rounded-[4px] text-[14px] tracking-[0.02em] hover:opacity-90 transition-opacity duration-200" style={{ fontWeight: 600 }}>
                Sign In
              </button>
            </form>
          </>
        )}
      </div>
      <div className="mt-6 flex flex-col sm:flex-row items-center gap-3 text-[13px] text-d8-text-muted">
        <Link to="/" className="hover:text-d8-text transition-colors duration-200">&larr; Back to daemon8.ai</Link>
        <span className="hidden sm:inline">|</span>
        <Link to="/start" className="hover:text-d8-text transition-colors duration-200">Create an account</Link>
        <span className="hidden sm:inline">|</span>
        <Link to="/#pricing" className="hover:text-d8-text transition-colors duration-200">View pricing</Link>
      </div>
    </div>
  );
}