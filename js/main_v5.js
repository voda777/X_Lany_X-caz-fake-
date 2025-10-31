
// main_v5.js - fixed for v6: reliable tabs and unified balance with default 1000
document.addEventListener('DOMContentLoaded',()=>{
  // Unified balance stored in localStorage; default to 1000 if not present or invalid
  let stored = localStorage.getItem('x_lany_balance');
  let balance = parseInt(stored, 10);
  if(isNaN(balance) || balance < 0){
    balance = 1000;
    localStorage.setItem('x_lany_balance', String(balance));
  }
  const balanceEl = document.getElementById('globalBalance');
  function saveAndUpdate(){ localStorage.setItem('x_lany_balance', String(balance)); if(balanceEl) balanceEl.textContent = 'Баланс: ' + balance + ' 💸'; }
  saveAndUpdate();

  // Recharge button opens supplied video
  const rechargeBtn = document.getElementById('recharge');
  if(rechargeBtn) rechargeBtn.addEventListener('click', ()=>{ window.open('https://www.youtube.com/watch?v=dQw4w9WgXcQ','_blank'); });

  // Tabs: ensure panels are hidden/shown correctly
  const tabButtons = Array.from(document.querySelectorAll('.tab'));
  const panels = Array.from(document.querySelectorAll('.panel'));
  function showTab(name){
    panels.forEach(p=>{ if(p.id===name) p.classList.add('active'); else p.classList.remove('active'); });
    tabButtons.forEach(b=>{ if(b.dataset.tab===name) b.classList.add('active'); else b.classList.remove('active'); });
  }
  // initialize: if there's an active tab button, show its panel, otherwise show first
  let initial = null;
  for(const b of tabButtons){ if(b.classList.contains('active')){ initial = b.dataset.tab; break; } }
  if(!initial && tabButtons.length) initial = tabButtons[0].dataset.tab;
  if(initial) showTab(initial);

  tabButtons.forEach(btn=>{
    btn.addEventListener('click', ()=>{ const name = btn.dataset.tab; showTab(name); });
  });

  /* ---- SLOTS: realistic (kept simple here) ---- */
  const symbols = ['🍒','🍋','⭐','🔔','🍊','7️⃣'];
  const reelEls = [document.getElementById('sr0'), document.getElementById('sr1'), document.getElementById('sr2')].filter(Boolean);
  const spinBtn = document.getElementById('spin');
  const betInput = document.getElementById('bet');
  const slotStatus = document.getElementById('slotStatus');
  let spinning = false;
  function randomSymbol(){ return symbols[Math.floor(Math.random()*symbols.length)]; }
  // fill initial reels if empty
  reelEls.forEach(reel=>{ if(reel && reel.children.length===0){ reel.innerHTML = '<div class="cell">'+randomSymbol()+'</div>'; } });

  async function spinReelSim(reel, duration){
    return new Promise(resolve=>{
      const start = performance.now();
      const tick = ()=>{
        const now = performance.now();
        if(now - start >= duration){ // finish
          const final = randomSymbol();
          reel.innerHTML = '<div class="cell">'+final+'</div>';
          resolve(final);
          return;
        }
        // intermediate random
        reel.innerHTML = '<div class="cell">'+randomSymbol()+'</div>';
        setTimeout(tick, 80);
      };
      tick();
    });
  }

  if(spinBtn){
    spinBtn.addEventListener('click', async ()=>{
      if(spinning) return;
      const bet = Math.max(1, parseInt(betInput.value)||10);
      if(bet > balance){ if(slotStatus) slotStatus.textContent = 'Недостаточно средств'; return; }
      spinning = true;
      slotStatus.textContent = 'Кручение...';
      balance -= bet; saveAndUpdate();
      const r0 = await spinReelSim(reelEls[0], 900 + Math.random()*400);
      const r1 = await spinReelSim(reelEls[1], 1300 + Math.random()*400);
      const r2 = await spinReelSim(reelEls[2], 1700 + Math.random()*400);
      const final = [r0,r1,r2];
      let win = 0;
      if(final[0]===final[1] && final[1]===final[2]) win = bet * 10;
      else if(final[0]===final[1] || final[1]===final[2] || final[0]===final[2]) win = bet * 2;
      balance += win; saveAndUpdate();
      slotStatus.textContent = win>0?('Вы выиграли ' + win + '!'):'Попробуйте ещё раз.';
      spinning = false;
    });
  }

  /* ---- ROULETTE ---- */
  const canvas = document.getElementById('wheelCanvas');
  const ctx = canvas ? canvas.getContext('2d') : null;
  const rbet = document.getElementById('rbet');
  const spinRouletteBtn = document.getElementById('spinRoulette');
  const clearChoiceBtn = document.getElementById('clearChoice');
  const rouletteResult = document.getElementById('rouletteResult');
  const colorButtons = Array.from(document.querySelectorAll('.color-choice button'));
  const sequence = [0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
  const reds = new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
  let selectedColor = null;
  let rSpinning = false;
  const sectors = sequence.length;
  const arc = (Math.PI*2)/sectors;
  let rotation = 0;

  function drawWheel(){ if(!ctx) return; const W=canvas.width,H=canvas.height,cx=W/2,cy=H/2,radius=Math.min(W,H)/2-20; ctx.clearRect(0,0,W,H);
    for(let i=0;i<sectors;i++){ const start = rotation + i*arc, end = start + arc, num = sequence[i]; let color = num===0?'#0b5f2b':(reds.has(num)?'#b71c1c':'#111');
      ctx.beginPath(); ctx.moveTo(cx,cy); ctx.arc(cx,cy,radius,start,end,false); ctx.closePath(); ctx.fillStyle=color; ctx.fill(); ctx.strokeStyle='rgba(255,255,255,0.03)'; ctx.stroke();
      const mid=(start+end)/2; const tx=cx+Math.cos(mid)*(radius*0.72); const ty=cy+Math.sin(mid)*(radius*0.72); ctx.save(); ctx.translate(tx,ty); ctx.rotate(mid+Math.PI/2); ctx.fillStyle=num===0?'#e6f5e9':'#fff'; ctx.font='16px system-ui'; ctx.textAlign='center'; ctx.fillText(String(num),0,0); ctx.restore();
    }
    ctx.beginPath(); ctx.arc(W/2,H/2, (Math.min(W,H)/2-20)*0.28,0,Math.PI*2); ctx.fillStyle='#071018'; ctx.fill();
  }
  drawWheel();

  function lockRouletteControls(lock){
    colorButtons.forEach(b=>{ if(lock) b.classList.add('disabled'); else b.classList.remove('disabled'); });
    if(spinRouletteBtn) spinRouletteBtn.disabled = lock;
    if(clearChoiceBtn) clearChoiceBtn.disabled = lock;
    if(rbet) rbet.disabled = lock;
  }

  colorButtons.forEach(b=>b.addEventListener('click', ()=>{
    if(rSpinning) return;
    colorButtons.forEach(x=>x.classList.remove('active'));
    b.classList.add('active'); selectedColor = b.dataset.color;
  }));
  if(clearChoiceBtn) clearChoiceBtn.addEventListener('click', ()=>{ if(rSpinning) return; colorButtons.forEach(x=>x.classList.remove('active')); selectedColor = null; });

  function spinRouletteAnimation(callback){
    if(rSpinning) return;
    rSpinning = true; lockRouletteControls(true);
    const targetIndex = Math.floor(Math.random()*sectors);
    const targetAngle = ((Math.PI*3/2) - (targetIndex*arc + arc/2));
    const rotations = 4 + Math.floor(Math.random()*3);
    const finalRotation = targetAngle + rotations*Math.PI*2;
    const duration = 3800 + Math.floor(Math.random()*1200);
    const startRotation = rotation; const distance = finalRotation - startRotation; const startTime = performance.now();
    function animate(now){ const elapsed = now - startTime; const progress = Math.min(elapsed/duration,1); const ease = 1 - Math.pow(1-progress,3); rotation = startRotation + distance*ease; drawWheel();
      if(progress < 1) requestAnimationFrame(animate); else { rSpinning = false; lockRouletteControls(false); const normalized = (Math.PI*3/2 - rotation) % (Math.PI*2); let ang = normalized; if(ang<0) ang += Math.PI*2; let idx = Math.floor(ang/arc); idx = ((idx%sectors)+sectors)%sectors; const num = sequence[idx]; callback(num); } }
    requestAnimationFrame(animate);
  }

  if(spinRouletteBtn){
    spinRouletteBtn.addEventListener('click', ()=>{
      if(rSpinning) return;
      if(!selectedColor){ if(rouletteResult) rouletteResult.textContent = 'Выберите цвет прежде чем крутить.'; return; }
      const bet = Math.max(1, parseInt(rbet.value) || 1);
      if(bet > balance){ if(rouletteResult) rouletteResult.textContent = 'Недостаточно средств.'; return; }
      balance -= bet; saveAndUpdate();
      if(rouletteResult) rouletteResult.textContent = 'Кручение...';
      spinRouletteAnimation((num)=>{
        const color = num===0?'green':(reds.has(num)?'red':'black');
        if(rouletteResult) rouletteResult.textContent = 'Выпало: ' + num + ' (' + color + ')';
        let payout = 0;
        if(selectedColor === 'green' && num === 0) payout = bet * 35;
        if(selectedColor === 'red' && num !== 0 && reds.has(num)) payout = bet * 2;
        if(selectedColor === 'black' && num !== 0 && !reds.has(num)) payout = bet * 2;
        if(payout>0){ balance += payout; saveAndUpdate(); if(rouletteResult) rouletteResult.textContent += ' — Выигрыш: ' + payout; } else { if(rouletteResult) rouletteResult.textContent += ' — Проигрыш'; }
      });
    });
  }

}); // end DOMContentLoaded
