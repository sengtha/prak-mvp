// src/components/Unlock.tsx
import { useEffect, useState } from 'react';
import type { useWalletSigner } from '../wallet';
import { vaultHasPasskey } from '../lib/supabaseStorage';
import { Button, Card, Field, Banner } from './ui';

type Signer = ReturnType<typeof useWalletSigner>;

export function Unlock({
  userId,
  w,
  onReady,
}: {
  userId: string;
  w: Signer;
  onReady: () => void;
}) {
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [hasPasskey, setHasPasskey] = useState(false);

  useEffect(() => {
    vaultHasPasskey(userId).then(setHasPasskey).catch(() => setHasPasskey(false));
  }, [userId]);

  async function withPin() {
    setErr(null);
    setBusy(true);
    try {
      const ok = await w.unlockWithPin(userId, pin);
      if (!ok) throw new Error('Wrong passcode, or no wallet found.');
      onReady();
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function withPasskey() {
    setErr(null);
    setBusy(true);
    try {
      const ok = await w.unlockWithPasskey(userId);
      if (!ok) throw new Error('Passkey unlock failed.');
      onReady();
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1>Unlock PRAK</h1>
      <p className="lead">Enter your passcode to unlock this device’s wallet.</p>
      <Card>
        {err && <Banner kind="danger">{err}</Banner>}
        <Field
          label="Passcode"
          type="password"
          inputMode="numeric"
          value={pin}
          onChange={(e) => setPin(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && withPin()}
        />
        <Button onClick={withPin} busy={busy} disabled={pin.length < 6}>Unlock</Button>
        {hasPasskey && (
          <Button variant="ghost" onClick={withPasskey} busy={busy}>
            Use fingerprint / Face ID
          </Button>
        )}
      </Card>
    </>
  );
}
