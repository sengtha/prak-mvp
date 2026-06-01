// src/lib/supabaseStorage.ts
//
// Implements the wallet module's WalletStorageAdapter against the
// `wallet_vaults` table. Stores ciphertext-only fields; the server never sees
// secrets. Writes are a single atomic upsert.

import { supabase } from './supabase';
import type { WalletStorageAdapter, WalletVaultRecord } from '../wallet';

export const supabaseStorage: WalletStorageAdapter = {
  async load(userId: string): Promise<WalletVaultRecord | null> {
    const { data, error } = await supabase
      .from('wallet_vaults')
      .select('pin_salt, pin_envelope, passkey_envelope, passkey_id, wallet_envelope')
      .eq('id', userId)
      .maybeSingle();

    if (error) throw error;
    if (!data) return null;

    return {
      pinSalt: data.pin_salt,
      pinEnvelope: data.pin_envelope,
      passkeyEnvelope: data.passkey_envelope,
      passkeyId: data.passkey_id,
      walletEnvelope: data.wallet_envelope,
    };
  },

  async save(userId: string, r: WalletVaultRecord): Promise<void> {
    const { error } = await supabase.from('wallet_vaults').upsert(
      {
        id: userId,
        pin_salt: r.pinSalt,
        pin_envelope: r.pinEnvelope,
        passkey_envelope: r.passkeyEnvelope,
        passkey_id: r.passkeyId,
        wallet_envelope: r.walletEnvelope,
      },
      { onConflict: 'id' }
    );
    if (error) throw error;
  },
};

/** Whether a vault row already exists for this user (drives unlock vs onboard). */
export async function hasVault(userId: string): Promise<boolean> {
  const { count, error } = await supabase
    .from('wallet_vaults')
    .select('id', { count: 'exact', head: true })
    .eq('id', userId);
  if (error) throw error;
  return (count ?? 0) > 0;
}

/** Whether the stored vault has a passkey envelope (enables passkey unlock). */
export async function vaultHasPasskey(userId: string): Promise<boolean> {
  const { data, error } = await supabase
    .from('wallet_vaults')
    .select('passkey_id')
    .eq('id', userId)
    .maybeSingle();
  if (error) throw error;
  return !!data?.passkey_id;
}
