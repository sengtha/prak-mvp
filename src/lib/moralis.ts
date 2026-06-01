// src/lib/moralis.ts
//
// Read-only blockchain data via the Moralis Web3 Data API — the "read path" in
// the PRAK architecture. Writes never go through here (see lib/tx.ts).
//
// SECURITY: the API key ships in the browser bundle. For production, move these
// calls behind a Supabase Edge Function that holds the key server-side and
// forwards the request. For an MVP a rate-limited key is acceptable.

import { MORALIS_API_KEY, MORALIS_CHAIN_HEX } from '../config';

const BASE = 'https://deep-index.moralis.io/api/v2.2';

export const moralisEnabled = () => MORALIS_API_KEY.length > 0;

async function moralis<T>(path: string): Promise<T> {
  const sep = path.includes('?') ? '&' : '?';
  const res = await fetch(`${BASE}${path}${sep}chain=${MORALIS_CHAIN_HEX}`, {
    headers: { accept: 'application/json', 'X-API-Key': MORALIS_API_KEY },
  });
  if (!res.ok) throw new Error(`Moralis ${res.status}: ${await res.text()}`);
  return res.json() as Promise<T>;
}

export interface TokenBalance {
  token_address: string;
  symbol: string;
  name: string;
  decimals: number;
  balance: string; // raw integer string
  usd_value?: number;
}

export interface NftItem {
  token_address: string;
  token_id: string;
  name?: string;
  symbol?: string;
}

/** ERC-20 balances held by the address (with prices where available). */
export async function getTokens(address: string): Promise<TokenBalance[]> {
  if (!moralisEnabled()) return [];
  type Resp = { result?: TokenBalance[] } | TokenBalance[];
  const data = await moralis<Resp>(`/wallets/${address}/tokens`);
  return Array.isArray(data) ? data : data.result ?? [];
}

/** NFTs held by the address. */
export async function getNfts(address: string): Promise<NftItem[]> {
  if (!moralisEnabled()) return [];
  const data = await moralis<{ result?: NftItem[] }>(
    `/${address}/nft?format=decimal&media_items=false&limit=20`
  );
  return data.result ?? [];
}
