# Flag Guesser Live - Production Ready

Interactive livestream-style chat game: guess the country by its flag. Built for PumpFun with SPL token payments.

## Features
- **Production Wallet Integration**: WalletConnect + Phantom support
- **SPL Token Payments**: Real token transfers using your mint CA
- **Full Country Database**: 195+ countries via REST Countries API with local caching
- **Live Balance Display**: Real-time SPL token balance in USD
- **In-app Chat**: Answer submission and commands (`!help`, `!score`)
- **Token Economy**: 3 free plays, then $0.10 per round, $1.00 hints
- **Leaderboard**: Top 10 players with wallet usernames
- **Responsive UI**: Mobile and desktop optimized
- **Offline Support**: Service worker caches assets

## Quick Start

```bash
cd /path/to/cursor-flag-guesser
yarn
yarn dev
# Open http://localhost:5173
```

## Configuration

Edit `src/js/config.js`:

```javascript
export const CONFIG = {
  cluster: 'mainnet-beta', // or 'devnet'
  token: {
    mintAddress: '4iJfx12ZKbkDnJRWKM6jT8NhNE7orqpyV2L5eZ2APoBd', // Your token CA
    treasuryAddress: '4m8Jxob8HdhZ2LHP3nZrbMv6P7RNdiXgjADeMuFqPvem', // Treasury address for payments
    decimals: 6,
    usdPerToken: 0.001, // Fallback price - live price fetched from PumpFun API
  },
  walletConnect: {
    projectId: '8d8ee5e70744ca24757a36dca3907817', // Already configured
  }
};
```

**Live Price Integration**: The app automatically fetches live token prices from PumpFun API every 30 seconds. No manual price updates needed!

## WalletConnect Setup

✅ **Already configured!** The app uses project ID `8d8ee5e70744ca24757a36dca3907817`
- The app will try WalletConnect first, then fallback to Phantom
- No additional setup required

## Assets

- **Flags**: Automatically loads from REST Countries API with CDN fallback
- **Audio**: Add `bg.mp3`, `correct.mp3`, `wrong.mp3` to `assets/sounds/`
- **Custom Flags**: Place SVGs in `assets/flags/` named by ISO code (e.g., `US.svg`)

## Deployment

Deploy to any static host:
- **Vercel**: `vercel --prod`
- **Netlify**: Drag & drop folder
- **GitHub Pages**: Push to `gh-pages` branch
- **Cloudflare Pages**: Connect repository

## Production Checklist

- [x] WalletConnect project ID configured
- [x] Live price fetching from PumpFun API
- [x] Audio files added to `assets/sounds/`
- [x] Treasury address configured: `4m8Jxob8HdhZ2LHP3nZrbMv6P7RNdiXgjADeMuFqPvem`
- [ ] Test on mainnet with real tokens
- [ ] Set up monitoring for payments

## Token Economics

- **Free Plays**: 3 per wallet
- **Paid Rounds**: $0.10 worth of your token
- **Hints**: $1.00 worth of your token
- **Payments**: SPL token transfers to treasury address

## Support

- **Wallet Issues**: Ensure Phantom is installed or WalletConnect is configured
- **Token Balance**: Check if user has associated token account
- **Network**: App uses mainnet by default, change in config for devnet

