// src/components/SendForm.tsx
import { useState } from 'react';
import { isAddress } from 'viem';
import type { useWalletSigner } from '../wallet';
import { sendNative, sendUsdc } from '../lib/tx';
import { EXPLORER } from '../config';
import { Button, Card, Field, Banner } from './ui';

type Signer = ReturnType<typeof useWalletSigner>;

export function SendForm({
  from,
  w,
  onDone,
}: {
  from: `0x${string}`;
  w: Signer;
  onDone: () => void;
}) {
  const [token, setToken] = useState<'eth' | 'usdc'>('usdc');
  const [to, setTo] = useState('');
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [hash, setHash] = useState<`0x${string}` | null>(null);

  const validTo = isAddress(to);
  const validAmount = Number(amount) > 0;

  async function send() {
    setErr(null);
    setBusy(true);
    try {
      const txHash =
        token === 'eth'
          ? await sendNative(from, to as `0x${string}`, amount, w.signDigest)
          : await sendUsdc(from, to as `0x${string}`, amount, w.signDigest);
      setHash(txHash);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  if (hash) {
    return (
      <>
        <h1>Sent</h1>
        <Card>
          <Banner kind="info">Your transaction was broadcast to Base.</Banner>
          <a className="linkbtn mono tiny" href={`${EXPLORER}/tx/${hash}`} target="_blank" rel="noreferrer">
            View on explorer ↗
          </a>
          <div style={{ marginTop: 16 }}>
            <Button onClick={onDone}>Done</Button>
          </div>
        </Card>
      </>
    );
  }

  return (
    <>
      <h1>Send</h1>
      <p className="lead">Double-check the address — transfers can’t be undone.</p>
      <Card>
        {err && <Banner kind="danger">{err}</Banner>}
        <div className="row" style={{ marginBottom: 16 }}>
          <Button variant={token === 'usdc' ? 'primary' : 'ghost'} onClick={() => setToken('usdc')}>USDC</Button>
          <Button variant={token === 'eth' ? 'primary' : 'ghost'} onClick={() => setToken('eth')}>ETH</Button>
        </div>
        <Field
          label="Recipient address"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          placeholder="0x…"
          value={to}
          onChange={(e) => setTo(e.target.value)}
        />
        <Field
          label={`Amount (${token.toUpperCase()})`}
          type="text"
          inputMode="decimal"
          placeholder="0.00"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
        <Button onClick={send} busy={busy} disabled={!validTo || !validAmount}>
          Review &amp; send
        </Button>
        <Button variant="ghost" onClick={onDone}>Cancel</Button>
      </Card>
      <p className="lead tiny" style={{ marginTop: 16 }}>
        You’ll need a little ETH on Base to cover the network fee. A sponsored
        (gasless) flow via a paymaster is the recommended next step.
      </p>
    </>
  );
}
