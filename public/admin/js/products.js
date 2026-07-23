let _poFilter='all';
async function render_products(page=1){
  document.getElementById('content').innerHTML='<div class="text-center py-12 text-slate-400">Loading purchase orders...</div>';
  try{
    const statusParam=_poFilter!=='all'?'&status='+_poFilter:'';
    const res=await api('/products?page='+page+'&limit=10'+statusParam);
    const items=res.data.items,total=res.data.total;
    let h='<div class="fade">';
    h+='<div class="flex items-center justify-between mb-6">';
    h+='<h3 class="text-lg font-bold text-slate-800">Purchase Orders <span class="text-sm font-normal text-slate-400">('+total+')</span></h3>';
    h+='<div class="flex items-center gap-2">';
    h+='<button onclick="importProductsExcel()" class="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg text-sm font-medium transition-colors">Import Excel</button>';
    h+='<button onclick="exportProductsExcel()" class="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-sm font-medium transition-colors">Export Excel</button>';
    h+='<button onclick="showProductForm()" class="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm font-medium transition-colors">+ New PO</button>';
    h+='</div></div>';
    const filters=[{v:'all',l:'All'},{v:'pending',l:'Pending'},{v:'partial',l:'Partial'},{v:'delivered',l:'Delivered'}];
    h+='<div class="flex items-center gap-1 mb-4">';
    filters.forEach(f=>{
      const active=_poFilter===f.v;
      h+=`<button onclick="setPoFilter('${f.v}')" class="px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${active?'bg-blue-500 text-white':'bg-slate-100 text-slate-600 hover:bg-slate-200'}">${f.l}</button>`;
    });
    h+='</div>';
    h+='<div class="bg-white rounded-xl shadow-sm border border-slate-200"><table class="w-full text-sm"><thead><tr class="bg-slate-50 border-b border-slate-200">';
    h+='<th class="px-4 py-3 text-left text-xs font-semibold text-slate-500">Code</th>';
    h+='<th class="px-4 py-3 text-left text-xs font-semibold text-slate-500">Name</th>';
    h+='<th class="px-4 py-3 text-left text-xs font-semibold text-slate-500">Cust. PO</th>';
    h+='<th class="px-4 py-3 text-left text-xs font-semibold text-slate-500">Party</th>';
    h+='<th class="px-4 py-3 text-right text-xs font-semibold text-slate-500">Ordered</th>';
    h+='<th class="px-4 py-3 text-right text-xs font-semibold text-slate-500">Delivered</th>';
    h+='<th class="px-4 py-3 text-right text-xs font-semibold text-slate-500">Remaining</th>';
    h+='<th class="px-4 py-3 text-center text-xs font-semibold text-slate-500">Status</th>';
    h+='<th class="px-4 py-3 text-center text-xs font-semibold text-slate-500">Actions</th>';
    h+='</tr></thead><tbody>';
    if(items.length===0)h+='<tr><td colspan="9" class="px-4 py-8 text-center text-slate-400">No purchase orders found</td></tr>';
    items.forEach(p=>{
      const ordered=p.total_ordered||0;
      const delivered=p.total_delivered||0;
      const remaining=Math.max(0,ordered-delivered);
      let statusBadge='';
      if(ordered===0) statusBadge='<span class="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-500">No Items</span>';
      else if(delivered>=ordered) statusBadge='<span class="text-[10px] px-2 py-0.5 rounded-full bg-green-100 text-green-700">Delivered</span>';
      else if(delivered>0) statusBadge='<span class="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">Partial</span>';
      else statusBadge='<span class="text-[10px] px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">Pending</span>';
      const pct=ordered>0?Math.round(delivered/ordered*100):0;
      h+=`<tr class="border-b border-slate-100 hover:bg-slate-50">`;
      h+=`<td class="px-4 py-3 font-mono text-xs text-slate-600">${p.code}</td>`;
      h+=`<td class="px-4 py-3 font-medium">${p.name}</td>`;
      h+=`<td class="px-4 py-3 text-slate-500 text-xs">${p.customer_po_number||'-'}</td>`;
      h+=`<td class="px-4 py-3 text-slate-500 text-xs">${p.party_name||'-'}</td>`;
      h+=`<td class="px-4 py-3 text-right text-xs">${ordered}</td>`;
      h+=`<td class="px-4 py-3 text-right text-xs text-green-600 font-medium">${delivered}</td>`;
      h+=`<td class="px-4 py-3 text-right text-xs ${remaining>0?'text-red-600 font-medium':'text-slate-400'}">${remaining}</td>`;
      h+=`<td class="px-4 py-3 text-center">${statusBadge}`;
      if(ordered>0){
        h+=`<div class="w-full bg-slate-200 rounded-full h-1.5 mt-1"><div class="bg-green-500 h-1.5 rounded-full" style="width:${pct}%"></div></div>`;
      }
      h+=`</td>`;
      h+=`<td class="px-4 py-3 text-center">`;
      h+=`<div class="relative inline-block dropdown-wrap">`;
      h+=`<button onclick="toggleDropdown(event)" class="px-3 py-1 text-xs bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-600 font-medium transition-colors inline-flex items-center gap-1">Actions <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/></svg></button>`;
      h+=`<div class="dropdown-menu hidden absolute right-0 mt-1 w-40 bg-white border border-slate-200 rounded-lg shadow-lg z-50 py-1">`;
      h+=`<a href="#" onclick="event.preventDefault();event.stopPropagation();this.closest('.dropdown-wrap').querySelector('.dropdown-menu').classList.add('hidden');showProductDetails(${p.id})" class="block px-3 py-2 text-xs text-slate-600 hover:bg-slate-50">View Details</a>`;
      h+=`<a href="#" onclick="event.preventDefault();event.stopPropagation();this.closest('.dropdown-wrap').querySelector('.dropdown-menu').classList.add('hidden');showProductForm(${JSON.stringify(p).replace(/"/g,'&quot;')})" class="block px-3 py-2 text-xs text-slate-600 hover:bg-slate-50">Edit</a>`;
      h+=`<a href="#" onclick="event.preventDefault();event.stopPropagation();this.closest('.dropdown-wrap').querySelector('.dropdown-menu').classList.add('hidden');printProductQuotation(${p.id})" class="block px-3 py-2 text-xs text-slate-600 hover:bg-slate-50">Print PO</a>`;
      h+=`<div class="border-t border-slate-100 my-1"></div>`;
      h+=`<a href="#" onclick="event.preventDefault();event.stopPropagation();this.closest('.dropdown-wrap').querySelector('.dropdown-menu').classList.add('hidden');deleteProduct(${p.id})" class="block px-3 py-2 text-xs text-red-600 hover:bg-red-50">Delete</a>`;
      h+=`</div></div>`;
      h+=`</td></tr>`;
    });
    h+='</tbody></table></div>';
    h+=pagination(total,10,page,'render_products');
    h+='</div>';
    document.getElementById('content').innerHTML=h;
  }catch(e){document.getElementById('content').innerHTML='<div class="text-red-500 text-sm p-6">'+e.message+'</div>';}
}
function setPoFilter(val){_poFilter=val;render_products(1);}
async function showProductDetails(id){
  try{
    const res=await api('/products/'+id);
    const p=res.data;
    const meals=p.meals||[];
    let mealsHtml='';
    if(meals.length>0){
      let totalQty=0,totalCost=0,totalDelivered=0;
      meals.forEach(m=>{
        const line=m.quantity*m.unit_price;
        totalQty+=m.quantity;
        totalCost+=line;
        totalDelivered+=m.delivered_quantity||0;
        const remaining=Math.max(0,m.quantity-(m.delivered_quantity||0));
        const pct=m.quantity>0?Math.round((m.delivered_quantity||0)/m.quantity*100):0;
        mealsHtml+=`<tr class="border-t border-slate-100">
          <td class="px-3 py-2 text-xs">${m.meal_type.charAt(0).toUpperCase()+m.meal_type.slice(1)}</td>
          <td class="px-3 py-2 text-right text-xs">${m.quantity}</td>
          <td class="px-3 py-2 text-right text-xs">৳${fmt$(m.unit_price)}</td>
          <td class="px-3 py-2 text-right text-xs font-semibold">৳${fmt$(line)}</td>
          <td class="px-3 py-2 text-right text-xs text-green-600 font-medium">${m.delivered_quantity||0}</td>
          <td class="px-3 py-2 text-right text-xs ${remaining>0?'text-red-600 font-medium':'text-slate-400'}">${remaining}</td>
          <td class="px-3 py-2 text-xs">
            <div class="flex items-center gap-2">
              <div class="flex-1 bg-slate-200 rounded-full h-1.5"><div class="bg-green-500 h-1.5 rounded-full" style="width:${pct}%"></div></div>
              <span class="text-[10px] text-slate-500 w-8 text-right">${pct}%</span>
            </div>
          </td>
          <td class="px-3 py-2 text-slate-500 text-xs break-words whitespace-normal max-w-[180px]">${m.description||'-'}</td>
        </tr>`;
      });
      mealsHtml=`<table class="w-full text-sm"><thead><tr class="bg-slate-50 border-b border-slate-200">
        <th class="px-3 py-2 text-left text-xs font-semibold text-slate-500">Type</th>
        <th class="px-3 py-2 text-right text-xs font-semibold text-slate-500">Ordered</th>
        <th class="px-3 py-2 text-right text-xs font-semibold text-slate-500">Unit Price</th>
        <th class="px-3 py-2 text-right text-xs font-semibold text-slate-500">Amount</th>
        <th class="px-3 py-2 text-right text-xs font-semibold text-slate-500">Delivered</th>
        <th class="px-3 py-2 text-right text-xs font-semibold text-slate-500">Remaining</th>
        <th class="px-3 py-2 text-left text-xs font-semibold text-slate-500">Progress</th>
        <th class="px-3 py-2 text-left text-xs font-semibold text-slate-500">Description</th>
      </tr></thead><tbody>${mealsHtml}</tbody></table>
      <div class="flex justify-between items-center px-3 py-2 bg-slate-50 border-t border-slate-200 rounded-b-lg">
        <span class="text-xs text-slate-500">${meals.length} item(s), ${totalQty} total ordered, ${totalDelivered} delivered</span>
        <span class="text-sm font-bold text-slate-800">Subtotal: ৳${fmt$(totalCost)}</span>
      </div>`;
    }else{
      mealsHtml='<div class="px-3 py-4 text-center text-slate-400 text-xs">No items configured</div>';
    }
    const subtotal=p.meals_subtotal||0;
    const vat=Math.round(subtotal*p.vat_rate/100*100)/100;
    const total=subtotal+vat;
    const ordered=p.total_ordered||0;
    const delivered=p.total_delivered||0;
    const remaining=Math.max(0,ordered-delivered);
    let statusBadge='';
    if(ordered===0) statusBadge='<span class="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-500">No Items</span>';
    else if(delivered>=ordered) statusBadge='<span class="text-[10px] px-2 py-0.5 rounded-full bg-green-100 text-green-700">Fully Delivered</span>';
    else if(delivered>0) statusBadge='<span class="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">Partially Delivered</span>';
    else statusBadge='<span class="text-[10px] px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">Pending</span>';

    openModal(`<div class="p-6 max-w-3xl">
      <div class="flex items-center justify-between mb-5">
        <h3 class="text-lg font-bold text-slate-800">PO Details</h3>
        <button onclick="closeModal()" class="text-slate-400 hover:text-slate-600 text-xl">&times;</button>
      </div>
      <div class="space-y-4">
        <div class="bg-slate-50 rounded-xl p-4">
          <div class="grid grid-cols-2 gap-4">
            <div><span class="block text-[10px] font-semibold text-slate-400 uppercase">Code</span><span class="text-sm font-mono text-slate-800">${p.code}</span></div>
            <div><span class="block text-[10px] font-semibold text-slate-400 uppercase">Name</span><span class="text-sm font-medium text-slate-800">${p.name}</span></div>
            <div><span class="block text-[10px] font-semibold text-slate-400 uppercase">Customer PO</span><span class="text-sm text-slate-600">${p.customer_po_number||'-'}</span></div>
            <div><span class="block text-[10px] font-semibold text-slate-400 uppercase">Party</span><span class="text-sm text-slate-600">${p.party_name||'-'}</span></div>
            <div><span class="block text-[10px] font-semibold text-slate-400 uppercase">Unit</span><span class="text-sm text-slate-600">${p.unit}</span></div>
            <div><span class="block text-[10px] font-semibold text-slate-400 uppercase">VAT Rate</span><span class="text-sm text-slate-600">${p.vat_rate}%</span></div>
            <div><span class="block text-[10px] font-semibold text-slate-400 uppercase">Status</span><span class="text-sm">${statusBadge}</span></div>
            <div><span class="block text-[10px] font-semibold text-slate-400 uppercase">Ordered</span><span class="text-sm text-slate-600">${ordered} units</span></div>
            <div><span class="block text-[10px] font-semibold text-slate-400 uppercase">Delivered</span><span class="text-sm text-green-600 font-medium">${delivered} units</span></div>
          </div>
          ${p.description?`<div class="mt-3 pt-3 border-t border-slate-200"><span class="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Description</span><p class="text-sm text-slate-600 break-words whitespace-normal">${p.description}</p></div>`:''}
        </div>
        <div>
          <h4 class="text-xs font-bold text-slate-600 mb-2">Order Items</h4>
          <div class="border border-slate-200 rounded-lg overflow-hidden">${mealsHtml}</div>
        </div>
        <div class="bg-green-50 border border-green-200 rounded-xl p-4">
          <div class="flex justify-between text-sm text-green-700 mb-1"><span>Subtotal:</span><span>৳${fmt$(subtotal)}</span></div>
          <div class="flex justify-between text-sm text-green-700 mb-1"><span>VAT (${p.vat_rate}%):</span><span>৳${fmt$(vat)}</span></div>
          <div class="flex justify-between text-base font-bold text-green-800 border-t border-green-200 pt-1 mt-1"><span>Total (inc. VAT):</span><span>৳${fmt$(total)}</span></div>
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <button onclick="closeModal();showProductForm(${JSON.stringify(p).replace(/"/g,'&quot;')})" class="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm font-medium transition-colors">Edit PO</button>
        </div>
      </div>
    </div>`);
  }catch(e){toast(e.message,false);}
}
async function showProductForm(p=null){
  const isEdit=!!p;
  if(isEdit){
    try{const res=await api('/products/'+p.id);p=res.data;}catch(e){toast(e.message,false);return;}
  }
  let pOpts='<option value="">Select party</option>';
  try{
    const paRes=await api('/parties?page=1&limit=100');
    (paRes.data.items||[]).forEach(pa=>{pOpts+=`<option value="${pa.id}" ${isEdit&&p.party_id==pa.id?'selected':''}>${pa.name}</option>`;});
  }catch(e){}
  const mealsHtml=buildMealsSection(isEdit&&p.meals?p.meals:[]);
  openModal(`
    <div class="p-6"><div class="flex items-center justify-between mb-6"><h3 class="text-lg font-bold">${isEdit?'Edit':'New'} Purchase Order</h3><button onclick="closeModal()" class="text-slate-400 hover:text-slate-600">&times;</button></div>
    <form id="productForm" onsubmit="saveProduct(event,${isEdit?p.id:'null'})" class="space-y-4">
      <div class="grid grid-cols-2 gap-4">
        <div><label class="block text-xs font-semibold text-slate-600 mb-1">Name *</label><input name="name" value="${isEdit?p.name:''}" required class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm outline-none"/></div>
        <div><label class="block text-xs font-semibold text-slate-600 mb-1">Party *</label><select name="party_id" required class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm outline-none">${pOpts}</select></div>
      </div>
      <div class="grid grid-cols-3 gap-4">
        <div><label class="block text-xs font-semibold text-slate-600 mb-1">Unit *</label><input name="unit" value="${isEdit?p.unit:''}" required placeholder="kg, pcs, etc." class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm outline-none"/></div>
        <div><label class="block text-xs font-semibold text-slate-600 mb-1">VAT Rate %</label><input name="vat_rate" type="number" step="0.01" value="${isEdit?p.vat_rate:15}" class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm outline-none"/></div>
        <div><label class="block text-xs font-semibold text-slate-600 mb-1">Customer PO No.</label><input name="customer_po_number" value="${isEdit?(p.customer_po_number||''):''}" placeholder="Optional" class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm outline-none"/></div>
      </div>
      <div>
        <div class="flex items-center justify-between mb-2">
          <label class="text-xs font-semibold text-slate-600">Order Items *</label>
          <button type="button" onclick="addMealRow()" class="text-xs text-blue-500 hover:text-blue-700 font-medium">+ Add Item</button>
        </div>
        <div id="mealsSection">${mealsHtml}</div>
        <div class="mt-2 p-3 bg-slate-50 rou nded-lg">
          <div class="flex justify-between text-xs text-slate-500"><span>Subtotal:</span><span id="mealsSubtotal">৳0.00</span></div>
          <div class="flex justify-between text-xs text-slate-500"><span>VAT (<span id="mealsVatRate">15</span>%):</span><span id="mealsVat">৳0.00</span></div>
          <div class="flex justify-between text-sm font-bold text-slate-800 border-t border-slate-200 pt-1 mt-1"><span>Total:</span><span id="mealsTotal">৳0.00</span></div>
        </div>
      </div>
      <div class="flex justify-end gap-2 pt-2"><button type="button" onclick="closeModal()" class="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg">Cancel</button><button type="submit" class="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm font-medium">${isEdit?'Update':'Create'}</button></div>
    </form></div>
  `);
  recalcMealsTotal();
  const vr=document.querySelector('[name="vat_rate"]');
  if(vr)vr.addEventListener('input',recalcMealsTotal);
}
function buildMealsSection(meals){
  if(!meals||meals.length===0)meals=[{meal_type:'lunch',quantity:0,unit_price:0,description:''}];
  let h='<div class="space-y-2">';
  meals.forEach((m,idx)=>{h+=mealRowHtml(idx,m.meal_type,m.quantity,m.unit_price,m.description);});
  h+='</div>';
  return h;
}
function mealRowHtml(idx,mealType,qty,price,desc){
  const meals=['breakfast','lunch','dinner','snack'];
  let opts='';meals.forEach(m=>{opts+=`<option value="${m}" ${m===mealType?'selected':''}>${m.charAt(0).toUpperCase()+m.slice(1)}</option>`;});
  return `<div class="meal-row bg-slate-50 p-2 rounded" data-idx="${idx}">
    <div class="flex gap-2 items-center">
    <div class="w-32"><select class="meal-type w-full px-2 py-1 border border-slate-300 rounded text-xs outline-none" onchange="recalcMealsTotal()">${opts}</select></div>
    <div class="flex-1"><input type="number" class="meal-qty w-full px-2 py-1 border border-slate-300 rounded text-xs outline-none" value="${qty||0}" min="0" placeholder="Qty" onchange="recalcMealsTotal()" oninput="recalcMealsTotal()"/></div>
    <div class="flex-1"><input type="number" class="meal-price w-full px-2 py-1 border border-slate-300 rounded text-xs outline-none" value="${price||0}" min="0" step="0.01" placeholder="Unit Price" onchange="recalcMealsTotal()" oninput="recalcMealsTotal()"/></div>
    <div class="w-20 text-right text-xs text-slate-500 font-semibold meal-line-total">৳0.00</div>
    <button type="button" onclick="removeMealRow(this)" class="text-red-400 hover:text-red-600 text-lg ml-1">&times;</button>
    </div>
    <div class="mt-1"><label class="block text-[10px] font-semibold text-slate-500 mb-0.5">Description</label><textarea class="meal-desc w-full px-2 py-1.5 border border-slate-300 rounded text-xs outline-none" rows="3" placeholder="Describe this item...">${(desc||'').replace(/</g,'&lt;')}</textarea></div>
  </div>`;
}
function addMealRow(){
  const sec=document.getElementById('mealsSection');
  const div=sec.querySelector('div.space-y-2')||sec;
  if(!div.classList.contains('space-y-2')){sec.innerHTML='<div class="space-y-2"></div>';div=sec.querySelector('div');}
  const idx=div.querySelectorAll('.meal-row').length;
  div.insertAdjacentHTML('beforeend',mealRowHtml(idx,'lunch',0,0,''));
  recalcMealsTotal();
}
function removeMealRow(btn){
  const row=btn.closest('.meal-row');
  const container=row.parentElement;
  row.remove();
  if(container.querySelectorAll('.meal-row').length===0)addMealRow();
  recalcMealsTotal();
}
function recalcMealsTotal(){
  const rows=document.querySelectorAll('.meal-row');
  let subtotal=0;
  rows.forEach(r=>{
    const qty=parseFloat(r.querySelector('.meal-qty').value)||0;
    const price=parseFloat(r.querySelector('.meal-price').value)||0;
    const line=qty*price;
    r.querySelector('.meal-line-total').textContent='৳'+fmt$(line);
    subtotal+=line;
  });
  const vr=parseFloat(document.querySelector('[name="vat_rate"]')?.value)||0;
  const vat=Math.round(subtotal*vr/100*100)/100;
  const total=subtotal+vat;
  document.getElementById('mealsSubtotal').textContent='৳'+fmt$(subtotal);
  document.getElementById('mealsVat').textContent='৳'+fmt$(vat);
  document.getElementById('mealsVatRate').textContent=vr;
  document.getElementById('mealsTotal').textContent='৳'+fmt$(total);
}
async function saveProduct(e,id){
  e.preventDefault();
  const fd=new FormData(e.target);
  const meals=[];
  document.querySelectorAll('.meal-row').forEach(r=>{
    const mealType=r.querySelector('.meal-type').value;
    const qty=parseFloat(r.querySelector('.meal-qty').value)||0;
    const price=parseFloat(r.querySelector('.meal-price').value)||0;
    const desc=r.querySelector('.meal-desc').value||null;
    if(qty>0||price>0||desc)meals.push({meal_type:mealType,quantity:qty,unit_price:price,description:desc});
  });
  const body={
    name:fd.get('name'),
    unit:fd.get('unit'),
    vat_rate:parseFloat(fd.get('vat_rate')||15),
    party_id:fd.get('party_id')?parseInt(fd.get('party_id')):null,
    customer_po_number:fd.get('customer_po_number')||null,
    unit_price:0,
    meals
  };
  try{
    if(id)await api('/products/'+id,{method:'PUT',body:JSON.stringify(body)});
    else await api('/products',{method:'POST',body:JSON.stringify(body)});
    closeModal();toast(id?'PO updated':'PO created');render_products();
  }catch(e){toast(e.message,false);}
}
async function deleteProduct(id){
  if(!confirm('Delete this purchase order?'))return;
  try{await api('/products/'+id,{method:'DELETE'});toast('PO deleted');render_products();}catch(e){toast(e.message,false);}
}
async function printProductQuotation(id){
  try{
    const res=await api('/products/'+id);
    const p=res.data;
    const meals=p.meals||[];
    const subtotal=p.meals_subtotal||0;
    const vat=Math.round(subtotal*p.vat_rate/100*100)/100;
    const total=subtotal+vat;
    let mealRows='';
    meals.forEach(m=>{
      const line=m.quantity*m.unit_price;
      const remaining=Math.max(0,m.quantity-(m.delivered_quantity||0));
      mealRows+='<tr><td>'+m.meal_type.charAt(0).toUpperCase()+m.meal_type.slice(1)+'</td><td style="text-align:center">'+m.quantity+'</td><td style="text-align:right">৳'+fmt$(m.unit_price)+'</td><td style="text-align:right">৳'+fmt$(line)+'</td><td style="text-align:center">'+(m.delivered_quantity||0)+'</td><td style="text-align:center">'+remaining+'</td><td>'+(m.description||'-')+'</td></tr>';
    });
    const today=new Date().toLocaleDateString('en-GB');
    const printHtml='<!DOCTYPE html><html><head><meta charset="UTF-8"/><title>PO - '+p.name+'</title><style>'+
      '@page{size:A4;margin:15mm;}'+
      'body{font-family:Arial,Helvetica,sans-serif;color:#1e293b;margin:0;padding:20px;font-size:13px;}'+
      'h1{font-size:22px;margin:0;color:#0f172a;}'+
      '.header{border-bottom:3px solid #2563eb;padding-bottom:12px;margin-bottom:16px;}'+
      '.info-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px 24px;margin-bottom:16px;font-size:13px;}'+
      '.info-grid span.label{color:#64748b;font-weight:600;}'+
      'table.items{width:100%;border-collapse:collapse;margin-bottom:16px;}'+
      'table.items th{background:#f1f5f9;padding:8px 12px;border:1px solid #e2e8f0;text-align:left;font-size:12px;color:#475569;text-transform:uppercase;letter-spacing:0.5px;}'+
      'table.items td{padding:8px 12px;border:1px solid #e2e8f0;}'+
      '.totals{margin-top:12px;text-align:right;}'+
      '.totals div{padding:4px 0;font-size:13px;}'+
      '.totals .grand{font-size:16px;font-weight:bold;border-top:2px solid #2563eb;padding-top:8px;margin-top:4px;}'+
      '.footer{margin-top:40px;text-align:center;font-size:10px;color:#94a3b8;border-top:1px solid #e2e8f0;padding-top:8px;}'+
      '</style></head><body>'+
      '<div class="header"><h1>PURCHASE ORDER</h1><p style="color:#64748b;margin:4px 0 0;font-size:12px;">Noor Hotel PRG</p></div>'+
      '<div class="info-grid">'+
      '<div><span class="label">PO Code:</span> '+p.code+'</div>'+
      '<div><span class="label">Name:</span> '+p.name+'</div>'+
      '<div><span class="label">Customer PO:</span> '+(p.customer_po_number||'N/A')+'</div>'+
      '<div><span class="label">Party:</span> '+(p.party_name||'N/A')+'</div>'+
      '<div><span class="label">Unit:</span> '+p.unit+'</div>'+
      '<div><span class="label">Date:</span> '+today+'</div>'+
      '<div><span class="label">VAT Rate:</span> '+p.vat_rate+'%</div>'+
      '</div>'+
      (p.description?'<div style="margin-bottom:16px;"><span class="label" style="color:#64748b;font-weight:600;">Description:</span><p style="margin:4px 0">'+p.description+'</p></div>':'')+
      '<table class="items"><thead><tr><th>Type</th><th style="text-align:center">Ordered</th><th style="text-align:right">Unit Price</th><th style="text-align:right">Amount</th><th style="text-align:center">Delivered</th><th style="text-align:center">Remaining</th><th>Description</th></tr></thead><tbody>'+
      (mealRows||'<tr><td colspan="7" style="text-align:center;color:#94a3b8">No items</td></tr>')+
      '</tbody></table>'+
      '<div class="totals">'+
      '<div>Subtotal: <strong>৳'+fmt$(subtotal)+'</strong></div>'+
      '<div>VAT ('+p.vat_rate+'%): <strong>৳'+fmt$(vat)+'</strong></div>'+
      '<div class="grand">Total (inc. VAT): <strong>৳'+fmt$(total)+'</strong></div>'+
      '</div>'+
      '<div class="footer">Generated on '+today+' &middot; Noor Hotel PRG</div>'+
      '</body></html>';
    const win=window.open('','','width=800,height=600');
    win.document.write(printHtml);
    win.document.close();
    setTimeout(()=>{win.print();},500);
  }catch(e){toast(e.message,false);}
}

async function exportProductsExcel(){
  try{
    const res=await fetch(API+'/products/export',{headers:{'Authorization':'Bearer '+token()}});
    if(!res.ok)throw new Error('Export failed');
    const blob=await res.blob();
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a');
    a.href=url;a.download='products.xlsx';document.body.appendChild(a);a.click();a.remove();
    URL.revokeObjectURL(url);
    toast('Products exported successfully');
  }catch(e){toast(e.message,false);}
}

function importProductsExcel(){
  openModal(`
    <div class="p-6">
      <div class="flex items-center justify-between mb-6">
        <h3 class="text-lg font-bold">Import Purchase Orders from Excel</h3>
        <button onclick="closeModal()" class="text-slate-400 hover:text-slate-600">&times;</button>
      </div>
      <div class="space-y-4">
        <p class="text-sm text-slate-500">Upload an .xlsx file with columns: <strong>Name, Unit, Unit Price, VAT Rate, Description</strong></p>
        <p class="text-xs text-slate-400">POs with duplicate codes will be skipped.</p>
        <div id="importFileArea" class="border-2 border-dashed border-slate-300 rounded-xl p-8 text-center hover:border-blue-400 transition-colors cursor-pointer" onclick="document.getElementById('importFileInput').click()">
          <input type="file" id="importFileInput" accept=".xlsx,.xls" class="hidden" onchange="handleImportFileChange(this)"/>
          <p class="text-sm text-slate-500" id="importFileName">Click to select .xlsx file</p>
        </div>
        <div id="importPreview" class="hidden">
          <p class="text-sm font-semibold text-slate-700 mb-1">Preview (<span id="importRowCount">0</span> rows)</p>
          <div class="max-h-48 overflow-y-auto border border-slate-200 rounded-lg">
            <table class="w-full text-xs"><thead><tr class="bg-slate-50"><th class="px-2 py-1.5 text-left">Code</th><th class="px-2 py-1.5 text-left">Name</th><th class="px-2 py-1.5 text-left">Unit</th><th class="px-2 py-1.5 text-right">Price</th><th class="px-2 py-1.5 text-right">VAT</th></tr></thead><tbody id="importPreviewBody"></tbody></table>
          </div>
        </div>
        <div id="importResult" class="hidden p-4 rounded-lg"></div>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" onclick="closeModal()" class="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg">Cancel</button>
          <button type="button" id="importSubmitBtn" onclick="submitImport()" disabled class="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-300 disabled:cursor-not-allowed text-white rounded-lg text-sm font-medium transition-colors">Import</button>
        </div>
      </div>
    </div>
  `);
}

let _importRows=[];

function handleImportFileChange(input){
  const file=input.files[0];
  if(!file)return;
  document.getElementById('importFileName').textContent=file.name;
  const reader=new FileReader();
  reader.onload=function(e){
    try{
      const wb=XLSX.read(e.target.result,{type:'array'});
      const ws=wb.Sheets[wb.SheetNames[0]];
      const json=XLSX.utils.sheet_to_json(ws);
      _importRows=json;
      document.getElementById('importRowCount').textContent=json.length;
      const tbody=document.getElementById('importPreviewBody');
      tbody.innerHTML=json.slice(0,10).map(r=>`<tr class="border-t border-slate-100"><td class="px-2 py-1">${r['Code']||r['code']||''}</td><td class="px-2 py-1">${r['Name']||r['name']||''}</td><td class="px-2 py-1">${r['Unit']||r['unit']||'pcs'}</td><td class="px-2 py-1 text-right">${r['Unit Price']||r['unit_price']||0}</td><td class="px-2 py-1 text-right">${r['VAT Rate']||r['vat_rate']||15}</td></tr>`).join('');
      document.getElementById('importPreview').classList.remove('hidden');
      document.getElementById('importSubmitBtn').disabled=false;
    }catch(err){toast('Failed to parse Excel file: '+err.message,false);}
  };
  reader.readAsArrayBuffer(file);
}

async function submitImport(){
  if(!_importRows.length)return;
  const btn=document.getElementById('importSubmitBtn');
  btn.disabled=true;btn.textContent='Importing...';
  try{
    const res=await api('/products/import',{method:'POST',body:JSON.stringify({rows:_importRows})});
    const d=res.data;
    document.getElementById('importResult').classList.remove('hidden');
    document.getElementById('importResult').innerHTML=`<div class="bg-green-50 border border-green-200 text-green-700 rounded-lg p-4 text-sm"><strong>Import Complete!</strong><br/>Imported: ${d.imported}<br/>Skipped: ${d.skipped}${d.errors&&d.errors.length?'<br/>Errors: '+d.errors.length:''}</div>`;
    btn.textContent='Done';
    btn.onclick=()=>{closeModal();_importRows=[];render_products();};
    toast(`Imported ${d.imported} POs, skipped ${d.skipped}`);
  }catch(e){
    document.getElementById('importResult').classList.remove('hidden');
    document.getElementById('importResult').innerHTML=`<div class="bg-red-50 border border-red-200 text-red-700 rounded-lg p-4 text-sm">${e.message}</div>`;
    btn.disabled=false;btn.textContent='Import';
  }
}
