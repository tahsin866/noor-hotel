let _quoProducts=[], _quoParties=[];
async function render_quotations(page=1){
  document.getElementById('content').innerHTML='<div class="text-center py-12 text-slate-400">Loading quotations...</div>';
  try{
    const res=await api('/quotations?page='+page+'&limit=10');
    const items=res.data.items,total=res.data.total;
    let h='<div class="fade">';
    h+='<div class="flex items-center justify-between mb-6">';
    h+='<h3 class="text-lg font-bold text-slate-800">Quotations <span class="text-sm font-normal text-slate-400">('+total+')</span></h3>';
    h+='<button onclick="showQuoForm()" class="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm font-medium transition-colors">+ New Quotation</button>';
    h+='</div>';
    h+='<div class="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden"><table class="w-full text-sm"><thead><tr class="bg-slate-50 border-b border-slate-200">';
    h+='<th class="px-4 py-3 text-left text-xs font-semibold text-slate-500">Number</th>';
    h+='<th class="px-4 py-3 text-left text-xs font-semibold text-slate-500">RFQ</th>';
    h+='<th class="px-4 py-3 text-left text-xs font-semibold text-slate-500">Party</th>';
    h+='<th class="px-4 py-3 text-left text-xs font-semibold text-slate-500">Date</th>';
    h+='<th class="px-4 py-3 text-right text-xs font-semibold text-slate-500">Amount</th>';
    h+='<th class="px-4 py-3 text-center text-xs font-semibold text-slate-500">Status</th>';
    h+='<th class="px-4 py-3 text-center text-xs font-semibold text-slate-500">Actions</th>';
    h+='</tr></thead><tbody>';
    if(items.length===0)h+='<tr><td colspan="7" class="px-4 py-8 text-center text-slate-400">No quotations found</td></tr>';
    items.forEach(q=>{
      h+='<tr class="border-b border-slate-100 hover:bg-slate-50">';
      h+='<td class="px-4 py-3 font-mono text-xs font-semibold text-slate-700">'+q.quote_number+'</td>';
      h+='<td class="px-4 py-3 text-xs text-slate-500">'+(q.rfq_number||'-')+'</td>';
      h+='<td class="px-4 py-3 font-medium">'+(q.party_name||'-')+'</td>';
      h+='<td class="px-4 py-3 text-slate-500">'+fmtDate(q.date)+'</td>';
      h+='<td class="px-4 py-3 text-right font-semibold">$'+fmt$(q.total_amount)+'</td>';
      h+='<td class="px-4 py-3 text-center"><span class="text-[10px] px-2 py-0.5 rounded-full '+statusColor(q.status)+'">'+q.status+'</span></td>';
      h+='<td class="px-4 py-3 text-center">';
      h+='<button onclick="viewQuotation('+q.id+')" class="text-xs text-blue-500 hover:text-blue-700 mr-2">View</button>';
      if(q.status==='pending'){
        h+='<button onclick="updateQuoStatus('+q.id+',\'sent\')" class="text-xs text-green-500 hover:text-green-700 mr-2">Send</button>';
      }
      if(q.status==='sent'){
        h+='<button onclick="updateQuoStatus('+q.id+',\'accepted\')" class="text-xs text-green-500 hover:text-green-700 mr-2">Accept</button>';
        h+='<button onclick="updateQuoStatus('+q.id+',\'rejected\')" class="text-xs text-red-500 hover:text-red-700">Reject</button>';
      }
      h+='</td></tr>';
    });
    h+='</tbody></table></div>';
    h+=pagination(total,10,page,'render_quotations');
    h+='</div>';
    document.getElementById('content').innerHTML=h;
  }catch(e){document.getElementById('content').innerHTML='<div class="text-red-500 text-sm p-6">'+e.message+'</div>';}
}
async function showQuoForm(){
  try{
    const[rfqRes,pRes,paRes]=await Promise.all([api('/rfqs?status=sent&limit=100'),api('/products?page=1&limit=100'),api('/parties?page=1&limit=100')]);
    _quoProducts=pRes.data.items;
    _quoParties=paRes.data.items;
    const rfqs=rfqRes.data.items;
    let rOpts='';rfqs.forEach(r=>{rOpts+='<option value="'+r.id+'" data-party="'+r.party_id+'">'+r.rfq_number+' - '+(r.party_name||'')+'</option>';});
    let pOpts='';_quoParties.forEach(p=>{pOpts+='<option value="'+p.id+'">'+p.name+'</option>';});
    let prOpts='';_quoProducts.forEach(p=>{prOpts+='<option value="'+p.id+'" data-price="'+p.unit_price+'" data-vat="'+p.vat_rate+'">'+p.name+' ('+p.code+')</option>';});
    let h='<div class="p-6"><div class="flex items-center justify-between mb-6"><h3 class="text-lg font-bold">New Quotation</h3><button onclick="closeModal()" class="text-slate-400 hover:text-slate-600 text-xl">&times;</button></div>';
    h+='<form id="quoForm" onsubmit="saveQuo(event)" class="space-y-4">';
    h+='<div class="grid grid-cols-2 gap-4">';
    h+='<div><label class="block text-xs font-semibold text-slate-600 mb-1">RFQ *</label><select name="rfq_id" required onchange="autoParty(this)" class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm outline-none"><option value="">Select RFQ</option>'+rOpts+'</select></div>';
    h+='<div><label class="block text-xs font-semibold text-slate-600 mb-1">Party *</label><select name="party_id" id="quoParty" required class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm outline-none"><option value="">Select party</option>'+pOpts+'</select></div>';
    h+='</div>';
    h+='<div><label class="block text-xs font-semibold text-slate-600 mb-1">Date *</label><input name="date" type="date" value="'+new Date().toISOString().slice(0,10)+'" required class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm outline-none"/></div>';
    h+='<div><label class="block text-xs font-semibold text-slate-600 mb-1">Notes</label><textarea name="notes" rows="2" class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm outline-none"></textarea></div>';
    h+='<div><label class="block text-xs font-semibold text-slate-600 mb-2">Items *</label>';
    h+='<div id="quoItems" class="space-y-2">';
    h+='<div class="quo-item-row flex gap-2 items-end">';
    h+='<div class="flex-1"><select class="item-product w-full px-2 py-1.5 border border-slate-300 rounded text-xs outline-none">'+prOpts+'</select></div>';
    h+='<div class="w-24"><input type="number" class="item-qty w-full px-2 py-1.5 border border-slate-300 rounded text-xs outline-none" value="1" min="1"/></div>';
    h+='<div class="w-28"><input type="number" step="0.01" class="item-price w-full px-2 py-1.5 border border-slate-300 rounded text-xs outline-none" value="0"/></div>';
    h+='<button type="button" onclick="this.closest(\'.quo-item-row\').remove()" class="text-red-400 hover:text-red-600 text-lg pb-1">&times;</button>';
    h+='</div></div>';
    h+='<button type="button" onclick="addQuoItemRow()" class="text-xs text-blue-500 hover:text-blue-700 mt-1">+ Add Item</button></div>';
    h+='<div class="flex justify-end gap-2 pt-2"><button type="button" onclick="closeModal()" class="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg">Cancel</button><button type="submit" class="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm font-medium">Create Quotation</button></div>';
    h+='</form></div>';
    openModal(h);
  }catch(e){toast(e.message,false);}
}
function autoParty(sel){
  const opt=sel.options[sel.selectedIndex];
  const pid=opt.dataset.party;
  if(pid)document.getElementById('quoParty').value=pid;
}
function addQuoItemRow(){
  const c=document.getElementById('quoItems');
  const r=document.createElement('div');
  r.className='quo-item-row flex gap-2 items-end';
  let opts='';_quoProducts.forEach(p=>{opts+='<option value="'+p.id+'">'+p.name+' ('+p.code+')</option>';});
  r.innerHTML='<div class="flex-1"><select class="item-product w-full px-2 py-1.5 border border-slate-300 rounded text-xs outline-none">'+opts+'</select></div>'+
    '<div class="w-24"><input type="number" class="item-qty w-full px-2 py-1.5 border border-slate-300 rounded text-xs outline-none" value="1" min="1"/></div>'+
    '<div class="w-28"><input type="number" step="0.01" class="item-price w-full px-2 py-1.5 border border-slate-300 rounded text-xs outline-none" value="0"/></div>'+
    '<button type="button" onclick="this.closest(\'.quo-item-row\').remove()" class="text-red-400 hover:text-red-600 text-lg pb-1">&times;</button>';
  c.appendChild(r);
}
async function saveQuo(e){
  e.preventDefault();
  const fd=new FormData(e.target);
  const rows=document.querySelectorAll('.quo-item-row');
  const items=[];
  rows.forEach(r=>{
    const pid=parseInt(r.querySelector('.item-product').value);
    const prod=_quoProducts.find(p=>p.id===pid);
    items.push({product_id:pid,quantity:parseInt(r.querySelector('.item-qty').value),unit_price:parseFloat(r.querySelector('.item-price').value),vat_rate:prod?prod.vat_rate:15});
  });
  if(items.length===0){toast('Add at least one item',false);return;}
  const body={rfq_id:parseInt(fd.get('rfq_id')),party_id:parseInt(fd.get('party_id')),user_id:user.id,date:fd.get('date'),notes:fd.get('notes'),items};
  try{await api('/quotations',{method:'POST',body:JSON.stringify(body)});closeModal();toast('Quotation created');render_quotations();}catch(e){toast(e.message,false);}
}
async function viewQuotation(id){
  try{
    const r=await api('/quotations/'+id);
    const d=r.data;
    let h='<div class="p-6"><div class="flex items-center justify-between mb-6"><h3 class="text-lg font-bold">'+d.quote_number+'</h3><button onclick="closeModal()" class="text-slate-400 hover:text-slate-600 text-xl">&times;</button></div>';
    h+='<div class="grid grid-cols-2 gap-4 mb-4 text-sm">';
    h+='<div><span class="text-slate-500">RFQ:</span> '+(d.rfq_number||'-')+'</div>';
    h+='<div><span class="text-slate-500">Party:</span> <strong>'+(d.party_name||'N/A')+'</strong></div>';
    h+='<div><span class="text-slate-500">Date:</span> '+fmtDate(d.date)+'</div>';
    h+='<div><span class="text-slate-500">Status:</span> <span class="text-[10px] px-2 py-0.5 rounded-full '+statusColor(d.status)+'">'+d.status+'</span></div>';
    h+='</div>';
    h+='<table class="w-full text-sm mb-4"><thead><tr class="bg-slate-50 border-b border-slate-200"><th class="px-3 py-2 text-left text-xs font-semibold text-slate-500">Product</th><th class="px-3 py-2 text-right text-xs font-semibold text-slate-500">Qty</th><th class="px-3 py-2 text-right text-xs font-semibold text-slate-500">Price</th><th class="px-3 py-2 text-right text-xs font-semibold text-slate-500">VAT</th><th class="px-3 py-2 text-right text-xs font-semibold text-slate-500">Total</th></tr></thead><tbody>';
    d.items.forEach(it=>{
      h+='<tr class="border-b border-slate-100"><td class="px-3 py-2">'+it.product_name+'</td><td class="px-3 py-2 text-right">'+it.quantity+'</td><td class="px-3 py-2 text-right">$'+fmt$(it.unit_price)+'</td><td class="px-3 py-2 text-right">'+it.vat_rate+'%</td><td class="px-3 py-2 text-right font-semibold">$'+fmt$(it.total)+'</td></tr>';
    });
    h+='</tbody></table>';
    h+='<div class="text-right text-sm font-bold text-slate-800">Total: $'+fmt$(d.total_amount)+'</div>';
    h+='</div>';
    openModal(h);
  }catch(e){toast(e.message,false);}
}
async function updateQuoStatus(id,status){
  try{await api('/quotations/'+id+'/status',{method:'PATCH',body:JSON.stringify({status})});toast('Quotation updated');render_quotations();}catch(e){toast(e.message,false);}
}
