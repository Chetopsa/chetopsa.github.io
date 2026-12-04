import{r as p,j as e,c as s,a as n}from"./index-DDLZMJPX.js";const I="https://raw.githubusercontent.com/Chetopsa/chetopsa.github.io/main/screentime/data.json",j=r=>{const l=Math.round(r/60);return l<60?`${l}m`:`${Math.floor(l/60)}h ${String(l%60).padStart(2,"0")}m`},k=(r,l={weekday:"short",month:"short",day:"numeric"})=>new Date(`${r}T12:00:00`).toLocaleDateString(void 0,l),N=r=>`${r%12||12}${r<12?"a":"p"}`,A=r=>r.length?r.reduce((l,g)=>l+g,0)/r.length:0;function K(){p.useEffect(()=>{const r=document.createElement("meta");r.name="robots",r.content="noindex, nofollow",document.head.appendChild(r);const l=document.title;return document.title="Screen Time",()=>{r.remove(),document.title=l}},[])}const ce=()=>{K();const[r,l]=p.useState(null),[g,M]=p.useState(null),[b,S]=p.useState(null),[x,v]=p.useState("day");p.useEffect(()=>{let t=!0;return fetch(`${I}?t=${Math.floor(Date.now()/6e4)}`).then(a=>{if(!a.ok)throw new Error(`HTTP ${a.status}`);return a.json()}).then(a=>t&&l(a)).catch(a=>t&&M(a.message)),()=>{t=!1}},[]);const i=p.useMemo(()=>r?Object.entries(r.days).map(([t,a])=>({date:t,...a})):[],[r]),h=i.find(t=>t.date===b)??i[i.length-1],$=p.useMemo(()=>{if(!h)return[];const t=x==="day"?[h]:i.slice(-Number(x)),a={};for(const o of t)for(const c of o.apps)a[c.name]=(a[c.name]??0)+c.secs;return Object.entries(a).map(([o,c])=>({name:o,secs:c/t.length})).sort((o,c)=>c.secs-o.secs).slice(0,12)},[i,h,x]);if(g)return e.jsxs(D,{children:[e.jsx(E,{children:"Screen Time"}),e.jsxs(C,{children:["Couldn't load data (",g,"). Has the sync run yet?"]})]});if(!r)return e.jsx(D,{});if(!i.length)return e.jsxs(D,{children:[e.jsx(E,{children:"Screen Time"}),e.jsx(C,{children:"No days recorded yet."})]});const d=i.slice(-7).map(t=>t.total),m=i.slice(-14,-7).map(t=>t.total),w=m.length?A(d)/A(m)-1:null,u=i.some(t=>t.pickups>0);return e.jsxs(D,{children:[e.jsx(E,{children:"Screen Time · iPhone"}),e.jsxs(Q,{children:["Where the ",e.jsx(q,{children:"hours"})," went"]}),e.jsxs(C,{children:["Last ",i.length," days. Data through"," ",new Date(r.through??r.updated).toLocaleString(void 0,{month:"short",day:"numeric",hour:"numeric",minute:"2-digit"}),"."]}),e.jsxs(G,{children:[e.jsxs(L,{children:[e.jsx(P,{children:k(h.date)}),e.jsx(R,{children:j(h.total)}),u&&e.jsxs(B,{children:[h.pickups," pickups"]})]}),e.jsxs(L,{children:[e.jsx(P,{children:"7-day average"}),e.jsx(R,{children:j(A(d))}),w!==null&&e.jsxs(B,{children:[w>=0?"▲":"▼"," ",Math.abs(Math.round(w*100)),"% vs prior week"]})]}),e.jsxs(L,{children:[e.jsxs(P,{children:[i.length,"-day average"]}),e.jsx(R,{children:j(A(i.map(t=>t.total)))}),e.jsxs(B,{children:[j(i.reduce((t,a)=>t+a.total,0))," total"]})]})]}),e.jsxs(T,{children:[e.jsx(H,{children:"Daily total"}),e.jsx(O,{children:"Tap a day to see its breakdown."}),e.jsx(W,{items:i.map(t=>({key:t.date,value:t.total,label:k(t.date,{month:"numeric",day:"numeric"}),tip:`${k(t.date)} · ${j(t.total)}`})),selectedKey:h.date,onSelect:S,labelEvery:Math.ceil(i.length/8)})]}),e.jsxs(U,{children:[e.jsxs(T,{children:[e.jsxs(H,{children:["By hour · ",k(h.date)]}),e.jsx(W,{items:h.hours.map((t,a)=>({key:a,value:t,label:N(a),tip:`${N(a)} · ${j(t)}`})),labelEvery:6,height:140})]}),e.jsxs(T,{children:[e.jsxs(J,{children:[e.jsx(H,{children:"Top apps"}),e.jsx(X,{role:"tablist",children:[["day","Day"],["7","7d avg"],["30","30d avg"]].map(([t,a])=>e.jsx(Y,{type:"button",role:"tab","aria-selected":x===t,$active:x===t,onClick:()=>v(t),children:a},t))})]}),e.jsxs(ee,{children:[$.map(t=>e.jsxs(te,{children:[e.jsx(re,{title:t.name,children:t.name}),e.jsx(ne,{children:e.jsx(se,{style:{width:`${t.secs/$[0].secs*100}%`}})}),e.jsx(ae,{children:j(t.secs)})]},t.name)),!$.length&&e.jsx(O,{children:"No app data for this day."})]})]})]}),e.jsxs(oe,{children:[e.jsx("summary",{children:"Table view"}),e.jsxs(ie,{children:[e.jsx("thead",{children:e.jsxs("tr",{children:[e.jsx("th",{children:"Date"}),e.jsx("th",{children:"Total"}),u&&e.jsx("th",{children:"Pickups"}),e.jsx("th",{children:"Top app"})]})}),e.jsx("tbody",{children:[...i].reverse().map(t=>e.jsxs("tr",{children:[e.jsx("td",{children:k(t.date)}),e.jsx("td",{children:j(t.total)}),u&&e.jsx("td",{children:t.pickups}),e.jsx("td",{children:t.apps[0]?.name??"—"})]},t.date))})]})]})]})};function W({items:r,selectedKey:l,onSelect:g,labelEvery:M=1,height:b=180}){const[S,x]=p.useState(null),[v,i]=p.useState(600),h=p.useRef(null);p.useEffect(()=>{const o=h.current;if(!o)return;const c=new ResizeObserver(([f])=>i(Math.max(200,f.contentRect.width)));return c.observe(o),()=>c.disconnect()},[]);const $=22,d=8,m=b-$-d,w=Math.max(...r.map(o=>o.value),1),u=v/r.length,t=Math.max(2,Math.min(u-2,22)),a=r.find(o=>o.key===S);return e.jsxs(Z,{ref:h,children:[e.jsxs("svg",{viewBox:`0 0 ${v} ${b}`,width:v,height:b,role:"img","aria-label":"Bar chart",children:[e.jsx("line",{x1:"0",x2:v,y1:d+m,y2:d+m,stroke:s.border}),r.map((o,c)=>{const f=o.value/w*m,y=c*u+(u-t)/2,V=l!==void 0&&o.key!==l,z=Math.min(4,t/2,f);return e.jsxs("g",{tabIndex:g?0:-1,style:{cursor:g?"pointer":"default",outline:"none"},onPointerEnter:()=>x(o.key),onPointerLeave:()=>x(null),onFocus:()=>x(o.key),onBlur:()=>x(null),onClick:()=>g?.(o.key),onKeyDown:F=>F.key==="Enter"&&g?.(o.key),children:[e.jsx("rect",{x:c*u,y:0,width:u,height:d+m,fill:"transparent"}),f>0&&e.jsx("path",{d:`M${y},${d+m} V${d+m-f+z} Q${y},${d+m-f} ${y+z},${d+m-f} H${y+t-z} Q${y+t},${d+m-f} ${y+t},${d+m-f+z} V${d+m} Z`,fill:s.accent,opacity:S===o.key?1:V?.4:.9}),c%M===0&&e.jsx("text",{x:c*u+u/2,y:b-6,textAnchor:"middle",fontSize:"11",fill:s.faint,children:o.label})]},o.key)})]}),a&&e.jsx(_,{style:{left:`${(r.indexOf(a)+.5)/r.length*100}%`},children:a.tip})]})}const D=n.main`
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
`,q=n.span`
  color: ${s.accent};
`,C=n.p`
  margin: 0.9rem 0 0;
  color: ${s.muted};
  line-height: 1.85;
`,G=n.div`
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
`,U=n.div`
  display: grid;
  gap: 1rem;
  grid-template-columns: 1fr;

  ${T} {
    margin: 0;
  }

  @media (min-width: 820px) {
    grid-template-columns: 1fr 1fr;
  }
`,Z=n.div`
  position: relative;
  margin-top: 0.6rem;

  svg {
    display: block;
    overflow: visible;
  }
`,_=n.div`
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
  /* Narrow: name and minutes on one line, full-width bar underneath, so the
     bar isn't squeezed to a sliver between two fixed columns. */
  grid-template-columns: minmax(0, 1fr) auto;
  grid-template-areas: "name value" "track track";
  align-items: center;
  gap: 0.3rem 0.7rem;
  font-size: 0.88rem;

  @media (min-width: 520px) {
    grid-template-columns: minmax(0, 7.5rem) 1fr 4.2rem;
    grid-template-areas: "name track value";
    gap: 0.7rem;
  }
`,re=n.span`
  grid-area: name;
  color: ${s.text};
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`,ne=n.div`
  grid-area: track;
  height: 8px;
  border-radius: 4px;
  background: ${s.surfaceAlt};
  overflow: hidden;
`,se=n.div`
  height: 100%;
  border-radius: 4px;
  background: ${s.accent};
`,ae=n.span`
  grid-area: value;
  color: ${s.muted};
  text-align: right;
  font-variant-numeric: tabular-nums;
`,oe=n.details`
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
`;export{ce as default};
