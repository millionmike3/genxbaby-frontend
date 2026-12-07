import { createWalletClient, http } from "viem";
import { polygon } from "viem/chains";
import { privateKeyToAccount } from "viem/accounts";
import type { Hex } from "viem";

const rawKey = process.env.DEPLOYER_PRIVATE_KEY;

if (!rawKey) {
  throw new Error("DEPLOYER_PRIVATE_KEY is missing from environment variables");
}

const normalizedKey = rawKey.startsWith("0x") ? rawKey : `0x${rawKey}`;

if (normalizedKey.length !== 66) {
  throw new Error("DEPLOYER_PRIVATE_KEY must be a 32-byte hex string (66 chars including 0x)");
}

const deployerAccount = privateKeyToAccount(normalizedKey as Hex);

export const walletClient = createWalletClient({
  chain: polygon,
  transport: http(process.env.NEXT_PUBLIC_RPC_URL!),
  account: deployerAccount,
});
