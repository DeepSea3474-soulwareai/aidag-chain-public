import { useState, useCallback, useEffect } from "react";
import { useAccount, useConnect, useDisconnect, useSignMessage, useSwitchChain } from "wagmi";
import { BSC_CHAIN_ID, SIGN_MESSAGE } from "../lib/wagmi";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");
const STORAGE_KEY = "aidag_wallet_session";

export interface WalletSession {
  address: string;
  signature: string;
  nonce: string;
  verifiedAt: number;
}

export function useWalletAuth() {
  const { address, isConnected, chainId } = useAccount();
  const { connect, connectors, isPending: isConnecting } = useConnect();
  const { disconnect } = useDisconnect();
  const { signMessage, isPending: isSigning } = useSignMessage();
  const { switchChain } = useSwitchChain();

  const [session, setSession] = useState<WalletSession | null>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  });

  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState<"idle" | "connecting" | "signing" | "verifying" | "done" | "error">("idle");

  const isOnBsc = chainId === BSC_CHAIN_ID;
  const isVerified = session?.address?.toLowerCase() === address?.toLowerCase();

  // Clear session if address changes
  useEffect(() => {
    if (session && address && session.address.toLowerCase() !== address.toLowerCase()) {
      localStorage.removeItem(STORAGE_KEY);
      setSession(null);
      setStep("idle");
    }
  }, [address, session]);

  // Auto-sign after connect if not yet verified
  useEffect(() => {
    if (isConnected && address && !isVerified && step === "connecting") {
      void requestSignature(address);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isConnected, address]);

  const requestSignature = useCallback(async (addr: string) => {
    setError(null);
    setStep("signing");
    try {
      // 1. Get nonce from backend
      const nonceRes = await fetch(`${BASE}/api/wallet/nonce/${addr}`);
      if (!nonceRes.ok) throw new Error("Failed to get nonce");
      const { nonce } = await nonceRes.json() as { nonce: string };

      // 2. Sign the nonce message
      const message = SIGN_MESSAGE(nonce, addr);
      signMessage(
        { message },
        {
          onSuccess: async (sig) => {
            setStep("verifying");
            // 3. Verify on backend
            const verRes = await fetch(`${BASE}/api/wallet/verify`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ address: addr, nonce, signature: sig }),
            });
            if (!verRes.ok) {
              const err = await verRes.json() as { error: string };
              throw new Error(err.error ?? "Verification failed");
            }
            const sess: WalletSession = { address: addr, signature: sig, nonce, verifiedAt: Date.now() };
            localStorage.setItem(STORAGE_KEY, JSON.stringify(sess));
            setSession(sess);
            setStep("done");
          },
          onError: (e) => {
            setError(e.message);
            setStep("error");
          },
        }
      );
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Unknown error");
      setStep("error");
    }
  }, [signMessage]);

  const connectWallet = useCallback(async (connectorId: string) => {
    setError(null);
    setStep("connecting");
    const connector = connectors.find(c => c.id === connectorId || c.name === connectorId);
    if (!connector) { setError("Wallet not found"); setStep("error"); return; }
    connect({ connector });
  }, [connect, connectors]);

  const disconnectWallet = useCallback(() => {
    disconnect();
    localStorage.removeItem(STORAGE_KEY);
    setSession(null);
    setStep("idle");
    setError(null);
  }, [disconnect]);

  const switchToBsc = useCallback(() => {
    switchChain({ chainId: BSC_CHAIN_ID });
  }, [switchChain]);

  const shortAddress = address
    ? `${address.slice(0, 6)}...${address.slice(-4)}`
    : null;

  return {
    address,
    shortAddress,
    isConnected,
    isOnBsc,
    isVerified,
    isConnecting,
    isSigning,
    session,
    step,
    error,
    connectors,
    connectWallet,
    disconnectWallet,
    switchToBsc,
    requestSignature: () => address ? requestSignature(address) : undefined,
  };
}
