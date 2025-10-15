export const CONFIG = {
  // Network cluster: 'devnet' | 'mainnet-beta'
  cluster: 'mainnet-beta',
  rpcEndpoint: null, // if null, will use clusterApiUrl(cluster)

  // SPL token settings
  token: {
    mintAddress: '4iJfx12ZKbkDnJRWKM6jT8NhNE7orqpyV2L5eZ2APoBd',
    treasuryAddress: '4m8Jxob8HdhZ2LHP3nZrbMv6P7RNdiXgjADeMuFqPvem', // Treasury address for payments
    decimals: 6,
    usdPerToken: 0.001, // fallback price - live price fetched from PumpFun API
  },

  // Flags CDN fallback (used when local asset not found)
  flagsCdn: (code2)=> `https://flagcdn.com/${code2.toLowerCase()}.svg`,

  // WalletConnect settings
  walletConnect: {
    projectId: '8d8ee5e70744ca24757a36dca3907817',
    rpc: {
      1: 'https://api.mainnet-beta.solana.com',
    },
    chains: [1],
  },
};

