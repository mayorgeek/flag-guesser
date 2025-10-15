// Production wallet manager with multiple wallet support
import { CONFIG } from "./config.js";
import { WalletOptions } from "./wallet-options.js";

const STORAGE_KEY = "flagguesser.sim.wallet";

function randomHex(len){
  const bytes = new Uint8Array(len/2);
  crypto.getRandomValues(bytes);
  return Array.from(bytes).map(b=>b.toString(16).padStart(2,"0")).join("");
}

export class SimulatedWallet{
  constructor(){
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    this.connected = !!saved;
    this.address = saved?.address || null;
    this.username = saved?.username || null;
    this.tokenBalance = saved?.tokenBalance ?? 5.0; // $5 starter
  }

  persist(){
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ address:this.address, username:this.username, tokenBalance:this.tokenBalance }));
  }

  async connect(){
    if(this.connected) return { address:this.address, username:this.username };
    this.address = "Sim"+randomHex(16);
    this.username = "Player"+Math.floor(Math.random()*10000);
    this.connected = true;
    this.persist();
    return { address:this.address, username:this.username };
  }

  async disconnect(){
    this.connected = false; this.address = null; this.username = null; this.tokenBalance = 0;
    localStorage.removeItem(STORAGE_KEY);
  }

  async getTokenBalance(){ return this.tokenBalance; }

  async ensureBalance(required){
    const bal = await this.getTokenBalance();
    return bal >= required;
  }

  async pay(amount){
    if(amount <= 0) return true;
    if(await this.ensureBalance(amount)){
      this.tokenBalance = Math.max(0, (this.tokenBalance - amount));
      this.persist();
      return true;
    }
    return false;
  }
}

// Production wallet manager with multiple wallet support
export class WalletManager{
  constructor(){
    this.walletOptions = new WalletOptions();
    this.injected = null; // Connected wallet provider
    this.connection = null;
    this.connected = false;
    this.address = null;
    this.username = null;
    this.walletType = null;
  }

  async connect(){
    // Try direct connection first (fallback)
    try {
      if (window.solana) {
        console.log('Attempting direct Solana wallet connection...');
        const response = await window.solana.connect();
        this.connected = true;
        this.address = response.publicKey.toString();
        this.username = this.address.slice(0, 4) + "…" + this.address.slice(-4);
        this.walletType = 'direct';
        
        // Setup connection
        const web3 = window.solanaWeb3;
        this.connection = new web3.Connection(
          web3.clusterApiUrl(CONFIG.cluster), 
          "confirmed"
        );
        
        return { address: this.address, username: this.username };
      }
    } catch (error) {
      console.log('Direct connection failed, showing wallet options...', error);
    }
    
    // Show wallet options modal
    const result = await this.walletOptions.showWalletOptions();
    
    if (result) {
      this.connected = true;
      this.address = result.address;
      this.username = result.username;
      this.walletType = this.walletOptions.getConnectedWallet();
      
      // Setup connection
      const web3 = window.solanaWeb3;
      this.connection = new web3.Connection(
        web3.clusterApiUrl(CONFIG.cluster), 
        "confirmed"
      );
      
      return { address: this.address, username: this.username };
    }
    
    throw new Error("No wallet selected");
  }

  async disconnect(){
    // Disconnect based on wallet type
    switch (this.walletType) {
      case 'phantom':
        if (window.solana?.disconnect) await window.solana.disconnect();
        break;
      case 'solflare':
        if (window.solflare?.disconnect) await window.solflare.disconnect();
        break;
      case 'backpack':
        if (window.backpack?.disconnect) await window.backpack.disconnect();
        break;
    }
    
    this.connected = false;
    this.address = null;
    this.username = null;
    this.walletType = null;
  }

  async getAddress(){ 
    return this.address; 
  }

  async getUsername(){ 
    return this.username; 
  }

  async getBalance(){
    if (!this.connected || !this.address) return 0;
    
    try {
      const web3 = window.solanaWeb3;
      const splToken = window.splToken;
      const publicKey = new web3.PublicKey(this.address);
      const mintAddress = new web3.PublicKey(CONFIG.token.mintAddress);
      const tokenAccount = await splToken.getAssociatedTokenAddress(mintAddress, publicKey);
      
      try {
        const tokenAccountInfo = await this.connection.getTokenAccountBalance(tokenAccount);
        const tokenBalance = tokenAccountInfo.value.uiAmount || 0;
        // Get live token price
        const { getTokenPrice } = await import('./pumpfun.js');
        const livePrice = await getTokenPrice();
        return tokenBalance * livePrice;
      } catch (error) {
        return 0; // Token account doesn't exist
      }
    } catch (error) {
      console.error("Error getting balance:", error);
      return 0;
    }
  }

  async pay(amount){
    if (!this.connected || !this.address) return false;
    
    try {
      const web3 = window.solanaWeb3;
      const splToken = window.splToken;
      const payer = new web3.PublicKey(this.address);
      const mintAddress = new web3.PublicKey(CONFIG.token.mintAddress);
      const treasuryAddress = CONFIG.token.treasuryAddress 
        ? new web3.PublicKey(CONFIG.token.treasuryAddress) 
        : payer;

      // Get live token price
      const { getTokenPrice } = await import('./pumpfun.js');
      const livePrice = await getTokenPrice();
      const tokenAmount = Math.floor((amount / livePrice) * Math.pow(10, CONFIG.token.decimals));

      const fromTokenAccount = await splToken.getAssociatedTokenAddress(mintAddress, payer);
      const toTokenAccount = await splToken.getAssociatedTokenAddress(mintAddress, treasuryAddress);

      const instructions = [];

      try {
        await this.connection.getAccountInfo(toTokenAccount);
      } catch {
        instructions.push(
          splToken.createAssociatedTokenAccountInstruction(
            payer,
            toTokenAccount,
            treasuryAddress,
            mintAddress
          )
        );
      }

      instructions.push(
        splToken.createTransferInstruction(
          fromTokenAccount,
          toTokenAccount,
          payer,
          BigInt(tokenAmount)
        )
      );

      const transaction = new web3.Transaction().add(...instructions);
      transaction.feePayer = payer;
      transaction.recentBlockhash = (await this.connection.getLatestBlockhash()).blockhash;

      // Sign transaction based on wallet type
      let signed;
      switch (this.walletType) {
        case 'phantom':
        case 'direct':
          signed = await window.solana.signTransaction(transaction);
          break;
        case 'solflare':
          signed = await window.solflare.signTransaction(transaction);
          break;
        case 'backpack':
          signed = await window.backpack.signTransaction(transaction);
          break;
        default:
          // Fallback to any available wallet
          if (window.solana) {
            signed = await window.solana.signTransaction(transaction);
          } else {
            throw new Error('No wallet available for signing');
          }
      }

      const signature = await this.connection.sendRawTransaction(signed.serialize());
      await this.connection.confirmTransaction(signature, "confirmed");

      return true;
    } catch (error) {
      console.error("Payment failed:", error);
      return false;
    }
  }
}

export const COSTS = {
  paidPlay: 0.10,
  hint: 1.00,
  freePlays: 3,
};

// Token configuration
export const TOKEN_CONFIG = {
  mintAddress: "4iJfx12ZKbkDnJRWKM6jT8NhNE7orqpyV2L5eZ2APoBd", // PumpFun CA (temp)
  // Treasury address to receive payments (by default same as user for dev). Replace for production
  treasuryAddress: null,
  // USD per token unit (for pricing conversions); update when integrating price oracles
  usdPerToken: 0.001, // example 0.001 USD per token => 1000 tokens == $1
  // Token decimals
  decimals: 6,
};

export async function usdToTokenAmount(usd){
  const { usdPerToken, decimals } = TOKEN_CONFIG;
  const tokens = usd / usdPerToken;
  const factor = 10 ** decimals;
  return Math.max(1, Math.floor(tokens * factor));
}

