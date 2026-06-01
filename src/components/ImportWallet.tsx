// src/components/ImportWallet.tsx
import { useState } from 'react';
import type { useWalletSigner } from '../wallet';
import { isValidMnemonic, isValidPrivateKeyHex } from '../wallet';
import { Button, Card, Field, Banner } from './ui';

type Signer = ReturnType<typeof useWalletSigner>;

export function ImportWallet({
  userId,
  email,
  w,
  onReady,
  onBack,
}: {
  userId: string;
  email: string;
  w: Signer;
  onReady: () => void;
  onBack: () => void;
}) {
  const [mode, setMode] = useState<'mnemonic' | 'privateKey'>('mnemonic');
  const [secret, setSecret] = useState('');
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const valid =
    mode === 'mnemonic' ? isValidMnemonic(secret) : isValidPrivateKeyHex(secret);

  async function submit() {
    setErr(null);
    if (pin.length < 6) return setErr('Use a passcode of at least 6 characters.');
    if (!valid) return setErr(`That doesn’t look like a valid ${mode === 'mnemonic' ? 'recovery phrase' : 'private key'}.`);
    setBusy(true);
    try {
      const res =
        mode === 'mnemonic'
          ? await w.importWallet(userId, pin, secret, { email })
          : await w.importPrivateKey(userId, pin, secret, { email });
      if (!res) throw new Error('Import failed.');
      onReady();
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1>Import a wallet</h1>
      <p className="lead">Restore from a recovery phrase, or import a single private key.</p>
      <Card>
        <div className="row" style={{ marginBottom: 16 }}>
          <Button variant={mode === 'mnemonic' ? 'primary' : 'ghost'} onClick={() => { setMode('mnemonic'); setSecret(''); }}>
            Recovery phrase
          </Button>
          <Button variant={mode === 'privateKey' ? 'primary' : 'ghost'} onClick={() => { setMode('privateKey'); setSecret(''); }}>
            Private key
          </Button>
        </div>
        {err && <Banner kind="danger">{err}</Banner>}
        <label className="field">
          <span>{mode === 'mnemonic' ? '12 or 24 words, separated by spaces' : 'Private key (0x… hex)'}</span>
          <textarea
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            placeholder={mode === 'mnemonic' ? 'word1 word2 word3 …' : '0x…'}
            value={secret}
            onChange={(e) => setSecret(e.target.value)}
          />
        </label>
        <Field
          label="New passcode for this device"
          type="password"
          inputMode="numeric"
          value={pin}
          onChange={(e) => setPin(e.target.value)}
        />
        <Button onClick={submit} busy={busy} disabled={!valid || pin.length < 6}>
          Import wallet
        </Button>
        <Button variant="ghost" onClick={onBack}>Back</Button>
      </Card>
    </>
  );
}
