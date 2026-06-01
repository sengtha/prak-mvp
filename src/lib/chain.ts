// src/lib/chain.ts
import { createPublicClient, http, formatEther, formatUnits } from 'viem';
import { CHAIN, RPC_URL, USDC_ADDRESS, USDC_DECIMALS } from '../config';

export const publicClient = createPublicClient({
  chain: CHAIN,
  transport: http(RPC_URL),
});

export async function getNativeBalanceEth(address: `0x${string}`): Promise<string> {
  const wei = await publicClient.getBalance({ address });
  return formatEther(wei);
}

const BALANCE_OF_ABI = [
  {
    type: 'function',
    name: 'balanceOf',
    stateMutability: 'view',
    inputs: [{ name: 'owner', type: 'address' }],
    outputs: [{ name: '', type: 'uint256' }],
  },
] as const;

export async function getUsdcBalance(address: `0x${string}`): Promise<string> {
  const raw = (await publicClient.readContract({
    address: USDC_ADDRESS,
    abi: BALANCE_OF_ABI,
    functionName: 'balanceOf',
    args: [address],
  })) as bigint;
  return formatUnits(raw, USDC_DECIMALS);
}
