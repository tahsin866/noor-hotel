async function render_purchase_orders(page=1){
  document.getElementById('content').innerHTML='<div class="text-center py-12 text-slate-400">Loading purchase orders...</div>';
  try{
    const res=await api('/purchase-orders?page='+page+'&limit=10');
    const items=res.data.items,total=res.data.total;
    let h='<div class="fade">';
    h+='<div class="flex items-center justify-between mb-6">';
    h+='<h3 class="text-lg font-bold text-slate-800">Purchase Orders <span class="text-sm font-normal text-slate-400">('+total+')</span></h3>';
    h+='<button onclick="showPoForm()" class="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm font-medium transition-colors">+ New PO</button>';
    h+='</div>';
    h+='<div class="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden"><table class="w-full text-sm"><thead><tr class="bg-slate-50 border-b border-slate-200">';
    h+='<th class="px-4 py-3 text-left text-xs font-semibold text-slate-500">Number</th>';
    h+='<th class="px-4 py-3 text-left text-xs font-semibold text-slate-500">Party</th>';
    h+='<th class="px-4 py-3 text-left text-xs font-semibold text-slate-500">Meals</th>';
    h+='<th class="px-4 py-3 text-left text-xs font-semibold text-slate-500">Date</th>';
    h+='<th class="px-4 py-3 text-right text-xs font-semibold text-slate-500">Total Qty</th>';
    h+='<th class="px-4 py-3 text-right text-xs font-semibold text-slate-500">Amount</th>';
    h+='<th class="px-4 py-3 text-center text-xs font-semibold text-slate-500">Status</th>';
    h+='<th class="px-4 py-3 text-center text-xs font-semibold text-slate-500">Actions</th>';
    h+='</tr></thead><tbody>';
    if(items.length===0)h+='<tr><td colspan="8" class="px-4 py-8 text-center text-slate-400">No purchase orders found</td></tr>';
    items.forEach(p=>{
      h+='<tr class="border-b border-slate-100 hover:bg-slate-50">';
      h+='<td class="px-4 py-3 font-mono text-xs font-semibold text-slate-700">'+p.po_number+'</td>';
      h+='<td class="px-4 py-3 font-medium">'+(p.party_name||'-')+'</td>';
      h+='<td class="px-4 py-3"><span class="text-[10px] px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700">'+(p.meal_type||'multi')+'</span></td>';
      h+='<td class="px-4 py-3 text-slate-500">'+fmtDate(p.date)+'</td>';
      h+='<td class="px-4 py-3 text-right font-semibold">'+(p.total_quantity||0)+'</td>';
      h+='<td class="px-4 py-3 text-right font-semibold">$'+fmt$(p.total_amount)+'</td>';
      h+='<td class="px-4 py-3 text-center"><span class="text-[10px] px-2 py-0.5 rounded-full '+statusColor(p.status)+'">'+p.status+'</span></td>';
      h+='<td class="px-4 py-3 text-center">';
      h+='<button onclick="viewPo('+p.id+')" class="text-xs text-blue-500 hover:text-blue-700 mr-2">View</button>';
      if(p.status==='draft'){
        h+='<button onclick="updatePoStatus('+p.id+',\'confirmed\')" class="text-xs text-green-500 hover:text-green-700 mr-2">Confirm</button>';
        h+='<button onclick="updatePoStatus('+p.id+',\'cancelled\')" class="text-xs text-red-500 hover:text-red-700">Cancel</button>';
      }
      h+='</td></tr>';
    });
    h+='</tbody></table></div>';
    h+=pagination(total,10,page,'render_purchase_orders');
    h+='</div>';
    document.getElementById('content').innerHTML=h;
  }catch(e){document.getElementById('content').innerHTML='<div class="text-red-500 text-sm p-6">'+e.message+'</div>';}
}
async function showPoForm(){
  try{
    const[qRes,paRes]=await Promise.all([api('/quotations?status=accepted&limit=100'),api('/parties?page=1&limit=100')]);
    const quotas=qRes.data.items;
    const parties=paRes.data.items;
    let qOpts='';quotas.forEach(q=>{qOpts+='<option value="'+q.id+'" data-party="'+q.party_id+'">'+q.quote_number+' - '+(q.party_name||'')+'</option>';});
    let pOpts='';parties.forEach(p=>{pOpts+='<option value="'+p.id+'">'+p.name+'</option>';});
    let h='<div class="p-6"><div class="flex items-center justify-between mb-6"><h3 class="text-lg font-bold">New Purchase Order</h3><button onclick="closeModal()" class="text-slate-400 hover:text-slate-600 text-xl">&times;</button></div>';
    h+='<form onsubmit="savePo(event)" class="space-y-4">';
    h+='<div class="grid grid-cols-2 gap-4">';
    h+='<div><label class="block text-xs font-semibold text-slate-600 mb-1">Quotation *</label><select name="quotation_id" required onchange="loadPoQuotationItems(this)" class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm outline-none"><option value="">Select quotation</option>'+qOpts+'</select></div>';
    h+='<div><label class="block text-xs font-semibold text-slate-600 mb-1">Party *</label><select name="party_id" id="poParty" required class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm outline-none"><option value="">Select party</option>'+pOpts+'</select></div>';
    h+='</div>';
    h+='<div class="grid grid-cols-2 gap-4">';
    h+='<div><label class="block text-xs font-semibold text-slate-600 mb-1">PO No.</label><input name="po_number" placeholder="Auto-generated if empty" class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm outline-none"/></div>';
    h+='<div><label class="block text-xs font-semibold text-slate-600 mb-1">Date *</label><input name="date" type="date" value="'+new Date().toISOString().slice(0,10)+'" required class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm outline-none"/></div>';
    h+='</div>';
    h+='<div><label class="block text-xs font-semibold text-slate-600 mb-2">Items & Meal Quantities *</label>';
    h+='<div id="poItems" class="text-xs text-slate-400 py-2">Select a quotation to load items</div></div>';
    h+='<div><label class="block text-xs font-semibold text-slate-600 mb-1">Notes</label><textarea name="notes" rows="2" class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm outline-none"></textarea></div>';
    h+='<div class="flex justify-end gap-2 pt-2"><button type="button" onclick="closeModal()" class="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg">Cancel</button><button type="submit" class="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm font-medium">Create PO</button></div>';
    h+='</form></div>';
    openModal(h);
  }catch(e){toast(e.message,false);}
}
async function loadPoQuotationItems(sel){
  const qId=sel.value;
  const opt=sel.options[sel.selectedIndex];
  const pid=opt.dataset.party;
  if(pid)document.getElementById('poParty').value=pid;
  const c=document.getElementById('poItems');
  if(!qId){c.innerHTML='Select a quotation to load items';return;}
  try{
    const res=await api('/quotations/'+qId);
    const items=res.data.items||[];
    if(items.length===0){c.innerHTML='<div class="text-slate-400">No items in this quotation</div>';return;}
    let h='<div class="space-y-3">';
    h+='<div class="flex gap-1 items-center text-[10px] font-semibold text-slate-500 px-2 pb-1"><div class="flex-1">Product</div><div class="w-16 text-center">Price</div>';
    ['Breakfast','Lunch','Dinner','Snack'].forEach(m=>{h+='<div class="w-28 text-center">'+m+'</div>';});
    h+='</div>';
    items.forEach((it,idx)=>{
      h+='<div class="po-item-row bg-slate-50 p-2 rounded">';
      h+='<input type="hidden" class="po-product-id" value="'+it.product_id+'"/>';
      h+='<input type="hidden" class="po-unit-price" value="'+it.unit_price+'"/>';
      h+='<div class="flex gap-1 items-center">';
      h+='<div class="flex-1 font-medium text-sm">'+it.product_name+' <span class="text-slate-400 text-xs">('+it.product_code+')</span></div>';
      h+='<div class="w-16 text-center text-sm text-slate-600">$'+fmt$(it.unit_price)+'</div>';
      ['breakfast','lunch','dinner','snack'].forEach(ml=>{
        const ck='checked';
        h+='<div class="w-28 flex items-center justify-center gap-1">';
        h+='<input type="checkbox" class="po-meal-check accent-blue-500" data-meal="'+ml+'" data-idx="'+idx+'" '+ck+'/>';
        h+='<input type="number" class="po-meal-qty w-14 px-1 py-0.5 border border-slate-300 rounded text-xs outline-none text-center" data-meal="'+ml+'" data-idx="'+idx+'" value="'+it.quantity+'" min="0" disabled/>';
        h+='</div>';
      });
      h+='</div></div>';
    });
    h+='</div>';
    c.innerHTML=h;
    c.querySelectorAll('.po-meal-check').forEach(ck=>{
      const idx=ck.dataset.idx;
      const meal=ck.dataset.meal;
      const qtyInput=c.querySelector('.po-meal-qty[data-meal="'+meal+'"][data-idx="'+idx+'"]');
      if(ck.checked)qtyInput.disabled=false;
      ck.addEventListener('change',function(){qtyInput.disabled=!this.checked;if(!this.checked)qtyInput.value=0;});
    });
  }catch(e){toast(e.message,false);}
}
async function savePo(e){
  e.preventDefault();
  const fd=new FormData(e.target);
  const rows=document.querySelectorAll('.po-item-row');
  const items=[];
  rows.forEach(r=>{
    const productId=parseInt(r.querySelector('.po-product-id').value);
    const unitPrice=parseFloat(r.querySelector('.po-unit-price').value);
    r.querySelectorAll('.po-meal-check').forEach(ck=>{
      if(!ck.checked)return;
      const meal=ck.dataset.meal;
      const qty=parseInt(r.querySelector('.po-meal-qty[data-meal="'+meal+'"]').value);
      if(qty>0)items.push({product_id:productId,quantity:qty,unit_price:unitPrice,meal_type:meal});
    });
  });
  if(items.length===0){toast('Add items with valid quantities',false);return;}
  const body={quotation_id:parseInt(fd.get('quotation_id')),party_id:parseInt(fd.get('party_id')),user_id:user.id,date:fd.get('date'),po_number:fd.get('po_number')||undefined,notes:fd.get('notes'),items};
  try{await api('/purchase-orders',{method:'POST',body:JSON.stringify(body)});closeModal();toast('PO created');render_purchase_orders();}catch(e){toast(e.message,false);}
}
async function viewPo(id){
  try{
    const r=await api('/purchase-orders/'+id);
    const d=r.data;
    let h='<div class="p-6"><div class="flex items-center justify-between mb-6"><h3 class="text-lg font-bold">'+d.po_number+'</h3><button onclick="closeModal()" class="text-slate-400 hover:text-slate-600 text-xl">&times;</button></div>';
    h+='<div class="grid grid-cols-2 gap-4 mb-4 text-sm">';
    h+='<div><span class="text-slate-500">Quotation:</span> '+(d.quote_number||'-')+'</div>';
    h+='<div><span class="text-slate-500">Party:</span> <strong>'+(d.party_name||'N/A')+'</strong></div>';
    h+='<div><span class="text-slate-500">Date:</span> '+fmtDate(d.date)+'</div>';
    h+='<div><span class="text-slate-500">Status:</span> <span class="text-[10px] px-2 py-0.5 rounded-full '+statusColor(d.status)+'">'+d.status+'</span></div>';
    h+='<div><span class="text-slate-500">Total Quantity:</span> <strong>'+(d.total_quantity||0)+'</strong></div>';
    h+='</div>';
    h+='<table class="w-full text-sm mb-4"><thead><tr class="bg-slate-50 border-b border-slate-200"><th class="px-3 py-2 text-left text-xs font-semibold text-slate-500">Product</th><th class="px-3 py-2 text-center text-xs font-semibold text-slate-500">Meal</th><th class="px-3 py-2 text-right text-xs font-semibold text-slate-500">Qty</th><th class="px-3 py-2 text-right text-xs font-semibold text-slate-500">Price</th><th class="px-3 py-2 text-right text-xs font-semibold text-slate-500">Delivered</th></tr></thead><tbody>';
    d.items.forEach(it=>{
      const mealBadge={breakfast:'bg-amber-100 text-amber-700',lunch:'bg-green-100 text-green-700',dinner:'bg-indigo-100 text-indigo-700',snack:'bg-pink-100 text-pink-700'};
      h+='<tr class="border-b border-slate-100"><td class="px-3 py-2">'+it.product_name+'</td><td class="px-3 py-2 text-center"><span class="text-[10px] px-2 py-0.5 rounded-full '+(mealBadge[it.meal_type]||'bg-slate-100 text-slate-600')+'">'+it.meal_type+'</span></td><td class="px-3 py-2 text-right">'+it.quantity+'</td><td class="px-3 py-2 text-right">$'+fmt$(it.unit_price)+'</td><td class="px-3 py-2 text-right">'+(it.delivered_quantity||0)+'</td></tr>';
    });
    h+='</tbody></table>';
    h+='<div class="text-right text-sm font-bold text-slate-800">Total: $'+fmt$(d.total_amount)+'</div>';
    h+='</div>';
    openModal(h);
  }catch(e){toast(e.message,false);}
}
async function updatePoStatus(id,status){
  try{await api('/purchase-orders/'+id+'/status',{method:'PATCH',body:JSON.stringify({status})});toast('PO updated');render_purchase_orders();}catch(e){toast(e.message,false);}
}
