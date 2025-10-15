import { WalletManager, COSTS } from "./wallet.js";
import { Chat } from "./chat.js";
import { Game } from "./game.js";
import { renderLeaderboard } from "./leaderboard.js";
import { loadFlags } from "./flags.js";
import { AudioManager } from "./audio.js";
import { CONFIG } from "./config.js";
import { getTokenPrice, getTokenInfo } from "./pumpfun.js";

function $(id){ return document.getElementById(id); }

window.addEventListener("DOMContentLoaded", async ()=>{
  await loadFlags();
  const flagImgEl = $("flag-image");
  const roundEl = $("round-num");
  const scoreEl = $("score-num");
  const freeEl = $("free-plays");
  const hintEl = $("hint-area");
  const leaderboardEl = $("leaderboard-list");

  const btnConnect = $("btn-connect");
  const btnDisconnect = $("btn-disconnect");
  const walletInfo = $("wallet-info");
  const walletUsername = $("wallet-username");
  const walletBalance = $("wallet-balance");
  const btnMute = $("btn-mute");
  const buyLink = $("buy-token");

  const chat = new Chat({
    messagesEl: $("chat-messages"),
    formEl: $("chat-form"),
    inputEl: $("chat-input"),
    onSubmit: (text)=> {
      if(text === "__SHOW_SCORE__"){
        chat.info(`Score: ${game.score}`);
      } else {
        game.submitAnswer(text);
      }
    },
    onHelp: ()=> showHelp(),
  });

  const audio = new AudioManager();
  audio.attachInteraction();
  btnMute.addEventListener("click", ()=>{
    const muted = audio.toggleMute();
    btnMute.textContent = muted ? "🔈" : "🔊";
  });

  const wallet = new WalletManager();
  // flag fallback to CDN if local asset missing
  flagImgEl.addEventListener('error', ()=>{
    const codeMatch = /\/([A-Z]{2})\.svg$/i.exec(flagImgEl.src);
    if(codeMatch){
      const cdn = `https://flagcdn.com/${codeMatch[1].toLowerCase()}.svg`;
      if(flagImgEl.src !== cdn) flagImgEl.src = cdn;
    }
  });

  async function updateWalletUI(){
    if(wallet.connected){
      btnConnect.classList.add("hidden");
      walletInfo.classList.remove("hidden");
      walletUsername.textContent = wallet.username;
      const balance = await wallet.getBalance();
      const tokenPrice = await getTokenPrice();
      walletBalance.textContent = `$${balance.toFixed(2)} (${(balance / tokenPrice).toFixed(0)} tokens)`;
    } else {
      btnConnect.classList.remove("hidden");
      walletInfo.classList.add("hidden");
    }
  }

  btnConnect.addEventListener("click", async ()=>{
    try{
      await wallet.connect();
      await updateWalletUI();
      game.submitToBoard();
    }catch(err){
      chat.error("Wallet connection failed. Please try again or install a supported wallet.");
    }
  });
  btnDisconnect.addEventListener("click", async ()=>{
    await wallet.disconnect();
    await updateWalletUI();
  });
  
  buyLink.addEventListener("click", (e)=>{
    // simple PumpFun search link using the CA
    const ca = CONFIG.token.mintAddress;
    const url = `https://pump.fun/${ca}`;
    buyLink.href = url;
  }, { once: true });

  const game = new Game({ flagImgEl, roundEl, scoreEl, freeEl, hintEl, leaderboardEl, chat, wallet, audio });

  $("btn-new").addEventListener("click", ()=> game.newRound());
  $("btn-skip").addEventListener("click", ()=> game.newRound());
  $("btn-hint").addEventListener("click", ()=> game.buyHint());
  $("btn-help").addEventListener("click", ()=> showHelp());

  async function showHelp(){
    const tokenPrice = await getTokenPrice();
    const paidPlayTokens = (COSTS.paidPlay / tokenPrice).toFixed(0);
    const hintTokens = (COSTS.hint / tokenPrice).toFixed(0);
    
    chat.system("How to play: Guess the country by its flag in chat.");
    chat.system(`You have ${COSTS.freePlays} free plays, then each round costs $${COSTS.paidPlay.toFixed(2)} (${paidPlayTokens} tokens). Hints cost $${COSTS.hint.toFixed(2)} (${hintTokens} tokens).`);
    chat.system("Commands: !help, !score");
  }

  renderLeaderboard(leaderboardEl);
  await updateWalletUI();
  await showHelp();
  game.newRound();

  // Register simple service worker for offline cache
  if('serviceWorker' in navigator){
    try{ await navigator.serviceWorker.register('/sw.js'); }catch{}
  }
});

