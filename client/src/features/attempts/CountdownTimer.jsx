import useCountdown from '../../hooks/useCountdown';

export default function CountdownTimer({ expiresAt, onExpire }) {
  const { formatted, isUrgent } = useCountdown(expiresAt, onExpire);

  return (
    <div
      style={{
        padding: '8px 16px',
        borderRadius: '8px',
        fontWeight: 700,
        fontSize: '1.15rem',
        fontFamily: 'monospace',
        backgroundColor: isUrgent ? '#fee2e2' : '#e0f2fe',
        color: isUrgent ? '#dc2626' : '#0369a1',
        border: `1px solid ${isUrgent ? '#f87171' : '#7dd3fc'}`,
        display: 'inline-flex',
        alignItems: 'center',
        gap: '8px',
      }}
    >
      <span>Thời gian còn lại:</span>
      <span>{formatted}</span>
    </div>
  );
}