import { CONFIG } from "./config.js";

export class WalletConnectManager {
  constructor() {
    this.provider = null;
    this.connected = false;
    this.address = null;
    this.username = null;
  }

  async connect() {
    try {
      // Initialize WalletConnect provider
      this.provider = new WalletConnectProvider.default({
        rpc: CONFIG.walletConnect.rpc,
        projectId: CONFIG.walletConnect.projectId,
        chains: CONFIG.walletConnect.chains,
      });

      // Enable session (triggers QR Code modal)
      await this.provider.enable();

      this.connected = true;
      this.address = this.provider.accounts[0];
      this.username = this.address?.slice(0,4) + "…" + this.address?.slice(-4);

      return { address: this.address, username: this.username };
    } catch (error) {
      console.error("WalletConnect connection failed:", error);
      throw new Error("Failed to connect wallet. Please try again.");
    }
  }

  async disconnect() {
    if (this.provider) {
      await this.provider.disconnect();
    }
    this.connected = false;
    this.address = null;
    this.username = null;
  }

  async getAddress() {
    return this.address;
  }

  async getUsername() {
    return this.username;
  }

  async getBalance() {
    if (!this.connected || !this.address) return 0;
    
    try {
      const web3 = window.solanaWeb3;
      const connection = new web3.Connection(
        CONFIG.rpcEndpoint || web3.clusterApiUrl(CONFIG.cluster),
        "confirmed"
      );
      
      const publicKey = new web3.PublicKey(this.address);
      
      // Get SPL token balance
      const splToken = window.splToken;
      const mintAddress = new web3.PublicKey(CONFIG.token.mintAddress);
      const tokenAccount = await splToken.getAssociatedTokenAddress(mintAddress, publicKey);
      
      try {
        const tokenAccountInfo = await connection.getTokenAccountBalance(tokenAccount);
        const tokenBalance = tokenAccountInfo.value.uiAmount || 0;
        // Get live token price
        const { getTokenPrice } = await import('./pumpfun.js');
        const livePrice = await getTokenPrice();
        return tokenBalance * livePrice;
      } catch (error) {
        // Token account doesn't exist, balance is 0
        return 0;
      }
    } catch (error) {
      console.error("Error getting balance:", error);
      return 0;
    }
  }

  async pay(amount) {
    if (!this.connected || !this.address) return false;
    
    try {
      const web3 = window.solanaWeb3;
      const splToken = window.splToken;
      const connection = new web3.Connection(
        CONFIG.rpcEndpoint || web3.clusterApiUrl(CONFIG.cluster),
        "confirmed"
      );

      const payer = new web3.PublicKey(this.address);
      const mintAddress = new web3.PublicKey(CONFIG.token.mintAddress);
      const treasuryAddress = CONFIG.token.treasuryAddress 
        ? new web3.PublicKey(CONFIG.token.treasuryAddress) 
        : payer;

      // Get live token price and convert USD to token amount
      const { getTokenPrice } = await import('./pumpfun.js');
      const livePrice = await getTokenPrice();
      const tokenAmount = Math.floor((amount / livePrice) * Math.pow(10, CONFIG.token.decimals));

      // Get associated token accounts
      const fromTokenAccount = await splToken.getAssociatedTokenAddress(mintAddress, payer);
      const toTokenAccount = await splToken.getAssociatedTokenAddress(mintAddress, treasuryAddress);

      const instructions = [];

      // Ensure destination ATA exists
      try {
        await connection.getAccountInfo(toTokenAccount);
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

      // Add transfer instruction
      instructions.push(
        splToken.createTransferInstruction(
          fromTokenAccount,
          toTokenAccount,
          payer,
          BigInt(tokenAmount)
        )
      );

      // Create and send transaction
      const transaction = new web3.Transaction().add(...instructions);
      transaction.feePayer = payer;
      transaction.recentBlockhash = (await connection.getLatestBlockhash()).blockhash;

      // Sign and send transaction
      const signed = await this.provider.request({
        method: 'solana_signTransaction',
        params: {
          message: Buffer.from(transaction.serialize({ requireAllSignatures: false }).toString('base64')),
        },
      });

      const signature = await connection.sendRawTransaction(signed);
      await connection.confirmTransaction(signature, "confirmed");

      return true;
    } catch (error) {
      console.error("Payment failed:", error);
      return false;
    }
  }
}
