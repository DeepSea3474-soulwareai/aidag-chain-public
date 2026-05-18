/**
 * Real-data hooks for SoulwareAI endpoints.
 * All data fetched live from the API server — no mocks, no hardcoded values.
 */
import { useQuery } from "@tanstack/react-query";

const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") || "";

async function apiFetch<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) throw new Error(`API ${path} → ${res.status}`);
  return res.json() as Promise<T>;
}

export function useSpiderWeb(refetchMs = 8000) {
  return useQuery({
    queryKey: ["soulware", "spider"],
    queryFn:  () => apiFetch<any>("/api/dag/spider"),
    refetchInterval: refetchMs,
  });
}

export function useQuantumShield(refetchMs = 15000) {
  return useQuery({
    queryKey: ["soulware", "quantum"],
    queryFn:  () => apiFetch<any>("/api/dag/quantum"),
    refetchInterval: refetchMs,
  });
}

export function useCrossChainIntel(refetchMs = 30000) {
  return useQuery({
    queryKey: ["soulware", "crosschain"],
    queryFn:  () => apiFetch<any>("/api/dag/crosschain"),
    refetchInterval: refetchMs,
  });
}

export function useEvolutionLog(refetchMs = 20000) {
  return useQuery({
    queryKey: ["soulware", "evolution"],
    queryFn:  () => apiFetch<any[]>("/api/dag/evolution"),
    refetchInterval: refetchMs,
  });
}

export function useTips(refetchMs = 10000) {
  return useQuery({
    queryKey: ["dag", "tips"],
    queryFn:  () => apiFetch<any[]>("/api/dag/tips"),
    refetchInterval: refetchMs,
  });
}

export function useShards(refetchMs = 15000) {
  return useQuery({
    queryKey: ["dag", "shards"],
    queryFn:  () => apiFetch<Record<string, number>>("/api/dag/shards"),
    refetchInterval: refetchMs,
  });
}

export function useAuditProof(refetchMs = 60000) {
  return useQuery({
    queryKey: ["dag", "proof"],
    queryFn:  () => apiFetch<any>("/api/dag/proof"),
    refetchInterval: refetchMs,
  });
}
