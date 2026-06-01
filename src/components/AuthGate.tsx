// src/components/AuthGate.tsx
import { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { Button, Card, Field, Banner } from './ui';

export function AuthGate() {
  const { signInWithEmail } = useAuth();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit() {
    setErr(null);
    setBusy(true);
    try {
      await signInWithEmail(email.trim());
      setSent(true);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1>Welcome to PRAK</h1>
      <p className="lead">
        Your keys, your crypto. PRAK is a self-custody wallet on Base — no one
        but you can move your funds.
      </p>
      <Card>
        {sent ? (
          <Banner kind="info">
            Check your inbox — we sent a sign-in link to{' '}
            <b className="mono">{email}</b>. Open it on this device to continue.
          </Banner>
        ) : (
          <>
            {err && <Banner kind="danger">{err}</Banner>}
            <Field
              label="Email address"
              type="email"
              inputMode="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Button onClick={submit} busy={busy} disabled={!email.includes('@')}>
              Send sign-in link
            </Button>
          </>
        )}
      </Card>
      <p className="lead tiny" style={{ marginTop: 18 }}>
        Sign-in only identifies your encrypted vault. Your recovery phrase and
        keys are encrypted on this device and are never sent to our servers.
      </p>
    </>
  );
}
