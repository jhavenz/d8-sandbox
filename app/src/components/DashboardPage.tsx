import { useState, useEffect, useRef } from 'react'
import { Link, useSearch, useRouter } from '@tanstack/react-router'
import { Wordmark } from './Wordmark'
import { CopyButton } from './CopyButton'
import { McpConfigTabs } from './McpConfigTabs'
import { Eye, EyeOff, ChevronDown, Check } from 'lucide-react'
import {
  signOut,
  getLicenseDevicesFn,
  createStripeCheckoutFn,
  createStripePortalFn,
  reVerifyLicense,
  setPasswordFn,
} from '#/lib/server'
import type { License, Device, User } from '#/lib/api'

import { Route } from '../routes/dashboard'

const statusColors: Record<string, { bg: string; text: string; dot: string }> = {
  active: { bg: 'bg-d8-primary/10', text: 'text-d8-primary', dot: 'bg-d8-primary' },
  expiring: { bg: 'bg-d8-primary/10', text: 'text-d8-primary/70', dot: 'bg-d8-primary/70' },
  past_due: { bg: 'bg-d8-error/10', text: 'text-d8-error', dot: 'bg-d8-error' },
  expired: { bg: 'bg-d8-error/10', text: 'text-d8-error', dot: 'bg-d8-error' },
}

const docsLinks = [
  { label: 'Installation guide', href: 'https://daemon8.ai/docs/install' },
  { label: 'MCP setup', href: 'https://daemon8.ai/docs/mcp' },
  { label: 'CLI reference', href: 'https://daemon8.ai/docs/cli' },
  { label: 'SDK docs', href: 'https://daemon8.ai/docs/sdk' },
]

function avatarFallbackUrl(user: User): string {
  const seed = user.name?.trim() || user.email
  return `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(seed)}&backgroundColor=2a2a3a,3a3a52,4a4a6a&textColor=ffffff&fontWeight=600`
}

function Avatar({ user, size }: { user: User; size: number }) {
  const fallback = avatarFallbackUrl(user)
  const [src, setSrc] = useState(user.avatar_url || fallback)
  useEffect(() => {
    setSrc(user.avatar_url || fallback)
  }, [user.avatar_url, fallback])
  return (
    <img
      src={src}
      alt=""
      width={size}
      height={size}
      referrerPolicy="no-referrer"
      onError={() => { if (src !== fallback) setSrc(fallback) }}
      className="rounded-full bg-d8-surface-3"
      style={{ width: size, height: size }}
    />
  )
}

function AccountMenu({ user, onOpenProfile }: { user: User; onOpenProfile: () => void }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const handleSignOut = async () => {
    await signOut()
    window.location.href = '/'
  }

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(v => !v)}
        className="flex items-center gap-2 px-2 py-1 rounded-[4px] hover:bg-d8-surface-2 transition-colors duration-150"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <Avatar user={user} size={28} />
        <ChevronDown size={14} className="text-d8-text-muted" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-56 border border-d8-border rounded-[8px] bg-d8-surface-1 shadow-xl overflow-hidden z-40"
        >
          <div className="px-3 py-2 border-b border-d8-border">
            {user.name && <p className="text-[13px] text-d8-text truncate" style={{ fontWeight: 500 }}>{user.name}</p>}
            <p className="text-[12px] text-d8-text-muted truncate">{user.email}</p>
          </div>
          <button
            role="menuitem"
            onClick={() => { setOpen(false); onOpenProfile() }}
            className="w-full text-left px-3 py-2 text-[13px] text-d8-text-muted hover:text-d8-text hover:bg-d8-surface-2 transition-colors duration-150"
          >
            Profile
          </button>
          <Link
            to="/docs"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="block w-full text-left px-3 py-2 text-[13px] text-d8-text-muted hover:text-d8-text hover:bg-d8-surface-2 transition-colors duration-150"
          >
            Docs
          </Link>
          <button
            role="menuitem"
            onClick={handleSignOut}
            className="w-full text-left px-3 py-2 text-[13px] text-d8-text-muted hover:text-d8-text hover:bg-d8-surface-2 transition-colors duration-150 border-t border-d8-border"
          >
            Sign out
          </button>
        </div>
      )}
    </div>
  )
}

function DashHeader({
  user,
  onOpenProfile,
  contentMaxWidth,
}: {
  user: User
  onOpenProfile: () => void
  contentMaxWidth: string
}) {
  return (
    <header className="border-b border-d8-border h-16 flex items-center px-4">
      <div className={`mx-auto ${contentMaxWidth} w-full flex items-center justify-between`}>
        <Link to="/"><Wordmark size="sm" /></Link>
        <AccountMenu user={user} onOpenProfile={onOpenProfile} />
      </div>
    </header>
  )
}

function ProfileModal({
  user,
  passwordSet,
  onClose,
  onSetPassword,
}: {
  user: User
  passwordSet: boolean
  onClose: () => void
  onSetPassword: () => void
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center px-4"
      style={{ background: 'rgba(0,0,0,0.6)' }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="w-full max-w-[420px] border border-d8-border rounded-[8px] bg-d8-surface-1 p-6">
        <div className="flex items-center gap-3 mb-5">
          <Avatar user={user} size={48} />
          <div className="min-w-0">
            {user.name && <p className="text-[15px] text-d8-text truncate" style={{ fontWeight: 500 }}>{user.name}</p>}
            <p className="text-[13px] text-d8-text-muted truncate">{user.email}</p>
          </div>
        </div>

        <div className="space-y-3 mb-5">
          <ProfileField label="Email">
            <span className="flex items-center gap-2">
              <span className="text-[13px] text-d8-text font-mono truncate">{user.email}</span>
              {user.email_verified && (
                <span className="inline-flex items-center gap-1 text-[11px] text-d8-primary">
                  <Check size={12} /> verified
                </span>
              )}
            </span>
          </ProfileField>

          <ProfileField label="Password">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[13px] text-d8-text-muted">
                {passwordSet ? 'Set' : 'Not set — sign-in via Google or GitHub only'}
              </span>
              <button
                onClick={onSetPassword}
                className="shrink-0 px-3 py-1 border border-d8-border-bright rounded-[4px] text-[12px] text-d8-text-muted hover:text-d8-text transition-colors duration-200"
              >
                {passwordSet ? 'Change' : 'Set password'}
              </button>
            </div>
          </ProfileField>
        </div>

        <button
          onClick={onClose}
          className="w-full px-4 py-2 border border-d8-border-bright rounded-[4px] text-[13px] text-d8-text-muted hover:text-d8-text transition-colors duration-200"
        >
          Close
        </button>
      </div>
    </div>
  )
}

function ProfileField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-[11px] text-d8-text-muted tracking-[0.06em] mb-1" style={{ fontWeight: 600 }}>
        {label.toUpperCase()}
      </p>
      {children}
    </div>
  )
}

function AccountRow({
  email,
  tier,
  onUpgrade,
  onLearnMore,
}: {
  email: string
  tier: 'free' | 'pro'
  onUpgrade?: () => void
  onLearnMore?: () => void
}) {
  return (
    <div className="mb-6 border border-d8-border rounded-[8px] bg-d8-surface-1 px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-3">
      <div className="flex items-center gap-2 min-w-0 flex-1">
        <span className="text-[13px] text-d8-text-muted truncate">{email}</span>
        <span
          className={`shrink-0 text-[11px] tracking-[0.06em] border rounded-[3px] px-1.5 py-0.5 ${
            tier === 'pro'
              ? 'border-d8-pro/40 text-d8-pro'
              : 'border-d8-border text-d8-text-muted'
          }`}
          style={{ fontWeight: 600 }}
        >
          {tier.toUpperCase()}
        </span>
      </div>
      {tier === 'free' && onUpgrade && (
        <div className="inline-flex self-stretch sm:self-auto border border-d8-border-bright rounded-[4px] overflow-hidden shrink-0">
          <button
            onClick={onLearnMore}
            className="flex-1 sm:flex-initial px-3 py-1.5 text-[13px] text-d8-text-muted hover:text-d8-text hover:bg-d8-surface-2 transition-colors duration-200 border-r border-d8-border-bright"
          >
            Learn more
          </button>
          <button
            onClick={onUpgrade}
            className="flex-1 sm:flex-initial px-3 py-1.5 bg-d8-primary text-d8-bg text-[13px] hover:opacity-90 transition-opacity duration-200"
            style={{ fontWeight: 600 }}
          >
            Upgrade
          </button>
        </div>
      )}
    </div>
  )
}

function DocsLinks() {
  return (
    <div className="border border-d8-border rounded-[8px] bg-d8-surface-1 p-5">
      <p className="text-[12px] text-d8-text-muted tracking-[0.05em] mb-3" style={{ fontWeight: 500 }}>DOCS</p>
      <div className="grid grid-cols-2 gap-y-2 gap-x-4">
        {docsLinks.map(({ label, href }) => (
          <a
            key={href}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[13px] text-d8-text-muted hover:text-d8-primary transition-colors duration-200"
          >
            {label} &rarr;
          </a>
        ))}
      </div>
    </div>
  )
}

function McpCallout() {
  return (
    <div className="border-l-2 border-d8-primary/50 bg-d8-primary/5 rounded-r-[4px] px-3 py-2.5 mb-3 text-[13px] text-d8-text-muted leading-relaxed">
      Daemon8 works with MCP-enabled AI coding tools. Don't have one installed?{' '}
      <a href="https://developers.openai.com/codex/app" target="_blank" rel="noopener noreferrer" className="text-d8-primary hover:underline">Codex</a>,{' '}
      <a href="https://code.claude.com/docs/en/desktop-quickstart" target="_blank" rel="noopener noreferrer" className="text-d8-primary hover:underline">Claude Desktop</a>,{' '}
      <a href="https://code.claude.com/docs/en/quickstart" target="_blank" rel="noopener noreferrer" className="text-d8-primary hover:underline">Claude Code</a>, or{' '}
      <a href="https://geminicli.com/docs/get-started/installation/" target="_blank" rel="noopener noreferrer" className="text-d8-primary hover:underline">Gemini CLI</a>{' '}
      each support MCP out of the box.
    </div>
  )
}

function InstallTabs({ macCmd, winCmd, note }: { macCmd: string; winCmd: string; note: string }) {
  const [tab, setTab] = useState<'mac' | 'win'>('mac')

  useEffect(() => {
    if (/Win/i.test(navigator.userAgent)) setTab('win')
  }, [])

  const cmd = tab === 'mac' ? macCmd : winCmd

  return (
    <>
      <McpCallout />
      <div className="border border-d8-border-bright rounded-[4px] bg-d8-surface-2 overflow-hidden">
        <div className="flex border-b border-d8-border-bright">
          {(['mac', 'win'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-3 py-1.5 text-[11px] tracking-[0.04em] transition-colors duration-150 border-r border-d8-border-bright last:border-r-0 ${
                tab === t ? 'text-d8-text bg-d8-surface-3' : 'text-d8-text-muted hover:text-d8-text'
              }`}
              style={{ fontWeight: tab === t ? 600 : 400 }}
            >
              {t === 'mac' ? 'macOS & Linux' : 'Windows'}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 p-3">
          <div className="flex-1 overflow-x-auto min-w-0">
            <code className="font-mono text-[13px] text-d8-text whitespace-nowrap">{cmd}</code>
          </div>
          <CopyButton text={cmd} />
        </div>
        <p className="text-[12px] text-d8-text-muted px-3 pb-3">{note}</p>
      </div>
    </>
  )
}

function NoKeyState() {
  return (
    <div className="border border-d8-border rounded-[8px] bg-d8-surface-1 p-5 mb-6">
      <p className="text-[12px] text-d8-text-muted tracking-[0.05em] mb-2" style={{ fontWeight: 500 }}>YOUR INSTALL COMMAND</p>
      <p className="text-[13px] text-d8-text-muted">
        Your install key couldn't be loaded. Try signing out and back in. If this persists,{' '}
        <a href="mailto:support@daemon8.ai" className="text-d8-primary hover:underline">contact support</a>.
      </p>
    </div>
  )
}

function SetPasswordModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (password !== confirm) { setError('Passwords do not match.'); return }
    if (password.length < 8) { setError('Password must be at least 8 characters.'); return }
    setSaving(true)
    try {
      const result = await setPasswordFn({ data: { password, passwordConfirmation: confirm } })
      if (result.ok) { onSuccess() } else { setError(result.error ?? 'Failed to set password.') }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center px-4"
      style={{ background: 'rgba(0,0,0,0.6)' }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="w-full max-w-[400px] border border-d8-border rounded-[8px] bg-d8-surface-1 p-6">
        <h2 className="text-[20px] text-d8-text tracking-[-0.02em] mb-1">Set a password</h2>
        <p className="text-[13px] text-d8-text-muted mb-5">Add a password so you can sign in with email in addition to Google or GitHub.</p>
        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="password"
            placeholder="New password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            className="w-full px-4 h-11 bg-d8-surface-2 border border-d8-border-bright rounded-[4px] text-d8-text text-[14px] placeholder:text-d8-text-muted/50 focus:outline-none focus:border-d8-primary transition-colors duration-200"
            autoFocus
          />
          <input
            type="password"
            placeholder="Confirm password"
            value={confirm}
            onChange={e => setConfirm(e.target.value)}
            className="w-full px-4 h-11 bg-d8-surface-2 border border-d8-border-bright rounded-[4px] text-d8-text text-[14px] placeholder:text-d8-text-muted/50 focus:outline-none focus:border-d8-primary transition-colors duration-200"
          />
          {error && <p className="text-[13px] text-d8-error">{error}</p>}
          <div className="flex gap-2 pt-1">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 px-4 py-2.5 bg-d8-primary text-d8-bg rounded-[4px] text-[14px] hover:opacity-90 transition-opacity duration-200 disabled:opacity-50"
              style={{ fontWeight: 600 }}
            >
              {saving ? 'Saving…' : 'Set Password'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 border border-d8-border-bright rounded-[4px] text-[14px] text-d8-text-muted hover:text-d8-text transition-colors duration-200"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export function DashboardPage() {
  const { user, licenses } = Route.useLoaderData()
  const search = useSearch({ from: '/dashboard' })
  const router = useRouter()

  const [showKey, setShowKey] = useState(false)
  const [devices, setDevices] = useState<Device[]>([])
  const [checkoutSuccess, setCheckoutSuccess] = useState(false)
  const [stripeError, setStripeError] = useState('')
  const [showPasswordModal, setShowPasswordModal] = useState(false)
  const [showProfileModal, setShowProfileModal] = useState(false)
  const [passwordSet, setPasswordSet] = useState(user.has_password)

  const proLicense = licenses.find(
    (l: License) => l.tier === 'pro' && (l.status === 'active' || l.status === 'expiring'),
  )
  const freeLicense = licenses.find((l: License) => l.tier === 'free') ?? null
  const isPro = !!proLicense
  const activeLicense = proLicense ?? freeLicense
  const licenseId = activeLicense?.id ?? ''

  const installCmd = licenseId
    ? `curl -fsSL https://daemon8.ai/install/${licenseId} | sh`
    : ''
  const winInstallCmd = licenseId
    ? `irm https://daemon8.ai/install-win/${licenseId} | iex`
    : ''

  const masked = licenseId
    ? licenseId.slice(0, 6) + '\u2022'.repeat(Math.max(0, licenseId.length - 10)) + licenseId.slice(-4)
    : ''

  useEffect(() => {
    if (search.checkout === 'success' && search.session_id) {
      reVerifyLicense({ data: { sessionId: search.session_id } })
        .then(() => {
          setCheckoutSuccess(true)
          router.invalidate()
        })
        .catch(() => {})
    }
  }, [search.checkout, search.session_id])

  useEffect(() => {
    if (isPro && proLicense) {
      getLicenseDevicesFn({ data: { licenseId: proLicense.id } })
        .then(setDevices)
        .catch(() => {})
    }
  }, [isPro, proLicense])

  const handleUpgrade = async () => {
    setStripeError('')
    try {
      const result = await createStripeCheckoutFn()
      window.open(result.url, '_blank', 'noopener,noreferrer')
    } catch {
      setStripeError('Something went wrong. Please try again.')
    }
  }

  const handleManageSubscription = async () => {
    if (!proLicense) return
    setStripeError('')
    try {
      const result = await createStripePortalFn({ data: { licenseId: proLicense.id } })
      window.location.href = result.url
    } catch {
      setStripeError('Something went wrong. Please try again.')
    }
  }

  return (
    <div className="min-h-screen">
      <DashHeader
        user={user}
        onOpenProfile={() => setShowProfileModal(true)}
        contentMaxWidth={isPro ? 'max-w-[720px]' : 'max-w-[560px]'}
      />

      <div className="mx-auto max-w-[720px] px-4 py-10">
        {checkoutSuccess && (
          <div className="mb-6 p-4 border border-d8-free/30 rounded-[8px] bg-d8-free/5 text-center">
            <p className="text-[15px] text-d8-free" style={{ fontWeight: 500 }}>
              Welcome to Daemon8 Pro
            </p>
            <p className="text-[14px] text-d8-text-muted mt-1">
              Your paid plan is active. Install the daemon on any device using the command below.
            </p>
          </div>
        )}

        {!isPro ? (
          <div className="max-w-[560px] mx-auto">
            <AccountRow
              email={user.email}
              tier="free"
              onUpgrade={handleUpgrade}
              onLearnMore={() => { window.location.href = '/docs' }}
            />
            {stripeError && <p className="text-[13px] text-d8-error mb-4">{stripeError}</p>}

            <h1 className="text-[28px] text-d8-text tracking-[-0.02em] mb-2">Get started</h1>
            <p className="text-[15px] text-d8-text-muted mb-1">
              Free gives your agents real-time read access to the shared stream — console output, network activity, and application events. Pro adds browser control, screenshots, device actions, and the full command surface.
            </p>
            <p className="text-[14px] text-d8-text-muted mb-6">
              Follow the steps below, or{' '}
              <a href="https://daemon8.ai/docs" className="text-d8-primary hover:underline">read the docs</a>
              {' '}for a full walkthrough.
            </p>

            {licenseId ? (
              <div className="border border-d8-border rounded-[8px] bg-d8-surface-1 p-5 mb-6">
                <p className="text-[12px] text-d8-text-muted tracking-[0.05em] mb-3" style={{ fontWeight: 500 }}>YOUR INSTALL COMMAND</p>
                <InstallTabs
                  macCmd={installCmd}
                  winCmd={winInstallCmd}
                  note="This command is unique to your account. Do not share it."
                />
              </div>
            ) : (
              <NoKeyState />
            )}

            <div className="border border-d8-border rounded-[8px] bg-d8-surface-1 p-5 mb-6">
              <p className="text-[12px] text-d8-text-muted tracking-[0.05em] mb-1" style={{ fontWeight: 500 }}>MCP CONFIGURATION</p>
              <p className="text-[13px] text-d8-text-muted mb-0">
                Add this to your tool's MCP config, or run <code className="font-mono text-d8-text text-[12px]">daemon8 setup</code> to write it automatically for Claude Code, Cursor, Windsurf, and Gemini CLI.
              </p>
              <McpConfigTabs />
            </div>
          </div>
        ) : (
          <>
            <AccountRow email={user.email} tier="pro" />

            <div className="mb-6">
              <h1 className="text-[28px] text-d8-text tracking-[-0.02em] mb-1">Daemon8 Pro</h1>
              <p className="text-[15px] text-d8-text-muted">Unlimited devices. Agents observe and act through the same shared stream.</p>
            </div>

            <div className="border border-d8-border rounded-[8px] bg-d8-surface-1 overflow-hidden mb-6">
              <div className="p-4 md:p-5">
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div>
                    <p className="text-[15px] text-d8-text" style={{ fontWeight: 500 }}>Pro &mdash; $100/year</p>
                    {proLicense.expires_at && (
                      <p className="text-[13px] text-d8-text-muted mt-0.5">
                        Renews {new Date(proLicense.expires_at).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                  {(() => {
                    const sc = statusColors[proLicense.status] ?? statusColors.active
                    return (
                      <span
                        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[24px] text-[12px] tracking-[0.05em] ${sc.bg} ${sc.text}`}
                        style={{ fontWeight: 500 }}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${sc.dot}`} />
                        {proLicense.status.toUpperCase()}
                      </span>
                    )
                  })()}
                </div>

                <div className="mb-4">
                  <p className="text-[12px] text-d8-text-muted tracking-[0.05em] mb-1" style={{ fontWeight: 500 }}>INSTALL TOKEN</p>
                  <div className="flex items-center gap-2">
                    <code className="font-mono text-[13px] text-d8-text">{showKey ? proLicense.id : masked}</code>
                    <button
                      onClick={() => setShowKey(!showKey)}
                      className="text-d8-text-muted hover:text-d8-text shrink-0"
                    >
                      {showKey ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                    <CopyButton text={proLicense.id} />
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-[13px] mb-4">
                  {[
                    ['Plan', 'Pro'],
                    ['Started', new Date(proLicense.created_at).toLocaleDateString()],
                    ['Days remaining', proLicense.days_remaining != null ? String(proLicense.days_remaining) : '--'],
                  ].map(([label, val]) => (
                    <div key={label}>
                      <p className="text-d8-text-muted tracking-[0.05em]" style={{ fontWeight: 500 }}>{label}</p>
                      <p className="font-mono text-d8-text">{val}</p>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={handleManageSubscription}
                    className="px-3 py-1.5 border border-d8-border-bright rounded-[4px] text-[13px] text-d8-text-muted hover:text-d8-text transition-colors duration-200"
                  >
                    Manage Subscription
                  </button>
                </div>
                {stripeError && <p className="text-[13px] text-d8-error mt-2">{stripeError}</p>}
              </div>
            </div>

            {licenseId ? (
              <div className="border border-d8-border rounded-[8px] bg-d8-surface-1 p-5 mb-6">
                <p className="text-[12px] text-d8-text-muted tracking-[0.05em] mb-3" style={{ fontWeight: 500 }}>INSTALL ON ANY DEVICE</p>
                <InstallTabs
                  macCmd={installCmd}
                  winCmd={winInstallCmd}
                  note="Run this command on any device. Your paid plan covers unlimited devices."
                />
              </div>
            ) : (
              <NoKeyState />
            )}

            <div className="border border-d8-border rounded-[8px] bg-d8-surface-1 p-5 mb-6">
              <p className="text-[12px] text-d8-text-muted tracking-[0.05em] mb-1" style={{ fontWeight: 500 }}>MCP CONFIGURATION</p>
              <p className="text-[13px] text-d8-text-muted mb-0">
                Add this to your tool's MCP config, or run <code className="font-mono text-d8-text text-[12px]">daemon8 setup</code> to write it automatically for Claude Code, Cursor, Windsurf, and Gemini CLI.
              </p>
              <McpConfigTabs />
            </div>

            <div className="border border-d8-border rounded-[8px] bg-d8-surface-1 overflow-hidden mb-6">
              <div className="px-4 md:px-5 py-3 border-b border-d8-border flex items-center justify-between">
                <p className="text-[12px] text-d8-text-muted tracking-[0.05em]" style={{ fontWeight: 500 }}>
                  CONNECTED DEVICES ({devices.length})
                </p>
              </div>
              <div className="divide-y divide-d8-border/50">
                {devices.length === 0 ? (
                  <div className="px-4 md:px-5 py-6 text-center">
                    <p className="text-[14px] text-d8-text-muted">No devices connected yet. Install the daemon to see your devices here.</p>
                  </div>
                ) : (
                  devices.map((d) => (
                    <div key={d.machine_id} className="px-4 md:px-5 py-3 flex items-center justify-between gap-4">
                      <div>
                        <p className="font-mono text-[13px] text-d8-text">{d.machine_id}</p>
                        <p className="text-[12px] text-d8-text-muted">{d.os} {d.os_version}</p>
                      </div>
                      <p className="text-[12px] text-d8-text-muted shrink-0">
                        Last seen {new Date(d.last_seen_at).toLocaleDateString()}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>

            <DocsLinks />
          </>
        )}
      </div>

      {showProfileModal && (
        <ProfileModal
          user={user}
          passwordSet={passwordSet}
          onClose={() => setShowProfileModal(false)}
          onSetPassword={() => {
            setShowProfileModal(false)
            setShowPasswordModal(true)
          }}
        />
      )}

      {showPasswordModal && (
        <SetPasswordModal
          onClose={() => setShowPasswordModal(false)}
          onSuccess={() => {
            setPasswordSet(true)
            setShowPasswordModal(false)
          }}
        />
      )}
    </div>
  )
}
