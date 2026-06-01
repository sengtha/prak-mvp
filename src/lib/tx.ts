// src/lib/tx.ts
//
// The "write path": build an EIP-1559 Base transaction, have the isolated
// worker sign its digest (the key never leaves the worker), then broadcast the
// raw signed transaction. The signer returns r/s/v; viem serializes it.
//
// Verified flow: serialize unsigned -> keccak256 -> signDigest -> serialize
// signed (yParity = v - 27) -> sendRawTransaction.

import {
  serializeTransaction,
  keccak256,
  parseEther,
  parseUnits,
  encodeFunctionData,
  type TransactionSerializableEIP1559,
} from 'viem';
import { publicClient } from './chain';
import { CHAIN, USDC_ADDRESS, USDC_DECIMALS } from '../config';
import type { EthSignature } from '../wallet';

export type DigestSigner = (digestHex: string) => Promise<EthSignature | null>;

const ERC20_TRANSFER_ABI = [
  {
    type: 'function',
    name: 'transfer',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'to', type: 'address' },
      { name: 'amount', type: 'uint256' },
    ],
    outputs: [{ name: '', type: 'bool' }],
  },
] as const;

interface Call {
  to: `0x${string}`;
  value: bigint;
  data?: `0x${string}`;
}

async function signAndBroadcast(
  from: `0x${string}`,
  call: Call,
  sign: DigestSigner
): Promise<`0x${string}`> {
  const [nonce, fees, gas] = await Promise.all([
    publicClient.getTransactionCount({ address: from, blockTag: 'pending' }),
    publicClient.estimateFeesPerGas(),
    publicClient.estimateGas({
      account: from,
      to: call.to,
      value: call.value,
      data: call.data,
    }),
  ]);

  const tx: TransactionSerializableEIP1559 = {
    chainId: CHAIN.id,
    type: 'eip1559',
    nonce,
    to: call.to,
    value: call.value,
    data: call.data,
    gas,
    maxFeePerGas: fees.maxFeePerGas,
    maxPriorityFeePerGas: fees.maxPriorityFeePerGas,
  };

  const unsigned = serializeTransaction(tx);
  const digest = keccak256(unsigned);

  const sig = await sign(digest);
  if (!sig) throw new Error('Signing failed or wallet is locked.');

  const signed = serializeTransaction(tx, {
    r: sig.r as `0x${string}`,
    s: sig.s as `0x${string}`,
    yParity: sig.v - 27,
  });

  return publicClient.sendRawTransaction({ serializedTransaction: signed });
}

/** Send native ETH on Base. */
export function sendNative(
  from: `0x${string}`,
  to: `0x${string}`,
  amountEth: string,
  sign: DigestSigner
): Promise<`0x${string}`> {
  return signAndBroadcast(from, { to, value: parseEther(amountEth) }, sign);
}

/** Send USDC (default token) on Base. */
export function sendUsdc(
  from: `0x${string}`,
  to: `0x${string}`,
  amountUsdc: string,
  sign: DigestSigner
): Promise<`0x${string}`> {
  const data = encodeFunctionData({
    abi: ERC20_TRANSFER_ABI,
    functionName: 'transfer',
    args: [to, parseUnits(amountUsdc, USDC_DECIMALS)],
  });
  return signAndBroadcast(from, { to: USDC_ADDRESS, value: 0n, data }, sign);
}
