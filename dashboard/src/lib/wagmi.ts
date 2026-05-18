import { createConfig, http } from "wagmi";
import { bsc } from "wagmi/chains";
import { injected, coinbaseWallet, walletConnect } from "wagmi/connectors";

const projectId = import.meta.env.VITE_WALLETCONNECT_PROJECT_ID as string | undefined;

const connectors = [
  injected({ shimDisconnect: true }),
  coinbaseWallet({
    appName: "AIDAG Chain — SoulwareAI",
    appLogoUrl: "https://aidag-chain.com/logo.png",
  }),
  ...(projectId
    ? [walletConnect({ projectId, showQrModal: true, metadata: {
        name: "AIDAG Chain",
        description: "SoulwareAI Autonomous DAG Blockchain",
        url:  "https://aidag-chain.com",
        icons: ["https://aidag-chain.com/logo.png"],
      }})]
    : []),
];

export const wagmiConfig = createConfig({
  chains: [bsc],
  connectors,
  transports: { [bsc.id]: http("https://bsc-dataseed1.binance.org/") },
});

export const BSC_CHAIN_ID = bsc.id;

export const SIGN_MESSAGE = (nonce: string, address: string) =>
  `AIDAG Chain — SoulwareAI Authentication\n\nNonce: ${nonce}\nAddress: ${address}\n\nThis signature only proves wallet ownership.\nIt does not grant any blockchain transaction permissions.`;
