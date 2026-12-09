import{s as C,a as H}from"./products-CfOQTf_z.js";import{e as s,s as h}from"./admin-shell-DTl6xwT-.js";function D({title:e,bodyHtml:n,footerHtml:i="",onMount:c}){const a=document.createElement("dialog");a.className="c-admin-modal",a.setAttribute("aria-modal","true"),a.innerHTML=`
    <div class="c-admin-modal__head">
      <h2 class="heading-3 m-0">${s(e)}</h2>
      <button type="button" class="c-admin-btn c-admin-btn--outline c-admin-btn--sm" data-modal-close aria-label="Close dialog">Close</button>
    </div>
    <div class="c-admin-modal__body">${n}</div>
    ${i?`<div class="c-admin-modal__foot">${i}</div>`:""}
  `,document.body.appendChild(a);const r=()=>{a.open&&a.close(),a.remove()};return a.querySelectorAll("[data-modal-close]").forEach(d=>{d.addEventListener("click",r)}),a.addEventListener("cancel",d=>{d.preventDefault(),r()}),a.showModal(),c==null||c(a,r),{dialog:a,close:r}}function Q({title:e="Please Confirm",message:n,confirmLabel:i="Confirm",danger:c=!0,onConfirm:a}){return D({title:e,bodyHtml:`<p class="text-base m-0">${s(n)}</p>`,footerHtml:`
      <button type="button" class="c-admin-btn c-admin-btn--outline" data-modal-close>Cancel</button>
      <button type="button" class="c-admin-btn ${c?"c-admin-btn--danger":"c-admin-btn--primary"}" data-confirm-ok>${s(i)}</button>
    `,onMount:(r,d)=>{const m=r.querySelector("[data-confirm-ok]");m==null||m.addEventListener("click",async()=>{m.disabled=!0,m.textContent="Working...";try{await(a==null?void 0:a()),d()}finally{m.disabled=!1}})}})}const U=5*1024*1024;function z(e){if(!e)throw new Error("No image file selected.");if(!e.type||!e.type.startsWith("image/"))throw new Error("Please choose an image file (JPG, PNG, or WebP).");if(e.size>U)throw new Error("Image is larger than 5 MB. Please pick a smaller photo.")}function W(e){return new Promise((n,i)=>{const c=new Image;c.onload=()=>n(c),c.onerror=()=>i(new Error("Could not read image file.")),c.src=e})}function K(e){return new Promise((n,i)=>{const c=new FileReader;c.onload=()=>n(c.result),c.onerror=()=>i(new Error("Failed to read image file.")),c.readAsDataURL(e)})}function R(e){const n=e.split(",")[1]||"";return Math.ceil(n.length*3/4)}async function N(e,n=150,i=800,c){let a=e;typeof e!="string"&&(z(e),a=await K(e)),c==null||c(25);const r=await W(a);let d=r.naturalWidth||r.width||i,m=r.naturalHeight||r.height||Math.round(i*3/4);d>i&&(m=Math.round(m*i/d),d=i);const f=document.createElement("canvas");f.width=d,f.height=m;const v=f.getContext("2d");v.fillStyle="#FFFFFF",v.fillRect(0,0,d,m),v.drawImage(r,0,0,d,m),c==null||c(60);let l=.85,o=f.toDataURL("image/webp",l);const p=n*1024;for(;R(o)>p&&l>.25;)l=Number((l-.1).toFixed(2)),o=f.toDataURL("image/webp",l);return c==null||c(100),{dataUrl:o,sizeKB:Math.round(R(o)/1024),width:d,height:m}}async function j(e,n=40){return await N(e,n,300)}function Y(e,n={}){const i={main:n.main||"",thumbnail:n.thumbnail||"",gallery:Array.isArray(n.gallery)?[...n.gallery]:[]};return(()=>{e.innerHTML=`
      <div class="c-admin-dropzone" tabindex="0" role="button" aria-label="Upload product photos">
        <p class="font-medium text-primary mb-1">Click or drop product photos here</p>
        <p class="text-xs text-gray-500 m-0">First photo becomes the main image. Up to 6 photos total (auto-resized for fast loading).</p>
        <input type="file" accept="image/*" multiple hidden data-image-input>
      </div>
      <div class="text-xs text-gray-500 mt-2" data-upload-status></div>
      <div class="c-admin-thumbs" data-thumbs></div>
    `;const a=e.querySelector(".c-admin-dropzone"),r=e.querySelector("[data-image-input]"),d=e.querySelector("[data-upload-status]"),m=e.querySelector("[data-thumbs]"),f=()=>{const l=[];i.main&&l.push({kind:"main",src:i.main,label:"Main"}),i.gallery.forEach((o,p)=>l.push({kind:"gallery",index:p,src:o,label:`Photo ${p+2}`})),m.innerHTML=l.map(o=>`
          <div class="c-admin-thumb">
            <img src="${s(o.src)}" alt="${s(o.label)}">
            <button
              type="button"
              class="c-admin-thumb__remove"
              data-remove-kind="${s(o.kind)}"
              data-remove-index="${s(o.index??"")}"
              aria-label="Remove ${s(o.label)}"
            >×</button>
          </div>`).join(""),m.querySelectorAll(".c-admin-thumb__remove").forEach(o=>{o.addEventListener("click",()=>{o.dataset.removeKind==="main"?(i.main=i.gallery.shift()||"",i.thumbnail=""):i.gallery.splice(Number(o.dataset.removeIndex),1),f()})})},v=async l=>{const o=Array.from(l||[]);if(o.length){for(const p of o){if(i.main&&i.gallery.length>=5){h("Maximum 6 photos per product.","warning");break}try{d.textContent=`Compressing ${p.name}...`;const _=await N(p,150,800,S=>{d.textContent=`Optimizing ${p.name} (${S}%)...`});if(i.main)i.gallery.push(_.dataUrl);else{i.main=_.dataUrl;const S=await j(_.dataUrl,40);i.thumbnail=S.dataUrl}d.textContent=`Added ${p.name} (${_.sizeKB} KB)`}catch(_){d.textContent="",h(_.message||`Could not add ${p.name}`,"error")}}f()}};a.addEventListener("click",()=>r.click()),a.addEventListener("keydown",l=>{(l.key==="Enter"||l.key===" ")&&(l.preventDefault(),r.click())}),r.addEventListener("change",l=>v(l.target.files)),a.addEventListener("dragover",l=>{l.preventDefault(),a.classList.add("is-dragover")}),a.addEventListener("dragleave",()=>a.classList.remove("is-dragover")),a.addEventListener("drop",l=>{l.preventDefault(),a.classList.remove("is-dragover"),v(l.dataTransfer.files)}),f()})(),{getImages:()=>({main:i.main,thumbnail:i.thumbnail||i.main,gallery:[...i.gallery]})}}const O=["Student","Office","Coding","Gaming","Business"],A=["Charger","Bag","Mouse","Keyboard","RAM","SSD","Cooling Pad","Hub"],V=["RAM Upgrade","SSD Upgrade","Windows Install","Cleaning","Trade-in","Repair"];function Z(e=null,n){const i=!!e,c=(e==null?void 0:e.category)||"laptop",a=(e==null?void 0:e.specifications)||{},r=!!a.type&&!A.includes(a.type),d=r?"__custom__":a.type||A[0],m=new Set((e==null?void 0:e.useCases)||[]),{dialog:f,close:v}=D({title:i?`Edit: ${e.name}`:"Add New Product",bodyHtml:`
      <form id="admin-product-form" novalidate>
        <div class="c-admin-form-grid c-admin-form-grid--2 mb-4">
          <div class="c-admin-field">
            <label class="c-admin-field__label" for="pf-category">Product Type</label>
            <select id="pf-category" name="category" class="c-admin-field__select">
              <option value="laptop" ${c==="laptop"?"selected":""}>Laptop</option>
              <option value="accessory" ${c==="accessory"?"selected":""}>Accessory</option>
              <option value="service" ${c==="service"?"selected":""}>Repair / Upgrade Service</option>
            </select>
          </div>
          <div class="c-admin-field">
            <label class="c-admin-field__label" for="pf-name">Product Name *</label>
            <input id="pf-name" name="name" type="text" class="c-admin-field__input" required value="${s((e==null?void 0:e.name)||"")}" placeholder="e.g., HP 15s-eq2144au">
          </div>
        </div>

        <div class="c-admin-form-grid c-admin-form-grid--3 mb-4">
          <div class="c-admin-field">
            <label class="c-admin-field__label" for="pf-price">Selling Price (₹) *</label>
            <input id="pf-price" name="price" type="number" min="0" class="c-admin-field__input" required value="${(e==null?void 0:e.price)??""}">
          </div>
          <div class="c-admin-field" data-section="non-service">
            <label class="c-admin-field__label" for="pf-stock">Stock Available *</label>
            <input id="pf-stock" name="stock" type="number" min="0" class="c-admin-field__input" value="${(e==null?void 0:e.stock)??1}">
          </div>
          <div class="c-admin-field" data-section="laptop-only">
            <label class="c-admin-field__label" for="pf-condition">Condition</label>
            <select id="pf-condition" name="conditionGrade" class="c-admin-field__select">
              <option value="Excellent" ${((e==null?void 0:e.conditionGrade)||"")==="Excellent"?"selected":""}>Excellent</option>
              <option value="Good" ${((e==null?void 0:e.conditionGrade)||"")==="Good"?"selected":""}>Good</option>
              <option value="Fair" ${((e==null?void 0:e.conditionGrade)||"")==="Fair"?"selected":""}>Fair</option>
            </select>
          </div>
        </div>

        <div class="c-admin-form-grid c-admin-form-grid--3 mb-4" data-section="laptop-only">
          <div class="c-admin-field">
            <label class="c-admin-field__label" for="pf-brand">Brand</label>
            <input id="pf-brand" name="brand" type="text" class="c-admin-field__input" value="${s((e==null?void 0:e.brand)||"")}" placeholder="HP, Dell, Lenovo...">
          </div>
          <div class="c-admin-field">
            <label class="c-admin-field__label" for="pf-model">Model</label>
            <input id="pf-model" name="model" type="text" class="c-admin-field__input" value="${s((e==null?void 0:e.model)||"")}">
          </div>
          <div class="c-admin-field">
            <label class="c-admin-field__label" for="pf-warranty">Warranty (Months)</label>
            <input id="pf-warranty" name="warrantyMonths" type="number" min="0" class="c-admin-field__input" value="${(e==null?void 0:e.warrantyMonths)??6}">
          </div>
        </div>

        <!-- Laptop Specs -->
        <div data-section="laptop-only" class="mb-4">
          <h3 class="font-semibold text-primary mb-3">Laptop Specifications</h3>
          <div class="c-admin-form-grid c-admin-form-grid--3 mb-3">
            <div class="c-admin-field"><label class="c-admin-field__label">Processor</label><input name="spec_processor" class="c-admin-field__input" value="${s(a.processor||"")}" placeholder="Intel Core i5 / Ryzen 5"></div>
            <div class="c-admin-field"><label class="c-admin-field__label">RAM</label><input name="spec_ram" class="c-admin-field__input" value="${s(a.ram||"")}" placeholder="8 GB DDR4"></div>
            <div class="c-admin-field"><label class="c-admin-field__label">Storage</label><input name="spec_storage" class="c-admin-field__input" value="${s(a.storage||"")}" placeholder="512 GB SSD"></div>
            <div class="c-admin-field"><label class="c-admin-field__label">Graphics</label><input name="spec_graphics" class="c-admin-field__input" value="${s(a.graphics||"")}" placeholder="Integrated"></div>
            <div class="c-admin-field"><label class="c-admin-field__label">Screen</label><input name="spec_display" class="c-admin-field__input" value="${s(a.display||"")}" placeholder="15.6&quot; FHD"></div>
            <div class="c-admin-field"><label class="c-admin-field__label">Operating System</label><input name="spec_os" class="c-admin-field__input" value="${s(a.os||"Windows 11 Home")}"></div>
            <div class="c-admin-field"><label class="c-admin-field__label">Battery</label><input name="spec_battery" class="c-admin-field__input" value="${s(a.battery||"")}" placeholder="41 Wh"></div>
            <div class="c-admin-field"><label class="c-admin-field__label">Weight</label><input name="spec_weight" class="c-admin-field__input" value="${s(a.weight||"")}" placeholder="1.69 kg"></div>
            <div class="c-admin-field"><label class="c-admin-field__label">Ports (comma separated)</label><input name="spec_ports" class="c-admin-field__input" value="${s(Array.isArray(a.ports)?a.ports.join(", "):a.ports||"")}"></div>
            <div class="c-admin-field"><label class="c-admin-field__label">Webcam</label><input name="spec_webcam" class="c-admin-field__input" value="${s(a.webcam||"")}" placeholder="720p HD"></div>
            <div class="c-admin-field"><label class="c-admin-field__label">Keyboard</label><input name="spec_keyboard" class="c-admin-field__input" value="${s(a.keyboard||"")}" placeholder="Backlit"></div>
            <div class="c-admin-field"><label class="c-admin-field__label">Color</label><input name="spec_color" class="c-admin-field__input" value="${s(a.color||"")}" placeholder="Silver"></div>
          </div>
          <div class="c-admin-field">
            <span class="c-admin-field__label">Best For</span>
            <div class="c-admin-check-group">
              ${O.map(l=>`
                <label class="c-admin-check">
                  <input type="checkbox" name="useCases" value="${l}" ${m.has(l)?"checked":""}>
                  <span>${l}</span>
                </label>`).join("")}
            </div>
          </div>
        </div>

        <!-- Accessory Fields -->
        <div data-section="accessory-only" class="mb-4">
          <div class="c-admin-form-grid c-admin-form-grid--2">
            <div class="c-admin-field">
              <label class="c-admin-field__label" for="pf-accessory-type">Accessory Type</label>
              <select id="pf-accessory-type" name="accessoryType" class="c-admin-field__select">
                ${A.map(l=>`<option value="${s(l)}" ${d===l?"selected":""}>${s(l)}</option>`).join("")}
                <option value="__custom__" ${d==="__custom__"?"selected":""}>Other (Enter manually)</option>
              </select>
              <input
                id="pf-accessory-custom-type"
                name="accessoryCustomType"
                type="text"
                class="c-admin-field__input mt-2"
                value="${s(r?a.type:"")}"
                placeholder="Enter accessory type (e.g., Laptop Stand, Dock)"
                ${d==="__custom__"?"":"hidden"}
              >
            </div>
            <div class="c-admin-field">
              <label class="c-admin-field__label">Brand</label>
              <input name="acc_brand" class="c-admin-field__input" value="${s((e==null?void 0:e.brand)||"Laptop Shop")}">
            </div>
            <div class="c-admin-field">
              <label class="c-admin-field__label">Compatibility</label>
              <input name="acc_compatibility" class="c-admin-field__input" value="${s(a.compatibility||"")}" placeholder="e.g., 15-inch laptops / USB-C">
            </div>
            <div class="c-admin-field">
              <label class="c-admin-field__label">Warranty (Months)</label>
              <input name="acc_warranty" type="number" min="0" class="c-admin-field__input" value="${(e==null?void 0:e.warrantyMonths)??6}">
            </div>
          </div>
        </div>

        <!-- Service Fields -->
        <div data-section="service-only" class="mb-4">
          <div class="c-admin-form-grid c-admin-form-grid--2">
            <div class="c-admin-field">
              <label class="c-admin-field__label">Service Type</label>
              <select name="serviceType" class="c-admin-field__select">
                ${V.map(l=>`<option value="${l}" ${a.type===l?"selected":""}>${l}</option>`).join("")}
              </select>
            </div>
            <div class="c-admin-field">
              <label class="c-admin-field__label">Estimated Duration</label>
              <input name="service_duration" class="c-admin-field__input" value="${s(a.duration||"")}" placeholder="e.g., 2 hours">
            </div>
          </div>
        </div>

        <div class="c-admin-field mb-4">
          <label class="c-admin-field__label" for="pf-desc">Short Description</label>
          <textarea id="pf-desc" name="description" class="c-admin-field__textarea">${s((e==null?void 0:e.description)||"")}</textarea>
        </div>

        <div class="c-admin-field mb-4" data-section="non-service">
          <label class="c-admin-check">
            <input type="checkbox" name="featured" ${e!=null&&e.featured?"checked":""}>
            <span>Show in Homepage Featured Section</span>
          </label>
        </div>

        <div data-section="non-service">
          <span class="c-admin-field__label block mb-2">Product Photos</span>
          <div id="pf-uploader"></div>
        </div>
      </form>
    `,footerHtml:`
      <button type="button" class="c-admin-btn c-admin-btn--outline" data-modal-close>Cancel</button>
      <button type="submit" form="admin-product-form" class="c-admin-btn c-admin-btn--primary" id="pf-save-btn">Save Product</button>
    `,onMount:l=>{const o=l.querySelector("#admin-product-form"),p=l.querySelector("#pf-category"),_=l.querySelector("#pf-uploader"),S=Y(_,(e==null?void 0:e.images)||{}),L=()=>{const y=p.value;l.querySelectorAll('[data-section="laptop-only"]').forEach(t=>{t.hidden=y!=="laptop"}),l.querySelectorAll('[data-section="accessory-only"]').forEach(t=>{t.hidden=y!=="accessory"}),l.querySelectorAll('[data-section="service-only"]').forEach(t=>{t.hidden=y!=="service"}),l.querySelectorAll('[data-section="non-service"]').forEach(t=>{t.hidden=y==="service"})};p.addEventListener("change",L),L();const w=l.querySelector("#pf-accessory-type"),E=l.querySelector("#pf-accessory-custom-type"),G=()=>{if(!w||!E)return;const y=w.value==="__custom__";E.hidden=!y,y&&!E.value.trim()&&E.focus()};w==null||w.addEventListener("change",G),o.addEventListener("submit",async y=>{var T,F,B;y.preventDefault();const t=new FormData(o),M=t.get("category"),u=String(t.get("name")||"").trim();if(!u){h("Please enter a product name.","error"),(T=l.querySelector("#pf-name"))==null||T.focus();return}const g=Number(t.get("price"));if(Number.isNaN(g)||g<0){h("Please enter a valid price.","error"),(F=l.querySelector("#pf-price"))==null||F.focus();return}let k;if(M==="laptop"){const b=String(t.get("spec_ports")||"");k={...e||{},_originalSlug:(e==null?void 0:e.slug)||null,slug:(e==null?void 0:e.slug)||C(u),name:u,category:"laptop",brand:String(t.get("brand")||"").trim()||"Laptop Shop",model:String(t.get("model")||"").trim(),price:g,currency:"INR",condition:t.get("conditionGrade")||"Good",conditionGrade:t.get("conditionGrade")||"Good",warrantyMonths:Number(t.get("warrantyMonths")||6),stock:Math.max(0,Number(t.get("stock")||0)),specifications:{processor:String(t.get("spec_processor")||"").trim(),ram:String(t.get("spec_ram")||"").trim(),storage:String(t.get("spec_storage")||"").trim(),graphics:String(t.get("spec_graphics")||"").trim(),display:String(t.get("spec_display")||"").trim(),os:String(t.get("spec_os")||"").trim(),battery:String(t.get("spec_battery")||"").trim(),weight:String(t.get("spec_weight")||"").trim(),ports:b?b.split(",").map($=>$.trim()).filter(Boolean):[],webcam:String(t.get("spec_webcam")||"").trim(),keyboard:String(t.get("spec_keyboard")||"").trim(),color:String(t.get("spec_color")||"").trim()},useCases:t.getAll("useCases"),images:S.getImages(),featured:!!t.get("featured"),description:String(t.get("description")||"").trim()}}else if(M==="accessory"){const b=t.get("accessoryType"),$=b==="__custom__"?String(t.get("accessoryCustomType")||"").trim():String(b||"").trim();if(!$){h("Please enter an accessory type.","error"),(B=l.querySelector("#pf-accessory-custom-type"))==null||B.focus();return}k={...e||{},_originalSlug:(e==null?void 0:e.slug)||null,slug:(e==null?void 0:e.slug)||C(u),name:u,category:"accessory",brand:String(t.get("acc_brand")||"Laptop Shop").trim(),price:g,currency:"INR",condition:"New",warrantyMonths:Number(t.get("acc_warranty")||6),stock:Math.max(0,Number(t.get("stock")||0)),specifications:{...(e==null?void 0:e.specifications)||{},type:$,compatibility:String(t.get("acc_compatibility")||"").trim()},images:S.getImages(),featured:!!t.get("featured"),description:String(t.get("description")||"").trim()}}else k={...e||{},_originalSlug:(e==null?void 0:e.slug)||null,slug:(e==null?void 0:e.slug)||C(u),name:u,category:"service",price:g,currency:"INR",stock:999,specifications:{type:t.get("serviceType"),duration:String(t.get("service_duration")||"").trim(),description:String(t.get("description")||"").trim()},featured:!1,description:String(t.get("description")||"").trim()};const q=l.querySelector("#pf-save-btn");q.disabled=!0;try{const{product:b,saveResult:$}=await H(k,{exportFile:!0}),I=$.method==="folder"?"Saved directly to your shop folder!":"Saved! Product file downloaded to your Downloads folder.";h(`${b.name}: ${I}`,"success"),v(),n==null||n(b)}catch(b){h(b.message||"Could not save product.","error")}finally{q.disabled=!1}})}});return f}export{Q as a,Z as o};
