// Wallet options modal and connection logic
import { CONFIG } from "./config.js";

export class WalletOptions {
  constructor() {
    this.modal = null;
    this.connectedWallet = null;
  }

  showWalletOptions() {
    // Create modal if it doesn't exist
    if (!this.modal) {
      this.createModal();
    }
    
    this.modal.style.display = 'flex';
    document.body.style.overflow = 'hidden';
    
    // Return a promise that resolves when a wallet is connected
    return new Promise((resolve, reject) => {
      this.resolveConnection = resolve;
      this.rejectConnection = reject;
    });
  }

  createModal() {
    // Create modal HTML
    const modalHTML = `
      <div id="wallet-modal" class="wallet-modal">
        <div class="wallet-modal-content">
          <div class="wallet-modal-header">
            <h2>Connect Wallet</h2>
            <button class="wallet-modal-close">&times;</button>
          </div>
          <div class="wallet-modal-body">
            <div class="wallet-options">
              <button class="wallet-option" data-wallet="phantom">
                <img src="https://phantom.app/img/phantom-logo.png" alt="Phantom" />
                <span>Phantom</span>
              </button>
              <button class="wallet-option" data-wallet="solflare">
                <img src="https://solflare.com/assets/logo.png" alt="Solflare" />
                <span>Solflare</span>
              </button>
              <button class="wallet-option" data-wallet="backpack">
                <img src="https://backpack.app/favicon.ico" alt="Backpack" />
                <span>Backpack</span>
              </button>
              <button class="wallet-option" data-wallet="any">
                <img src="data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzIiIGhlaWdodD0iMzIiIHZpZXdCb3g9IjAgMCAzMiAzMiIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjMyIiBoZWlnaHQ9IjMyIiByeD0iOCIgZmlsbD0iIzE0YjhhNiIvPgo8dGV4dCB4PSIxNiIgeT0iMjAiIGZvbnQtZmFtaWx5PSJBcmlhbCIgZm9udC1zaXplPSIxNCIgZmlsbD0id2hpdGUiIHRleHQtYW5jaG9yPSJtaWRkbGUiPldhbGxldDwvdGV4dD4KPC9zdmc+" alt="Any Wallet" />
                <span>Any Solana Wallet</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    `;

    // Add modal to page
    document.body.insertAdjacentHTML('beforeend', modalHTML);
    this.modal = document.getElementById('wallet-modal');

    // Add styles
    this.addModalStyles();

    // Add event listeners
    this.addEventListeners();
  }

  addModalStyles() {
    const styles = `
      <style>
        .wallet-modal {
          display: none;
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          background: rgba(0, 0, 0, 0.8);
          z-index: 1000;
          align-items: center;
          justify-content: center;
        }
        
        .wallet-modal-content {
          background: var(--panel);
          border-radius: 12px;
          padding: 0;
          max-width: 400px;
          width: 90%;
          max-height: 80vh;
          overflow: hidden;
        }
        
        .wallet-modal-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 20px;
          border-bottom: 1px solid #1f2937;
        }
        
        .wallet-modal-header h2 {
          margin: 0;
          color: var(--text);
        }
        
        .wallet-modal-close {
          background: none;
          border: none;
          color: var(--muted);
          font-size: 24px;
          cursor: pointer;
          padding: 0;
          width: 30px;
          height: 30px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        
        .wallet-modal-body {
          padding: 20px;
        }
        
        .wallet-options {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        
        .wallet-option {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 16px;
          background: var(--bg);
          border: 1px solid #1f2937;
          border-radius: 8px;
          color: var(--text);
          cursor: pointer;
          transition: all 0.2s;
          text-align: left;
          width: 100%;
        }
        
        .wallet-option:hover {
          background: #1f2937;
          border-color: var(--primary);
        }
        
        .wallet-option img {
          width: 32px;
          height: 32px;
          border-radius: 6px;
        }
        
        .wallet-option span {
          font-weight: 500;
        }
      </style>
    `;
    
    document.head.insertAdjacentHTML('beforeend', styles);
  }

  addEventListeners() {
    // Close modal
    this.modal.querySelector('.wallet-modal-close').addEventListener('click', () => {
      this.closeModalWithReject();
    });

    // Close on backdrop click
    this.modal.addEventListener('click', (e) => {
      if (e.target === this.modal) {
        this.closeModalWithReject();
      }
    });

    // Wallet option clicks
    this.modal.querySelectorAll('.wallet-option').forEach(option => {
      option.addEventListener('click', async () => {
        const walletType = option.dataset.wallet;
        await this.connectWallet(walletType);
      });
    });
  }

  closeModal() {
    this.modal.style.display = 'none';
    document.body.style.overflow = '';
  }

  closeModalWithReject() {
    this.closeModal();
    if (this.rejectConnection) {
      this.rejectConnection(new Error('No wallet selected'));
    }
  }

  async connectWallet(walletType) {
    try {
      let result;
      
      switch (walletType) {
        case 'phantom':
          result = await this.connectPhantom();
          break;
        case 'solflare':
          result = await this.connectSolflare();
          break;
        case 'backpack':
          result = await this.connectBackpack();
          break;
        case 'any':
          result = await this.connectAnyWallet();
          break;
        case 'walletconnect':
          result = await this.connectWalletConnect();
          break;
        default:
          throw new Error('Unknown wallet type');
      }

      if (result) {
        this.connectedWallet = walletType;
        this.closeModal();
        if (this.resolveConnection) {
          this.resolveConnection(result);
        }
        return result;
      }
    } catch (error) {
      console.error(`Failed to connect ${walletType}:`, error);
      alert(`Failed to connect ${walletType}. Please make sure the wallet is installed and try again.`);
    }
  }

  async connectPhantom() {
    console.log('Attempting to connect Phantom...');
    console.log('window.solana:', window.solana);
    
    if (!window.solana) {
      throw new Error('Solana wallet not found. Please install Phantom or another Solana wallet.');
    }
    
    if (!window.solana.isPhantom) {
      throw new Error('Phantom wallet not detected. Please make sure Phantom is installed and enabled.');
    }
    
    try {
      const response = await window.solana.connect();
      console.log('Phantom connection response:', response);
      return {
        address: response.publicKey.toString(),
        username: response.publicKey.toString().slice(0, 4) + "…" + response.publicKey.toString().slice(-4)
      };
    } catch (error) {
      console.error('Phantom connection error:', error);
      throw new Error('Failed to connect to Phantom: ' + error.message);
    }
  }

  async connectSolflare() {
    console.log('Attempting to connect Solflare...');
    console.log('window.solflare:', window.solflare);
    
    if (!window.solflare) {
      throw new Error('Solflare wallet not found. Please install Solflare.');
    }
    
    try {
      const response = await window.solflare.connect();
      console.log('Solflare connection response:', response);
      return {
        address: response.publicKey.toString(),
        username: response.publicKey.toString().slice(0, 4) + "…" + response.publicKey.toString().slice(-4)
      };
    } catch (error) {
      console.error('Solflare connection error:', error);
      throw new Error('Failed to connect to Solflare: ' + error.message);
    }
  }

  async connectBackpack() {
    console.log('Attempting to connect Backpack...');
    console.log('window.backpack:', window.backpack);
    
    if (!window.backpack) {
      throw new Error('Backpack wallet not found. Please install Backpack.');
    }
    
    try {
      const response = await window.backpack.connect();
      console.log('Backpack connection response:', response);
      return {
        address: response.publicKey.toString(),
        username: response.publicKey.toString().slice(0, 4) + "…" + response.publicKey.toString().slice(-4)
      };
    } catch (error) {
      console.error('Backpack connection error:', error);
      throw new Error('Failed to connect to Backpack: ' + error.message);
    }
  }

  async connectAnyWallet() {
    console.log('Attempting to connect any available Solana wallet...');
    console.log('Available wallets:', {
      solana: !!window.solana,
      solflare: !!window.solflare,
      backpack: !!window.backpack
    });
    
    // Try to detect any available Solana wallet
    if (window.solana && window.solana.isPhantom) {
      console.log('Found Phantom, connecting...');
      return await this.connectPhantom();
    }
    
    if (window.solflare) {
      console.log('Found Solflare, connecting...');
      return await this.connectSolflare();
    }
    
    if (window.backpack) {
      console.log('Found Backpack, connecting...');
      return await this.connectBackpack();
    }
    
    // If we have any solana wallet, try to connect
    if (window.solana) {
      console.log('Found generic Solana wallet, attempting connection...');
      try {
        const response = await window.solana.connect();
        console.log('Generic Solana wallet connection response:', response);
        return {
          address: response.publicKey.toString(),
          username: response.publicKey.toString().slice(0, 4) + "…" + response.publicKey.toString().slice(-4)
        };
      } catch (error) {
        console.error('Generic Solana wallet connection error:', error);
        throw new Error('Failed to connect to Solana wallet: ' + error.message);
      }
    }
    
    throw new Error('No Solana wallet found. Please install Phantom, Solflare, or Backpack.');
  }

  async connectWalletConnect() {
    // Simple WalletConnect implementation
    if (!window.WalletConnectModal) {
      throw new Error('WalletConnect not available.');
    }
    
    // For now, just show a message to use mobile wallet
    alert('WalletConnect: Please use your mobile wallet to scan the QR code or use a desktop wallet like Phantom.');
    return null;
  }

  getConnectedWallet() {
    return this.connectedWallet;
  }
}
