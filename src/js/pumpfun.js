// PumpFun API integration for live token price fetching
import { CONFIG } from "./config.js";

const CACHE_KEY = 'flagguesser.pumpfun.price';
const CACHE_EXPIRY = 30 * 1000; // 30 seconds

let cachedPrice = null;
let lastFetch = 0;

export async function getTokenPrice() {
  // Return cached price if still valid
  if (cachedPrice && Date.now() - lastFetch < CACHE_EXPIRY) {
    return cachedPrice;
  }

  try {
    // Try PumpFun API first
    const response = await fetch(`https://frontend-api.pump.fun/coins/${CONFIG.token.mintAddress}`);
    const data = await response.json();
    
    if (data && data.usd_market_cap && data.total_supply) {
      // Calculate price: market cap / total supply
      const price = data.usd_market_cap / data.total_supply;
      cachedPrice = price;
      lastFetch = Date.now();
      
      // Update CONFIG with live price
      CONFIG.token.usdPerToken = price;
      
      return price;
    }
  } catch (error) {
    console.warn('PumpFun API failed, trying fallback:', error);
  }

  try {
    // Fallback to Jupiter API
    const response = await fetch(`https://price.jup.ag/v4/price?ids=${CONFIG.token.mintAddress}`);
    const data = await response.json();
    
    if (data && data.data && data.data[CONFIG.token.mintAddress]) {
      const price = data.data[CONFIG.token.mintAddress].price;
      cachedPrice = price;
      lastFetch = Date.now();
      
      // Update CONFIG with live price
      CONFIG.token.usdPerToken = price;
      
      return price;
    }
  } catch (error) {
    console.warn('Jupiter API failed:', error);
  }

  // Return cached price or fallback
  return cachedPrice || CONFIG.token.usdPerToken;
}

export async function getTokenInfo() {
  try {
    const response = await fetch(`https://frontend-api.pump.fun/coins/${CONFIG.token.mintAddress}`);
    const data = await response.json();
    
    return {
      name: data.name || 'Unknown Token',
      symbol: data.symbol || 'UNK',
      price: await getTokenPrice(),
      marketCap: data.usd_market_cap || 0,
      totalSupply: data.total_supply || 0,
      image: data.image_uri || null
    };
  } catch (error) {
    console.error('Failed to fetch token info:', error);
    return {
      name: 'Unknown Token',
      symbol: 'UNK',
      price: await getTokenPrice(),
      marketCap: 0,
      totalSupply: 0,
      image: null
    };
  }
}

// Auto-update price every 30 seconds
setInterval(async () => {
  try {
    await getTokenPrice();
  } catch (error) {
    console.warn('Auto price update failed:', error);
  }
}, 30000);
