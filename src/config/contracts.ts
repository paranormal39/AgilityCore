export const DEPLOYED_CONTRACTS = {
  ZK_GUILD_GATE: {
    address: '02003adbb41861f75f18482c9bcf9d1ffee56bd9bc96ab725f9daafcf6dfc1828f5b',
    name: 'ZK Guild Gate',
    description: 'Privacy-preserving NFT verification for DAO membership',
    status: 'DEPLOYED' as const,
    chain: 'midnight' as const,
  },
  DAO_TOKEN: {
    address: '0200024e1490a95776ceb4c6d58539d6877e55ae692d761e135148fe6c8779741466',
    name: 'DAO Token V2',
    description: 'Membership tokens and voting power management',
    status: 'DEPLOYED' as const,
    chain: 'midnight' as const,
  },
  DAO_TREASURY: {
    address: '0200ee41fb3523f2e08fc3fe314353a9902d6d47cf0525ec99c6790b4587df190578',
    name: 'DAO Treasury Simple',
    description: 'Simplified treasury contract — fully working',
    status: 'DEPLOYED' as const,
    chain: 'midnight' as const,
  },
  DAO_GOVERNANCE: {
    address: '02003f8e2a8b2724669742c076fa2f8112f29bd6100c4753802afc3ee2fae5451817',
    name: 'DAO Governance',
    description: 'On-chain proposal creation and voting system',
    status: 'DEPLOYED' as const,
    chain: 'midnight' as const,
  },
} as const;

export type ContractName = keyof typeof DEPLOYED_CONTRACTS;
