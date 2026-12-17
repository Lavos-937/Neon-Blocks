(() => {
  const COLS=10, ROWS=20, COLORS={I:'#42e8f5',J:'#5278ff',L:'#ffad52',O:'#ffe36e',S:'#65ed9b',T:'#c17aff',Z:'#ff6688'};
  const SHAPES={
    I:[[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]],
    J:[[1,0,0],[1,1,1],[0,0,0]], L:[[0,0,1],[1,1,1],[0,0,0]],
    O:[[1,1],[1,1]], S:[[0,1,1],[1,1,0],[0,0,0]],
    T:[[0,1,0],[1,1,1],[0,0,0]], Z:[[1,1,0],[0,1,1],[0,0,0]]
  };
  const $=id=>document.getElementById(id), canvas=$('board'), ctx=canvas.getContext('2d'), nextCtx=$('next').getContext('2d');
  let grid, piece, nextType, score=0, lines=0, level=1, best=Number(localStorage.getItem('neonBlocksBest')||0);
  let running=false, paused=false, over=false, last=0, dropCounter=0, raf=0, repeatTimer=null, repeatInterval=null;
  const clone=m=>m.map(r=>r.slice()), randomType=()=>Object.keys(SHAPES)[Math.floor(Math.random()*7)];
  function newPiece(type){return {type,matrix:clone(SHAPES[type]),x:Math.floor((COLS-SHAPES[type][0].length)/2),y:-1};}
  function reset(){grid=Array.from({length:ROWS},()=>Array(COLS).fill(null));score=0;lines=0;level=1;piece=newPiece(randomType());nextType=randomType();updateStats();drawNext();}
  function collide(p,dx=0,dy=0,m=p.matrix){for(let y=0;y<m.length;y++)for(let x=0;x<m[y].length;x++)if(m[y][x]){const nx=p.x+x+dx,ny=p.y+y+dy;if(nx<0||nx>=COLS||ny>=ROWS)return true;if(ny>=0&&grid[ny][nx])return true;}return false;}
  function merge(){piece.matrix.forEach((row,y)=>row.forEach((v,x)=>{if(v&&piece.y+y>=0)grid[piece.y+y][piece.x+x]=piece.type;}));}
  function clearLines(){let cleared=0;for(let y=ROWS-1;y>=0;y--){if(grid[y].every(Boolean)){grid.splice(y,1);grid.unshift(Array(COLS).fill(null));cleared++;y++;}}if(cleared){lines+=cleared;score += ([0,100,300,500,800][cleared]||800)*level;level=1+Math.floor(lines/10);updateStats();}}
  function spawn(){piece=newPiece(nextType);nextType=randomType();drawNext();if(collide(piece)){endGame();}}
  function lock(){merge();clearLines();spawn();}
  function move(dx){if(!running||paused||over)return;if(!collide(piece,dx,0)){piece.x+=dx;draw();}}
  function softDrop(){if(!running||paused||over)return;if(!collide(piece,0,1)){piece.y++;score++;updateStats();}else lock();draw();}
  function hardDrop(){if(!running||paused||over)return;let n=0;while(!collide(piece,0,1)){piece.y++;n++;}score+=n*2;lock();draw();}
  function rotate(){if(!running||paused||over)return;const m=piece.matrix,rot=m[0].map((_,i)=>m.map(row=>row[i]).reverse());for(const kick of [0,-1,1,-2,2])if(!collide(piece,kick,0,rot)){piece.matrix=rot;piece.x+=kick;break;}draw();}
  function updateStats(){$('score').textContent=score.toLocaleString('it-IT');$('best').textContent=Math.max(best,score).toLocaleString('it-IT');$('level').textContent=level;}
  function cell(c,x,y,size,alpha=1){c.globalAlpha=alpha;c.fillStyle=COLORS[x]||x;c.fillRect(y*size+1,c._dummy||0,1,1);c.globalAlpha=1;}
  function drawCell(c,x,y,size,color){c.fillStyle=color;c.fillRect(x*size+1,y*size+1,size-2,size-2);c.fillStyle='#ffffff25';c.fillRect(x*size+2,y*size+2,size-4,Math.max(2,size*.12));c.strokeStyle='#07111c88';c.lineWidth=1;c.strokeRect(x*size+1.5,y*size+1.5,size-3,size-3);}
  function draw(){const w=canvas.width/COLS,h=canvas.height/ROWS;ctx.clearRect(0,0,canvas.width,canvas.height);ctx.strokeStyle='#17263a';ctx.lineWidth=1;for(let x=1;x<COLS;x++){ctx.beginPath();ctx.moveTo(x*w,0);ctx.lineTo(x*w,canvas.height);ctx.stroke();}for(let y=1;y<ROWS;y++){ctx.beginPath();ctx.moveTo(0,y*h);ctx.lineTo(canvas.width,y*h);ctx.stroke();}
    grid.forEach((row,y)=>row.forEach((t,x)=>{if(t)drawCell(ctx,x,y,w,COLORS[t]);}));
    if(piece){let ghost={...piece};while(!collide(ghost,0,1))ghost.y++;piece.matrix.forEach((row,y)=>row.forEach((v,x)=>{if(v&&ghost.y+y>=0)drawCell(ctx,piece.x+x,ghost.y+y,w,COLORS[piece.type]+'55');}));piece.matrix.forEach((row,y)=>row.forEach((v,x)=>{if(v&&piece.y+y>=0)drawCell(ctx,piece.x+x,piece.y+y,w,COLORS[piece.type]);}));}
  }
  function drawNext(){nextCtx.clearRect(0,0,120,100);const m=SHAPES[nextType],s=20,ox=(120-m[0].length*s)/2,oy=(100-m.length*s)/2;m.forEach((r,y)=>r.forEach((v,x)=>{if(v){nextCtx.fillStyle=COLORS[nextType];nextCtx.fillRect(ox+x*s+1,oy+y*s+1,s-2,s-2);nextCtx.fillStyle='#ffffff35';nextCtx.fillRect(ox+x*s+2,oy+y*s+2,s-4,3);}}));}
  function showOverlay(title,desc,button){$('overlayTitle').textContent=title;$('overlayText').textContent=desc;$('startBtn').textContent=button;$('overlay').classList.remove('hidden');}
  function hideOverlay(){$('overlay').classList.add('hidden');}
  function start(){if(over||!grid)reset();running=true;paused=false;over=false;last=0;dropCounter=0;$('status').textContent='IN GIOCO';$('pauseBtn').textContent='Ⅱ PAUSA';hideOverlay();cancelAnimationFrame(raf);raf=requestAnimationFrame(loop);draw();}
  function endGame(){running=false;over=true;cancelAnimationFrame(raf);best=Math.max(best,score);localStorage.setItem('neonBlocksBest',best);updateStats();$('status').textContent='GAME OVER';showOverlay('Game over',`Punteggio: ${score.toLocaleString('it-IT')} • Righe: ${lines}`,'RIPROVA');}
  function togglePause(){if(over)return;if(!running){start();return;}paused=!paused;$('pauseBtn').textContent=paused?'▶ RIPRENDI':'Ⅱ PAUSA';$('status').textContent=paused?'IN PAUSA':'IN GIOCO';if(paused){cancelAnimationFrame(raf);showOverlay('In pausa','Respira. I blocchi possono aspettare.','RIPRENDI');}else{hideOverlay();last=0;raf=requestAnimationFrame(loop);}}
  function loop(t=0){if(!running||paused)return;const dt=t-last;last=t;dropCounter+=dt;if(dropCounter>Math.max(90,850-(level-1)*65)){if(!collide(piece,0,1))piece.y++;else lock();dropCounter=0;}draw();raf=requestAnimationFrame(loop);}
  $('startBtn').addEventListener('click',()=>{if(paused){paused=false;$('pauseBtn').textContent='Ⅱ PAUSA';hideOverlay();last=0;raf=requestAnimationFrame(loop);}else start();});
  $('pauseBtn').addEventListener('click',togglePause);$('restartBtn').addEventListener('click',()=>{cancelAnimationFrame(raf);reset();start();});
  document.querySelectorAll('[data-action]').forEach(btn=>{const action=btn.dataset.action;const run=()=>({left:()=>move(-1),right:()=>move(1),down:softDrop,rotate,drop:hardDrop}[action]());btn.addEventListener('pointerdown',e=>{e.preventDefault();btn.setPointerCapture?.(e.pointerId);run();if(action==='left'||action==='right'||action==='down'){repeatTimer=setTimeout(()=>{repeatInterval=setInterval(run,action==='down'?65:105);},180);}});['pointerup','pointercancel','lostpointercapture'].forEach(ev=>btn.addEventListener(ev,()=>{clearTimeout(repeatTimer);clearInterval(repeatInterval);}));});
  let touchStart=null;canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'){touchStart={x:e.clientX,y:e.clientY};}});canvas.addEventListener('pointerup',e=>{if(!touchStart)return;const dx=e.clientX-touchStart.x,dy=e.clientY-touchStart.y;touchStart=null;if(Math.abs(dx)>24&&Math.abs(dx)>Math.abs(dy))move(dx>0?1:-1);else if(dy>30)softDrop();else if(Math.abs(dy)<20&&Math.abs(dx)<20)rotate();});
  document.addEventListener('keydown',e=>{const map={ArrowLeft:()=>move(-1),ArrowRight:()=>move(1),ArrowDown:softDrop,ArrowUp:rotate,' ':hardDrop, z:rotate, Z:rotate};if(map[e.key]){e.preventDefault();map[e.key]();}if(e.key==='Escape'||e.key==='p'||e.key==='P')togglePause();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&running&&!paused)togglePause();});
  reset();draw();$('status').textContent='PRONTO';
  let deferredPrompt=null;const install=$('installBtn');window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;install.hidden=false;});install.addEventListener('click',async()=>{if(!deferredPrompt)return;deferredPrompt.prompt();await deferredPrompt.userChoice;deferredPrompt=null;install.hidden=true;});window.addEventListener('appinstalled',()=>{install.hidden=true;});
  if('serviceWorker' in navigator && (location.protocol==='https:'||location.hostname==='localhost'))navigator.serviceWorker.register('./sw.js').catch(()=>{});
})();