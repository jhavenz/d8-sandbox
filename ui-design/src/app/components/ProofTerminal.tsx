const lines = [
  { origin: ':@Lead>', msg: 'A POST /api/cart failure occurred, delegating to :@Page> agent', color: '#E8915A', type: 'error' },
  { origin: ':@Page>', msg: 'investigating cart failure \u2014 reading server logs...', color: '#6C9EF8', type: 'agent' },
  { origin: ':@Grant>', msg: '[ACK] Stripe SDK implementation complete', color: 'var(--d8-text-muted)', type: 'log' },
  { origin: ':@Lead>', msg: ':@Grant finished the Stripe SDK, they\'ll now write the webhook while I review', color: '#E8915A', type: 'agent' },
  { origin: ':@Grant>', msg: 'Starting the Stripe webhook implementation...', color: '#6EE7A0', type: 'agent' },
  { origin: ':@Wire>', msg: 'Cart failure caused by missing .env value, checking 1Password...', color: '#C4A6F5', type: 'agent' },
  { origin: ':@Iris', msg: '[ACK] Contact form design completed. Awaiting next task...', color: 'var(--d8-text-muted)', type: 'log' },
];

export function ProofTerminal() {
  return (
    <div className="border border-d8-border-bright rounded-[8px] bg-d8-surface-2 overflow-hidden">
      <div className="px-4 py-2.5 border-b border-d8-border flex items-center gap-2">
        <div className="flex gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-d8-text-muted/20" />
          <span className="w-2.5 h-2.5 rounded-full bg-d8-text-muted/20" />
          <span className="w-2.5 h-2.5 rounded-full bg-d8-text-muted/20" />
        </div>
        <span className="text-[12px] text-d8-text-muted tracking-[0.05em] ml-2" style={{ fontFamily: 'var(--font-mono)' }}>observation stream</span>
      </div>
      <div className="p-4 space-y-1 overflow-x-auto">
        {lines.map((l, i) => (
          <div key={i} className="flex gap-0 text-[13px] md:text-[14px] whitespace-nowrap" style={{ fontFamily: 'var(--font-mono)' }}>
            <span className="shrink-0" style={{ color: l.color }}>{l.origin}</span>
            <span className="text-d8-text-muted mx-1.5">&rarr;</span>
            <span className="text-d8-text/80">{l.msg}</span>
          </div>
        ))}
      </div>
    </div>
  );
}