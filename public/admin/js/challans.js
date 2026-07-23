let _chlProducts=[];
async function render_challans(page=1){
  document.getElementById('content').innerHTML='<div class="text-center py-12 text-slate-400">Loading challans...</div>';
  try{
    const res=await api('/challans?page='+page+'&limit=10');
    const items=res.data.items,total=res.data.total;
    let h='<div class="fade">';
    h+='<div class="flex items-center justify-between mb-6">';
    h+='<h3 class="text-lg font-bold text-slate-800">Challans <span class="text-sm font-normal text-slate-400">('+total+')</span></h3>';
    h+='<button onclick="showChlForm()" class="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm font-medium transition-colors">+ New Challan</button>';
    h+='</div>';
    h+='<div class="bg-white rounded-xl shadow-sm border border-slate-200"><table class="w-full text-sm"><thead><tr class="bg-slate-50 border-b border-slate-200">';
    h+='<th class="px-4 py-3 text-left text-xs font-semibold text-slate-500">Number</th>';
    h+='<th class="px-4 py-3 text-left text-xs font-semibold text-slate-500">PO</th>';
    h+='<th class="px-4 py-3 text-left text-xs font-semibold text-slate-500">Party</th>';
    h+='<th class="px-4 py-3 text-left text-xs font-semibold text-slate-500">Date</th>';
    h+='<th class="px-4 py-3 text-right text-xs font-semibold text-slate-500">Amount</th>';
    h+='<th class="px-4 py-3 text-center text-xs font-semibold text-slate-500">Status</th>';
    h+='<th class="px-4 py-3 text-center text-xs font-semibold text-slate-500">Actions</th>';
    h+='</tr></thead><tbody>';
    if(items.length===0)h+='<tr><td colspan="7" class="px-4 py-8 text-center text-slate-400">No challans found</td></tr>';
    items.forEach(c=>{
      h+='<tr class="border-b border-slate-100 hover:bg-slate-50">';
      h+='<td class="px-4 py-3 font-mono text-xs font-semibold text-slate-700">'+c.challan_number+'</td>';
      h+='<td class="px-4 py-3 text-xs text-slate-500">'+(c.product_name||c.po_number||c.delivery_number||'-')+'</td>';
      h+='<td class="px-4 py-3 text-xs text-slate-500">'+(c.party_name||'-')+'</td>';
      h+='<td class="px-4 py-3 text-slate-500">'+fmtDate(c.date)+'</td>';
      h+='<td class="px-4 py-3 text-right font-semibold">'+fmt$(c.total_amount||0)+'</td>';
      h+='<td class="px-4 py-3 text-center"><span class="text-[10px] px-2 py-0.5 rounded-full '+statusColor(c.status)+'">'+c.status+'</span></td>';
      h+='<td class="px-4 py-3 text-center">';
      h+='<button onclick="viewChallan('+c.id+')" class="text-xs text-blue-500 hover:text-blue-700 mr-2">View</button>';
      h+='<button onclick="printChallan('+c.id+')" class="text-xs text-purple-500 hover:text-purple-700 mr-2">Print</button>';
      if(c.status==='draft'){
        h+='<button onclick="updateChlStatus('+c.id+',\'dispatched\')" class="text-xs text-green-500 hover:text-green-700">Dispatch</button>';
      }
      h+='</td></tr>';
    });
    h+='</tbody></table></div>';
    h+=pagination(total,10,page,'render_challans');
    h+='</div>';
    document.getElementById('content').innerHTML=h;
  }catch(e){document.getElementById('content').innerHTML='<div class="text-red-500 text-sm p-6">'+e.message+'</div>';}
}
async function showChlForm(){
  try{
    const [poRes,partyRes]=await Promise.all([
      api('/products?page=1&limit=100'),
      api('/parties?page=1&limit=100')
    ]);
    _chlProducts=poRes.data.items;
    let poOpts='<option value="">Select PO (Product)</option>';
    _chlProducts.forEach(p=>{
      const ordered=p.total_ordered||0;
      const delivered=p.total_delivered||0;
      const remaining=Math.max(0,ordered-delivered);
      poOpts+=`<option value="${p.id}" data-name="${p.name}" data-code="${p.code}" data-party="${p.party_name||''}" data-unit="${p.unit}" data-remaining="${remaining}">${p.code} - ${p.name} (${p.party_name||'No party'}) [${remaining} remaining]</option>`;
    });
    let h='<div class="p-6 max-w-3xl"><div class="flex items-center justify-between mb-6"><h3 class="text-lg font-bold">New Challan</h3><button onclick="closeChlForm()" class="text-slate-400 hover:text-slate-600 text-xl">&times;</button></div>';
    h+='<form id="chlForm" onsubmit="saveChl(event)" class="space-y-4">';
    h+='<div class="grid grid-cols-2 gap-4">';
    h+='<div><label class="block text-xs font-semibold text-slate-600 mb-1">PO (Product) *</label><select name="product_id" required onchange="loadPoDetails(this)" class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm outline-none">'+poOpts+'</select></div>';
    h+='<div><label class="block text-xs font-semibold text-slate-600 mb-1">Date *</label><input name="date" type="date" value="'+new Date().toISOString().slice(0,10)+'" required class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm outline-none"/></div>';
    h+='</div>';
    h+='<div id="poInfoBox" class="hidden bg-blue-50 border border-blue-200 rounded-xl p-4">';
    h+='<div class="grid grid-cols-2 gap-3 text-sm">';
    h+='<div><span class="text-[10px] font-semibold text-blue-400 uppercase">PO Code</span><p id="poInfoCode" class="text-blue-800 font-mono"></p></div>';
    h+='<div><span class="text-[10px] font-semibold text-blue-400 uppercase">Name</span><p id="poInfoName" class="text-blue-800"></p></div>';
    h+='<div><span class="text-[10px] font-semibold text-blue-400 uppercase">Party</span><p id="poInfoParty" class="text-blue-800"></p></div>';
    h+='<div><span class="text-[10px] font-semibold text-blue-400 uppercase">Unit</span><p id="poInfoUnit" class="text-blue-800"></p></div>';
    h+='</div></div>';
    h+='<div><label class="block text-xs font-semibold text-slate-600 mb-1">Delivery Address *</label><textarea name="address" rows="2" required placeholder="Enter delivery address..." class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm outline-none"></textarea></div>';
    h+='<div><label class="block text-xs font-semibold text-slate-600 mb-1">Notes</label><textarea name="notes" rows="2" placeholder="Additional notes..." class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm outline-none"></textarea></div>';
    h+='<div><label class="block text-xs font-semibold text-slate-600 mb-2">Items *</label>';
    h+='<div id="chlItems" class="text-xs text-slate-400 py-2">Select a PO to load items</div></div>';
    h+='<div class="flex justify-end gap-2 pt-2"><button type="button" onclick="closeChlForm()" class="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg">Cancel</button><button type="submit" class="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm font-medium">Create Challan</button></div>';
    h+='</form></div>';
    openModal(h);
  }catch(e){toast(e.message,false);}
}
function closeChlForm(){
  const form=document.getElementById('chlForm');
  if(!form){closeModal();return;}
  const fd=new FormData(form);
  const productId=fd.get('product_id');
  const rows=document.querySelectorAll('.chl-item-row');
  let hasData=!!productId;
  if(!hasData){
    rows.forEach(r=>{
      const qty=parseFloat(r.querySelector('.chl-qty').value)||0;
      if(qty>0)hasData=true;
    });
  }
  if(hasData){
    if(confirm('Save this challan as draft before closing?')){
      saveChlDraft(form);
    }else{
      closeModal();
    }
  }else{
    closeModal();
  }
}
async function saveChlDraft(form){
  const fd=new FormData(form);
  const rows=document.querySelectorAll('.chl-item-row');
  const items=[];
  rows.forEach(r=>{
    const qty=parseFloat(r.querySelector('.chl-qty').value)||0;
    const mealId=parseInt(r.querySelector('.chl-product-meal-id').value);
    items.push({product_meal_id:mealId,quantity:qty});
  });
  if(!fd.get('product_id')||items.length===0){closeModal();return;}
  const body={
    product_id:parseInt(fd.get('product_id')),
    user_id:user.id,
    date:fd.get('date'),
    address:fd.get('address'),
    notes:fd.get('notes'),
    items
  };
  try{await api('/challans',{method:'POST',body:JSON.stringify(body)});closeModal();toast('Challan saved as draft');render_challans();}catch(e){toast(e.message,false);}
}
async function loadPoDetails(sel){
  const poId=sel.value;
  const infoBox=document.getElementById('poInfoBox');
  const itemsDiv=document.getElementById('chlItems');
  if(!poId){
    infoBox.classList.add('hidden');
    itemsDiv.innerHTML='Select a PO to load items';
    return;
  }
  try{
    const opt=sel.options[sel.selectedIndex];
    document.getElementById('poInfoCode').textContent=opt.dataset.code||'-';
    document.getElementById('poInfoName').textContent=opt.dataset.name||'-';
    document.getElementById('poInfoParty').textContent=opt.dataset.party||'-';
    document.getElementById('poInfoUnit').textContent=opt.dataset.unit||'-';
    infoBox.classList.remove('hidden');
    const res=await api('/products/'+poId);
    const p=res.data;
    const meals=p.meals||[];
    if(meals.length===0){itemsDiv.innerHTML='<div class="text-slate-400">No items in this PO</div>';return;}
    let h='<div class="space-y-2">';
    meals.forEach(m=>{
      const remaining=Math.max(0,m.quantity-(m.delivered_quantity||0));
      if(remaining<=0)return;
      h+='<div class="chl-item-row bg-slate-50 p-3 rounded-lg border border-slate-200">';
      h+='<input type="hidden" class="chl-product-meal-id" value="'+m.id+'"/>';
      h+='<input type="hidden" class="chl-unit-price" value="'+m.unit_price+'"/>';
      h+='<div class="flex items-center justify-between mb-2">';
      h+='<div class="flex items-center gap-2">';
      const mealBadge={breakfast:'bg-amber-100 text-amber-700',lunch:'bg-green-100 text-green-700',dinner:'bg-indigo-100 text-indigo-700',snack:'bg-pink-100 text-pink-700'};
      h+='<span class="text-[10px] px-2 py-0.5 rounded-full '+(mealBadge[m.meal_type]||'bg-slate-100 text-slate-600')+'">'+m.meal_type.charAt(0).toUpperCase()+m.meal_type.slice(1)+'</span>';
      h+='<span class="text-xs text-slate-500">৳'+fmt$(m.unit_price)+'/unit</span>';
      h+='</div>';
      h+='<div class="text-xs text-slate-500">Ordered: <strong>'+m.quantity+'</strong> | Delivered: <span class="text-green-600">'+(m.delivered_quantity||0)+'</span> | Remaining: <span class="text-red-600 font-medium">'+remaining+'</span></div>';
      h+='</div>';
      h+='<div class="flex items-center gap-2">';
      h+='<label class="text-xs text-slate-500 w-20">Deliver Qty</label>';
      h+='<input type="number" class="chl-qty flex-1 px-2 py-1.5 border border-slate-300 rounded text-xs outline-none focus:ring-2 focus:ring-blue-500" value="'+remaining+'" min="0" max="'+remaining+'" onchange="updateChlItemTotal(this)" oninput="updateChlItemTotal(this)"/>';
      h+='<div class="w-24 text-right text-xs font-semibold text-slate-700 chl-line-total">৳'+fmt$(remaining*m.unit_price)+'</div>';
      h+='</div>';
      h+='</div>';
    });
    h+='</div>';
    h+='<div class="mt-3 p-3 bg-green-50 border border-green-200 rounded-lg">';
    h+='<div class="flex justify-between text-sm font-bold text-green-800"><span>Total Delivery Amount:</span><span id="chlTotalAmount">৳0.00</span></div>';
    h+='</div>';
    itemsDiv.innerHTML=h;
    updateChlGrandTotal();
  }catch(e){toast(e.message,false);}
}
function updateChlItemTotal(input){
  const row=input.closest('.chl-item-row');
  const qty=parseFloat(input.value)||0;
  const unitPrice=parseFloat(row.querySelector('.chl-unit-price').value)||0;
  const total=qty*unitPrice;
  row.querySelector('.chl-line-total').textContent='৳'+fmt$(total);
  updateChlGrandTotal();
}
function updateChlGrandTotal(){
  let total=0;
  document.querySelectorAll('.chl-item-row').forEach(r=>{
    const priceText=r.querySelector('.chl-line-total').textContent.replace('৳','').trim();
    total+=parseFloat(priceText)||0;
  });
  const el=document.getElementById('chlTotalAmount');
  if(el)el.textContent='৳'+fmt$(total);
}
async function saveChl(e){
  e.preventDefault();
  const fd=new FormData(e.target);
  const rows=document.querySelectorAll('.chl-item-row');
  const items=[];
  rows.forEach(r=>{
    const qty=parseFloat(r.querySelector('.chl-qty').value)||0;
    const mealId=parseInt(r.querySelector('.chl-product-meal-id').value);
    items.push({product_meal_id:mealId,quantity:qty});
  });
  if(items.length===0){toast('Add at least one item',false);return;}
  const body={
    product_id:parseInt(fd.get('product_id')),
    user_id:user.id,
    date:fd.get('date'),
    address:fd.get('address'),
    notes:fd.get('notes'),
    items
  };
  try{await api('/challans',{method:'POST',body:JSON.stringify(body)});closeModal();toast('Challan created');render_challans();}catch(e){toast(e.message,false);}
}
async function viewChallan(id){
  try{
    const r=await api('/challans/'+id);
    const d=r.data;
    let h='<div class="p-6 max-w-2xl"><div class="flex items-center justify-between mb-6"><h3 class="text-lg font-bold">'+d.challan_number+'</h3><button onclick="closeModal()" class="text-slate-400 hover:text-slate-600 text-xl">&times;</button></div>';
    h+='<div class="grid grid-cols-2 gap-4 mb-4 text-sm">';
    h+='<div><span class="text-[10px] font-semibold text-slate-400 uppercase">PO</span><p class="text-slate-800 font-medium">'+(d.product_name||d.po_number||'-')+'</p></div>';
    h+='<div><span class="text-[10px] font-semibold text-slate-400 uppercase">Party</span><p class="text-slate-800">'+(d.party_name||'-')+'</p></div>';
    h+='<div><span class="text-[10px] font-semibold text-slate-400 uppercase">Date</span><p class="text-slate-800">'+fmtDate(d.date)+'</p></div>';
    h+='<div><span class="text-[10px] font-semibold text-slate-400 uppercase">Status</span><p class="mt-0.5"><span class="text-[10px] px-2 py-0.5 rounded-full '+statusColor(d.status)+'">'+d.status+'</span></p></div>';
    h+='</div>';
    if(d.address){
      h+='<div class="mb-4 p-3 bg-slate-50 rounded-lg text-sm"><span class="text-[10px] font-semibold text-slate-400 uppercase">Delivery Address</span><p class="text-slate-700 mt-1">'+d.address+'</p></div>';
    }
    h+='<table class="w-full text-sm"><thead><tr class="bg-slate-50 border-b border-slate-200"><th class="px-3 py-2 text-left text-xs font-semibold text-slate-500">Item</th><th class="px-3 py-2 text-center text-xs font-semibold text-slate-500">Qty</th><th class="px-3 py-2 text-right text-xs font-semibold text-slate-500">Unit Price</th><th class="px-3 py-2 text-right text-xs font-semibold text-slate-500">Total</th></tr></thead><tbody>';
    let grand=0;
    d.items.forEach(it=>{
      const line=it.quantity*(it.unit_price||0);
      grand+=line;
      h+='<tr class="border-b border-slate-100"><td class="px-3 py-2">'+it.product_name+' ('+it.meal_type+')</td><td class="px-3 py-2 text-center">'+it.quantity+'</td><td class="px-3 py-2 text-right">৳'+fmt$(it.unit_price||0)+'</td><td class="px-3 py-2 text-right font-semibold">৳'+fmt$(line)+'</td></tr>';
    });
    h+='</tbody></table>';
    h+='<div class="text-right text-sm font-bold text-slate-800 mt-2">Total: ৳'+fmt$(grand)+'</div>';
    h+='</div>';
    openModal(h);
  }catch(e){toast(e.message,false);}
}
async function updateChlStatus(id,status){
  try{await api('/challans/'+id+'/status',{method:'PATCH',body:JSON.stringify({status})});toast('Challan updated');render_challans();}catch(e){toast(e.message,false);}
}
async function printChallan(id){
  try{
    const r=await api('/challans/'+id);
    const d=r.data;
    let itemRows='';
    let grand=0;
    d.items.forEach((it,i)=>{
      const line=it.quantity*(it.unit_price||0);
      grand+=line;
      itemRows+='<tr><td style="padding:8px 12px;border:1px solid #e2e8f0;">'+(i+1)+'</td><td style="padding:8px 12px;border:1px solid #e2e8f0;">'+it.product_name+' ('+(it.meal_type||'-')+')</td><td style="padding:8px 12px;border:1px solid #e2e8f0;text-align:center;">'+it.quantity+'</td><td style="padding:8px 12px;border:1px solid #e2e8f0;text-align:right;">৳'+fmt$(it.unit_price||0)+'</td><td style="padding:8px 12px;border:1px solid #e2e8f0;text-align:right;font-weight:bold;">৳'+fmt$(line)+'</td></tr>';
    });
    const today=new Date().toLocaleDateString('en-GB');
    const printHtml='<!DOCTYPE html><html><head><meta charset="UTF-8"/><title>Challan '+d.challan_number+'</title><style>@page{size:A4;margin:15mm;}body{font-family:Arial,Helvetica,sans-serif;color:#1e293b;margin:0;padding:20px;font-size:13px;}h1{font-size:22px;margin:0;color:#0f172a;}.header{border-bottom:3px solid #2563eb;padding-bottom:12px;margin-bottom:16px;}.info-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px 24px;margin-bottom:16px;font-size:13px;}.info-grid span.label{color:#64748b;font-weight:600;}table.items{width:100%;border-collapse:collapse;margin-bottom:16px;}table.items th{background:#f1f5f9;padding:8px 12px;border:1px solid #e2e8f0;text-align:left;font-size:12px;color:#475569;text-transform:uppercase;letter-spacing:0.5px;}table.items td{padding:8px 12px;border:1px solid #e2e8f0;}.notes{background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;padding:12px;margin-bottom:20px;font-size:12px;color:#64748b;}.footer{margin-top:30px;text-align:center;font-size:10px;color:#94a3b8;border-top:1px solid #e2e8f0;padding-top:8px;}</style></head><body>'
      +'<div class="header"><h1>CHALLAN</h1><p style="color:#64748b;margin:4px 0 0;font-size:12px;">Noor Hotel PRG</p></div>'
      +'<div class="info-grid">'
      +'<div><span class="label">Challan No:</span> <strong>'+d.challan_number+'</strong></div>'
      +'<div><span class="label">Date:</span> '+fmtDate(d.date)+'</div>'
      +'<div><span class="label">PO:</span> <strong>'+(d.product_name||d.po_number||'-')+'</strong></div>'
      +'<div><span class="label">Party:</span> '+(d.party_name||'-')+'</div>'
      +(d.address?'<div style="grid-column:1/3"><span class="label">Address:</span> '+d.address+'</div>':'')
      +'</div>'
      +'<table class="items"><thead><tr><th style="width:40px;">#</th><th>Product / Item</th><th style="width:80px;text-align:center;">Qty</th><th style="width:100px;text-align:right;">Unit Price</th><th style="width:100px;text-align:right;">Total</th></tr></thead><tbody>'
      +itemRows+'</tbody></table>'
      +'<div style="text-align:right;font-weight:bold;font-size:15px;margin-top:8px;">Total: ৳'+fmt$(grand)+'</div>'
      +(d.notes?'<div class="notes"><strong>Notes:</strong> '+d.notes+'</div>':'')
      +'<div class="footer">Generated on '+today+' &mdash; Noor Hotel PRG</div>'
      +'</body></html>';
    const win=window.open('','_blank','width=800,height=600');
    win.document.write(printHtml);
    win.document.close();
    win.focus();
    setTimeout(()=>{win.print();},500);
  }catch(e){toast(e.message,false);}
}
