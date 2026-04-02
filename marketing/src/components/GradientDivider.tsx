export function GradientDivider() {
  return (
    <div
      style={{
        maxWidth: '1200px',
        marginInline: 'auto',
        height: '1px',
        background: 'linear-gradient(90deg, transparent, var(--basalt) 30%, var(--basalt) 70%, transparent)',
      }}
    />
  );
}
