let _rfqProducts=[], _rfqParties=[];
async function render_rfqs(page=1){
  document.getElementById('content').innerHTML='<div class="text-center py-12 text-slate-400">Loading RFQs...</div>';
  try{
    const res=await api('/rfqs?page='+page+'&limit=10');
    const items=res.data.items,total=res.data.total;
    let h='<div class="fade">';
    h+='<div class="flex items-center justify-between mb-6">';
    h+='<h3 class="text-lg font-bold text-slate-800">Request for Quotations <span class="text-sm font-normal text-slate-400">('+total+')</span></h3>';
    h+='<button onclick="showRfqForm()" class="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm font-medium transition-colors">+ New RFQ</button>';
    h+='</div>';
    h+='<div class="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden"><table class="w-full text-sm"><thead><tr class="bg-slate-50 border-b border-slate-200">';
    h+='<th class="px-4 py-3 text-left text-xs font-semibold text-slate-500">Number</th>';
    h+='<th class="px-4 py-3 text-left text-xs font-semibold text-slate-500">Party</th>';
    h+='<th class="px-4 py-3 text-left text-xs font-semibold text-slate-500">Date</th>';
    h+='<th class="px-4 py-3 text-center text-xs font-semibold text-slate-500">Status</th>';
    h+='<th class="px-4 py-3 text-center text-xs font-semibold text-slate-500">Actions</th>';
    h+='</tr></thead><tbody>';
    if(items.length===0)h+='<tr><td colspan="5" class="px-4 py-8 text-center text-slate-400">No RFQs found</td></tr>';
    items.forEach(r=>{
      h+='<tr class="border-b border-slate-100 hover:bg-slate-50">';
      h+='<td class="px-4 py-3 font-mono text-xs font-semibold text-slate-700">'+r.rfq_number+'</td>';
      h+='<td class="px-4 py-3 font-medium">'+(r.party_name||'-')+'</td>';
      h+='<td class="px-4 py-3 text-slate-500">'+fmtDate(r.date)+'</td>';
      h+='<td class="px-4 py-3 text-center"><span class="text-[10px] px-2 py-0.5 rounded-full '+statusColor(r.status)+'">'+r.status+'</span></td>';
      h+='<td class="px-4 py-3 text-center">';
      h+='<button onclick="viewRfq('+r.id+')" class="text-xs text-blue-500 hover:text-blue-700 mr-2">View</button>';
      if(r.status==='draft'){
        h+='<button onclick="updateRfqStatus('+r.id+',\'sent\')" class="text-xs text-green-500 hover:text-green-700 mr-2">Send</button>';
        h+='<button onclick="updateRfqStatus('+r.id+',\'cancelled\')" class="text-xs text-red-500 hover:text-red-700">Cancel</button>';
      }else if(r.status==='pending'){
        h+='<button onclick="updateRfqStatus('+r.id+',\'sent\')" class="text-xs text-green-500 hover:text-green-700 mr-2">Send</button>';
        h+='<button onclick="updateRfqStatus('+r.id+',\'cancelled\')" class="text-xs text-red-500 hover:text-red-700">Cancel</button>';
      }else if(r.status==='sent'){
        h+='<button onclick="updateRfqStatus('+r.id+',\'cancelled\')" class="text-xs text-red-500 hover:text-red-700">Cancel</button>';
      }
      h+='</td></tr>';
    });
    h+='</tbody></table></div>';
    h+=pagination(total,10,page,'render_rfqs');
    h+='</div>';
    document.getElementById('content').innerHTML=h;
  }catch(e){document.getElementById('content').innerHTML='<div class="text-red-500 text-sm p-6">'+e.message+'</div>';}
}
async function showRfqForm(){
  try{
    const[pRes,paRes]=await Promise.all([api('/products?page=1&limit=100'),api('/parties?page=1&limit=100')]);
    _rfqProducts=pRes.data.items;
    _rfqParties=paRes.data.items;
    let pOpts='';
    _rfqParties.forEach(p=>{pOpts+='<option value="'+p.id+'">'+p.name+' ('+p.type+')</option>';});
    let h='<div class="p-6"><div class="flex items-center justify-between mb-6"><h3 class="text-lg font-bold">New RFQ</h3><button onclick="closeModal()" class="text-slate-400 hover:text-slate-600 text-xl">&times;</button></div>';
    h+='<form id="rfqForm" onsubmit="saveRfq(event)" class="space-y-4">';
    h+='<div class="grid grid-cols-2 gap-4">';
    h+='<div><label class="block text-xs font-semibold text-slate-600 mb-1">Party *</label><select name="party_id" required class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm outline-none"><option value="">Select party</option>'+pOpts+'</select></div>';
    h+='<div><label class="block text-xs font-semibold text-slate-600 mb-1">Date *</label><input name="date" type="date" value="'+new Date().toISOString().slice(0,10)+'" required class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm outline-none"/></div>';
    h+='</div>';
    h+='<div><label class="block text-xs font-semibold text-slate-600 mb-1">Notes</label><textarea name="notes" rows="2" class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm outline-none"></textarea></div>';
    h+='<div><label class="block text-xs font-semibold text-slate-600 mb-2">Items *</label>';
    h+='<div id="rfqItems" class="space-y-2">';
    h+='<div class="rfq-item-row flex gap-2 items-end">';
    h+='<div class="flex-1"><label class="block text-[10px] text-slate-500 mb-0.5">Product</label><select class="item-product w-full px-2 py-1.5 border border-slate-300 rounded text-xs outline-none">';
    _rfqProducts.forEach(p=>{h+='<option value="'+p.id+'">'+p.name+' ('+p.code+')</option>';});
    h+='</select></div>';
    h+='<div class="w-24"><label class="block text-[10px] text-slate-500 mb-0.5">Qty</label><input type="number" class="item-qty w-full px-2 py-1.5 border border-slate-300 rounded text-xs outline-none" value="1" min="1"/></div>';
    h+='<div class="w-28"><label class="block text-[10px] text-slate-500 mb-0.5">Unit Price</label><input type="number" step="0.01" class="item-price w-full px-2 py-1.5 border border-slate-300 rounded text-xs outline-none" value="0"/></div>';
    h+='<button type="button" onclick="this.closest(\'.rfq-item-row\').remove()" class="text-red-400 hover:text-red-600 text-lg pb-1">&times;</button>';
    h+='</div></div>';
    h+='<button type="button" onclick="addRfqItemRow()" class="text-xs text-blue-500 hover:text-blue-700 mt-1">+ Add Item</button></div>';
    h+='<div class="flex justify-end gap-2 pt-2"><button type="button" onclick="closeModal()" class="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg">Cancel</button><button type="submit" class="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm font-medium">Create RFQ</button></div>';
    h+='</form></div>';
    openModal(h);
  }catch(e){toast(e.message,false);}
}
function addRfqItemRow(){
  const c=document.getElementById('rfqItems');
  const r=document.createElement('div');
  r.className='rfq-item-row flex gap-2 items-end';
  let opts='';
  _rfqProducts.forEach(p=>{opts+='<option value="'+p.id+'">'+p.name+' ('+p.code+')</option>';});
  r.innerHTML='<div class="flex-1"><select class="item-product w-full px-2 py-1.5 border border-slate-300 rounded text-xs outline-none">'+opts+'</select></div>'+
    '<div class="w-24"><input type="number" class="item-qty w-full px-2 py-1.5 border border-slate-300 rounded text-xs outline-none" value="1" min="1"/></div>'+
    '<div class="w-28"><input type="number" step="0.01" class="item-price w-full px-2 py-1.5 border border-slate-300 rounded text-xs outline-none" value="0"/></div>'+
    '<button type="button" onclick="this.closest(\'.rfq-item-row\').remove()" class="text-red-400 hover:text-red-600 text-lg pb-1">&times;</button>';
  c.appendChild(r);
}
async function saveRfq(e){
  e.preventDefault();
  const fd=new FormData(e.target);
  const rows=document.querySelectorAll('.rfq-item-row');
  const items=[];
  rows.forEach(r=>{
    items.push({
      product_id:parseInt(r.querySelector('.item-product').value),
      quantity:parseInt(r.querySelector('.item-qty').value),
      unit_price:parseFloat(r.querySelector('.item-price').value),
    });
  });
  if(items.length===0){toast('Add at least one item',false);return;}
  const body={party_id:parseInt(fd.get('party_id')),user_id:user.id,date:fd.get('date'),notes:fd.get('notes'),items};
  try{await api('/rfqs',{method:'POST',body:JSON.stringify(body)});closeModal();toast('RFQ created');render_rfqs();}catch(e){toast(e.message,false);}
}
async function viewRfq(id){
  try{
    const r=await api('/rfqs/'+id);
    const d=r.data;
    let h='<div class="p-6"><div class="flex items-center justify-between mb-6"><h3 class="text-lg font-bold">'+d.rfq_number+'</h3><button onclick="closeModal()" class="text-slate-400 hover:text-slate-600 text-xl">&times;</button></div>';
    h+='<div class="grid grid-cols-2 gap-4 mb-4 text-sm">';
    h+='<div><span class="text-slate-500">Party:</span> <strong>'+(d.party_name||'N/A')+'</strong></div>';
    h+='<div><span class="text-slate-500">Date:</span> <strong>'+fmtDate(d.date)+'</strong></div>';
    h+='<div><span class="text-slate-500">Status:</span> <span class="text-[10px] px-2 py-0.5 rounded-full '+statusColor(d.status)+'">'+d.status+'</span></div>';
    h+='<div><span class="text-slate-500">Notes:</span> '+(d.notes||'-')+'</div>';
    h+='</div>';
    h+='<table class="w-full text-sm mb-4"><thead><tr class="bg-slate-50 border-b border-slate-200"><th class="px-3 py-2 text-left text-xs font-semibold text-slate-500">Product</th><th class="px-3 py-2 text-right text-xs font-semibold text-slate-500">Qty</th><th class="px-3 py-2 text-right text-xs font-semibold text-slate-500">Price</th></tr></thead><tbody>';
    d.items.forEach(it=>{
      h+='<tr class="border-b border-slate-100"><td class="px-3 py-2">'+it.product_name+' ('+it.product_code+')</td><td class="px-3 py-2 text-right">'+it.quantity+'</td><td class="px-3 py-2 text-right">$'+fmt$(it.unit_price)+'</td></tr>';
    });
    h+='</tbody></table>';
    h+='</div>';
    openModal(h);
  }catch(e){toast(e.message,false);}
}
async function updateRfqStatus(id,status){
  try{await api('/rfqs/'+id+'/status',{method:'PATCH',body:JSON.stringify({status})});toast('RFQ updated');render_rfqs();}catch(e){toast(e.message,false);}
}
