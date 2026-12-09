import"./auth-C9w64nOX.js";import{i as y,e,s as v}from"./admin-shell-DTl6xwT-.js";import{o as l,a as L}from"./product-form-1SxJPsEt.js";import{g as m,l as $,d as p}from"./products-CfOQTf_z.js";var u;if(y("products")){const n=document.getElementById("product-search"),o=document.getElementById("product-type-filter"),d=document.getElementById("products-table-body"),r=()=>{const a=((n==null?void 0:n.value)||"").trim().toLowerCase(),s=(o==null?void 0:o.value)||"all",i=$().filter(t=>!(s!=="all"&&t.category!==s||a&&!`${t.name} ${t.brand||""} ${t.model||""}`.toLowerCase().includes(a)));if(!i.length){d.innerHTML=`
        <tr>
          <td colspan="6" class="text-center text-gray-500 py-6">No matching products found.</td>
        </tr>`;return}d.innerHTML=i.map(t=>{const c=t.category==="service",g=c?Number(t.price)>0?`From ₹${Number(t.price).toLocaleString("en-IN")}`:"Free Estimate":`₹${Number(t.price||0).toLocaleString("en-IN")}`,f=c?"—":String(t.stock??0),b=t.conditionGrade||t.condition||"—";return`
          <tr>
            <td><strong>${e(t.name)}</strong></td>
            <td style="text-transform:capitalize;">${e(t.category)}</td>
            <td>${e(g)}</td>
            <td>${e(f)}</td>
            <td>${e(b)}</td>
            <td>
              <div class="flex gap-2">
                <button type="button" class="c-admin-btn c-admin-btn--outline c-admin-btn--sm" data-edit="${e(t.slug)}">Edit</button>
                <button type="button" class="c-admin-btn c-admin-btn--danger c-admin-btn--sm" data-delete="${e(t.slug)}">Delete</button>
              </div>
            </td>
          </tr>`}).join("")};d==null||d.addEventListener("click",a=>{const s=a.target.closest("[data-edit]");if(s){const t=m(s.dataset.edit);t&&l(t,r);return}const i=a.target.closest("[data-delete]");if(i){const t=m(i.dataset.delete);if(!t)return;L({title:"Remove Product?",message:`Are you sure you want to remove "${t.name}" from your shop?`,confirmLabel:"Yes, Remove",onConfirm:()=>{p(t.slug),v(`Removed "${t.name}".`,"info"),r()}})}}),(u=document.getElementById("btn-add-product"))==null||u.addEventListener("click",()=>{l(null,r)}),n==null||n.addEventListener("input",r),o==null||o.addEventListener("change",r),r()}
