let _delPOItems=[];
let _delFilter='all';
async function render_deliveries(page=1){
  document.getElementById('content').innerHTML='<div class="text-center py-12 text-slate-400">Loading deliveries...</div>';
  try{
    const statusParam=_delFilter!=='all'?'&status='+_delFilter:'';
    const res=await api('/deliveries?page='+page+'&limit=10'+statusParam);
    const items=res.data.items,total=res.data.total;
    let h='<div class="fade">';
    h+='<div class="flex items-center justify-between mb-6">';
    h+='<h3 class="text-lg font-bold text-slate-800">Deliveries <span class="text-sm font-normal text-slate-400">('+total+')</span></h3>';
    h+='<button onclick="showDelForm()" class="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm font-medium transition-colors">+ New Delivery</button>';
    h+='</div>';
    const filters=[{v:'all',l:'All'},{v:'pending',l:'Pending'},{v:'dispatched',l:'Dispatched'},{v:'delivered',l:'Delivered'},{v:'cancelled',l:'Cancelled'}];
    h+='<div class="flex items-center gap-1 mb-4">';
    filters.forEach(f=>{
      const active=_delFilter===f.v;
      h+=`<button onclick="setDelFilter('${f.v}')" class="px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${active?'bg-blue-500 text-white':'bg-slate-100 text-slate-600 hover:bg-slate-200'}">${f.l}</button>`;
    });
    h+='</div>';
    h+='<div class="bg-white rounded-xl shadow-sm border border-slate-200"><table class="w-full text-sm"><thead><tr class="bg-slate-50 border-b border-slate-200">';
    h+='<th class="px-4 py-3 text-left text-xs font-semibold text-slate-500">Number</th>';
    h+='<th class="px-4 py-3 text-left text-xs font-semibold text-slate-500">PO (Product)</th>';
    h+='<th class="px-4 py-3 text-left text-xs font-semibold text-slate-500">Party</th>';
    h+='<th class="px-4 py-3 text-left text-xs font-semibold text-slate-500">Date</th>';
    h+='<th class="px-4 py-3 text-left text-xs font-semibold text-slate-500">Delivered Items</th>';
    h+='<th class="px-4 py-3 text-center text-xs font-semibold text-slate-500">Status</th>';
    h+='<th class="px-4 py-3 text-center text-xs font-semibold text-slate-500">Actions</th>';
    h+='</tr></thead><tbody>';
    if(items.length===0)h+='<tr><td colspan="7" class="px-4 py-8 text-center text-slate-400">No deliveries found</td></tr>';
    items.forEach(d=>{
      const totalQty=d.total_qty||0;
      const summary=d.items_summary||'';
      h+='<tr class="border-b border-slate-100 hover:bg-slate-50">';
      h+='<td class="px-4 py-3 font-mono text-xs font-semibold text-slate-700">'+d.delivery_number+'</td>';
      h+='<td class="px-4 py-3 text-xs text-slate-500">'+(d.product_name||d.po_number||'-')+'</td>';
      h+='<td class="px-4 py-3 text-xs text-slate-500">'+(d.party_name||'-')+'</td>';
      h+='<td class="px-4 py-3 text-slate-500">'+fmtDate(d.date)+'</td>';
      h+='<td class="px-4 py-3 text-xs">';
      if(totalQty>0){
        h+='<div class="flex items-center gap-2">';
        h+='<span class="px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 font-semibold text-[10px]">'+totalQty+' pc(s)</span>';
        h+='<span class="text-slate-500 text-[11px]">'+summary+'</span>';
        h+='</div>';
      }else{
        h+='<span class="text-slate-400">-</span>';
      }
      h+='</td>';
      h+='<td class="px-4 py-3 text-center"><span class="text-[10px] px-2 py-0.5 rounded-full '+statusColor(d.status)+'">'+d.status+'</span></td>';
      h+='<td class="px-4 py-3 text-center">';
      h+='<div class="relative inline-block dropdown-wrap">';
      h+='<button onclick="toggleDropdown(event)" class="px-3 py-1 text-xs bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-600 font-medium transition-colors inline-flex items-center gap-1">Actions <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/></svg></button>';
      h+='<div class="dropdown-menu hidden absolute right-0 mt-1 w-40 bg-white border border-slate-200 rounded-lg shadow-lg z-50 py-1">';
      h+='<a href="#" onclick="event.preventDefault();event.stopPropagation();this.closest(\'.dropdown-wrap\').querySelector(\'.dropdown-menu\').classList.add(\'hidden\');viewDelivery('+d.id+')" class="block px-3 py-2 text-xs text-slate-600 hover:bg-slate-50">View Details</a>';
      h+='<a href="#" onclick="event.preventDefault();event.stopPropagation();this.closest(\'.dropdown-wrap\').querySelector(\'.dropdown-menu\').classList.add(\'hidden\');printDelivery('+d.id+')" class="block px-3 py-2 text-xs text-slate-600 hover:bg-slate-50">Print Delivery</a>';
      if(d.status==='pending'){
        h+='<a href="#" onclick="event.preventDefault();event.stopPropagation();this.closest(\'.dropdown-wrap\').querySelector(\'.dropdown-menu\').classList.add(\'hidden\');updateDelStatus('+d.id+',\'dispatched\')" class="block px-3 py-2 text-xs text-green-600 hover:bg-green-50">Dispatch</a>';
      }
      if(d.status==='dispatched'){
        h+='<a href="#" onclick="event.preventDefault();event.stopPropagation();this.closest(\'.dropdown-wrap\').querySelector(\'.dropdown-menu\').classList.add(\'hidden\');updateDelStatus('+d.id+',\'delivered\')" class="block px-3 py-2 text-xs text-green-600 hover:bg-green-50">Mark Delivered</a>';
      }
      h+='<div class="border-t border-slate-100 my-1"></div>';
      h+='<a href="#" onclick="event.preventDefault();event.stopPropagation();this.closest(\'.dropdown-wrap\').querySelector(\'.dropdown-menu\').classList.add(\'hidden\');deleteDelivery('+d.id+')" class="block px-3 py-2 text-xs text-red-600 hover:bg-red-50">Cancel</a>';
      h+='</div></div>';
      h+='</td></tr>';
    });
    h+='</tbody></table></div>';
    h+=pagination(total,10,page,'render_deliveries');
    h+='</div>';
    document.getElementById('content').innerHTML=h;
  }catch(e){document.getElementById('content').innerHTML='<div class="text-red-500 text-sm p-6">'+e.message+'</div>';}
}
function setDelFilter(val){_delFilter=val;render_deliveries(1);}
async function showDelForm(){
  try{
    const poRes=await api('/products?page=1&limit=100');
    const pos=poRes.data.items||[];
    let poOpts='<option value="">Select PO (Product)</option>';
    pos.forEach(p=>{
      const ordered=p.total_ordered||0;
      const delivered=p.total_delivered||0;
      const remaining=Math.max(0,ordered-delivered);
      const label=remaining>0?`[${remaining} remaining]`:'[Fully delivered]';
      poOpts+=`<option value="${p.id}" data-name="${p.name}" data-code="${p.code}" data-party="${p.party_name||''}" data-unit="${p.unit}" data-remaining="${remaining}">${p.code} - ${p.name} (${p.party_name||'No party'}) ${label}</option>`;
    });
    let h='<div class="p-6 max-w-3xl"><div class="flex items-center justify-between mb-6"><h3 class="text-lg font-bold">New Delivery</h3><button onclick="closeModal()" class="text-slate-400 hover:text-slate-600 text-xl">&times;</button></div>';
    h+='<form onsubmit="saveDel(event)" class="space-y-4">';
    h+='<div class="grid grid-cols-2 gap-4">';
    h+='<div><label class="block text-xs font-semibold text-slate-600 mb-1">PO (Product) *</label><select name="product_id" required onchange="loadDelItems(this)" class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm outline-none">'+poOpts+'</select></div>';
    h+='<div><label class="block text-xs font-semibold text-slate-600 mb-1">Date *</label><input name="date" type="date" value="'+new Date().toISOString().slice(0,10)+'" required class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm outline-none"/></div>';
    h+='</div>';
    h+='<div id="poInfoBox" class="hidden bg-blue-50 border border-blue-200 rounded-xl p-4">';
    h+='<div class="grid grid-cols-2 gap-3 text-sm">';
    h+='<div><span class="text-[10px] font-semibold text-blue-400 uppercase">PO Code</span><p id="poInfoCode" class="text-blue-800 font-mono"></p></div>';
    h+='<div><span class="text-[10px] font-semibold text-blue-400 uppercase">Name</span><p id="poInfoName" class="text-blue-800"></p></div>';
    h+='<div><span class="text-[10px] font-semibold text-blue-400 uppercase">Party</span><p id="poInfoParty" class="text-blue-800"></p></div>';
    h+='<div><span class="text-[10px] font-semibold text-blue-400 uppercase">Unit</span><p id="poInfoUnit" class="text-blue-800"></p></div>';
    h+='</div></div>';
    h+='<div><label class="block text-xs font-semibold text-slate-600 mb-1">Notes</label><textarea name="notes" rows="2" placeholder="Additional notes..." class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm outline-none"></textarea></div>';
    h+='<div><label class="block text-xs font-semibold text-slate-600 mb-2">Items *</label>';
    h+='<div id="delItems" class="text-xs text-slate-400 py-2">Select a PO to load items</div></div>';
    h+='<div class="flex justify-end gap-2 pt-2"><button type="button" onclick="closeModal()" class="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg">Cancel</button><button type="submit" class="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm font-medium">Create Delivery</button></div>';
    h+='</form></div>';
    openModal(h);
  }catch(e){toast(e.message,false);}
}
async function loadDelItems(sel){
  const productId=sel.value;
  const infoBox=document.getElementById('poInfoBox');
  const itemsDiv=document.getElementById('delItems');
  if(!productId){
    infoBox.classList.add('hidden');
    itemsDiv.innerHTML='Select a PO to load items';
    _delPOItems=[];
    return;
  }
  try{
    const opt=sel.options[sel.selectedIndex];
    document.getElementById('poInfoCode').textContent=opt.dataset.code||'-';
    document.getElementById('poInfoName').textContent=opt.dataset.name||'-';
    document.getElementById('poInfoParty').textContent=opt.dataset.party||'-';
    document.getElementById('poInfoUnit').textContent=opt.dataset.unit||'-';
    infoBox.classList.remove('hidden');
    const res=await api('/products/'+productId);
    const p=res.data;
    const meals=p.meals||[];
    _delPOItems=meals;
    if(meals.length===0){itemsDiv.innerHTML='<div class="text-slate-400">No items in this PO</div>';return;}
    let h='<div class="space-y-2">';
    let totalAmount=0;
    let hasItems=false;
    meals.forEach(m=>{
      const remaining=Math.max(0,m.quantity-(m.delivered_quantity||0));
      hasItems=true;
      const lineTotal=0;
      totalAmount+=lineTotal;
      const mealBadge={breakfast:'bg-amber-100 text-amber-700',lunch:'bg-green-100 text-green-700',dinner:'bg-indigo-100 text-indigo-700',snack:'bg-pink-100 text-pink-700'};
      h+='<div class="del-item-row bg-slate-50 p-3 rounded-lg border border-slate-200">';
      h+='<input type="hidden" class="del-meal-id" value="'+m.id+'"/>';
      h+='<input type="hidden" class="del-unit-price" value="'+m.unit_price+'"/>';
      h+='<div class="flex items-center justify-between mb-2">';
      h+='<div class="flex items-center gap-2">';
      h+='<span class="text-[10px] px-2 py-0.5 rounded-full '+(mealBadge[m.meal_type]||'bg-slate-100 text-slate-600')+'">'+m.meal_type.charAt(0).toUpperCase()+m.meal_type.slice(1)+'</span>';
      h+='<span class="text-xs text-slate-500">৳'+fmt$(m.unit_price)+'/unit</span>';
      h+='</div>';
      h+='<div class="text-xs text-slate-500">Ordered: <strong>'+m.quantity+'</strong> | Delivered: <span class="text-green-600">'+(m.delivered_quantity||0)+'</span> | Remaining: <span class="text-red-600 font-medium">'+remaining+'</span></div>';
      h+='</div>';
      h+='<div class="flex items-center gap-2">';
      if(remaining>0){
        h+='<label class="text-xs text-slate-500 w-20">Deliver Qty</label>';
        h+='<input type="number" class="del-qty flex-1 px-2 py-1.5 border border-slate-300 rounded text-xs outline-none focus:ring-2 focus:ring-blue-500" value="" min="0" max="'+remaining+'" placeholder="0 of '+remaining+'" onchange="updateDelItemTotal(this)" oninput="updateDelItemTotal(this)"/>';
      }else{
        h+='<label class="text-xs text-slate-500 w-20">Deliver Qty</label>';
        h+='<input type="number" class="del-qty flex-1 px-2 py-1.5 border border-slate-200 rounded text-xs outline-none bg-slate-100 text-slate-400" value="0" disabled/>';
        h+='<span class="text-[10px] px-2 py-0.5 rounded-full bg-green-100 text-green-700 font-medium">Fully Delivered</span>';
      }
      h+='<div class="w-24 text-right text-xs font-semibold text-slate-700 del-line-total">৳'+fmt$(lineTotal)+'</div>';
      h+='</div>';
      h+='</div>';
    });
    h+='</div>';
    h+='<div class="mt-3 p-3 bg-green-50 border border-green-200 rounded-lg">';
    h+='<div class="flex justify-between text-sm font-bold text-green-800"><span>Total Delivery Amount:</span><span id="delTotalAmount">৳'+fmt$(totalAmount)+'</span></div>';
    h+='</div>';
    itemsDiv.innerHTML=h;
  }catch(e){toast(e.message,false);}
}
function updateDelItemTotal(input){
  const row=input.closest('.del-item-row');
  const qty=parseFloat(input.value)||0;
  const unitPrice=parseFloat(row.querySelector('.del-unit-price').value)||0;
  const total=qty*unitPrice;
  row.querySelector('.del-line-total').textContent='৳'+fmt$(total);
  let grandTotal=0;
  document.querySelectorAll('.del-item-row').forEach(r=>{
    const rQty=parseFloat(r.querySelector('.del-qty').value)||0;
    const rPrice=parseFloat(r.querySelector('.del-unit-price').value)||0;
    grandTotal+=rQty*rPrice;
  });
  const el=document.getElementById('delTotalAmount');
  if(el)el.textContent='৳'+fmt$(grandTotal);
}
async function saveDel(e){
  e.preventDefault();
  const fd=new FormData(e.target);
  const rows=document.querySelectorAll('.del-item-row');
  const items=[];
  rows.forEach(r=>{
    const qty=parseFloat(r.querySelector('.del-qty').value)||0;
    const mealId=parseInt(r.querySelector('.del-meal-id').value);
    if(qty>0)items.push({product_meal_id:mealId,quantity:qty});
  });
  if(items.length===0){toast('Add at least one item',false);return;}
  const body={product_id:parseInt(fd.get('product_id')),date:fd.get('date'),notes:fd.get('notes'),items};
  try{await api('/deliveries',{method:'POST',body:JSON.stringify(body)});closeModal();toast('Delivery created');render_deliveries();}catch(e){toast(e.message,false);}
}
async function viewDelivery(id){
  try{
    const r=await api('/deliveries/'+id);
    const d=r.data;
    let h='<div class="p-6 max-w-2xl"><div class="flex items-center justify-between mb-6"><h3 class="text-lg font-bold">'+d.delivery_number+'</h3><button onclick="closeModal()" class="text-slate-400 hover:text-slate-600 text-xl">&times;</button></div>';
    h+='<div class="grid grid-cols-2 gap-4 mb-4 text-sm">';
    h+='<div><span class="text-[10px] font-semibold text-slate-400 uppercase">PO (Product)</span><p class="text-slate-800 font-medium">'+(d.product_name||'-')+' <span class="text-slate-400 font-mono text-xs">'+(d.product_code||'')+'</span></p></div>';
    h+='<div><span class="text-[10px] font-semibold text-slate-400 uppercase">Party</span><p class="text-slate-800">'+(d.party_name||'-')+'</p></div>';
    h+='<div><span class="text-[10px] font-semibold text-slate-400 uppercase">Date</span><p class="text-slate-800">'+fmtDate(d.date)+'</p></div>';
    h+='<div><span class="text-[10px] font-semibold text-slate-400 uppercase">Status</span><p class="mt-0.5"><span class="text-[10px] px-2 py-0.5 rounded-full '+statusColor(d.status)+'">'+d.status+'</span></p></div>';
    h+='<div class="col-span-2"><span class="text-[10px] font-semibold text-slate-400 uppercase">Notes</span><p class="text-slate-600">'+(d.notes||'-')+'</p></div>';
    h+='</div>';
    h+='<div class="mb-4">';
    h+='<h4 class="text-xs font-bold text-slate-600 mb-2">Delivery Items</h4>';
    h+='<table class="w-full text-sm border border-slate-200 rounded-lg overflow-hidden"><thead><tr class="bg-slate-50 border-b border-slate-200">';
    h+='<th class="px-3 py-2 text-left text-xs font-semibold text-slate-500">Item</th>';
    h+='<th class="px-3 py-2 text-center text-xs font-semibold text-slate-500">Meal</th>';
    h+='<th class="px-3 py-2 text-right text-xs font-semibold text-slate-500">Qty</th>';
    h+='<th class="px-3 py-2 text-right text-xs font-semibold text-slate-500">Unit Price</th>';
    h+='<th class="px-3 py-2 text-right text-xs font-semibold text-slate-500">Total</th>';
    h+='</tr></thead><tbody>';
    let totalQty=0,totalAmount=0;
    (d.items||[]).forEach(it=>{
      const amt=it.quantity*(it.unit_price||0);
      totalQty+=it.quantity;
      totalAmount+=amt;
      const mealBadge={breakfast:'bg-amber-100 text-amber-700',lunch:'bg-green-100 text-green-700',dinner:'bg-indigo-100 text-indigo-700',snack:'bg-pink-100 text-pink-700'};
      h+='<tr class="border-b border-slate-100">';
      h+='<td class="px-3 py-2">'+it.product_name+'</td>';
      h+='<td class="px-3 py-2 text-center"><span class="text-[10px] px-2 py-0.5 rounded-full '+(mealBadge[it.meal_type]||'bg-slate-100 text-slate-600')+'">'+(it.meal_type||'-')+'</span></td>';
      h+='<td class="px-3 py-2 text-right font-semibold">'+it.quantity+'</td>';
      h+='<td class="px-3 py-2 text-right">৳'+fmt$(it.unit_price||0)+'</td>';
      h+='<td class="px-3 py-2 text-right font-semibold">৳'+fmt$(amt)+'</td>';
      h+='</tr>';
    });
    h+='</tbody></table>';
    h+='<div class="flex justify-between items-center px-3 py-2 bg-slate-50 border-t border-slate-200 rounded-b-lg">';
    h+='<span class="text-xs text-slate-500">'+(d.items?d.items.length:0)+' item(s)</span>';
    h+='<span class="text-sm font-bold text-slate-800">Total: ৳'+fmt$(totalAmount)+'</span>';
    h+='</div></div>';
    h+='<div class="flex justify-end gap-2 pt-2">';
    h+='<button onclick="printDelivery('+d.id+')" class="px-4 py-2 bg-purple-500 hover:bg-purple-600 text-white rounded-lg text-sm font-medium transition-colors">Print</button>';
    h+='<button onclick="closeModal()" class="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg">Close</button>';
    h+='</div></div>';
    openModal(h);
  }catch(e){toast(e.message,false);}
}
async function updateDelStatus(id,status){
  try{await api('/deliveries/'+id+'/status',{method:'PATCH',body:JSON.stringify({status})});toast('Delivery updated');render_deliveries();}catch(e){toast(e.message,false);}
}
async function deleteDelivery(id){
  if(!confirm('Cancel this delivery? This will revert the delivered quantities on the PO.'))return;
  try{await api('/deliveries/'+id+'/status',{method:'PATCH',body:JSON.stringify({status:'cancelled'})});toast('Delivery cancelled');render_deliveries();}catch(e){toast(e.message,false);}
}
async function printDelivery(id){
  try{
    const r=await api('/deliveries/'+id);
    const d=r.data;
    let itemRows='';
    let totalQty=0,totalAmount=0;
    (d.items||[]).forEach((it,i)=>{
      const amt=it.quantity*(it.unit_price||0);
      totalQty+=it.quantity;
      totalAmount+=amt;
      itemRows+='<tr><td style="padding:8px 12px;border:1px solid #e2e8f0;">'+(i+1)+'</td><td style="padding:8px 12px;border:1px solid #e2e8f0;">'+it.product_name+' ('+((it.meal_type||'-'))+')</td><td style="padding:8px 12px;border:1px solid #e2e8f0;text-align:center;">'+it.quantity+'</td><td style="padding:8px 12px;border:1px solid #e2e8f0;text-align:right;">৳'+fmt$(it.unit_price||0)+'</td><td style="padding:8px 12px;border:1px solid #e2e8f0;text-align:right;font-weight:bold;">৳'+fmt$(amt)+'</td></tr>';
    });
    const today=new Date().toLocaleDateString('en-GB');
    const printHtml='<!DOCTYPE html><html><head><meta charset="UTF-8"/><title>Delivery '+d.delivery_number+'</title><style>'+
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
      '.notes{background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;padding:12px;margin-bottom:20px;font-size:12px;color:#64748b;}'+
      '.footer{margin-top:30px;text-align:center;font-size:10px;color:#94a3b8;border-top:1px solid #e2e8f0;padding-top:8px;}'+
      '</style></head><body>'+
      '<div class="header"><h1>DELIVERY</h1><p style="color:#64748b;margin:4px 0 0;font-size:12px;">Noor Hotel PRG</p></div>'+
      '<div class="info-grid">'+
      '<div><span class="label">Delivery No:</span> <strong>'+d.delivery_number+'</strong></div>'+
      '<div><span class="label">Date:</span> '+fmtDate(d.date)+'</div>'+
      '<div><span class="label">PO:</span> <strong>'+(d.product_name||'-')+'</strong></div>'+
      '<div><span class="label">Party:</span> '+(d.party_name||'-')+'</div>'+
      '<div><span class="label">Status:</span> '+d.status+'</div>'+
      '</div>'+
      '<table class="items"><thead><tr><th style="width:40px;">#</th><th>Product / Meal</th><th style="width:60px;text-align:center;">Qty</th><th style="width:80px;text-align:right;">Unit Price</th><th style="width:80px;text-align:right;">Total</th></tr></thead><tbody>'+
      (itemRows||'<tr><td colspan="5" style="text-align:center;color:#94a3b8">No items</td></tr>')+
      '</tbody></table>'+
      '<div class="totals">'+
      '<div>Total Quantity: <strong>'+totalQty+'</strong></div>'+
      '<div class="grand">Total Amount: <strong>৳'+fmt$(totalAmount)+'</strong></div>'+
      '</div>'+
      (d.notes?'<div class="notes"><strong>Notes:</strong> '+d.notes+'</div>':'')+
      '<div class="footer">Generated on '+today+' &mdash; Noor Hotel PRG</div>'+
      '</body></html>';
    const win=window.open('','_blank','width=800,height=600');
    win.document.write(printHtml);
    win.document.close();
    win.focus();
    setTimeout(()=>{win.print();},500);
  }catch(e){toast(e.message,false);}
}
