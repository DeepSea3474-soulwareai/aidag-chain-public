# AIDAG Chain — Public

> **SoulwareAI Autonomous DAG Blockchain System**
> Live: [aidag-chain.com](https://aidag-chain.com)

This repository contains the **publicly auditable** components of the AIDAG Chain ecosystem:

- 📜 **`contracts/`** — Solidity smart contracts (BSC BEP-20 token, presale, governance, treasury timelocks, emergency cell)
- 🖥 **`dashboard/`** — Public React + Vite dashboard (live block explorer, roadmap, test explorer, whitepaper viewer)
- 📄 **`WHITEPAPER.md`** — Full technical whitepaper v1.0

## What's NOT in this repo (and why)

The core SoulwareAI agent system, consensus implementation, and operational infrastructure are kept private to protect:
- Agent prompt engineering and learned IOTA/Nano failure-pattern intelligence
- Internal market-oracle and emergency-scoring algorithms
- Server-side cryptographic key handling
- Deployment topology

These will be progressively opened after **mainnet launch (2027 Q1)** and **third-party audit (SolidProof)**.

## Tokenomics — Headline

| Asset | Chain | Supply | Type |
|---|---|---|---|
| **AIDAG** | BSC BEP-20 | 21,000,000 (fixed forever) | Governance + staking |
| **LSC** | AIDAG DAG L2 | 2,100,000,000 | Native gas + utility |

DAO minimum entry: **$10**. AIDAG-weighted voting. Deflationary mechanisms active from day one.

## Smart Contracts

All contracts in `contracts/` will be:
- ✅ Verified on **BSCScan** post-deployment
- ✅ Audited by **SolidProof** before mainnet
- ✅ Time-locked (founder + treasury)
- ✅ Open for community review

## Roadmap Highlights

- **2025-2026** — Testnet, agent training, presale stages
- **2027 Q1** — Mainnet launch
- **2028 Q1** — 100,000 TPS target
- **2033** — 1,000,000 TPS target

Full 17-phase roadmap visible on [aidag-chain.com/roadmap](https://aidag-chain.com/roadmap).

## License

MIT — see [LICENSE](./LICENSE).

## Contact

- 🌐 Website: [aidag-chain.com](https://aidag-chain.com)
- 📧 Email: contact@aidag-chain.com
- 🐦 Audit proof endpoint: [aidag-chain.com/api/dag/proof](https://aidag-chain.com/api/dag/proof)
