# PRAK Wallet

A self-custody crypto wallet for **Base**, built for Cambodian users as a
**PWA** with **Vite + React**, **Supabase** for encrypted-vault storage, and the
worker-isolated `zk-vault-react` signer (mnemonic **or** raw private key).

It is **non-custodial**: the server only ever stores ciphertext. Your passcode,
passkey, and decrypted secret never leave the device.

## Architecture at a glance

- **Custody / signing** — `src/wallet/` (the `zk-vault-react` module). The
  mnemonic/key lives only inside a Web Worker; the app asks it to *sign*, never
  to hand over the key.
- **Storage** — Supabase `wallet_vaults` table holds the encrypted envelopes
  (`src/lib/supabaseStorage.ts`). Cross-device, ciphertext-only.
- **Read path** — Moralis Web3 Data API for tokens/NFTs (`src/lib/moralis.ts`);
  native + USDC balances read directly from Base via viem (`src/lib/chain.ts`).
- **Write path** — build → worker-sign → broadcast with viem
  (`src/lib/tx.ts`). Verified to produce valid EIP-1559 Base transactions.
- **PWA** — `vite-plugin-pwa` (installable, offline app shell).

## Setup

### 1. Install
```bash
npm install
```

### 2. Supabase
- Create a project at supabase.com.
- In the SQL editor, run `supabase/schema.sql` (creates the `wallet_vaults`
  table with row-level security).
- Auth → enable Email (magic link). Add your dev URL (e.g. `http://localhost:5173`)
  to the allowed redirect URLs.

### 3. Environment
```bash
cp .env.example .env
```
Fill in:
- `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` — from Supabase API settings.
- `VITE_CHAIN` — `base-sepolia` (default, for development) or `base`.
- `VITE_BASE_RPC_URL` — a Base RPC (Coinbase Developer Platform, Alchemy, or the
  public `https://sepolia.base.org`).
- `VITE_MORALIS_API_KEY` — optional; enables the token/NFT portfolio view.

### 4. Run
```bash
npm run dev      # development
npm run build    # type-check + production build
npm run preview  # serve the built PWA (test install + offline)
```

Get test ETH from a Base Sepolia faucet to cover gas while developing.

## Try it

1. Sign in with email (magic link).
2. Create a wallet → set a passcode → write down the 12 words → confirm them.
   (Or import an existing recovery phrase / private key.)
3. Receive: share your address. Send: choose USDC or ETH, enter recipient + amount.

## Security notes (read before mainnet)

- **The signer worker stops key *exfiltration*, not *unauthorized signing*.** A
  same-origin XSS could ask the worker to sign while unlocked. For real value,
  add a cross-origin confirmation surface (`signer.your-domain`) or move to an
  MPC/smart-account signer. See the module's README-wallet.
- **The Moralis key is exposed in the browser bundle.** For production, proxy
  Moralis through a Supabase Edge Function that holds the key server-side.
- **Gas:** sends need a little ETH on Base. The recommended next step is a
  paymaster (ERC-4337 or EIP-7702) so new users transact gaslessly — important
  for the target audience.
- **Argon2id** is set to the mobile baseline (19 MiB) in `src/config.ts`.
  Changing it invalidates existing vaults unless you store the params per-vault.
- PWA icons: `public/prak-icon.svg` is a placeholder. Add 192/512 PNG icons for
  store-quality installs.

## Not included yet (natural next steps)

- Gasless paymaster integration.
- NFT minting and the Safe multisig flow (the signer plugs into both via
  `signDigest`).
- Khmer localization and dual KHR/USD display.
- QR codes for receive/scan-to-send.
