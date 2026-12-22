import React, { useState } from 'react';

interface LoginPortalProps {
  onLoginPin: (pin: string) => Promise<boolean>;
  onLoginEmail: (email: string, pass: string) => Promise<boolean>;
  error: string | null;
}

export const LoginPortal: React.FC<LoginPortalProps> = ({
  onLoginPin,
  onLoginEmail,
  error
}) => {
  const [pin, setPin] = useState<string>('');
  const [mode, setMode] = useState<'pin' | 'email'>('pin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleDigit = (digit: string) => {
    if (pin.length < 6 && !loading) {
      setPin((prev) => prev + digit);
    }
  };

  const handleClear = () => {
    if (!loading) {
      setPin('');
    }
  };

  const handleSubmitPin = async () => {
    if (pin.length >= 4 && !loading) {
      setLoading(true);
      const ok = await onLoginPin(pin);
      if (!ok) {
        setPin('');
      }
      setLoading(false);
    }
  };

  const handleSubmitEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loading) {
      setLoading(true);
      await onLoginEmail(email, password);
      setLoading(false);
    }
  };

  const quickRoles = [
    { label: 'Administrador', pin: '1111', icon: '👑' },
    { label: 'Mesero / Mozo', pin: '2222', icon: '🪑' },
    { label: 'Cocinero / KDS', pin: '3333', icon: '👨‍🍳' },
    { label: 'Cajero / Cobros', pin: '4444', icon: '💵' }
  ];

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '1.5rem',
      background: 'var(--bg-dark)',
      backgroundImage: 'radial-gradient(circle at 50% 50%, rgba(99, 102, 241, 0.08) 0%, transparent 60%)'
    }}>
      <div className="glass-panel" style={{
        width: '100%',
        maxWidth: '560px',
        padding: '2.5rem',
        boxShadow: '0 20px 50px rgba(0,0,0,0.6)',
        display: 'flex',
        flexDirection: 'column',
        gap: '1.5rem'
      }}>
        {/* Brand Header */}
        <div style={{ textAlign: 'center' }}>
          <div className="brand-title" style={{ fontSize: '2.2rem', justifyContent: 'center', marginBottom: '0.25rem' }}>
            <span>🍽️</span> SoftRestaurant
          </div>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>Portal de Acceso y Operaciones</p>
        </div>

        {/* Login Mode Tabs */}
        <div style={{ display: 'flex', gap: '0.5rem', background: 'rgba(0,0,0,0.2)', padding: '0.4rem', borderRadius: '12px' }}>
          <button
            className={`btn ${mode === 'pin' ? 'btn-primary' : 'btn-outline'}`}
            style={{ flex: 1, border: 'none' }}
            onClick={() => setMode('pin')}
            disabled={loading}
          >
            🔑 PIN de Acceso Rápido
          </button>
          <button
            className={`btn ${mode === 'email' ? 'btn-primary' : 'btn-outline'}`}
            style={{ flex: 1, border: 'none' }}
            onClick={() => setMode('email')}
            disabled={loading}
          >
            📧 Correo y Contraseña
          </button>
        </div>

        {error && (
          <div style={{
            padding: '1rem',
            background: 'rgba(239, 68, 68, 0.12)',
            border: '1px solid rgba(239, 68, 68, 0.25)',
            borderRadius: '12px',
            color: '#f87171',
            fontSize: '0.9rem',
            textAlign: 'center',
            fontWeight: 600
          }}>
            ⚠️ {error}
          </div>
        )}

        {/* PIN MODE */}
        {mode === 'pin' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div className="pin-display">
              {pin.length > 0 ? (
                <span style={{ fontSize: '2.5rem', letterSpacing: '0.8rem', color: '#818cf8' }}>
                  {'•'.repeat(pin.length)}
                </span>
              ) : (
                <span style={{ color: '#64748b', fontSize: '1.1rem', letterSpacing: 'normal' }}>
                  Ingrese PIN de 4-6 dígitos
                </span>
              )}
            </div>

            <div className="pin-pad">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                <button
                  key={digit}
                  className="pin-btn"
                  onClick={() => handleDigit(digit)}
                  disabled={loading}
                >
                  {digit}
                </button>
              ))}
              <button
                className="pin-btn"
                style={{ color: '#f87171', fontWeight: 800 }}
                onClick={handleClear}
                disabled={loading}
              >
                C
              </button>
              <button
                className="pin-btn"
                onClick={() => handleDigit('0')}
                disabled={loading}
              >
                0
              </button>
              <button
                className="pin-btn"
                style={{
                  background: 'var(--success)',
                  color: '#fff',
                  border: 'none',
                  boxShadow: '0 4px 14px rgba(16, 185, 129, 0.3)'
                }}
                onClick={handleSubmitPin}
                disabled={loading || pin.length < 4}
              >
                {loading ? '...' : '✓'}
              </button>
            </div>

            {/* Quick Access Pins for Demo/Testing */}
            <div style={{ borderTop: '1px solid var(--border-glass)', paddingTop: '1.25rem' }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', textAlign: 'center' }}>
                PINs rápidos de demostración:
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.5rem' }}>
                {quickRoles.map((role) => (
                  <button
                    key={role.pin}
                    className="btn btn-outline"
                    style={{ fontSize: '0.8rem', padding: '0.5rem', justifyContent: 'flex-start', minHeight: 'auto' }}
                    onClick={() => {
                      setPin(role.pin);
                    }}
                    disabled={loading}
                  >
                    <span>{role.icon}</span>
                    <span style={{ marginLeft: '0.25rem', fontWeight: 600 }}>{role.label}</span>
                    <span style={{ marginLeft: 'auto', opacity: 0.6, fontFamily: 'var(--font-mono)' }}>({role.pin})</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* EMAIL MODE */
          <form onSubmit={handleSubmitEmail} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div>
              <label className="form-label">Correo Electrónico</label>
              <input
                type="email"
                required
                className="form-input"
                placeholder="usuario@restaurant.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
              />
            </div>
            <div>
              <label className="form-label">Contraseña</label>
              <input
                type="password"
                required
                className="form-input"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
              />
            </div>
            <button
              type="submit"
              className="btn btn-primary btn-lg-touch"
              style={{ width: '100%', marginTop: '0.5rem' }}
              disabled={loading}
            >
              {loading ? 'Autenticando...' : '🔒 Iniciar Sesión'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
