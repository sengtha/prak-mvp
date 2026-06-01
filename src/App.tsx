// src/App.tsx
import { useEffect, useState } from 'react';
import { useAuth } from './hooks/useAuth';
import { useWalletSigner } from './wallet';
import { supabaseStorage, hasVault } from './lib/supabaseStorage';
import { ARGON2, IS_MAINNET } from './config';
import { Brand, Card, Button, Banner } from './components/ui';
import { AuthGate } from './components/AuthGate';
import { CreateWallet } from './components/CreateWallet';
import { ImportWallet } from './components/ImportWallet';
import { Unlock } from './components/Unlock';
import { Dashboard } from './components/Dashboard';

type Onboard = 'choose' | 'create' | 'import';

export default function App() {
  const auth = useAuth();
  const [err, setErr] = useState<string | null>(null);
  const w = useWalletSigner({
    storage: supabaseStorage,
    argon2: ARGON2,
    onError: (e) => setErr(e.message),
  });

  const net = IS_MAINNET ? 'Base' : 'Base Sepolia';

  return (
    <div className="app">
      <Brand net={net} />
      {auth.loading ? (
        <Card><div className="center"><span className="spin" /></div></Card>
      ) : !auth.userId ? (
        <AuthGate />
      ) : (
        <SignedIn
          userId={auth.userId}
          email={auth.email ?? auth.userId}
          w={w}
          globalErr={err}
          onSignOut={async () => { await w.lock(); await auth.signOut(); }}
        />
      )}
    </div>
  );
}

function SignedIn({
  userId,
  email,
  w,
  globalErr,
  onSignOut,
}: {
  userId: string;
  email: string;
  w: ReturnType<typeof useWalletSigner>;
  globalErr: string | null;
  onSignOut: () => void;
}) {
  const [vaultExists, setVaultExists] = useState<boolean | null>(null);
  const [onboard, setOnboard] = useState<Onboard>('choose');
  const [checkErr, setCheckErr] = useState<string | null>(null);

  useEffect(() => {
    hasVault(userId).then(setVaultExists).catch((e) => setCheckErr(String(e)));
  }, [userId]);

  if (checkErr) return <Banner kind="danger">{checkErr}</Banner>;
  if (vaultExists === null) {
    return <Card><div className="center"><span className="spin" /></div></Card>;
  }

  // Unlocked → wallet home.
  if (w.isUnlocked && w.address) {
    return (
      <>
        {globalErr && <Banner kind="danger">{globalErr}</Banner>}
        <Dashboard w={w} onSignOut={onSignOut} />
      </>
    );
  }

  // Vault exists but locked → unlock.
  if (vaultExists) {
    return <Unlock userId={userId} w={w} onReady={() => { /* isUnlocked flips */ }} />;
  }

  // No vault → onboarding.
  if (onboard === 'create') {
    return (
      <CreateWallet
        userId={userId}
        email={email}
        w={w}
        onReady={() => setVaultExists(true)}
        onBack={() => setOnboard('choose')}
      />
    );
  }
  if (onboard === 'import') {
    return (
      <ImportWallet
        userId={userId}
        email={email}
        w={w}
        onReady={() => setVaultExists(true)}
        onBack={() => setOnboard('choose')}
      />
    );
  }

  return (
    <>
      <h1>Set up your wallet</h1>
      <p className="lead">Create a new wallet, or bring an existing one with you.</p>
      <Card>
        <Button onClick={() => setOnboard('create')}>Create a new wallet</Button>
        <Button variant="ghost" onClick={() => setOnboard('import')}>Import existing wallet</Button>
      </Card>
      <div className="spacer" />
      <button className="linkbtn tiny" style={{ marginTop: 20 }} onClick={onSignOut}>Sign out</button>
    </>
  );
}
