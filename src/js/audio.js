export class AudioManager{
  constructor(){
    this.bg = document.getElementById("bg-music");
    this.sfxCorrect = document.getElementById("sfx-correct");
    this.sfxWrong = document.getElementById("sfx-wrong");
    this.isMuted = false;
    this.userInteracted = false;
  }

  attachInteraction(){
    if(this.userInteracted) return;
    const resume = ()=>{
      this.userInteracted = true;
      this.playBg().catch(()=>{});
      window.removeEventListener("pointerdown", resume);
      window.removeEventListener("keydown", resume);
    };
    window.addEventListener("pointerdown", resume);
    window.addEventListener("keydown", resume);
  }

  toggleMute(){
    this.isMuted = !this.isMuted;
    const vol = this.isMuted ? 0 : 1;
    [this.bg, this.sfxCorrect, this.sfxWrong].forEach(a=>{ if(a) a.volume = vol; });
    if(!this.isMuted){ this.playBg().catch(()=>{}); }
    return this.isMuted;
  }

  async playBg(){
    if(!this.bg) return;
    try{ await this.bg.play(); }catch{}
  }

  async playCorrect(){ if(!this.isMuted) try{ await this.sfxCorrect?.play(); }catch{} }
  async playWrong(){ if(!this.isMuted) try{ await this.sfxWrong?.play(); }catch{} }
}

