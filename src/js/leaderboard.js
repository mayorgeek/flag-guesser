const STORAGE_KEY = "flagguesser.leaderboard.v1";

function loadBoard(){
  try{
    const raw = localStorage.getItem(STORAGE_KEY);
    if(!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  }catch{
    return [];
  }
}

function saveBoard(entries){
  try{
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  }catch{}
}

export function submitScore({ walletAddress, username, score }){
  const list = loadBoard();
  const existingIndex = list.findIndex(e => e.walletAddress === walletAddress);
  if(existingIndex >= 0){
    list[existingIndex].score = Math.max(list[existingIndex].score, score);
    list[existingIndex].username = username || list[existingIndex].username;
  } else {
    list.push({ walletAddress, username, score });
  }
  list.sort((a,b)=> b.score - a.score);
  saveBoard(list.slice(0, 10));
}

export function getTop10(){
  return loadBoard().slice(0, 10);
}

export function renderLeaderboard(container){
  const top = getTop10();
  container.innerHTML = "";
  top.forEach((e, i)=>{
    const li = document.createElement("li");
    const user = e.username || (e.walletAddress?.slice(0,4)+"…"+e.walletAddress?.slice(-4));
    li.textContent = `${i+1}. ${user} — ${e.score}`;
    container.appendChild(li);
  });
}

