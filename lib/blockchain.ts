import { createPublicClient, http } from "viem";
import { polygon } from "viem/chains";

export const CONTRACT_ADDRESS = process.env.CHECKREGISTRY_CONTRACT!;

export const publicClient = createPublicClient({
  chain: polygon,
  transport: http(process.env.NEXT_PUBLIC_RPC_URL!),
});
