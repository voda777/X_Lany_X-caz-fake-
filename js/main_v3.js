// main_v3.js - full implementation for slots, roulette (2D canvas) with color buttons, and cards
document.addEventListener('DOMContentLoaded', ()=>{

  // Tabs
  document.querySelectorAll('.tab').forEach(btn=>{
    btn.addEventListener('click', ()=> {
      document.querySelectorAll('.tab').forEach(t=>t.classList.remove('active'));
      btn.classList.add('active');
      const tab = btn.dataset.tab;
      document.querySelectorAll('.panel').forEach(p=>p.classList.remove('active'));
      document.getElementById(tab).classList.add('active');
    });
  });

  /* ---------------- SLOTS ---------------- */
  (function(){
    const symbols = ["🍒","🍋","⭐","🔔","🍊","7️⃣"];
    let balance = 1000;
    let bet = 10;
    const balanceEl = document.getElementById('balance');
    const betEl = document.getElementById('bet');
    const slog = document.getElementById('slog');

    function writeSlog(text){
      const d = document.createElement('div'); d.textContent = (new Date()).toLocaleTimeString() + ' — ' + text; slog.prepend(d);
    }
    function updateUI(){ balanceEl.textContent = balance; betEl.textContent = bet; }
    function randSym(){ return symbols[Math.floor(Math.random()*symbols.length)]; }
    function evaluate(reels){
      const [a,b,c] = reels;
      if(a===b && b===c){
        const mult = (a==="
