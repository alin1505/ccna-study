const $=s=>document.querySelector(s),V=$('#view');
const S=JSON.parse(localStorage.getItem('ccna')||'{}');S.s??={};S.f??=[];S.sub??={r:0,w:0};
const save=()=>localStorage.setItem('ccna',JSON.stringify(S));
const shuf=a=>a.map(x=>[Math.random(),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
let Q=[];

document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>go(b.dataset.v));
function go(v){
  document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.v===v));
  ({quiz:menu,subnet:subnet,progress:progress})[v]();
}

(async()=>{
  try{
    const m=await(await fetch('data/manifest.json')).json();
    for(const f of m.files)Q.push(...await(await fetch('data/'+f)).json());
    go('quiz');
  }catch(e){
    V.innerHTML='<p>Could not load the questions. Serve the folder over http (for example <code>python -m http.server</code>) instead of opening the file directly.</p>';
  }
})();

/* ---------- Quiz ---------- */
function menu(){
  const T=[...new Set(Q.map(q=>q.topic))],miss=Q.filter(q=>S.s[q.id]?.w).length;
  V.innerHTML=`<h2>Quiz</h2><p>${Q.length} questions loaded.</p>
  <select id="t"><option value="all">All topics</option>${T.map(t=>`<option>${t}</option>`).join('')}</select>
  <label><input type="checkbox" id="m"> Missed only (${miss})</label><br>
  <button id="go">Start</button>`;
  $('#go').onclick=()=>{
    const t=$('#t').value,l=Q.filter(q=>(t=='all'||q.topic==t)&&(!$('#m').checked||S.s[q.id]?.w));
    l.length?run(shuf(l)):alert('No questions match.');
  };
}

function run(L,i=0,score=0){
  if(i>=L.length){
    V.innerHTML=`<h2>Done</h2><p>${score} of ${L.length} correct.</p><button id="b">Back to quiz menu</button>`;
    $('#b').onclick=menu;return;
  }
  const q=L[i],multi=q.answer.length>1,o=shuf(q.options.map((t,k)=>[t,k]));
  V.innerHTML=`<p class="meta">Question ${i+1} of ${L.length}, ${q.topic}${multi?`, choose ${q.answer.length}`:''}</p>
  <h3>${q.question}</h3>
  ${o.map(([t,k])=>`<label class="opt"><input type="${multi?'checkbox':'radio'}" name="o" value="${k}"> ${t}</label>`).join('')}
  <button id="ck">Check</button><button id="fl">Flag question</button><div id="ex"></div>`;
  $('#ck').onclick=()=>{
    const sel=[...V.querySelectorAll('input:checked')].map(x=>+x.value);
    if(!sel.length)return;
    const ok=sel.length==q.answer.length&&q.answer.every(a=>sel.includes(a));
    const r=S.s[q.id]??={r:0,w:0};ok?r.r++:r.w++;save();
    V.querySelectorAll('.opt').forEach(l=>{
      const inp=l.querySelector('input'),k=+inp.value;inp.disabled=true;
      if(q.answer.includes(k))l.classList.add('right');else if(sel.includes(k))l.classList.add('wrong');
    });
    $('#ex').innerHTML=`<p><b>${ok?'Correct.':'Incorrect.'}</b> ${q.explanation}</p><button id="nx">${i+1<L.length?'Next question':'Finish'}</button>`;
    $('#ck').disabled=true;$('#nx').onclick=()=>run(L,i+1,score+ok);$('#nx').focus();
  };
  $('#fl').onclick=()=>{if(!S.f.includes(q.id))S.f.push(q.id);save();$('#fl').textContent='Flagged'};
}

/* ---------- Subnetting (generated) ---------- */
const ip=n=>[n>>>24,n>>>16&255,n>>>8&255,n&255].join('.');
function subnet(){
  const R=n=>Math.floor(Math.random()*n),p=16+R(15),a=[10,172,192][R(3)],
  addr=((a<<24)|(Math.random()*0xFFFFFF))>>>0,m=(0xFFFFFFFF<<(32-p))>>>0,n=(addr&m)>>>0,b=(n|~m)>>>0;
  const T=[['network address',ip(n)],['broadcast address',ip(b)],['first usable host',ip(n+1)],
    ['last usable host',ip(b-1)],['number of usable hosts',String(2**(32-p)-2)],['subnet mask in dotted decimal',ip(m)]];
  const [lbl,ans]=T[R(T.length)],ask=lbl.startsWith('subnet mask')?`/${p}`:`${ip(addr)}/${p}`;
  V.innerHTML=`<h2>Subnetting</h2><p class="meta">${S.sub.r} right, ${S.sub.w} wrong so far</p>
  <h3>What is the ${lbl} for ${ask}?</h3>
  <input type="text" id="a" autocomplete="off" autofocus> <button id="sc">Check</button><div id="ex"></div>`;
  const chk=()=>{
    if($('#sc').disabled)return;
    const ok=$('#a').value.trim()==ans;ok?S.sub.r++:S.sub.w++;save();
    $('#sc').disabled=true;
    $('#ex').innerHTML=`<p><b>${ok?'Correct.':'Incorrect.'}</b> Answer: <code>${ans}</code><br>Network <code>${ip(n)}</code>, broadcast <code>${ip(b)}</code>, mask <code>${ip(m)}</code></p><button id="nx">Next</button>`;
    $('#nx').onclick=subnet;$('#nx').focus();
  };
  $('#sc').onclick=chk;$('#a').onkeydown=e=>{if(e.key=='Enter')chk()};
}

/* ---------- Progress ---------- */
function progress(){
  const T={};
  Q.forEach(q=>{const s=S.s[q.id];if(!s)return;const t=T[q.topic]??={r:0,w:0};t.r+=s.r;t.w+=s.w});
  const pc=o=>o.r+o.w?`${Math.round(100*o.r/(o.r+o.w))}% (${o.r}/${o.r+o.w})`:'no answers yet';
  V.innerHTML=`<h2>Progress</h2>
  <table><tr><th>Topic</th><th>Accuracy</th></tr>
  ${Object.entries(T).map(([k,v])=>`<tr><td>${k}</td><td>${pc(v)}</td></tr>`).join('')}
  <tr><td>subnetting</td><td>${pc(S.sub)}</td></tr></table>
  <p>Flagged question IDs: ${S.f.join(', ')||'none'}</p>
  <button id="ex">Download progress</button>
  <label>Import progress: <input type="file" id="im" accept="application/json"></label>`;
  $('#ex').onclick=()=>{
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'}));
    a.download='ccna-progress.json';a.click();
  };
  $('#im').onchange=async e=>{Object.assign(S,JSON.parse(await e.target.files[0].text()));save();progress()};
}
