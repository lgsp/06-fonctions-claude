// ─── TABS ───────────────────────────────────
// ─── NAVIGATION ROBUSTE ───────────────────────────────────
// ─── NAVIGATION ───────────────────────────────────
function go(sectionId) {
    // Désactiver toutes les sections
    document.querySelectorAll('.sec').forEach(sec => sec.classList.remove('on'));
    
    // Désactiver tous les boutons
    document.querySelectorAll('nav button').forEach(btn => btn.classList.remove('on'));
    
    // Activer la section
    const section = document.getElementById(sectionId);
    if (section) {
        section.classList.add('on');
    } else {
        console.error("Section non trouvée :", sectionId);
        return;
    }
    
    // Activer le bouton
    const activeButton = document.querySelector(`nav button[data-section="${sectionId}"]`);
    if (activeButton) {
        activeButton.classList.add('on');
    }

    // Rafraîchir les graphiques interactifs (important !)
    if (sectionId === 'derivabilite') {
        setTimeout(() => { if(typeof updDL1 === 'function') updDL1(); if(typeof drawTAF === 'function') drawTAF(); }, 50);
    }
    if (sectionId === 'convexite') {
        setTimeout(() => { if(typeof updCvx === 'function') updCvx(); if(typeof drawD2 === 'function') drawD2(); }, 50);
    }
}

// Initialisation de la navigation (à mettre dans le window.addEventListener('load', ...))
document.querySelectorAll('nav button').forEach(btn => {
    btn.addEventListener('click', () => {
        const sectionId = btn.getAttribute('data-section');
        if (sectionId) go(sectionId);
    });
});

// ─── HELPERS ────────────────────────────────
const PI=Math.PI;
function fmt(v,d=3){if(v===null||!isFinite(v)||isNaN(v))return'—';return(Math.round(v*1e4)/1e4).toFixed(d);}
function clr(ctx,W,H,c){ctx.fillStyle=c||'#252018';ctx.fillRect(0,0,W,H);}
function dot(ctx,x,y,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,2*PI);ctx.fill();}
function gridDark(ctx,W,H,cx,cy,sx,sy){
  ctx.strokeStyle='rgba(212,98,58,0.06)';ctx.lineWidth=1;
  for(let g=-10;g<=10;g++){
    ctx.beginPath();ctx.moveTo(cx+g*sx,0);ctx.lineTo(cx+g*sx,H);ctx.stroke();
    ctx.beginPath();ctx.moveTo(0,cy+g*sy);ctx.lineTo(W,cy+g*sy);ctx.stroke();
  }
  ctx.strokeStyle='rgba(212,98,58,0.2)';ctx.lineWidth=1.5;
  ctx.beginPath();ctx.moveTo(0,cy);ctx.lineTo(W,cy);ctx.stroke();
  ctx.beginPath();ctx.moveTo(cx,0);ctx.lineTo(cx,H);ctx.stroke();
}
function plotFn(ctx,f,cx,cy,sx,sy,W,H,col,lw=2){
  ctx.strokeStyle=col;ctx.lineWidth=lw;ctx.beginPath();let go=false;
  for(let px=0;px<W;px++){
    const x=(px-cx)/sx,y=f(x);
    if(!isFinite(y)||isNaN(y)||Math.abs(y*sy)>H*3){go=false;continue;}
    const py=cy-y*sy;
    go?ctx.lineTo(px,py):ctx.moveTo(px,py);go=true;
  }
  ctx.stroke();
}

// ─── FUNCTION REGISTRY ──────────────────────
const FNS={
  sin:{f:x=>Math.sin(x),df:x=>Math.cos(x),d2:x=>-Math.sin(x),name:'sin x'},
  exp:{f:x=>Math.exp(x),df:x=>Math.exp(x),d2:x=>Math.exp(x),name:'eˣ'},
  ln:{f:x=>x>0?Math.log(x):NaN,df:x=>x>0?1/x:NaN,d2:x=>x>0?-1/x/x:NaN,name:'ln x'},
  x2:{f:x=>x*x,df:x=>2*x,d2:x=>2,name:'x²'},
  sqrt:{f:x=>x>=0?Math.sqrt(x):NaN,df:x=>x>0?.5/Math.sqrt(x):NaN,d2:x=>x>0?-.25/Math.pow(x,1.5):NaN,name:'√x'},
  x3:{f:x=>x*x*x,df:x=>3*x*x,d2:x=>6*x,name:'x³'},
  x3m:{f:x=>x*x*x-3*x,df:x=>3*x*x-3,d2:x=>6*x,name:'x³−3x'},
  x4:{f:x=>x*x*x*x-2*x*x,df:x=>4*x*x*x-4*x,d2:x=>12*x*x-4,name:'x⁴−2x²'},
  gauss:{f:x=>Math.exp(-x*x),df:x=>-2*x*Math.exp(-x*x),d2:x=>(4*x*x-2)*Math.exp(-x*x),name:'e^(−x²)'},
  xabs:{f:x=>Math.abs(x),df:x=>x>0?1:x<0?-1:NaN,d2:x=>x!==0?0:NaN,name:'|x|'},
};

// ─── 01 EPS-DELTA ────────────────────────────
const edFns=[
  {name:'x² → 1 en a=1',f:x=>x*x,a:1,lim:1,dlt:e=>Math.sqrt(1+e)-1,note:'f(x)−1 = x²−1 = (x−1)(x+1). Pour |x−1|≤δ avec δ≤1, |x+1|≤3, donc δ = min(1, ε/3).'},
  {name:'sin x/x → 1 en 0',f:x=>Math.abs(x)<1e-9?1:Math.sin(x)/x,a:0,lim:1,dlt:e=>Math.sqrt(6*e),note:'|sin x/x − 1| ≤ x²/6. Donc δ = √(6ε) convient.'},
  {name:'eˣ → 1 en 0',f:x=>Math.exp(x),a:0,lim:1,dlt:e=>Math.log(1+e),note:'eˣ−1 ≤ ε ⟺ x ≤ ln(1+ε). Pour δ = ln(1+ε), ε-δ fonctionne.'},
  {name:'√x → 1 en 1',f:x=>x>=0?Math.sqrt(x):NaN,a:1,lim:1,dlt:e=>(1+e)*(1+e)-1,note:'|√x−1| = |x−1|/|√x+1| ≤ |x−1|/1. Donc δ = ε suffit.'},
  {name:'|x|/x — saut en 0',f:x=>x>0?1:x<0?-1:NaN,a:0,lim:NaN,dlt:_=>0,note:'Limite à droite = +1, limite à gauche = −1. La limite n\'existe pas. Aucun δ ne peut satisfaire la définition pour ε < 1.'},
];
let edIdx=0;
function selEpsDelta(btn,i){
  document.querySelectorAll('#epsdelta-pills .pp').forEach(b=>b.classList.remove('on'));
  btn.classList.add('on');edIdx=i;updED();
}
function updED(){
  const s=edFns[edIdx];
  const eps=parseInt(document.getElementById('eps-e').value)/100;
  document.getElementById('eps-ev').textContent=eps.toFixed(2);
  const delta=s.dlt(eps);
  document.getElementById('ed-a').textContent=fmt(s.a,2);
  document.getElementById('ed-l').textContent=isFinite(s.lim)?fmt(s.lim,2):'∄';
  document.getElementById('ed-eps').textContent=fmt(eps,2);
  document.getElementById('ed-delta').textContent=isFinite(delta)&&delta>0?fmt(delta,4):'∄';
  document.getElementById('ed-note').textContent=s.note;
  // draw
  const cvs=document.getElementById('ed-canvas');
  const ctx=cvs.getContext('2d'),W=cvs.width,H=cvs.height;
  const cx=W/2,cy=H/2,sx=80,sy=80;
  clr(ctx,W,H);gridDark(ctx,W,H,cx,cy,sx,sy);
  // eps band (horizontal)
  if(isFinite(s.lim)){
    ctx.fillStyle='rgba(122,170,120,0.12)';
    ctx.fillRect(0,cy-s.lim*sy-eps*sy,W,2*eps*sy);
    ctx.strokeStyle='rgba(122,170,120,0.4)';ctx.lineWidth=1;ctx.setLineDash([4,3]);
    ctx.beginPath();ctx.moveTo(0,cy-s.lim*sy-eps*sy);ctx.lineTo(W,cy-s.lim*sy-eps*sy);ctx.stroke();
    ctx.beginPath();ctx.moveTo(0,cy-(s.lim-eps)*sy);ctx.lineTo(W,cy-(s.lim-eps)*sy);ctx.stroke();
    ctx.setLineDash([]);
  }
  // delta band (vertical)
  if(isFinite(delta)&&delta>0){
    ctx.fillStyle='rgba(212,98,58,0.1)';
    ctx.fillRect(cx+s.a*sx-delta*sx,0,2*delta*sx,H);
    ctx.strokeStyle='rgba(212,98,58,0.4)';ctx.lineWidth=1;ctx.setLineDash([4,3]);
    ctx.beginPath();ctx.moveTo(cx+s.a*sx-delta*sx,0);ctx.lineTo(cx+s.a*sx-delta*sx,H);ctx.stroke();
    ctx.beginPath();ctx.moveTo(cx+(s.a+delta)*sx,0);ctx.lineTo(cx+(s.a+delta)*sx,H);ctx.stroke();
    ctx.setLineDash([]);
  }
  plotFn(ctx,s.f,cx,cy,sx,sy,W,H,'rgba(212,98,58,0.9)',2.2);
  // limit point
  if(isFinite(s.lim)){
    dot(ctx,cx+s.a*sx,cy-s.lim*sy,5,'var(--tc2)');
    ctx.font='10px Azeret Mono,monospace';ctx.fillStyle='rgba(240,168,130,0.7)';
    ctx.fillText('ℓ',cx+s.a*sx+8,cy-s.lim*sy-4);
    ctx.fillText('a',cx+s.a*sx+6,cy+12);
  }
  ctx.font='9px Azeret Mono';ctx.fillStyle='rgba(122,170,120,0.6)';
  ctx.fillText('±ε',W-25,cy-s.lim*sy-eps*sy-3);
  if(isFinite(delta)&&delta>0){
    ctx.fillStyle='rgba(212,98,58,0.5)';
    ctx.fillText('±δ',cx+(s.a+delta)*sx+3,H-5);
  }
}

// ─── 02 TVI DICHOTOMIE ───────────────────────
const tviFns=[
  {label:'x³−x−1 sur [1,2]',f:x=>x*x*x-x-1,a:1,b:2,name:'x³−x−1'},
  {label:'cos x − x sur [0,2]',f:x=>Math.cos(x)-x,a:0,b:2,name:'cos x − x'},
  {label:'eˣ−3x sur [0,2]',f:x=>Math.exp(x)-3*x,a:0,b:2,name:'eˣ−3x'},
  {label:'x²−2 sur [1,2]',f:x=>x*x-2,a:1,b:2,name:'x²−2 (→√2)'},
];
let tviIdx=0,tviA=0,tviB=0,tviHistory=[];
function selTVI(btn,i){
  document.querySelectorAll('#tvi-pills .pp').forEach(b=>b.classList.remove('on'));
  btn.classList.add('on');tviIdx=i;tviReset();
}
function tviReset(){
  const s=tviFns[tviIdx];
  tviA=s.a;tviB=s.b;tviHistory=[];
  document.getElementById('tvi-steps').innerHTML='<span style="color:var(--mut)">Cliquez sur « Dicho. suivante » pour lancer la dichotomie.</span>';
  document.getElementById('tvi-result').textContent='';
  drawTVI();
}
function tviStep(){
  const s=tviFns[tviIdx];
  const m=(tviA+tviB)/2,fm=s.f(m);
  const fa=s.f(tviA);
  const sign=fa*fm<0?'−':'+'
  tviHistory.push({a:tviA,b:tviB,m,fm,side:fa*fm<=0?'gauche':'droite'});
  if(fa*fm<=0) tviB=m; else tviA=m;
  const lines=tviHistory.map((h,i)=>
    `<span style="color:var(--mut)">[${i+1}]</span> [${h.a.toFixed(5)}, ${h.b.toFixed(5)}] → m=${h.m.toFixed(5)}, f(m)=${h.fm.toFixed(6)} (→ ${h.side})`
  ).join('\n');
  document.getElementById('tvi-steps').innerHTML=lines;
  document.getElementById('tvi-steps').scrollTop=9999;
  const prec=(tviB-tviA);
  document.getElementById('tvi-result').textContent=`Encadrement : [${tviA.toFixed(6)}, ${tviB.toFixed(6)}] — précision : ${prec.toFixed(6)}`;
  drawTVI();
}
function drawTVI(){
  const s=tviFns[tviIdx];
  const cvs=document.getElementById('tvi-canvas');
  const ctx=cvs.getContext('2d'),W=cvs.width,H=cvs.height;
  clr(ctx,W,H);
  const margin=20,rng=s.b-s.a;
  // eval range
  const pts=[];for(let i=0;i<=200;i++){const x=s.a-rng*.2+i*(rng*1.4)/200;pts.push(s.f(x));}
  const ymin=Math.min(...pts)-0.5,ymax=Math.max(...pts)+0.5;
  const toX=x=>margin+(x-(s.a-rng*.2))/(rng*1.4)*(W-2*margin);
  const toY=y=>H-margin-(y-ymin)/(ymax-ymin)*(H-2*margin);
  gridDark(ctx,W,H,toX(0),toY(0),40,30);
  // shade current interval
  ctx.fillStyle='rgba(212,98,58,0.12)';
  ctx.fillRect(toX(tviA),margin,toX(tviB)-toX(tviA),H-2*margin);
  // zero line
  ctx.strokeStyle='rgba(212,98,58,0.3)';ctx.lineWidth=1;ctx.setLineDash([5,4]);
  ctx.beginPath();ctx.moveTo(margin,toY(0));ctx.lineTo(W-margin,toY(0));ctx.stroke();ctx.setLineDash([]);
  // function
  ctx.strokeStyle='var(--tc2)';ctx.lineWidth=2.5;ctx.beginPath();let go=false;
  for(let i=0;i<=300;i++){
    const x=s.a-rng*.2+i*(rng*1.4)/300,y=s.f(x);
    if(!isFinite(y)){go=false;continue;}
    const px=toX(x),py=toY(y);
    go?ctx.lineTo(px,py):ctx.moveTo(px,py);go=true;
  }
  ctx.stroke();
  // endpoints
  [s.a,s.b].forEach(x=>{dot(ctx,toX(x),toY(s.f(x)),5,'var(--sage)');});
  // midpoints from history
  tviHistory.forEach((h,i)=>{
    const alpha=0.3+0.5*(i/Math.max(1,tviHistory.length-1));
    dot(ctx,toX(h.m),toY(h.fm),4,`rgba(212,98,58,${alpha})`);
  });
  // current a,b
  dot(ctx,toX(tviA),toY(s.f(tviA)),5,'rgba(240,168,130,0.9)');
  dot(ctx,toX(tviB),toY(s.f(tviB)),5,'rgba(240,168,130,0.9)');
  ctx.font='9px Azeret Mono';ctx.fillStyle='rgba(212,98,58,0.7)';
  ctx.textAlign='center';ctx.fillText('a',toX(tviA),H-3);ctx.fillText('b',toX(tviB),H-3);
}
selTVI(document.querySelector('#tvi-pills .pp'),0);

// ─── 02 DISCONTINUITÉS ───────────────────────
const discFns=[
  {name:'Saut — ⌊x⌋',f:x=>Math.floor(x),info:'Discontinuité de type saut en chaque entier. lim à gauche ≠ lim à droite. Non prolongeable.'},
  {name:'Infini — 1/x',f:x=>x!==0?1/x:NaN,info:'Discontinuité essentielle en 0 : lim₀⁺ = +∞, lim₀⁻ = −∞. Pas de prolongement possible.'},
  {name:'Oscillation — sin(1/x)',f:x=>x!==0?Math.sin(1/x):NaN,info:'Discontinuité essentielle en 0 : oscillations infinies. Aucune limite n\'existe.'},
  {name:'Prolongeable — sin(x)/x',f:x=>Math.abs(x)<1e-9?1:Math.sin(x)/x,info:'Discontinuité supprimable : lim₀ = 1. On prolonge par f(0) = 1. La fonction prolongée est de classe C∞.'},
  {name:'Point isolé',f:x=>x!==0?x*x:2,info:'Discontinuité en 0 : f(0) = 2 mais lim₀ f = 0. Discontinuité à un point isolé.'},
];
let discIdx=0;
function selDisc(btn,i){
  document.querySelectorAll('#disc-pills .pp').forEach(b=>b.classList.remove('on'));
  btn.classList.add('on');discIdx=i;drawDisc();
}
function drawDisc(){
  const s=discFns[discIdx];
  const cvs=document.getElementById('disc-canvas');
  cvs.width=cvs.offsetWidth||700;
  const ctx=cvs.getContext('2d'),W=cvs.width,H=200;
  clr(ctx,W,H);
  const cx=W/2,cy=H/2,sx=55,sy=40;
  gridDark(ctx,W,H,cx,cy,sx,sy);
  ctx.strokeStyle='var(--tc2)';ctx.lineWidth=2;ctx.beginPath();let go=false;
  for(let px=0;px<W;px++){
    const x=(px-cx)/sx,y=s.f(x);
    if(!isFinite(y)||isNaN(y)||Math.abs(y)>5){go=false;continue;}
    const py=cy-y*sy;
    go?ctx.lineTo(px,py):ctx.moveTo(px,py);go=true;
  }
  ctx.stroke();
  // special point for isolated
  if(discIdx===4){dot(ctx,cx,cy-2*sy,5,'var(--tc)');dot(ctx,cx,cy,4,'rgba(90,154,186,0.9)');}
  document.getElementById('disc-info').innerHTML=`<strong style="color:var(--tc2)">${s.name}</strong><br>${s.info}`;
}

// ─── 03 TAF / ROLLE ─────────────────────────
const tafFns=[
  {name:'sin x sur [0,π]',f:x=>Math.sin(x),df:x=>Math.cos(x),a:0,b:PI,rolle:true},
  {name:'x³ sur [0,2]',f:x=>x*x*x,df:x=>3*x*x,a:0,b:2,rolle:false},
  {name:'eˣ sur [0,1]',f:x=>Math.exp(x),df:x=>Math.exp(x),a:0,b:1,rolle:false},
  {name:'ln x sur [1,3]',f:x=>Math.log(x),df:x=>1/x,a:1,b:3,rolle:false},
  {name:'x²−x sur [0,1]',f:x=>x*x-x,df:x=>2*x-1,a:0,b:1,rolle:true},
];
let tafIdx=0;
function selTAF(btn,i){
  document.querySelectorAll('#taf-pills .pp').forEach(b=>b.classList.remove('on'));
  btn.classList.add('on');tafIdx=i;drawTAF();
}
function drawTAF(){
  const s=tafFns[tafIdx];
  const cvs=document.getElementById('taf-canvas');
  cvs.width=cvs.offsetWidth||700;
  const ctx=cvs.getContext('2d'),W=cvs.width,H=280;
  clr(ctx,W,H);
  const rng=s.b-s.a;
  const pts=[];for(let i=0;i<=200;i++){const x=s.a-rng*.2+i*(rng*1.4)/200;const y=s.f(x);if(isFinite(y))pts.push(y);}
  const ymin=Math.min(...pts)-0.3,ymax=Math.max(...pts)+0.3;
  const toX=x=>30+(x-(s.a-rng*.2))/(rng*1.4)*(W-60);
  const toY=y=>H-20-(y-ymin)/(ymax-ymin)*(H-40);
  gridDark(ctx,W,H,toX(s.a+(s.b-s.a)/2),toY((ymin+ymax)/2),50,40);
  // f curve
  plotFn(ctx,s.f,toX(s.a)-toX(0),toY(0),toX(1)-toX(0),H/((ymax-ymin)||1),W,H,'rgba(212,98,58,0.9)',2.2);
  // Actually draw properly
  ctx.strokeStyle='var(--tc2)';ctx.lineWidth=2.5;ctx.beginPath();let go=false;
  for(let px=0;px<W;px++){
    const x=s.a-rng*.2+(px-30)/(W-60)*(rng*1.4);
    const y=s.f(x);if(!isFinite(y)){go=false;continue;}
    const py=toY(y);go?ctx.lineTo(px,py):ctx.moveTo(px,py);go=true;
  }
  ctx.stroke();
  // chord [A,B]
  const fa=s.f(s.a),fb=s.f(s.b);
  const slope=(fb-fa)/(s.b-s.a);
  ctx.strokeStyle='rgba(200,160,64,0.8)';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(toX(s.a),toY(fa));ctx.lineTo(toX(s.b),toY(fb));ctx.stroke();
  // find c : f'(c) = slope (or 0 for Rolle)
  let c=s.a,bestDiff=Infinity;
  for(let xi=s.a+0.001;xi<s.b;xi+=0.001){
    const d=Math.abs(s.df(xi)-slope);
    if(d<bestDiff){bestDiff=d;c=xi;}
  }
  const fc=s.f(c);
  // tangent at c
  const x1=s.a-rng*.2,x2=s.b+rng*.2;
  ctx.strokeStyle='rgba(122,170,120,0.7)';ctx.lineWidth=1.5;ctx.setLineDash([5,4]);
  ctx.beginPath();ctx.moveTo(toX(x1),toY(fc+slope*(x1-c)));ctx.lineTo(toX(x2),toY(fc+slope*(x2-c)));ctx.stroke();ctx.setLineDash([]);
  // points
  dot(ctx,toX(s.a),toY(fa),5,'var(--gold)');
  dot(ctx,toX(s.b),toY(fb),5,'var(--gold)');
  dot(ctx,toX(c),toY(fc),6,'var(--sage)');
  // labels
  ctx.font='10px Azeret Mono';ctx.textAlign='center';
  ctx.fillStyle='rgba(200,160,64,0.8)';ctx.fillText('A',toX(s.a),toY(fa)-8);
  ctx.fillText('B',toX(s.b),toY(fb)-8);
  ctx.fillStyle='rgba(122,170,120,0.9)';ctx.fillText('c',toX(c),toY(fc)-10);
  const desc=s.rolle
    ?`Rolle : f(${fmt(s.a,2)})=f(${fmt(s.b,2)})=${fmt(fa,3)} ⟹ ∃c=${fmt(c,4)}∈]${fmt(s.a,2)},${fmt(s.b,2)}[, f'(c)=0`
    :` TAF : f'(c) = [f(b)−f(a)]/(b−a) = ${fmt(slope,4)} → c ≈ ${fmt(c,4)}`;
  document.getElementById('taf-info').innerHTML=desc;
}

// ─── 03 DL1 ─────────────────────────────────
let dl1Fn='sin';
function selDL1(btn,f){
  document.querySelectorAll('#dl1-pills .pp').forEach(b=>b.classList.remove('on'));
  btn.classList.add('on');dl1Fn=f;updDL1();
}
function updDL1(){
  const a=parseFloat(document.getElementById('dl1-a').value)/10;
  const z=parseInt(document.getElementById('dl1-z').value);
  document.getElementById('dl1-av').textContent=fmt(a,2);
  document.getElementById('dl1-zv').textContent='×'+z;
  const fn=FNS[dl1Fn];
  const fa=fn.f(a),dfa=fn.df(a);
  document.getElementById('dl1-fa').textContent=isFinite(fa)?fmt(fa,3):'∄';
  document.getElementById('dl1-dfa').textContent=isFinite(dfa)?fmt(dfa,3):'∄';
  document.getElementById('dl1-tang').textContent = isFinite(fa) && isFinite(dfa) ? `${fmt(fa,3)} + ${fmt(dfa,3)}(x - ${fmt(a,2)})` : '∄';
  const cvs = document.getElementById('dl1-canvas');
  cvs.width=cvs.offsetWidth||700;
  const ctx=cvs.getContext('2d'),W=cvs.width,H=240;
  clr(ctx,W,H);
  const sx=z*8,sy=z*8,cx=W*0.45-a*sx,cy=H/2;
  gridDark(ctx,W,H,cx,cy,sx,sy);
  plotFn(ctx,fn.f,cx,cy,sx,sy,W,H,'rgba(212,98,58,0.9)',2.5);
  if(isFinite(fa) && isFinite(dfa)){
    const tang=x=>fa+dfa*(x-a);
    ctx.strokeStyle='rgba(122,170,120,0.8)';ctx.lineWidth=2;ctx.setLineDash([5,4]);
    ctx.beginPath();
    const xa=(0-cx)/sx,xb=(W-cx)/sx;
    ctx.moveTo(0,cy-tang(xa)*sy);ctx.lineTo(W,cy-tang(xb)*sy);
    ctx.stroke();ctx.setLineDash([]);
    dot(ctx,cx+a*sx,cy-fa*sy,6,'var(--tc)');
  }
  ctx.font='9px Azeret Mono';ctx.fillStyle='rgba(212,98,58,0.6)';
  ctx.textAlign='left';ctx.fillText('f(x)',5,14);
  ctx.fillStyle='rgba(122,170,120,0.6)';ctx.fillText('tangente',5,26);
}

// ─── 04 CONVEXITÉ SÉCANTE ────────────────────
const cvxFns={
  exp:{f:x=>Math.exp(x),name:'eˣ',type:'convexe',note:'eˣ convexe : f\'\'=eˣ > 0 partout.'},
  ln:{f:x=>x>0?Math.log(x):NaN,name:'ln x',type:'concave',note:'ln x concave : f\'\'=−1/x² < 0 sur ℝ₊*.'},
  x2:{f:x=>x*x,name:'x²',type:'convexe',note:'x² convexe : f\'\'=2 > 0 partout.'},
  x3:{f:x=>x*x*x,name:'x³',type:'inflexion en 0',note:'x³ : f\'\'=6x, change de signe en 0 (point d\'inflexion).'},
  sin:{f:x=>Math.sin(x),name:'sin x',type:'mixte',note:'sin x : convexe sur [π,2π], concave sur [0,π]. Points d\'inflexion en kπ.'},
  xabs:{f:x=>Math.abs(x),name:'|x|',type:'convexe (non dérivable en 0)',note:'|x| est convexe mais non dérivable en 0. La convexité est indépendante de la dérivabilité.'},
};
let cvxFn='exp';
function selCvx(btn,f){
  document.querySelectorAll('#cvx-pills .pp').forEach(b=>b.classList.remove('on'));
  btn.classList.add('on');cvxFn=f;updCvx();
}
function updCvx(){
  const a=parseFloat(document.getElementById('cvx-a').value)/10;
  const b=parseFloat(document.getElementById('cvx-b').value)/10;
  const t=parseInt(document.getElementById('cvx-t').value)/100;
  document.getElementById('cvx-av').textContent=fmt(a,1);
  document.getElementById('cvx-bv').textContent=fmt(b,1);
  document.getElementById('cvx-tv').textContent=fmt(t,2);
  const fn=cvxFns[cvxFn];
  const fa=fn.f(a),fb=fn.f(b);
  const x_t=(1-t)*a+t*b,f_xt=fn.f(x_t),lin=(1-t)*fa+t*fb;
  const ineq = isFinite(f_xt) && isFinite(lin) ?
    (f_xt<=lin+1e-9 ? `f((1-t) a + tb) = ${fmt(f_xt, 4)} ≤ (1-t)f(a)+tf(b) = ${fmt(lin, 4)} ✓ convexe` : `f((1−t)a+tb) = ${fmt(f_xt,4)} ≥ (1−t)f(a)+tf(b) = ${fmt(lin,4)} ✓ concave`) : '—';
  document.getElementById('cvx-result').innerHTML=
    `Type : ${fn.type}\n${fn.note}\n\nAvec a=${fmt(a,1)}, b=${fmt(b,1)}, t=${fmt(t,2)} :\nx = ${fmt(x_t,3)}\n${ineq}`;
  const cvs=document.getElementById('cvx-canvas');
  const ctx=cvs.getContext('2d'),W=cvs.width,H=cvs.height;
  clr(ctx,W,H);
  const cx=W/2,cy=H*0.65,sx=55,sy=45;
  gridDark(ctx,W,H,cx,cy,sx,sy);
  ctx.strokeStyle='var(--tc2)';ctx.lineWidth=2.5;ctx.beginPath();let go=false;
  for(let px=0;px<W;px++){
    const x=(px-cx)/sx,y=fn.f(x);
    if(!isFinite(y)||Math.abs(y)>10){go=false;continue;}
    const py=cy-y*sy;go?ctx.lineTo(px,py):ctx.moveTo(px,py);go=true;
  }
  ctx.stroke();
  if(isFinite(fa)&&isFinite(fb)){
    // chord
    ctx.strokeStyle='rgba(200,160,64,0.8)';ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(cx+a*sx,cy-fa*sy);ctx.lineTo(cx+b*sx,cy-fb*sy);ctx.stroke();
    // point on chord
    dot(ctx,cx+x_t*sx,cy-lin*sy,5,'var(--gold)');
    // point on curve
    if(isFinite(f_xt))dot(ctx,cx+x_t*sx,cy-f_xt*sy,5,'var(--tc)');
    // dashed vertical
    if(isFinite(f_xt)&&isFinite(lin)){
      ctx.strokeStyle='rgba(212,98,58,0.4)';ctx.lineWidth=1;ctx.setLineDash([3,3]);
      ctx.beginPath();ctx.moveTo(cx+x_t*sx,cy-Math.min(f_xt,lin)*sy);ctx.lineTo(cx+x_t*sx,cy-Math.max(f_xt,lin)*sy);ctx.stroke();ctx.setLineDash([]);
    }
    // endpoints
    dot(ctx,cx+a*sx,cy-fa*sy,5,'rgba(90,154,186,0.9)');
    dot(ctx,cx+b*sx,cy-fb*sy,5,'rgba(90,154,186,0.9)');
    ctx.font='9px Azeret Mono';ctx.fillStyle='rgba(200,160,64,0.7)';ctx.textAlign='center';
    ctx.fillText('corde',cx+(a+b)/2*sx,cy-(fa+fb)/2*sy-10);
  }
}

// ─── 04 D2 ──────────────────────────────────
let d2Fn='x3m';
function selD2(btn,f){
  document.querySelectorAll('#d2-pills .pp').forEach(b=>b.classList.remove('on'));
  btn.classList.add('on');d2Fn=f;drawD2();
}
function drawD2(){
  const fn=FNS[d2Fn];
  const cvs=document.getElementById('d2-canvas');
  cvs.width=cvs.offsetWidth||700;
  const ctx=cvs.getContext('2d'),W=cvs.width,H=260;
  clr(ctx,W,H);
  const cx=W/2,cy=H/2,sx=55,sy=35;
  // shade convex/concave regions
  for(let px=0;px<W;px++){
    const x=(px-cx)/sx,d2=fn.d2(x);
    if(!isFinite(d2))continue;
    ctx.fillStyle=d2>=0?'rgba(200,160,64,0.07)':'rgba(90,154,186,0.07)';
    ctx.fillRect(px,0,1,H);
  }
  gridDark(ctx,W,H,cx,cy,sx,sy);
  // f
  plotFn(ctx,fn.f,cx,cy,sx,sy,W,H,'rgba(212,98,58,0.9)',2.5);
  // f'
  plotFn(ctx,fn.df,cx,cy,sx,sy,W,H,'rgba(122,170,120,0.8)',1.8);
  // f''
  plotFn(ctx,fn.d2,cx,cy,sx,sy,W,H,'rgba(90,154,186,0.8)',1.5);
  // zero line for f''
  ctx.strokeStyle='rgba(90,154,186,0.25)';ctx.lineWidth=1;ctx.setLineDash([3,3]);
  ctx.beginPath();ctx.moveTo(0,cy);ctx.lineTo(W,cy);ctx.stroke();ctx.setLineDash([]);
  // inflection points (f''=0 and changes sign)
  let prev=fn.d2(-5/sx*(W/2));
  for(let px=1;px<W;px++){
    const x=(px-cx)/sx,d2=fn.d2(x);
    if(isFinite(d2)&&isFinite(prev)&&prev*d2<=0){
      dot(ctx,px,cy-fn.f(x)*sy,6,'rgba(212,98,58,0.6)');
    }
    prev=d2;
  }
  // labels
  ctx.font='9px Azeret Mono';ctx.textAlign='left';
  ctx.fillStyle='rgba(200,160,64,0.6)';ctx.fillText('f\'\'≥0 convexe',4,14);
  ctx.fillStyle='rgba(90,154,186,0.6)';ctx.fillText('f\'\'≤0 concave',4,26);
  ctx.fillStyle='rgba(212,98,58,0.6)';ctx.fillText('● inflexion',4,38);
  // info
  const inflect=[];let p2=fn.d2(-3);
  for(let xi=-3;xi<=3;xi+=0.01){const d2=fn.d2(xi);if(isFinite(d2)&&isFinite(p2)&&p2*d2<=0){inflect.push(xi.toFixed(2));}p2=d2;}
  document.getElementById('d2-info').innerHTML=`<strong style="color:var(--tc2)">${fn.name}</strong> — Points d'inflexion (f''=0 et changement de signe) : ${inflect.length?inflect.join(', '):'aucun sur [−3,3]'}`;
}

// ─── QCM ────────────────────────────────────
const bank=[
  {q:"La définition de lim_{x→a} f(x) = ℓ utilise :",opts:["∀ε>0, ∃δ>0, |x−a|<δ ⟹ |f(x)−ℓ|<ε","∃ε>0, ∀δ>0, |x−a|≤δ ⟹ |f(x)−ℓ|≤ε","∀ε>0, ∃δ>0, |x−a|≤δ ⟹ |f(x)−ℓ|≤ε","∀δ>0, ∃ε>0, |x−a|≤δ ⟹ |f(x)−ℓ|≤ε"],ans:2,fb:"Programme officiel : définition avec inégalités larges. ∀ε>0, ∃δ>0, |x−a|≤δ ⟹ |f(x)−ℓ|≤ε."},
  {q:"f est continue en a si et seulement si :",opts:["f est dérivable en a","lim_{x→a} f(x) = f(a)","f est bornée au voisinage de a","f est monotone au voisinage de a"],ans:1,fb:"Continuité en a : lim_{x→a} f(x) = f(a). La dérivabilité implique la continuité, mais pas l'inverse."},
  {q:"Le TVI affirme que si f est continue sur [a,b] et f(a)f(b) < 0 :",opts:["f est croissante sur [a,b]","f est bornée sur [a,b]","Il existe c∈]a,b[ tel que f(c)=0","f admet un extremum sur [a,b]"],ans:2,fb:"TVI : une fonction continue sur un segment qui change de signe y admet un zéro."},
  {q:"Le théorème de Rolle requiert :",opts:["f continue sur ]a,b[ et dérivable sur [a,b]","f continue sur [a,b], dérivable sur ]a,b[, f(a)=f(b)","f monotone sur [a,b] et f(a)=f(b)","f bornée sur [a,b]"],ans:1,fb:"Rolle : f continue sur [a,b], dérivable sur ]a,b[, f(a)=f(b) ⟹ ∃c∈]a,b[, f'(c)=0."},
  {q:"f convexe sur I signifie géométriquement que le graphe est :",opts:["Au-dessus de toutes ses tangentes","En dessous de toutes ses sécantes","Décroissant","Symétrique par rapport à l'axe des ordonnées"],ans:1,fb:"f convexe ⟺ graphe en dessous de toute sécante entre deux points du graphe (et au-dessus de toute tangente si dérivable)."},
  {q:"f convexe dérivable deux fois est caractérisée par :",opts:["f' ≤ 0","f'' ≥ 0","f' croissante et f'' ≥ 0 (deux conditions distinctes)","f'' = 0"],ans:1,fb:"f'' ≥ 0 ⟺ f convexe (pour f deux fois dérivable). f' croissante est équivalent pour f dérivable."},
  {q:"Si f est continue sur un segment [a,b], alors :",opts:["f admet un prolongement","f est constante","f est bornée et atteint ses bornes","f est dérivable"],ans:2,fb:"Théorème des bornes atteintes : f continue sur [a,b] ⟹ f bornée et le min et max sont atteints."},
  {q:"La dérivabilité en a implique :",opts:["La continuité en a","La continuité sur tout I","f'(a) = 0","f croissante sur I"],ans:0,fb:"Dérivabilité en a ⟹ continuité en a. Réciproque fausse : |x| est continue en 0 mais non dérivable."},
  {q:"Le TAF affirme que pour f continue sur [a,b], dérivable sur ]a,b[ :",opts:["f(b)−f(a) = f'(a)(b−a)","∃c∈]a,b[, f(b)−f(a) = f'(c)(b−a)","f' est constante","f atteint sa valeur moyenne"],ans:1,fb:"TAF : il existe c ∈ ]a,b[ tel que f(b)−f(a) = f'(c)·(b−a). La pente de la corde est atteinte."},
  {q:"f(x) = sin(x)/x prolongée en 0 par f(0) = 1 est :",opts:["Discontinue en 0","Continue en 0","Non bornée","Décroissante"],ans:1,fb:"lim_{x→0} sin(x)/x = 1. En posant f(0)=1, on obtient une fonction continue en 0 (et même C∞ sur ℝ)."},
  {q:"Un point d'inflexion est un point où :",opts:["f'(c) = 0","f(c) = 0","f'' change de signe","f est non dérivable"],ans:2,fb:"Un point d'inflexion est un point où f'' change de signe (la courbe traverse sa tangente). f''(c)=0 est nécessaire mais pas suffisant."},
  {q:"L'inégalité de Jensen pour f convexe affirme :",opts:["f(∑λᵢxᵢ) = ∑λᵢf(xᵢ)","f(∑λᵢxᵢ) ≥ ∑λᵢf(xᵢ)","f(∑λᵢxᵢ) ≤ ∑λᵢf(xᵢ)","∑λᵢxᵢ = 0"],ans:2,fb:"Jensen : f convexe ⟹ f(barycentre) ≤ barycentre des images. Généralise l'inégalité de convexité."},
  {q:"La caractérisation séquentielle de la limite sert notamment à :",opts:["Calculer f'(a)","Montrer qu'une limite n'existe pas","Prolonger une fonction","Montrer la continuité uniforme"],ans:1,fb:"Utilisation clé : exhiber deux suites xₙ→a et x'ₙ→a avec f(xₙ)→ℓ≠m←f(x'ₙ) pour montrer que la limite n'existe pas."},
  {q:"Si f est K-lipschitzienne sur I, alors :",opts:["f' = K","f est constante","∀x,y∈I, |f(x)−f(y)| ≤ K|x−y|","f est convexe"],ans:2,fb:"f K-lipschitzienne : |f(x)−f(y)| ≤ K|x−y|. Conséquence du TAF : si |f'| ≤ K alors f est K-lipschitzienne."},
  {q:"Une fonction continue injective sur un intervalle est nécessairement :",opts:["Dérivable","Strictement monotone","Bornée","Constante"],ans:1,fb:"Résultat du programme : f continue et injective sur un intervalle ⟹ f strictement monotone."},
  {q:"f'(x₀) = 0 est :",opts:["Une condition suffisante d'extremum","Une condition nécessaire d'extremum local si f dérivable","Une condition nécessaire et suffisante","Une condition de convexité"],ans:1,fb:"f'(x₀)=0 est CNS nécessaire pour un extremum local intérieur (si f dérivable). Réciproque fausse : x³ en 0."},
  {q:"La dérivée f'(a) est définie comme :",opts:["f(a+1)−f(a)","lim_{h→0} [f(a+h)−f(a)]/h","f(a)/a","lim_{x→0} f(x)"],ans:1,fb:"Nombre dérivé : f'(a) = lim_{h→0} [f(a+h)−f(a)]/h quand cette limite existe et est finie."},
  {q:"f convexe sur I et dérivable ⟺ :",opts:["f'' = 0","f' constante","f' croissante sur I","f décroissante"],ans:2,fb:"f convexe et dérivable ⟺ f' croissante. C'est l'une des caractérisations de la convexité via la dérivée."},
  {q:"La méthode de Newton pour approcher un zéro de f donne :",opts:["xₙ₊₁ = xₙ − f(xₙ)","xₙ₊₁ = xₙ/f'(xₙ)","xₙ₊₁ = xₙ − f(xₙ)/f'(xₙ)","xₙ₊₁ = f'(xₙ)"],ans:2,fb:"Newton : xₙ₊₁ = xₙ − f(xₙ)/f'(xₙ). On prend l'intersection de la tangente en xₙ avec l'axe des abscisses."},
  {q:"La limite d'une fonction monotone sur un intervalle :",opts:["N'existe pas toujours","Existe toujours (finie ou infinie) aux extrémités","Est toujours finie","Est nulle"],ans:1,fb:"Théorème de la limite monotone : toute fonction monotone sur I admet une limite (finie ou infinie) en chaque extrémité de I."},
  {q:"f continue sur [a,b] implique que f([a,b]) est :",opts:["Un ensemble quelconque","Un ensemble ouvert","Un segment [m,M]","ℝ tout entier"],ans:2,fb:"Image d'un segment par une fonction continue = segment [m,M] où m=min f et M=max f (théorème des bornes atteintes)."},
  {q:"La condition '|f'| ≤ K sur ]a,b[' avec le TAF donne :",opts:["f est croissante","f est constante","f est K-lipschitzienne : |f(x)−f(y)| ≤ K|x−y|","f' = K"],ans:2,fb:"Inégalité TAF : |f(b)−f(a)| ≤ K·|b−a|. Si |f'|≤K sur ]a,b[, f est K-lipschitzienne sur [a,b]."},
  {q:"Pour la caractérisation DL ordre 1, f dérivable en a ⟺ :",opts:["f(a+h) = f(a) + h·ε(h) avec ε(h)→0","f(a+h) = f(a) + f'(a)·h + h·ε(h) avec ε(h)→0","f(a+h) = f'(a) + o(1)","f(a+h)/h → f'(a)"],ans:1,fb:"DL ordre 1 : f dérivable en a ⟺ f(a+h) = f(a) + f'(a)·h + h·ε(h) avec ε(h)→0 quand h→0."},
  {q:"f est de classe Cᵏ sur I signifie :",opts:["f est k fois dérivable","f est k fois dérivable et f⁽ᵏ⁾ est continue","f(ᵏ⁺¹) existe","f est bornée et dérivable"],ans:1,fb:"f de classe Cᵏ : f est k fois dérivable et f⁽ᵏ⁾ est continue sur I. C⁰ = continue, C¹ ⊂ C⁰."},
  {q:"Quelle est la réciproque de la réciproque f⁻¹ d'une bijection f :",opts:["f","−f","1/f","f²"],ans:0,fb:"(f⁻¹)⁻¹ = f. La réciproque de la réciproque est la fonction de départ."},
  {q:"Si lim_{x→a} f(x) = ℓ > 0, alors au voisinage de a :",opts:["f(x) < 0","f(x) = ℓ","f(x) > 0","f(x) = 0"],ans:2,fb:"Si lim f = ℓ > 0, il existe δ tel que |x−a|≤δ ⟹ f(x) > ℓ/2 > 0. f est strictement positive au voisinage de a."},
  {q:"La théorème des bornes atteintes s'applique à :",opts:["f continue sur un ouvert","f bornée sur un segment","f continue sur un segment [a,b]","f dérivable sur ]a,b["],ans:2,fb:"TBA : f continue sur [a,b] (segment fermé borné) ⟹ f est bornée et atteint ses bornes. L'ouverture ou la non-compacité peuvent invalider le résultat."},
  {q:"Un point d'inflexion de f : f''(c)=0 est :",opts:["Condition suffisante","Condition nécessaire","Condition nécessaire et suffisante","Sans lien avec la convexité"],ans:1,fb:"f''(c)=0 est NÉCESSAIRE pour un point d'inflexion (si f'' existe) mais pas suffisante. Exemple : f(x)=x⁴ en 0."},
];

let cQs=[],qI=0,sco=0,qA=[];
let chV=false,chR=false,chS=0,chT=null;
function shuf(a){const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]];}return b;}
function newQ(){cQs=shuf(bank).slice(0,9);qI=0;sco=0;qA=new Array(9).fill(null);
  clearInterval(chT);chR=false;chS=0;updCh();if(chV)startCh();rQ();}
function rQ(){
  const q=cQs[qI],d=qA[qI],p=Math.round(qI/cQs.length*100);
  document.getElementById('qcont').innerHTML=`
    <div style="display:flex;justify-content:space-between;font-family:var(--fm);font-size:11px;color:var(--mut);margin-bottom:.4rem">
      <span>Question ${qI+1} / ${cQs.length}</span><span>Score : <span class="sc">${sco}</span></span></div>
    <div class="qpb"><div class="qpf" style="width:${p}%"></div></div>
    <div class="qq">${q.q}</div>
    <div class="qopts">${q.opts.map((o,i)=>`<button class="qo${d!==null?(i===q.ans?' ok':(i===d?' ko':'')):''}
      " onclick="aQ(${i})" ${d!==null?'disabled':''}><span class="ol">${String.fromCharCode(65+i)}</span>${o}</button>`).join('')}</div>
    <div class="qfb ${d!==null?'show':''}${d===null?'':d===q.ans?' ok':' ko'}">${d!==null?(d===q.ans?'✓ Correct ! ':'✗ Incorrect — ')+q.fb:''}</div>
    <div class="qnav">
      ${qI>0?'<button class="bs" onclick="nQ(-1)">← Préc.</button>':''}
      ${qI<cQs.length-1?`<button class="bp" onclick="nQ(1)">Suivant →</button>`:`<button class="bp" onclick="showR()">Résultats</button>`}
    </div>`;
}
function aQ(i){if(qA[qI]!==null)return;qA[qI]=i;if(i===cQs[qI].ans)sco++;rQ();}
function nQ(d){qI=Math.max(0,Math.min(cQs.length-1,qI+d));rQ();}
function showR(){
  clearInterval(chT);chR=false;
  const p=Math.round(sco/cQs.length*100);
  const m=p>=80?'Excellent !':p>=60?'Bon résultat !':'Révisez et réessayez.';
  const t=chV?`<div style="font-family:var(--fm);font-size:13px;color:var(--mut);margin-top:.4rem">Temps : ${fmtT(chS)}</div>`:'';
  document.getElementById('qcont').innerHTML=`<div class="qfin">
    <div style="font-family:var(--fm);font-size:9.5px;letter-spacing:.2em;text-transform:uppercase;color:var(--mut);margin-bottom:1rem">Résultat final</div>
    <div class="big">${sco} / ${cQs.length}</div>
    <div style="font-size:1rem;color:var(--mut);margin-top:.4rem">${p}% de bonnes réponses</div>
    ${t}<p style="color:var(--mut);font-size:13px;margin-top:.5rem">${m}</p>
    <div style="display:flex;gap:.6rem;justify-content:center;margin-top:2rem;flex-wrap:wrap">
      <button class="bs" onclick="newQ()">↻ Nouveau QCM</button>
      <button class="bp" onclick="go('limites',document.querySelector('nav button'))">Revoir le cours</button>
    </div></div>`;
}
function togCh(){
  chV=!chV;const d=document.getElementById('chro'),b=document.getElementById('ch-btn'),p=document.getElementById('ch-pau');
  if(chV){d.classList.add('show');b.classList.add('on');p.style.display='inline-block';clearInterval(chT);chS=0;updCh();startCh();}
  else{d.classList.remove('show');b.classList.remove('on');p.style.display='none';clearInterval(chT);chR=false;}
}
function pCh(){const p=document.getElementById('ch-pau');if(chR){clearInterval(chT);chR=false;p.textContent='▶ Reprendre';}else{startCh();p.textContent='⏸ Pause';}}
function startCh(){chR=true;chT=setInterval(()=>{chS++;updCh();},1000);}
function fmtT(s){return`${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;}
function updCh(){const d=document.getElementById('chro');if(!d)return;d.textContent=fmtT(chS);d.classList.toggle('ww',chS>=180);}

// ─── INIT ────────────────────────────────────
window.addEventListener('load', () => {
    // Initialisation des interactifs
    updED();
    drawDisc();
    drawTVI();
    drawTAF();
    updDL1();
    updCvx();
    drawD2();
    newQ();

    // Initialisation des boutons de navigation
    document.querySelectorAll('nav button').forEach(btn => {
        btn.addEventListener('click', () => {
            const sectionId = btn.getAttribute('data-section');
            if (sectionId) go(sectionId);
        });
    });

    // Activer la première section par défaut
    go('limites');
});