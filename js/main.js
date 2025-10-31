// main.js v4 - Slots (realistic animation) + Roulette (color lock) - No cards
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

  /* ---------------- SLOTS (realistic) ---------------- */
  (function(){
    const symbols = ["🍒","🍋","⭐","🔔","🍊","7️⃣"];
    let balance = 1000;
    let bet = 10;
    const balanceEl = document.getElementById('balance');
    const betEl = document.getElementById('bet');
    const slog = document.getElementById('slog');

    function writeSlog(text){ const d=document.createElement('div'); d.textContent = (new Date()).toLocaleTimeString() + ' — ' + text; slog.prepend(d); }
    function updateUI(){ balanceEl.textContent = balance; betEl.textContent = bet; }

    // create strips inside reels for smooth animation
    const reelIds = ['sr0','sr1','sr2'];
    const strips = {};
    reelIds.forEach(id=>{
      const reel = document.getElementById(id);
      const strip = document.createElement('div');
      strip.className = 'strip';
      // fill strip with several symbol cells (looped)
      for(let i=0;i<20;i++){
        const cell = document.createElement('div');
        cell.className = 'cell';
        cell.textContent = symbols[Math.floor(Math.random()*symbols.length)];
        strip.appendChild(cell);
      }
      reel.innerHTML = '';
      reel.appendChild(strip);
      strips[id] = {el:strip, position:0, velocity:0, spinning:false};
    });

    // helpers
    function randSym(){ return symbols[Math.floor(Math.random()*symbols.length)]; }
    function evaluate(final){ const [a,b,c]=final; if(a===b&&b===c){ const mult=(a==="7️⃣")?50:(a==="⭐")?20:10; return bet*mult;} if(a===b||b===c||a===c) return bet*2; return 0; }

    // bet controls
    document.getElementById('incBet').onclick = ()=>{ if(bet+10 <= balance) bet+=10; updateUI(); }
    document.getElementById('decBet').onclick = ()=>{ if(bet-10 >= 1) bet-=10; updateUI(); }
    document.getElementById('max').onclick = ()=>{ bet = Math.min(Math.floor(balance/10)*10 || 10, 500); updateUI(); }

    // spin logic with sequential stop and easing
    let spinningAll = false;
    document.getElementById('spin').addEventListener('click', ()=>{
      if(spinningAll){ return; }
      if(bet > balance){ writeSlog('Недостаточно средств для ставки.'); return; }
      balance -= bet; updateUI();
      writeSlog('Ставка ' + bet + ' — запуск барабанов...');
      spinningAll = true;
      // initialize velocities
      const baseSpeed = 30 + Math.random()*20; // px per frame
      const stopDelays = [1600, 2400, 3200]; // ms when each reel will stop
      const startTime = performance.now();
      // set spinning flags and randomize strip contents a bit
      reelIds.forEach((id,i)=>{
        const s = strips[id];
        s.spinning = true;
        s.velocity = baseSpeed + i*6;
        // ensure strip has random symbols (refresh some cells)
        Array.from(s.el.children).forEach(cell=>{
          if(Math.random()<0.4) cell.textContent = randSym();
        });
      });

      function animate(){
        const now = performance.now();
        let active = false;
        reelIds.forEach((id,i)=>{
          const s = strips[id];
          if(!s.spinning) return;
          active = true;
          // update position
          s.position += s.velocity;
          // slow down if past stop time
          const elapsed = now - startTime;
          if(elapsed > stopDelays[i]){
            // begin deceleration
            s.velocity *= 0.96; // decel factor
            if(s.velocity < 0.8){
              // snap to nearest cell
              const cellHeight = s.el.children[0].offsetHeight || 110;
              const mod = s.position % cellHeight;
              s.position = s.position - mod; // align top
              s.spinning = false;
              s.velocity = 0;
              // ensure final visible symbol is centered - rotate strip so that the middle cell corresponds
            }
          } else {
            // while spinning, occasionally change upcoming cells for realism
            if(Math.random()<0.03){
              const idx = Math.floor(Math.random()*s.el.children.length);
              s.el.children[idx].textContent = randSym();
            }
          }
          // apply transform
          s.el.style.transform = 'translateY(' + (- (s.position % (s.el.children[0].offsetHeight * s.el.children.length)) ) + 'px)';
        });
        if(active) requestAnimationFrame(animate);
        else {
          // all stopped - determine final symbols (center cell of each reel)
          const final = reelIds.map(id=>{
            const s = strips[id];
            const children = Array.from(s.el.children);
            const cellHeight = children[0].offsetHeight || 110;
            // compute which cell is vertically centered
            const offset = Math.round((s.position / cellHeight)) % children.length;
            const idx = ((offset % children.length) + children.length) % children.length;
            return children[idx].textContent;
          });
          const win = evaluate(final);
          if(win>0){
            balance += win;
            writeSlog('Вы выиграли ' + win + ' 🎉');
          } else {
            writeSlog('Проигрыш. Символы: ' + final.join(' '));
          }
          updateUI();
          spinningAll = false;
        }
      }
      requestAnimationFrame(animate);
    });

    updateUI();
    // layout adjustment: set each cell height based on reel size
    window.addEventListener('load', ()=>{
      reelIds.forEach(id=>{
        const strip = strips[id].el;
        Array.from(strip.children).forEach(cell=>{
          cell.style.height = '110px';
        });
      });
    });
  })();

  /* ---------------- ROULETTE (with locks) ---------------- */
  (function(){
    const canvas = document.getElementById('wheelCanvas');
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    const cx = W/2, cy = H/2;
    const radius = Math.min(W,H)/2 - 20;

    const sequence = [0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
    const reds = new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
    const sectors = sequence.length;
    const arc = (Math.PI*2) / sectors;

    let rotation = 0;
    let spinning = false;

    function drawWheel(){
      ctx.clearRect(0,0,W,H);
      for(let i=0;i<sectors;i++){
        const start = rotation + i*arc;
        const end = start + arc;
        const num = sequence[i];
        let color = '#0b5f2b';
        if(num===0) color = '#0b5f2b';
        else color = reds.has(num) ? '#b71c1c' : '#111111';
        ctx.beginPath();
        ctx.moveTo(cx,cy);
        ctx.arc(cx,cy,radius,start,end,false);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.03)';
        ctx.lineWidth = 1;
        ctx.stroke();
        const mid = (start+end)/2;
        const tx = cx + Math.cos(mid) * (radius * 0.72);
        const ty = cy + Math.sin(mid) * (radius * 0.72);
        ctx.save();
        ctx.translate(tx,ty);
        ctx.rotate(mid + Math.PI/2);
        ctx.fillStyle = (num===0)?'#e6f5e9':'#fff';
        ctx.font = '18px system-ui, Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(num), 0, 0);
        ctx.restore();
      }
      // center and dot
      ctx.beginPath();
      ctx.arc(cx,cy, radius*0.28, 0, Math.PI*2);
      ctx.fillStyle = '#071018';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(214,183,91,0.06)';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx,cy, radius*0.08, 0, Math.PI*2);
      ctx.fillStyle = '#d6b75b';
      ctx.fill();
    }
    drawWheel();

    function spinToRandom(callback){
      if(spinning) return;
      spinning = true;
      lockColorButtons(true);
      const targetIndex = Math.floor(Math.random() * sectors);
      const targetAngle = ( (Math.PI*3/2) - (targetIndex*arc + arc/2) );
      const rotations = 4 + Math.floor(Math.random()*3);
      const finalRotation = targetAngle + rotations * Math.PI * 2;
      const duration = 3800 + Math.floor(Math.random()*1200);
      const startRotation = rotation;
      const distance = finalRotation - startRotation;
      const startTime = performance.now();

      function animate(t){
        const elapsed = t - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const ease = 1 - Math.pow(1 - progress, 3);
        rotation = startRotation + distance * ease;
        drawWheel();
        if(progress < 1){
          requestAnimationFrame(animate);
        } else {
          spinning = false;
          lockColorButtons(false);
          const normalized = (Math.PI*3/2 - rotation) % (Math.PI*2);
          let ang = normalized;
          if(ang < 0) ang += Math.PI*2;
          let idx = Math.floor(ang / arc);
          idx = ((idx % sectors) + sectors) % sectors;
          const num = sequence[idx];
          if(callback) callback(num);
        }
      }
      requestAnimationFrame(animate);
    }

    // UI & logic
    const rbalanceEl = document.getElementById('rbalance');
    const rlog = document.getElementById('rlog');
    const resEl = document.getElementById('rouletteResult');
    const colorButtons = document.querySelectorAll('.color-choice button');
    let selectedColor = null;

    function lockColorButtons(lock){
      colorButtons.forEach(b=>{
        if(lock) b.classList.add('disabled');
        else b.classList.remove('disabled');
      });
      // disable spin button during spin
      document.getElementById('spinRoulette').disabled = lock;
      document.getElementById('clearChoice').disabled = lock;
      document.getElementById('rbet').disabled = lock;
      document.getElementById('rouletteChoice').disabled = lock;
    }

    colorButtons.forEach(b=>{
      b.addEventListener('click', ()=>{
        if(spinning) return;
        colorButtons.forEach(x=>x.classList.remove('active'));
        b.classList.add('active');
        selectedColor = b.dataset.color;
        document.getElementById('rouletteChoice').value = '';
      });
    });

    document.getElementById('clearChoice').addEventListener('click', ()=>{
      if(spinning) return;
      colorButtons.forEach(x=>x.classList.remove('active'));
      document.getElementById('rouletteChoice').value = '';
      selectedColor = null;
    });

    function writeRlog(text){ const d = document.createElement('div'); d.textContent = (new Date()).toLocaleTimeString() + ' — ' + text; rlog.prepend(d); }

    document.getElementById('spinRoulette').addEventListener('click', ()=>{
      if(spinning) return;
      // require a choice: either color selected or number filled
      const numberChoice = (document.getElementById('rouletteChoice').value || '').trim();
      if(!selectedColor && numberChoice === ''){
        writeRlog('Выберите цвет или введите число прежде чем крутить.');
        return;
      }
      const bet = Math.max(1, parseInt(document.getElementById('rbet').value) || 1);
      let rbalance = parseInt(rbalanceEl.textContent) || 0;
      if(bet > rbalance){ writeRlog('Недостаточно средств для ставки.'); return; }
      rbalance -= bet;
      rbalanceEl.textContent = rbalance;
      writeRlog('Ставка ' + bet + ' — вращаем...');
      spinToRandom((num)=>{
        let color = 'green';
        if(num !== 0) color = reds.has(num) ? 'red' : 'black';
        resEl.textContent = `Выпало: ${num} (${color})`;
        writeRlog('Выпало: ' + num + ' (' + color + ')');
        let payout = 0;
        if(numberChoice !== ''){
          if(String(num) === numberChoice) payout = bet * 35;
        } else if(selectedColor){
          if(selectedColor === 'green' && num === 0) payout = bet * 35;
          if(selectedColor === 'red' && num !== 0 && reds.has(num)) payout = bet * 2;
          if(selectedColor === 'black' && num !== 0 && !reds.has(num)) payout = bet * 2;
        }
        if(payout > 0){
          rbalance += payout;
          rbalanceEl.textContent = rbalance;
          writeRlog('Выплата: +' + payout);
        } else {
          writeRlog('Проигрыш. Выплата: 0');
        }
      });
    });

    rbalanceEl.textContent = 1000;
  })();

}); // end DOMContentLoaded
