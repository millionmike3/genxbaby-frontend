import { createPublicClient, http } from "viem";
import { polygonAmoy } from "@/lib/chains/polygonAmoy";

export const publicClient = createPublicClient({
  chain: polygonAmoy,
  transport: http(process.env.NEXT_PUBLIC_RPC_URL!),
});