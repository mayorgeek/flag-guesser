import { getRandomFlag, isCorrectAnswer, getHint } from "./flags.js";
import { submitScore, renderLeaderboard } from "./leaderboard.js";
import { COSTS } from "./wallet.js";

const STORAGE_STATE = "flagguesser.state.v1";

function loadState(){
  try{ return JSON.parse(localStorage.getItem(STORAGE_STATE) || "null") || {}; }catch{ return {}; }
}
function saveState(state){
  try{ localStorage.setItem(STORAGE_STATE, JSON.stringify(state)); }catch{}
}

export class Game{
  constructor({ flagImgEl, roundEl, scoreEl, freeEl, hintEl, leaderboardEl, chat, wallet, audio }){
    this.flagImgEl = flagImgEl;
    this.roundEl = roundEl;
    this.scoreEl = scoreEl;
    this.freeEl = freeEl;
    this.hintEl = hintEl;
    this.leaderboardEl = leaderboardEl;
    this.chat = chat;
    this.wallet = wallet;
    this.audio = audio;

    const persisted = loadState();
    this.round = persisted.round || 1;
    this.score = persisted.score || 0;
    this.freePlaysLeft = persisted.freePlaysLeft ?? COSTS.freePlays;
    this.current = null;
    this.hintLevel = 0;
  }

  persist(){ saveState({ round:this.round, score:this.score, freePlaysLeft:this.freePlaysLeft }); }

  updateHUD(){
    this.roundEl.textContent = String(this.round);
    this.scoreEl.textContent = String(this.score);
    this.freeEl.textContent = String(this.freePlaysLeft);
  }

  async newRound(){
    this.current = getRandomFlag(this.current?.code);
    this.hintLevel = 0;
    this.flagImgEl.src = this.current.asset;
    this.flagImgEl.alt = `${this.current.name} flag`;
    this.hintEl.classList.add("hidden");
    this.updateHUD();
    this.chat.info("New round started! Guess the country.");
  }

  async ensureCanPlay(){
    if(this.freePlaysLeft > 0) return true;
    const ok = await this.wallet.pay(COSTS.paidPlay);
    if(!ok){
      this.chat.error("Insufficient balance. Acquire tokens to continue playing.");
      return false;
    }
    return true;
  }

  async submitAnswer(text){
    if(!this.current){ this.chat.info("Start a new round first."); return; }
    const can = await this.ensureCanPlay();
    if(!can) return;

    // Spend a free play if available
    if(this.freePlaysLeft > 0) this.freePlaysLeft -= 1;

    if(isCorrectAnswer(text, this.current.name)){
      this.score += 10;
      this.chat.system(`Correct! It was ${this.current.name}. +10 points`);
      this.audio.playCorrect();
      this.round += 1;
      this.persist();
      this.updateHUD();
      this.submitToBoard();
      await this.newRound();
    } else {
      this.chat.system("Wrong answer. Try again!");
      this.audio.playWrong();
      this.persist();
      this.updateHUD();
    }
  }

  async buyHint(){
    if(!this.current){ this.chat.info("Start a new round first."); return; }
    const ok = await this.wallet.pay(COSTS.hint);
    if(!ok){ this.chat.error("Not enough tokens for a hint."); return; }
    const hint = getHint(this.current, this.hintLevel++);
    this.hintEl.textContent = `Hint: ${hint}`;
    this.hintEl.classList.remove("hidden");
  }

  submitToBoard(){
    const username = this.wallet.username || "Player";
    submitScore({ walletAddress: this.wallet.address || "sim", username, score: this.score });
    renderLeaderboard(this.leaderboardEl);
  }
}

