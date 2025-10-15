export class Chat{
  constructor({ messagesEl, formEl, inputEl, onSubmit, onHelp }){
    this.messagesEl = messagesEl;
    this.formEl = formEl;
    this.inputEl = inputEl;
    this.onSubmit = onSubmit;
    this.onHelp = onHelp;
    this.bind();
  }

  bind(){
    this.formEl.addEventListener("submit", (e)=>{
      e.preventDefault();
      const text = this.inputEl.value.trim();
      if(!text) return;
      this.push({ user: "You", text });
      this.inputEl.value = "";
      if(text.startsWith("!")){
        this.handleCommand(text);
      } else {
        this.onSubmit?.(text);
      }
    });
  }

  push({ user, text, type }){
    const div = document.createElement("div");
    div.className = `msg ${type||""}`;
    div.textContent = `${user}: ${text}`;
    this.messagesEl.appendChild(div);
    this.messagesEl.scrollTop = this.messagesEl.scrollHeight;
  }

  system(text){ this.push({ user: "System", text, type: "system" }); }
  info(text){ this.push({ user: "Info", text, type: "info" }); }
  error(text){ this.push({ user: "Error", text, type: "error" }); }

  handleCommand(text){
    const [cmd, ...rest] = text.slice(1).split(/\s+/);
    switch(cmd.toLowerCase()){
      case "help":
        this.onHelp?.();
        break;
      case "score":
        this.onSubmit?.("__SHOW_SCORE__");
        break;
      default:
        this.info("Unknown command. Try !help");
    }
  }
}

