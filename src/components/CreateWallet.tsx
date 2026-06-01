// src/components/CreateWallet.tsx
import { useMemo, useState } from 'react';
import type { useWalletSigner } from '../wallet';
import { isWebAuthnAvailable } from '../wallet';
import { Button, Card, Field, Banner } from './ui';

type Signer = ReturnType<typeof useWalletSigner>;

export function CreateWallet({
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
  const [step, setStep] = useState<'pin' | 'backup' | 'verify'>('pin');
  const [pin, setPin] = useState('');
  const [pin2, setPin2] = useState('');
  const [passkey, setPasskey] = useState(false);
  const [mnemonic, setMnemonic] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const words = useMemo(() => (mnemonic ? mnemonic.split(' ') : []), [mnemonic]);

  // Verify step: ask for three random words by position.
  const quiz = useMemo(() => {
    if (words.length === 0) return [];
    const idx = new Set<number>();
    while (idx.size < 3) idx.add(Math.floor(Math.random() * words.length));
    return [...idx].sort((a, b) => a - b);
  }, [words]);
  const [answers, setAnswers] = useState<Record<number, string>>({});

  async function generate() {
    setErr(null);
    if (pin.length < 6) return setErr('Use a passcode of at least 6 characters.');
    if (pin !== pin2) return setErr('Passcodes do not match.');
    setBusy(true);
    try {
      const res = await w.createWallet(userId, pin, {
        withPasskey: passkey,
        email,
        wordCount: 12,
      });
      if (!res || !res.mnemonic) throw new Error('Could not create wallet.');
      setMnemonic(res.mnemonic);
      setStep('backup');
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  function checkVerify() {
    setErr(null);
    const ok = quiz.every(
      (i) => (answers[i] ?? '').trim().toLowerCase() === words[i]
    );
    if (!ok) return setErr('Those words don’t match. Check your written copy.');
    onReady();
  }

  if (step === 'pin') {
    return (
      <>
        <h1>Create your wallet</h1>
        <p className="lead">
          Choose a passcode. It encrypts your wallet on this device — we never
          see it, and it can’t be reset, so make it memorable.
        </p>
        <Card>
          {err && <Banner kind="danger">{err}</Banner>}
          <Field
            label="Passcode"
            type="password"
            inputMode="numeric"
            placeholder="At least 6 characters"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
          />
          <Field
            label="Confirm passcode"
            type="password"
            value={pin2}
            onChange={(e) => setPin2(e.target.value)}
          />
          {isWebAuthnAvailable() && (
            <label className="field" style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <input
                type="checkbox"
                style={{ width: 'auto' }}
                checked={passkey}
                onChange={(e) => setPasskey(e.target.checked)}
              />
              <span style={{ margin: 0 }}>Also unlock with fingerprint / Face ID</span>
            </label>
          )}
          <Button onClick={generate} busy={busy}>Generate wallet</Button>
          <Button variant="ghost" onClick={onBack}>Back</Button>
        </Card>
      </>
    );
  }

  if (step === 'backup') {
    return (
      <>
        <h1>Your recovery phrase</h1>
        <p className="lead">
          Write these 12 words down on paper, in order, and keep them somewhere
          safe. Anyone with them controls your wallet. PRAK cannot recover them
          for you.
        </p>
        <Card>
          <div className="words">
            {words.map((word, i) => (
              <div className="w" key={i}>
                <b>{i + 1}</b>
                <span>{word}</span>
              </div>
            ))}
          </div>
        </Card>
        <Banner kind="warn">Never type your phrase into any website or share it. PRAK staff will never ask for it.</Banner>
        <Button onClick={() => { setAnswers({}); setStep('verify'); }}>
          I’ve written it down
        </Button>
      </>
    );
  }

  return (
    <>
      <h1>Confirm your backup</h1>
      <p className="lead">Enter the following words from your recovery phrase.</p>
      <Card>
        {err && <Banner kind="danger">{err}</Banner>}
        {quiz.map((i) => (
          <Field
            key={i}
            label={`Word #${i + 1}`}
            autoCapitalize="none"
            autoCorrect="off"
            value={answers[i] ?? ''}
            onChange={(e) => setAnswers((a) => ({ ...a, [i]: e.target.value }))}
          />
        ))}
        <Button onClick={checkVerify}>Confirm & open wallet</Button>
        <Button variant="ghost" onClick={() => setStep('backup')}>Show phrase again</Button>
      </Card>
    </>
  );
}
