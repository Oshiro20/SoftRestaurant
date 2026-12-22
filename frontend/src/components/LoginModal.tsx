import React, { useState } from 'react';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginPin: (pin: string) => Promise<boolean>;
  onLoginEmail: (email: string, pass: string) => Promise<boolean>;
  error: string | null;
}

export const LoginModal: React.FC<LoginModalProps> = ({
  isOpen,
  onClose,
  onLoginPin,
  onLoginEmail,
  error
}) => {
  const [pin, setPin] = useState<string>('');
  const [mode, setMode] = useState<'pin' | 'email'>('pin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  if (!isOpen) return null;

  const handleDigit = (digit: string) => {
    if (pin.length < 6) {
      setPin((prev) => prev + digit);
    }
  };

  const handleClear = () => {
    setPin('');
  };

  const handleSubmitPin = async () => {
    if (pin.length >= 4) {
      const ok = await onLoginPin(pin);
      if (ok) {
        setPin('');
        onClose();
      }
    }
  };

  const handleSubmitEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await onLoginEmail(email, password);
    if (ok) {
      onClose();
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content glass-panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2>🔑 Acceso al Sistema</h2>
          <button className="btn btn-outline" style={{ padding: '0.25rem 0.5rem' }} onClick={onClose}>
            ✕
          </button>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
          <button
            className={`btn ${mode === 'pin' ? 'btn-primary' : 'btn-outline'}`}
            style={{ flex: 1 }}
            onClick={() => setMode('pin')}
          >
            PIN Rápido (Mozo/Cocina)
          </button>
          <button
            className={`btn ${mode === 'email' ? 'btn-primary' : 'btn-outline'}`}
            style={{ flex: 1 }}
            onClick={() => setMode('email')}
          >
            Correo / Admin
          </button>
        </div>

        {error && (
          <div style={{ padding: '0.75rem', background: 'rgba(239, 68, 68, 0.2)', border: '1px solid #ef4444', borderRadius: '8px', color: '#f87171', fontSize: '0.9rem' }}>
            {error}
          </div>
        )}

        {mode === 'pin' ? (
          <div>
            <div className="pin-display">{'•'.repeat(pin.length) || <span style={{ color: '#64748b' }}>Ingrese PIN</span>}</div>

            <div className="pin-pad" style={{ marginTop: '1.5rem' }}>
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
                <button key={d} className="pin-btn" onClick={() => handleDigit(d)}>
                  {d}
                </button>
              ))}
              <button className="pin-btn" style={{ color: '#ef4444' }} onClick={handleClear}>
                C
              </button>
              <button className="pin-btn" onClick={() => handleDigit('0')}>
                0
              </button>
              <button className="pin-btn" style={{ background: '#10b981', color: '#fff' }} onClick={handleSubmitPin}>
                ✓
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmitEmail} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.5rem', color: '#94a3b8' }}>Correo electrónico</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.5rem', color: '#94a3b8' }}>Contraseña</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff' }}
              />
            </div>
            <button type="submit" className="btn btn-primary" style={{ marginTop: '1rem' }}>
              Iniciar Sesión
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
