import"./auth-C9w64nOX.js";import{i,e as d}from"./admin-shell-DTl6xwT-.js";import{o as m}from"./product-form-1SxJPsEt.js";import{l as g}from"./products-CfOQTf_z.js";var c;if(i("dashboard")){const s=()=>{const e=g(),l=e.filter(t=>t.category==="laptop"),a=e.filter(t=>t.category==="accessory"),r=e.filter(t=>t.category==="service");document.getElementById("stat-laptops").textContent=String(l.length),document.getElementById("stat-accessories").textContent=String(a.length),document.getElementById("stat-services").textContent=String(r.length);const o=e.filter(t=>t.category!=="service"&&Number(t.stock)<=2),n=document.getElementById("low-stock-list");o.length===0?n.innerHTML='<p class="text-sm text-success m-0">All products have healthy stock levels.</p>':n.innerHTML=`
        <ul class="space-y-2 m-0">
          ${o.map(t=>`
            <li class="flex items-center justify-between p-2 border border-gray-200 rounded-lg">
              <span class="font-medium text-sm">${d(t.name)}</span>
              <span class="c-admin-badge ${Number(t.stock)===0?"c-admin-badge--danger":"c-admin-badge--warn"}">
                ${Number(t.stock)===0?"Out of stock":`${Number(t.stock)} left`}
              </span>
            </li>`).join("")}
        </ul>`};(c=document.getElementById("dash-add-product"))==null||c.addEventListener("click",()=>{m(null,s)}),s()}
