import"./auth-C9w64nOX.js";import{i as f,s as d,e as c}from"./admin-shell-DTl6xwT-.js";import{u as g,l as k}from"./products-CfOQTf_z.js";if(f("quick-stock")){const o=document.getElementById("stock-search"),a=document.getElementById("stock-table-body"),i=document.getElementById("save-all-stock-btn"),s=new Map,u=e=>{const n=Number(e||0);return n===0?'<span class="c-admin-badge c-admin-badge--danger">Out of Stock</span>':n<=2?'<span class="c-admin-badge c-admin-badge--warn">Low Stock</span>':'<span class="c-admin-badge c-admin-badge--ok">In Stock</span>'},l=()=>{const e=((o==null?void 0:o.value)||"").trim().toLowerCase(),n=k().filter(t=>!(t.category==="service"||e&&!`${t.name} ${t.brand||""}`.toLowerCase().includes(e)));if(!n.length){a.innerHTML='<tr><td colspan="6" class="text-center text-gray-500 py-6">No matching items.</td></tr>';return}a.innerHTML=n.map(t=>{const r=s.has(t.slug)?s.get(t.slug):Number(t.stock??0);return`
          <tr>
            <td><strong>${c(t.name)}</strong></td>
            <td style="text-transform:capitalize;">${c(t.category)}</td>
            <td>${c(t.conditionGrade||t.condition||"—")}</td>
            <td>₹${Number(t.price||0).toLocaleString("en-IN")}</td>
            <td>
              <input
                type="number"
                min="0"
                class="c-admin-field__input"
                style="width: 96px; min-height: 40px;"
                value="${r}"
                data-stock-input="${c(t.slug)}"
                aria-label="Stock for ${c(t.name)}"
              >
            </td>
            <td data-status-cell="${c(t.slug)}">${u(r)}</td>
          </tr>`}).join("")};a==null||a.addEventListener("input",e=>{const n=e.target.closest("[data-stock-input]");if(!n)return;const t=n.dataset.stockInput,r=Math.max(0,Math.floor(Number(n.value)||0));s.set(t,r);const m=a.querySelector(`[data-status-cell="${t}"]`);m&&(m.innerHTML=u(r))}),a==null||a.addEventListener("keydown",async e=>{const n=e.target.closest("[data-stock-input]");if(!n||e.key!=="Enter")return;e.preventDefault();const t=n.dataset.stockInput,r=Math.max(0,Math.floor(Number(n.value)||0));await g(t,r,{exportFile:!0}),s.delete(t),d("Stock updated!","success")}),i==null||i.addEventListener("click",async()=>{if(s.size===0){d("No stock numbers were changed.","info");return}i.disabled=!0;try{let e=0;for(const[n,t]of s.entries())await g(n,t,{exportFile:!0}),e+=1;s.clear(),d(`Saved stock for ${e} item(s)!`,"success"),l()}catch(e){d(e.message||"Could not save stock changes.","error")}finally{i.disabled=!1}}),o==null||o.addEventListener("input",l),l()}
