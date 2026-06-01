// src/components/Dashboard.tsx
import { useCallback, useEffect, useState } from 'react';
import type { useWalletSigner } from '../wallet';
import { getNativeBalanceEth, getUsdcBalance } from '../lib/chain';
import { getTokens, getNfts, moralisEnabled, type TokenBalance, type NftItem } from '../lib/moralis';
import { formatUnits } from 'viem';
import { Button, Card, Banner, short } from './ui';
import { SendForm } from './SendForm';

type Signer = ReturnType<typeof useWalletSigner>;
type View = 'home' | 'send' | 'receive' | 'reveal';

export function Dashboard({ w, onSignOut }: { w: Signer; onSignOut: () => void }) {
  const address = w.address as `0x${string}`;
  const [view, setView] = useState<View>('home');
  const [eth, setEth] = useState<string | null>(null);
  const [usdc, setUsdc] = useState<string | null>(null);
  const [tokens, setTokens] = useState<TokenBalance[]>([]);
  const [nfts, setNfts] = useState<NftItem[]>([]);
  const [err, setErr] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setErr(null);
    try {
      const [e, u] = await Promise.all([
        getNativeBalanceEth(address),
        getUsdcBalance(address),
      ]);
      setEth(e);
      setUsdc(u);
      if (moralisEnabled()) {
        getTokens(address).then(setTokens).catch(() => {});
        getNfts(address).then(setNfts).catch(() => {});
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    }
  }, [address]);

  useEffect(() => { refresh(); }, [refresh]);

  if (view === 'send') {
    return <SendForm from={address} w={w} onDone={() => { setView('home'); refresh(); }} />;
  }

  if (view === 'receive') {
    return (
      <>
        <h1>Receive</h1>
        <p className="lead">Share this address to receive tokens or NFTs on Base.</p>
        <Card>
          <p className="mono" style={{ wordBreak: 'break-all', lineHeight: 1.6 }}>{address}</p>
          <Button onClick={() => navigator.clipboard?.writeText(address)}>Copy address</Button>
          <Button variant="ghost" onClick={() => setView('home')}>Back</Button>
        </Card>
      </>
    );
  }

  if (view === 'reveal') {
    return <Reveal w={w} onBack={() => setView('home')} />;
  }

  return (
    <>
      <div className="balance">
        <div className="amount mono">
          {usdc === null ? '—' : Number(usdc).toLocaleString(undefined, { maximumFractionDigits: 2 })}
          <small>USDC</small>
        </div>
        <div className="muted tiny" style={{ marginTop: 6 }}>
          {eth === null ? '' : `${Number(eth).toFixed(5)} ETH for fees`}
        </div>
        <div className="addr mono" onClick={() => navigator.clipboard?.writeText(address)} title="Copy">
          {short(address)}
        </div>
      </div>

      {err && <Banner kind="danger">{err}</Banner>}

      <div className="row" style={{ margin: '6px 0 16px' }}>
        <Button onClick={() => setView('send')}>Send</Button>
        <Button variant="ghost" onClick={() => setView('receive')}>Receive</Button>
      </div>

      {moralisEnabled() && tokens.length > 0 && (
        <Card>
          <h2 style={{ fontSize: 16, marginBottom: 6 }}>Tokens</h2>
          {tokens.slice(0, 8).map((t) => (
            <div className="list-item" key={t.token_address}>
              <span className="sym">{t.symbol || '—'}</span>
              <span className="muted tiny">{t.name}</span>
              <span className="bal">
                {Number(formatUnits(BigInt(t.balance || '0'), t.decimals || 18)).toLocaleString(undefined, { maximumFractionDigits: 4 })}
              </span>
            </div>
          ))}
        </Card>
      )}

      {moralisEnabled() && nfts.length > 0 && (
        <Card>
          <h2 style={{ fontSize: 16, marginBottom: 6 }}>NFTs ({nfts.length})</h2>
          {nfts.slice(0, 6).map((n) => (
            <div className="list-item" key={`${n.token_address}-${n.token_id}`}>
              <span className="sym">{n.name || n.symbol || 'NFT'}</span>
              <span className="bal mono tiny muted">#{n.token_id}</span>
            </div>
          ))}
        </Card>
      )}

      {!moralisEnabled() && (
        <Banner kind="info">
          Add a Moralis API key to see your full token and NFT portfolio. Native
          and USDC balances are read directly from Base.
        </Banner>
      )}

      <div className="spacer" />
      <div style={{ marginTop: 20 }}>
        <Button variant="ghost" onClick={() => setView('reveal')}>Back up recovery phrase</Button>
        <Button variant="ghost" onClick={() => w.lock()}>Lock</Button>
        <Button variant="ghost" onClick={onSignOut}>Sign out</Button>
      </div>
    </>
  );
}

function Reveal({ w, onBack }: { w: Signer; onBack: () => void }) {
  const [revealed, setRevealed] = useState<{ mnemonic: string | null; privateKeyHex: string | null } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function reveal() {
    setErr(null);
    setBusy(true);
    try {
      // In production, gate this behind a fresh passcode/passkey re-auth and a
      // confirmation surface the page cannot forge (see README-wallet).
      const s = await w.revealSecret();
      if (!s) throw new Error('Could not reveal secret.');
      setRevealed({ mnemonic: s.mnemonic, privateKeyHex: s.privateKeyHex });
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1>Back up</h1>
      <Banner kind="warn">
        Your recovery phrase or key gives full control of this wallet. Reveal it
        only somewhere private, and never share it.
      </Banner>
      <Card>
        {err && <Banner kind="danger">{err}</Banner>}
        {!revealed ? (
          <Button onClick={reveal} busy={busy}>Reveal</Button>
        ) : revealed.mnemonic ? (
          <div className="words">
            {revealed.mnemonic.split(' ').map((word, i) => (
              <div className="w" key={i}><b>{i + 1}</b><span>{word}</span></div>
            ))}
          </div>
        ) : (
          <p className="mono" style={{ wordBreak: 'break-all', lineHeight: 1.6 }}>
            0x{revealed.privateKeyHex}
          </p>
        )}
        <Button variant="ghost" onClick={onBack} >Done</Button>
      </Card>
    </>
  );
}
