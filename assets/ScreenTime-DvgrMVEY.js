import{r as p,j as e,c as s,a as n}from"./index-CeKJUayY.js";const I="https://raw.githubusercontent.com/Chetopsa/chetopsa.github.io/main/screentime/data.json",j=r=>{const c=Math.round(r/60);return c<60?`${c}m`:`${Math.floor(c/60)}h ${String(c%60).padStart(2,"0")}m`},k=(r,c={weekday:"short",month:"short",day:"numeric"})=>new Date(`${r}T12:00:00`).toLocaleDateString(void 0,c),N=r=>`${r%12||12}${r<12?"a":"p"}`,z=r=>r.length?r.reduce((c,g)=>c+g,0)/r.length:0;function K(){p.useEffect(()=>{const r=document.createElement("meta");r.name="robots",r.content="noindex, nofollow",document.head.appendChild(r);const c=document.title;return document.title="Screen Time",()=>{r.remove(),document.title=c}},[])}const le=()=>{K();const[r,c]=p.useState(null),[g,M]=p.useState(null),[b,S]=p.useState(null),[x,y]=p.useState("day");p.useEffect(()=>{let t=!0;return fetch(`${I}?t=${Math.floor(Date.now()/6e4)}`).then(o=>{if(!o.ok)throw new Error(`HTTP ${o.status}`);return o.json()}).then(o=>t&&c(o)).catch(o=>t&&M(o.message)),()=>{t=!1}},[]);const i=p.useMemo(()=>r?Object.entries(r.days).map(([t,o])=>({date:t,...o})):[],[r]),h=i.find(t=>t.date===b)??i[i.length-1],$=p.useMemo(()=>{if(!h)return[];const t=x==="day"?[h]:i.slice(-Number(x)),o={};for(const a of t)for(const l of a.apps)o[l.name]=(o[l.name]??0)+l.secs;return Object.entries(o).map(([a,l])=>({name:a,secs:l/t.length})).sort((a,l)=>l.secs-a.secs).slice(0,12)},[i,h,x]);if(g)return e.jsxs(D,{children:[e.jsx(E,{children:"Screen Time"}),e.jsxs(C,{children:["Couldn't load data (",g,"). Has the sync run yet?"]})]});if(!r)return e.jsx(D,{});if(!i.length)return e.jsxs(D,{children:[e.jsx(E,{children:"Screen Time"}),e.jsx(C,{children:"No days recorded yet."})]});const d=i.slice(-7).map(t=>t.total),m=i.slice(-14,-7).map(t=>t.total),w=m.length?z(d)/z(m)-1:null,u=i.some(t=>t.pickups>0);return e.jsxs(D,{children:[e.jsx(E,{children:"Screen Time · iPhone"}),e.jsxs(Q,{children:["Where the ",e.jsx(G,{children:"hours"})," went"]}),e.jsxs(C,{children:["Last ",i.length," days. Data through"," ",new Date(r.through??r.updated).toLocaleString(void 0,{month:"short",day:"numeric",hour:"numeric",minute:"2-digit"}),"."]}),e.jsxs(U,{children:[e.jsxs(L,{children:[e.jsx(P,{children:k(h.date)}),e.jsx(R,{children:j(h.total)}),u&&e.jsxs(B,{children:[h.pickups," pickups"]})]}),e.jsxs(L,{children:[e.jsx(P,{children:"7-day average"}),e.jsx(R,{children:j(z(d))}),w!==null&&e.jsxs(B,{children:[w>=0?"▲":"▼"," ",Math.abs(Math.round(w*100)),"% vs prior week"]})]}),e.jsxs(L,{children:[e.jsxs(P,{children:[i.length,"-day average"]}),e.jsx(R,{children:j(z(i.map(t=>t.total)))}),e.jsxs(B,{children:[j(i.reduce((t,o)=>t+o.total,0))," total"]})]})]}),e.jsxs(T,{children:[e.jsx(H,{children:"Daily total"}),e.jsx(O,{children:"Tap a day to see its breakdown."}),e.jsx(W,{items:i.map(t=>({key:t.date,value:t.total,label:k(t.date,{month:"numeric",day:"numeric"}),tip:`${k(t.date)} · ${j(t.total)}`})),selectedKey:h.date,onSelect:S,labelEvery:Math.ceil(i.length/8)})]}),e.jsxs(Z,{children:[e.jsxs(T,{children:[e.jsxs(H,{children:["By hour · ",k(h.date)]}),e.jsx(W,{items:h.hours.map((t,o)=>({key:o,value:t,label:N(o),tip:`${N(o)} · ${j(t)}`})),labelEvery:6,height:140})]}),e.jsxs(T,{children:[e.jsxs(J,{children:[e.jsx(H,{children:"Top apps"}),e.jsx(X,{role:"tablist",children:[["day","Day"],["7","7d avg"],["30","30d avg"]].map(([t,o])=>e.jsx(Y,{type:"button",role:"tab","aria-selected":x===t,$active:x===t,onClick:()=>y(t),children:o},t))})]}),e.jsxs(ee,{children:[$.map(t=>e.jsxs(te,{children:[e.jsx(re,{title:t.name,children:t.name}),e.jsx(ne,{children:e.jsx(se,{style:{width:`${t.secs/$[0].secs*100}%`}})}),e.jsx(oe,{children:j(t.secs)})]},t.name)),!$.length&&e.jsx(O,{children:"No app data for this day."})]})]})]}),e.jsxs(ae,{children:[e.jsx("summary",{children:"Table view"}),e.jsxs(ie,{children:[e.jsx("thead",{children:e.jsxs("tr",{children:[e.jsx("th",{children:"Date"}),e.jsx("th",{children:"Total"}),u&&e.jsx("th",{children:"Pickups"}),e.jsx("th",{children:"Top app"})]})}),e.jsx("tbody",{children:[...i].reverse().map(t=>e.jsxs("tr",{children:[e.jsx("td",{children:k(t.date)}),e.jsx("td",{children:j(t.total)}),u&&e.jsx("td",{children:t.pickups}),e.jsx("td",{children:t.apps[0]?.name??"—"})]},t.date))})]})]})]})};function W({items:r,selectedKey:c,onSelect:g,labelEvery:M=1,height:b=180}){const[S,x]=p.useState(null),[y,i]=p.useState(600),h=p.useRef(null);p.useEffect(()=>{const a=h.current;if(!a)return;const l=new ResizeObserver(([f])=>i(Math.max(200,f.contentRect.width)));return l.observe(a),()=>l.disconnect()},[]);const $=22,d=8,m=b-$-d,w=Math.max(...r.map(a=>a.value),1),u=y/r.length,t=Math.max(2,Math.min(u-2,22)),o=r.find(a=>a.key===S);return e.jsxs(_,{ref:h,children:[e.jsxs("svg",{viewBox:`0 0 ${y} ${b}`,width:y,height:b,role:"img","aria-label":"Bar chart",children:[e.jsx("line",{x1:"0",x2:y,y1:d+m,y2:d+m,stroke:s.border}),r.map((a,l)=>{const f=a.value/w*m,v=l*u+(u-t)/2,V=c!==void 0&&a.key!==c,A=Math.min(4,t/2,f);return e.jsxs("g",{tabIndex:g?0:-1,style:{cursor:g?"pointer":"default",outline:"none"},onPointerEnter:()=>x(a.key),onPointerLeave:()=>x(null),onFocus:()=>x(a.key),onBlur:()=>x(null),onClick:()=>g?.(a.key),onKeyDown:F=>F.key==="Enter"&&g?.(a.key),children:[e.jsx("rect",{x:l*u,y:0,width:u,height:d+m,fill:"transparent"}),f>0&&e.jsx("path",{d:`M${v},${d+m} V${d+m-f+A} Q${v},${d+m-f} ${v+A},${d+m-f} H${v+t-A} Q${v+t},${d+m-f} ${v+t},${d+m-f+A} V${d+m} Z`,fill:s.accent,opacity:S===a.key?1:V?.4:.9}),l%M===0&&e.jsx("text",{x:l*u+u/2,y:b-6,textAnchor:"middle",fontSize:"11",fill:s.faint,children:a.label})]},a.key)})]}),o&&e.jsx(q,{style:{left:`${(r.indexOf(o)+.5)/r.length*100}%`},children:o.tip})]})}const D=n.main`
  width: 100%;
  max-width: 1040px;
  min-height: 100vh;
  margin: 0 auto;
  padding: 8.5rem 1.25rem 4rem;
  color: ${s.text};
  text-align: left; /* #root in App.css centers everything by default */

  @media (min-width: 768px) {
    padding: 9rem 2.25rem 4.5rem;
  }
`,E=n.p`
  margin: 0 0 0.9rem;
  color: ${s.warm};
  font-size: 0.76rem;
  font-weight: 600;
  letter-spacing: 0.18em;
  text-transform: uppercase;
`,Q=n.h1`
  margin: 0;
  font-size: clamp(2.25rem, 5.3vw, 3.8rem);
  line-height: 1.05;
  letter-spacing: -0.04em;
`,G=n.span`
  color: ${s.accent};
`,C=n.p`
  margin: 0.9rem 0 0;
  color: ${s.muted};
  line-height: 1.85;
`,U=n.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1rem;
  margin: 2rem 0 1rem;
`,T=n.section`
  background: ${s.surface};
  border: 1px solid ${s.border};
  border-radius: 14px;
  padding: 1.2rem 1.3rem;
  margin-bottom: 1rem;
  min-width: 0;
`,L=n(T)`
  margin: 0;
`,P=n.div`
  color: ${s.mutedDim};
  font-size: 0.78rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
`,R=n.div`
  font-size: 2.1rem;
  font-weight: 700;
  letter-spacing: -0.03em;
  margin-top: 0.3rem;
`,B=n.div`
  color: ${s.faint};
  font-size: 0.85rem;
  margin-top: 0.2rem;
`,H=n.h2`
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
`,O=n.p`
  margin: 0.25rem 0 0.6rem;
  color: ${s.faint};
  font-size: 0.82rem;
`,Z=n.div`
  display: grid;
  gap: 1rem;
  grid-template-columns: 1fr;

  ${T} {
    margin: 0;
  }

  @media (min-width: 820px) {
    grid-template-columns: 1fr 1fr;
  }
`,_=n.div`
  position: relative;
  margin-top: 0.6rem;

  svg {
    display: block;
    overflow: visible;
  }
`,q=n.div`
  position: absolute;
  top: -0.4rem;
  transform: translate(-50%, -100%);
  background: ${s.surfaceAlt};
  border: 1px solid ${s.border};
  color: ${s.text};
  font-size: 0.8rem;
  font-weight: 600;
  padding: 0.3rem 0.55rem;
  border-radius: 6px;
  white-space: nowrap;
  pointer-events: none;
`,J=n.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
  margin-bottom: 0.9rem;
`,X=n.div`
  display: flex;
  border: 1px solid ${s.border};
  border-radius: 999px;
  padding: 2px;
`,Y=n.button`
  border: 0;
  border-radius: 999px;
  padding: 0.25rem 0.7rem;
  font: inherit;
  font-size: 0.75rem;
  font-weight: 600;
  cursor: pointer;
  background: ${({$active:r})=>r?s.accent:"transparent"};
  color: ${({$active:r})=>r?s.onAccent:s.muted};
`,ee=n.div`
  display: grid;
  gap: 0.55rem;
`,te=n.div`
  display: grid;
  grid-template-columns: minmax(0, 7.5rem) 1fr 4.2rem;
  align-items: center;
  gap: 0.7rem;
  font-size: 0.88rem;
`,re=n.span`
  color: ${s.text};
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`,ne=n.div`
  height: 8px;
  border-radius: 4px;
  background: ${s.surfaceAlt};
  overflow: hidden;
`,se=n.div`
  height: 100%;
  border-radius: 4px;
  background: ${s.accent};
`,oe=n.span`
  color: ${s.muted};
  text-align: right;
  font-variant-numeric: tabular-nums;
`,ae=n.details`
  margin-top: 1rem;
  color: ${s.muted};

  summary {
    cursor: pointer;
    font-size: 0.85rem;
  }
`,ie=n.table`
  width: 100%;
  border-collapse: collapse;
  margin-top: 0.7rem;
  font-size: 0.85rem;
  font-variant-numeric: tabular-nums;

  th,
  td {
    text-align: left;
    padding: 0.35rem 0.5rem;
    border-bottom: 1px solid ${s.borderSoft};
  }

  th {
    color: ${s.mutedDim};
    font-weight: 600;
  }
`;export{le as default};
