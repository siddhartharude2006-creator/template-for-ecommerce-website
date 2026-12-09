import{r as _,e as k}from"./auth-C9w64nOX.js";function E(e){return String(e??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;")}let b=null;function U(){return typeof window<"u"&&typeof window.showDirectoryPicker=="function"}function w(){return b!==null}async function A(){if(!U())throw new Error("Folder saving is not supported in this browser. Files will download instead.");return b=await window.showDirectoryPicker({mode:"readwrite"}),b}async function S(e,t){const n=e.replace(/^\/+/,"").split("/").filter(Boolean),o=n.pop();let a=b;for(const d of n)a=await a.getDirectoryHandle(d,{create:!0});const u=await(await a.getFileHandle(o,{create:!0})).createWritable();await u.write(t),await u.close()}function C(e,t,n="application/octet-stream"){const o=t instanceof Blob?t:new Blob([t],{type:n}),a=URL.createObjectURL(o),i=document.createElement("a");i.href=a,i.download=e,document.body.appendChild(i),i.click(),document.body.removeChild(i),setTimeout(()=>URL.revokeObjectURL(a),1e3)}async function L(e,t,n="application/json"){const o=e.split("/").pop();if(b)try{return await S(e,t),{method:"folder",path:e,fileName:o}}catch(a){console.warn("Folder write failed, falling back to download:",a)}return C(o,t,n),{method:"download",path:e,fileName:o}}async function H(e,t){const n=JSON.stringify(t,null,2)+`
`;return await L(e,n,"application/json")}const B=(()=>{const e=new Uint32Array(256);for(let t=0;t<256;t++){let n=t;for(let o=0;o<8;o++)n=n&1?3988292384^n>>>1:n>>>1;e[t]=n>>>0}return e})();function D(e){let t=4294967295;for(let n=0;n<e.length;n++)t=B[(t^e[n])&255]^t>>>8;return(t^4294967295)>>>0}function $(e){const t=new TextEncoder,n=[],o=[];let a=0;for(const m of e){const c=t.encode(m.name),f=m.content instanceof Uint8Array?m.content:t.encode(String(m.content)),h=D(f),p=new Uint8Array(30+c.length),l=new DataView(p.buffer);l.setUint32(0,67324752,!0),l.setUint16(4,20,!0),l.setUint16(6,2048,!0),l.setUint16(8,0,!0),l.setUint16(10,0,!0),l.setUint16(12,0,!0),l.setUint32(14,h,!0),l.setUint32(18,f.length,!0),l.setUint32(22,f.length,!0),l.setUint16(26,c.length,!0),l.setUint16(28,0,!0),p.set(c,30),n.push(p,f);const s=new Uint8Array(46+c.length),r=new DataView(s.buffer);r.setUint32(0,33639248,!0),r.setUint16(4,20,!0),r.setUint16(6,20,!0),r.setUint16(8,2048,!0),r.setUint16(10,0,!0),r.setUint16(12,0,!0),r.setUint16(14,0,!0),r.setUint32(16,h,!0),r.setUint32(20,f.length,!0),r.setUint32(24,f.length,!0),r.setUint16(28,c.length,!0),r.setUint16(30,0,!0),r.setUint16(32,0,!0),r.setUint16(34,0,!0),r.setUint16(36,0,!0),r.setUint32(38,0,!0),r.setUint32(42,a,!0),s.set(c,46),o.push(s),a+=p.length+f.length}const i=o.reduce((m,c)=>m+c.length,0),u=new Uint8Array(22),d=new DataView(u.buffer);return d.setUint32(0,101010256,!0),d.setUint16(4,0,!0),d.setUint16(6,0,!0),d.setUint16(8,e.length,!0),d.setUint16(10,e.length,!0),d.setUint32(12,i,!0),d.setUint32(16,a,!0),d.setUint16(20,0,!0),new Blob([...n,...o,u],{type:"application/zip"})}async function O(e){const t=new Uint8Array(e),n=new DataView(e),o=new TextDecoder,a=[];let i=0;for(;i+30<=t.length&&n.getUint32(i,!0)===67324752;){const d=n.getUint16(i+8,!0),m=n.getUint32(i+18,!0),c=n.getUint16(i+26,!0),f=n.getUint16(i+28,!0),h=i+30,p=o.decode(t.slice(h,h+c)),l=h+c+f,s=l+m,r=t.slice(l,s);let g="";if(d===0)g=o.decode(r);else if(d===8&&typeof DecompressionStream<"u"){const v=new DecompressionStream("deflate-raw"),x=new Blob([r]).stream().pipeThrough(v);g=await new Response(x).text()}!p.endsWith("/")&&g&&a.push({name:p,text:g}),i=s}return a}function I(){let e=document.getElementById("admin-toast-container");return e||(e=document.createElement("div"),e.id="admin-toast-container",e.className="c-admin-toasts",e.setAttribute("aria-live","polite"),document.body.appendChild(e)),e}function y(e,t="info",n=3500){const o=I(),a=document.createElement("div");a.className=`c-admin-toast c-admin-toast--${t}`,a.setAttribute("role","status");const i=document.createElement("span");i.textContent=e;const u=document.createElement("button");u.type="button",u.textContent="×",u.setAttribute("aria-label","Dismiss message"),u.style.cssText="background:transparent;border:none;color:inherit;font-size:18px;cursor:pointer;line-height:1;",u.addEventListener("click",()=>a.remove()),a.append(i,u),o.appendChild(a),n>0&&setTimeout(()=>a.remove(),n)}const N=[{id:"dashboard",label:"Dashboard",href:"/admin/dashboard.html"},{id:"products",label:"Products",href:"/admin/products.html"},{id:"quick-stock",label:"Quick Stock",href:"/admin/quick-stock.html"},{id:"pin-codes",label:"Delivery PIN Codes",href:"/admin/pin-codes.html"},{id:"content",label:"Website Text",href:"/admin/content.html"},{id:"settings",label:"Settings & Backup",href:"/admin/settings.html"}];function T(){try{const e=JSON.parse(localStorage.getItem("admin_shop_info")||"null");if(e!=null&&e.name&&e.name!=="[Shop Name]")return e.name}catch{}return"Laptop Shop"}function R(e){var l;if(!_())return!1;const t=document.getElementById("admin-shell-root");if(!t)return!0;const n=T(),o=N.map(s=>`
      <a
        href="${s.href}"
        class="c-admin-nav__link"
        ${s.id===e?'aria-current="page"':""}
      >
        <span>${s.label}</span>
      </a>`).join(""),a=document.getElementById("admin-page-content"),i=a?Array.from(a.childNodes):[];t.innerHTML=`
    <div class="c-admin-shell">
      <header class="c-admin-header" role="banner">
        <div class="c-admin-header__inner">
          <div class="c-admin-header__left">
            <button
              type="button"
              class="c-admin-header__menu-btn"
              id="admin-menu-open"
              aria-label="Open navigation menu"
              aria-expanded="false"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <line x1="3" y1="6" x2="21" y2="6"></line>
                <line x1="3" y1="12" x2="21" y2="12"></line>
                <line x1="3" y1="18" x2="21" y2="18"></line>
              </svg>
            </button>
            <a href="/admin/dashboard.html" class="c-admin-header__brand">
              <span>${E(n)} Admin</span>
            </a>
          </div>
          <div class="c-admin-header__actions">
            ${U()?`<button type="button" class="c-admin-header__btn ${w()?"c-admin-header__btn--connected":""}" id="admin-connect-folder">
                    ${w()?"Folder Connected":"Connect Shop Folder"}
                  </button>`:""}
            <a href="/index.html" target="_blank" rel="noopener" class="c-admin-header__btn">View Store</a>
            <button type="button" class="c-admin-header__btn" id="admin-logout-btn">Log Out</button>
          </div>
        </div>
      </header>

      <div class="c-admin-workspace">
        <div class="c-admin-sidebar__backdrop" id="admin-sidebar-backdrop"></div>
        <aside class="c-admin-sidebar" id="admin-sidebar" aria-label="Admin navigation">
          <div class="c-admin-sidebar__mobile-top">
            <strong>Menu</strong>
            <button type="button" class="c-admin-btn c-admin-btn--outline c-admin-btn--sm" id="admin-menu-close" aria-label="Close navigation menu">Close</button>
          </div>
          <nav class="c-admin-nav">${o}</nav>
        </aside>
        <main class="c-admin-main" id="admin-main-slot"></main>
      </div>
    </div>
  `;const u=document.getElementById("admin-main-slot");u&&i.length&&i.forEach(s=>u.appendChild(s));const d=document.getElementById("admin-sidebar"),m=document.getElementById("admin-sidebar-backdrop"),c=document.getElementById("admin-menu-open"),f=document.getElementById("admin-menu-close"),h=s=>{d==null||d.classList.toggle("is-open",s),m==null||m.classList.toggle("is-open",s),c==null||c.setAttribute("aria-expanded",String(s))};c==null||c.addEventListener("click",()=>h(!0)),f==null||f.addEventListener("click",()=>h(!1)),m==null||m.addEventListener("click",()=>h(!1)),(l=document.getElementById("admin-logout-btn"))==null||l.addEventListener("click",()=>{k(),window.location.replace("/admin/index.html")});const p=document.getElementById("admin-connect-folder");return p==null||p.addEventListener("click",async()=>{try{await A(),p.textContent="Folder Connected",p.classList.add("c-admin-header__btn--connected"),y("Shop folder connected! Changes will save straight to it.","success")}catch(s){(s==null?void 0:s.name)!=="AbortError"&&y(s.message||"Could not connect folder.","warning")}}),!0}export{L as a,H as b,$ as c,E as e,R as i,O as p,y as s,C as t};
