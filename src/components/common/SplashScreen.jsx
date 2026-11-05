export default function SplashScreen() {
  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 9999,
      background: '#0B0F1A',
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      gap: 28,
    }}>
      {/* Logo */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 14,
        animation: 'splashFadeUp 0.6s ease both',
      }}>
        <div style={{
          width: 56, height: 56, borderRadius: 16,
          background: 'linear-gradient(135deg, #3b82f6 0%, #7C3AED 100%)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 22, fontWeight: 900, color: '#ffffff',
          letterSpacing: '-1px',
          boxShadow: '0 0 32px rgba(99,102,241,0.5)',
        }}>
          AS
        </div>
        <span style={{
          fontSize: 28, fontWeight: 800, letterSpacing: '-0.5px',
          color: '#F8FAFC',
        }}>
          Alee Sport
        </span>
      </div>

      {/* Animated dots */}
      <div style={{
        display: 'flex', gap: 10,
        animation: 'splashFadeUp 0.6s ease 0.2s both',
      }}>
        {[0, 1, 2].map(i => (
          <div key={i} style={{
            width: 8, height: 8, borderRadius: '50%',
            background: '#3b82f6',
            animation: `splashDot 1.2s ease-in-out ${i * 0.2}s infinite`,
          }} />
        ))}
      </div>

      <style>{`
        @keyframes splashFadeUp {
          from { opacity: 0; transform: translateY(16px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes splashDot {
          0%, 80%, 100% { opacity: 0.15; transform: scale(0.85); }
          40%           { opacity: 1;    transform: scale(1.2); }
        }
      `}</style>
    </div>
  );
}
