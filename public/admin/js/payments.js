async function render_payments(page=1){
  document.getElementById('content').innerHTML='<div class="text-center py-12 text-slate-400">Loading payments...</div>';
  try{
    const res=await api('/payments?page='+page+'&limit=10');
    const items=res.data.items,total=res.data.total;
    let h='<div class="fade">';
    h+='<div class="flex items-center justify-between mb-6">';
    h+='<h3 class="text-lg font-bold text-slate-800">Payments <span class="text-sm font-normal text-slate-400">('+total+')</span></h3>';
    h+='<button onclick="showPayForm()" class="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm font-medium transition-colors">+ New Payment</button>';
    h+='</div>';
    h+='<div class="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden"><table class="w-full text-sm"><thead><tr class="bg-slate-50 border-b border-slate-200">';
    h+='<th class="px-4 py-3 text-left text-xs font-semibold text-slate-500">Number</th>';
    h+='<th class="px-4 py-3 text-left text-xs font-semibold text-slate-500">Invoice</th>';
    h+='<th class="px-4 py-3 text-left text-xs font-semibold text-slate-500">Party</th>';
    h+='<th class="px-4 py-3 text-left text-xs font-semibold text-slate-500">Date</th>';
    h+='<th class="px-4 py-3 text-right text-xs font-semibold text-slate-500">Amount</th>';
    h+='<th class="px-4 py-3 text-left text-xs font-semibold text-slate-500">Method</th>';
    h+='<th class="px-4 py-3 text-left text-xs font-semibold text-slate-500">Reference</th>';
    h+='</tr></thead><tbody>';
    if(items.length===0)h+='<tr><td colspan="7" class="px-4 py-8 text-center text-slate-400">No payments found</td></tr>';
    items.forEach(p=>{
      h+='<tr class="border-b border-slate-100 hover:bg-slate-50">';
      h+='<td class="px-4 py-3 font-mono text-xs font-semibold text-slate-700">'+p.payment_number+'</td>';
      h+='<td class="px-4 py-3 text-xs text-slate-500">'+(p.invoice_number||'-')+'</td>';
      h+='<td class="px-4 py-3 font-medium">'+(p.party_name||'-')+'</td>';
      h+='<td class="px-4 py-3 text-slate-500">'+fmtDate(p.date)+'</td>';
      h+='<td class="px-4 py-3 text-right font-bold text-green-600">$'+fmt$(p.amount)+'</td>';
      h+='<td class="px-4 py-3 text-xs text-slate-500"><span class="bg-slate-100 px-2 py-0.5 rounded">'+p.method+'</span></td>';
      h+='<td class="px-4 py-3 text-xs text-slate-500">'+(p.reference||'-')+'</td>';
      h+='</tr>';
    });
    h+='</tbody></table></div>';
    h+=pagination(total,10,page,'render_payments');
    h+='</div>';
    document.getElementById('content').innerHTML=h;
  }catch(e){document.getElementById('content').innerHTML='<div class="text-red-500 text-sm p-6">'+e.message+'</div>';}
}
async function showPayForm(){
  try{
    const[invRes,paRes]=await Promise.all([api('/invoices?status=partially_paid&limit=100'),api('/invoices?status=pending&limit=100')]);
    const invAll=[...invRes.data.items,...(await api('/invoices?limit=100')).data.items];
    const uniqueInv=[];
    const seen=new Set();
    invAll.forEach(i=>{if(!seen.has(i.id)){seen.add(i.id);uniqueInv.push(i);}});
    const parties=paRes.data.items;
    let iOpts='';uniqueInv.forEach(i=>{
      if(i.status!=='paid')iOpts+='<option value="'+i.id+'" data-party="'+i.party_id+'" data-due="'+i.amount_due+'">'+i.invoice_number+' - Due: $'+fmt$(i.amount_due)+'</option>';
    });
    let h='<div class="p-6"><div class="flex items-center justify-between mb-6"><h3 class="text-lg font-bold">New Payment</h3><button onclick="closeModal()" class="text-slate-400 hover:text-slate-600 text-xl">&times;</button></div>';
    h+='<form onsubmit="savePay(event)" class="space-y-4">';
    h+='<div><label class="block text-xs font-semibold text-slate-600 mb-1">Invoice *</label><select name="invoice_id" id="payInvoice" required onchange="autoPayParty(this)" class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm outline-none"><option value="">Select invoice</option>'+iOpts+'</select></div>';
    h+='<div><label class="block text-xs font-semibold text-slate-600 mb-1">Party ID *</label><input name="party_id" id="payParty" type="number" required class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm outline-none" readonly/></div>';
    h+='<div class="grid grid-cols-2 gap-4">';
    h+='<div><label class="block text-xs font-semibold text-slate-600 mb-1">Amount *</label><input name="amount" type="number" step="0.01" required class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm outline-none"/></div>';
    h+='<div><label class="block text-xs font-semibold text-slate-600 mb-1">Method *</label><select name="method" required class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm outline-none"><option value="cash">Cash</option><option value="bank_transfer">Bank Transfer</option><option value="check">Check</option><option value="online">Online</option></select></div>';
    h+='</div>';
    h+='<div><label class="block text-xs font-semibold text-slate-600 mb-1">Date *</label><input name="date" type="date" value="'+new Date().toISOString().slice(0,10)+'" required class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm outline-none"/></div>';
    h+='<div><label class="block text-xs font-semibold text-slate-600 mb-1">Reference</label><input name="reference" class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm outline-none"/></div>';
    h+='<div><label class="block text-xs font-semibold text-slate-600 mb-1">Notes</label><textarea name="notes" rows="2" class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm outline-none"></textarea></div>';
    h+='<div class="flex justify-end gap-2 pt-2"><button type="button" onclick="closeModal()" class="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg">Cancel</button><button type="submit" class="px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg text-sm font-medium">Record Payment</button></div>';
    h+='</form></div>';
    openModal(h);
  }catch(e){toast(e.message,false);}
}
function autoPayParty(sel){
  const opt=sel.options[sel.selectedIndex];
  const pid=opt.dataset.party;
  if(pid)document.getElementById('payParty').value=pid;
}
async function savePay(e){
  e.preventDefault();
  const fd=new FormData(e.target);
  const body={invoice_id:parseInt(fd.get('invoice_id')),party_id:parseInt(fd.get('party_id')),user_id:user.id,amount:parseFloat(fd.get('amount')),method:fd.get('method'),date:fd.get('date'),reference:fd.get('reference'),notes:fd.get('notes')};
  try{await api('/payments',{method:'POST',body:JSON.stringify(body)});closeModal();toast('Payment recorded');render_payments();}catch(e){toast(e.message,false);}
}
