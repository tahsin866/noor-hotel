let _invChallans=[];
let _invParties=[];
let _invFilteredPage=1;
async function render_invoices(page=1){
  _invFilteredPage=page;
  document.getElementById('content').innerHTML='<div class="text-center py-12 text-slate-400">Loading invoices...</div>';
  try{
    if(!_invParties.length){
      const paRes=await api('/parties?page=1&limit=500');
      _invParties=paRes.data.items;
    }
    const partyId=document.getElementById('invFilterParty')?document.getElementById('invFilterParty').value:'';
    const dateFrom=document.getElementById('invFilterFrom')?document.getElementById('invFilterFrom').value:'';
    const dateTo=document.getElementById('invFilterTo')?document.getElementById('invFilterTo').value:'';
    let qs='/invoices?page='+page+'&limit=10';
    if(partyId)qs+='&party_id='+partyId;
    if(dateFrom)qs+='&date_from='+dateFrom;
    if(dateTo)qs+='&date_to='+dateTo;
    const res=await api(qs);
    const items=res.data.items,total=res.data.total;
    let h='<div class="fade">';
    h+='<div class="flex items-center justify-between mb-4">';
    h+='<h3 class="text-lg font-bold text-slate-800">Invoices <span class="text-sm font-normal text-slate-400">('+total+')</span></h3>';
    h+='<div class="flex items-center gap-2">';
    h+='<button onclick="printSelectedInvoices()" id="btnPrintSelected" class="hidden px-4 py-2 bg-purple-500 hover:bg-purple-600 text-white rounded-lg text-sm font-medium transition-colors">Print Selected (<span id="selectedCount">0</span>)</button>';
    h+='<button onclick="showInvForm()" class="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm font-medium transition-colors">+ New Invoice</button>';
    h+='</div></div>';
    h+='<div class="bg-white rounded-xl shadow-sm border border-slate-200 p-3 mb-4 flex flex-wrap items-end gap-3">';
    h+='<div class="flex flex-col"><label class="text-[10px] font-semibold text-slate-400 uppercase mb-1">Party</label><select id="invFilterParty" onchange="render_invoices(1)" class="px-3 py-1.5 border border-slate-300 rounded-lg text-sm outline-none"><option value="">All Parties</option>';
    _invParties.forEach(p=>{h+='<option value="'+p.id+'"'+(String(p.id)===String(partyId)?' selected':'')+'>'+p.name+'</option>';});
    h+='</select></div>';
    h+='<div class="flex flex-col"><label class="text-[10px] font-semibold text-slate-400 uppercase mb-1">From</label><input id="invFilterFrom" type="date" value="'+dateFrom+'" onchange="render_invoices(1)" class="px-3 py-1.5 border border-slate-300 rounded-lg text-sm outline-none"/></div>';
    h+='<div class="flex flex-col"><label class="text-[10px] font-semibold text-slate-400 uppercase mb-1">To</label><input id="invFilterTo" type="date" value="'+dateTo+'" onchange="render_invoices(1)" class="px-3 py-1.5 border border-slate-300 rounded-lg text-sm outline-none"/></div>';
    h+='<button onclick="clearInvFilters()" class="px-3 py-1.5 text-xs text-slate-500 hover:bg-slate-100 rounded-lg border border-slate-300">Clear</button>';
    h+='</div>';
    h+='<div class="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden"><table class="w-full text-sm"><thead><tr class="bg-slate-50 border-b border-slate-200">';
    h+='<th class="px-4 py-3 text-left"><input type="checkbox" id="invSelectAll" onchange="toggleSelectAllInv(this)" class="rounded text-blue-500"/></th>';
    h+='<th class="px-4 py-3 text-left text-xs font-semibold text-slate-500">Number</th>';
    h+='<th class="px-4 py-3 text-left text-xs font-semibold text-slate-500">Party</th>';
    h+='<th class="px-4 py-3 text-left text-xs font-semibold text-slate-500">Date</th>';
    h+='<th class="px-4 py-3 text-left text-xs font-semibold text-slate-500">Due</th>';
    h+='<th class="px-4 py-3 text-right text-xs font-semibold text-slate-500">Amount</th>';
    h+='<th class="px-4 py-3 text-right text-xs font-semibold text-slate-500">Paid</th>';
    h+='<th class="px-4 py-3 text-right text-xs font-semibold text-slate-500">Due</th>';
    h+='<th class="px-4 py-3 text-center text-xs font-semibold text-slate-500">Status</th>';
    h+='<th class="px-4 py-3 text-center text-xs font-semibold text-slate-500">Actions</th>';
    h+='</tr></thead><tbody>';
    if(items.length===0)h+='<tr><td colspan="10" class="px-4 py-8 text-center text-slate-400">No invoices found</td></tr>';
    items.forEach(inv=>{
      h+='<tr class="border-b border-slate-100 hover:bg-slate-50">';
      h+='<td class="px-4 py-3"><input type="checkbox" name="inv_ids" value="'+inv.id+'" onchange="updateInvSelection()" class="rounded text-blue-500 inv-checkbox"/></td>';
      h+='<td class="px-4 py-3 font-mono text-xs font-semibold text-slate-700">'+inv.invoice_number+'</td>';
      h+='<td class="px-4 py-3 font-medium">'+(inv.party_name||'-')+'</td>';
      h+='<td class="px-4 py-3 text-slate-500">'+fmtDate(inv.date)+'</td>';
      h+='<td class="px-4 py-3 text-slate-500">'+fmtDate(inv.due_date)+'</td>';
      h+='<td class="px-4 py-3 text-right font-semibold">'+fmt$(inv.total_amount)+'</td>';
      h+='<td class="px-4 py-3 text-right text-green-600">'+fmt$(inv.amount_paid)+'</td>';
      h+='<td class="px-4 py-3 text-right text-red-600">'+fmt$(inv.amount_due)+'</td>';
      h+='<td class="px-4 py-3 text-center"><span class="text-[10px] px-2 py-0.5 rounded-full '+statusColor(inv.status)+'">'+inv.status+'</span></td>';
      h+='<td class="px-4 py-3 text-center">';
      h+='<button onclick="viewInvoice('+inv.id+')" class="text-xs text-blue-500 hover:text-blue-700 mr-2">View</button>';
      h+='<button onclick="printInvoice('+inv.id+')" class="text-xs text-purple-500 hover:text-purple-700">Print</button>';
      h+='</td></tr>';
    });
    h+='</tbody></table></div>';
    h+=pagination(total,10,page,'render_invoices');
    h+='</div>';
    document.getElementById('content').innerHTML=h;
  }catch(e){document.getElementById('content').innerHTML='<div class="text-red-500 text-sm p-6">'+e.message+'</div>';}
}
function clearInvFilters(){
  render_invoices(1);
}
function toggleSelectAllInv(cb){
  document.querySelectorAll('.inv-checkbox').forEach(c=>{c.checked=cb.checked;});
  updateInvSelection();
}
function updateInvSelection(){
  const cbs=document.querySelectorAll('.inv-checkbox:checked');
  const count=cbs.length;
  const btn=document.getElementById('btnPrintSelected');
  const cnt=document.getElementById('selectedCount');
  if(count>0){btn.classList.remove('hidden');btn.classList.add('inline-flex');cnt.textContent=count;}
  else{btn.classList.add('hidden');btn.classList.remove('inline-flex');cnt.textContent='0';}
  const allCb=document.getElementById('invSelectAll');
  const all=document.querySelectorAll('.inv-checkbox');
  allCb.checked=all.length>0&&count===all.length;
}
async function printSelectedInvoices(){
  const cbs=document.querySelectorAll('.inv-checkbox:checked');
  if(!cbs.length){toast('Select at least one invoice',false);return;}
  const ids=[];cbs.forEach(cb=>{ids.push(parseInt(cb.value));});
  try{
    const results=await Promise.all(ids.map(id=>api('/invoices/'+id)));
    const invoices=results.map(r=>r.data);
    let allHtml='';
    invoices.forEach((d,idx)=>{
      let chlRows='';
      if(d.challans&&d.challans.length){
        chlRows=d.challans.map((c,i)=>'<tr><td style="padding:6px 12px;border:1px solid #e2e8f0;">'+(i+1)+'</td><td style="padding:6px 12px;border:1px solid #e2e8f0;font-weight:600;">'+c.challan_number+'</td><td style="padding:6px 12px;border:1px solid #e2e8f0;">'+(c.product_name||c.po_number||'-')+'</td><td style="padding:6px 12px;border:1px solid #e2e8f0;">'+fmtDate(c.challan_date)+'</td><td style="padding:6px 12px;border:1px solid #e2e8f0;text-align:center;"><span style="padding:2px 8px;border-radius:12px;font-size:11px;background:#dbeafe;color:#1d4ed8;">'+c.challan_status+'</span></td></tr>').join('');
      }
      let itemRows='';
      d.items.forEach((it,i)=>{
        itemRows+='<tr><td style="padding:8px 12px;border:1px solid #e2e8f0;">'+(i+1)+'</td><td style="padding:8px 12px;border:1px solid #e2e8f0;">'+it.product_name+'</td><td style="padding:8px 12px;border:1px solid #e2e8f0;text-align:center;">'+it.quantity+'</td><td style="padding:8px 12px;border:1px solid #e2e8f0;text-align:right;">'+fmt$(it.unit_price)+'</td><td style="padding:8px 12px;border:1px solid #e2e8f0;text-align:right;">'+fmt$(it.vat_amount)+'</td><td style="padding:8px 12px;border:1px solid #e2e8f0;text-align:right;font-weight:bold;">'+fmt$(it.total)+'</td></tr>';
      });
      allHtml+='<div class="invoice-page" style="page-break-after:always;padding:20px;border-bottom:2px dashed #e2e8f0;">';
      allHtml+='<div style="border-bottom:3px solid #2563eb;padding-bottom:12px;margin-bottom:16px;"><h1 style="font-size:22px;margin:0;color:#0f172a;">INVOICE</h1><p style="color:#64748b;margin:4px 0 0;font-size:12px;">Noor Hotel PRG</p></div>';
      allHtml+='<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px 24px;margin-bottom:16px;font-size:13px;">';
      allHtml+='<div><span style="color:#64748b;font-weight:600;">Invoice No:</span> <strong>'+d.invoice_number+'</strong></div>';
      allHtml+='<div><span style="color:#64748b;font-weight:600;">Date:</span> '+fmtDate(d.date)+'</div>';
      allHtml+='<div><span style="color:#64748b;font-weight:600;">Party:</span> <strong>'+(d.party_name||'N/A')+'</strong></div>';
      allHtml+='<div><span style="color:#64748b;font-weight:600;">Due Date:</span> '+fmtDate(d.due_date)+'</div>';
      allHtml+='<div><span style="color:#64748b;font-weight:600;">Status:</span> '+d.status+'</div>';
      allHtml+='</div>';
      if(d.challans&&d.challans.length){
        allHtml+='<h3 style="font-size:14px;margin:16px 0 8px;color:#475569;">Challans</h3>';
        allHtml+='<table style="width:100%;border-collapse:collapse;margin-bottom:16px;"><thead><tr><th style="background:#f1f5f9;padding:8px 12px;border:1px solid #e2e8f0;text-align:left;font-size:12px;color:#475569;width:40px;">#</th><th style="background:#f1f5f9;padding:8px 12px;border:1px solid #e2e8f0;text-align:left;font-size:12px;color:#475569;">Challan No</th><th style="background:#f1f5f9;padding:8px 12px;border:1px solid #e2e8f0;text-align:left;font-size:12px;color:#475569;">Product/PO</th><th style="background:#f1f5f9;padding:8px 12px;border:1px solid #e2e8f0;text-align:left;font-size:12px;color:#475569;">Date</th><th style="background:#f1f5f9;padding:8px 12px;border:1px solid #e2e8f0;text-align:center;font-size:12px;color:#475569;width:100px;">Status</th></tr></thead><tbody>'+chlRows+'</tbody></table>';
      }
      allHtml+='<h3 style="font-size:14px;margin:16px 0 8px;color:#475569;">Items</h3>';
      allHtml+='<table style="width:100%;border-collapse:collapse;margin-bottom:16px;"><thead><tr><th style="background:#f1f5f9;padding:8px 12px;border:1px solid #e2e8f0;text-align:left;font-size:12px;color:#475569;width:40px;">#</th><th style="background:#f1f5f9;padding:8px 12px;border:1px solid #e2e8f0;text-align:left;font-size:12px;color:#475569;">Product</th><th style="background:#f1f5f9;padding:8px 12px;border:1px solid #e2e8f0;text-align:center;font-size:12px;color:#475569;width:80px;">Qty</th><th style="background:#f1f5f9;padding:8px 12px;border:1px solid #e2e8f0;text-align:right;font-size:12px;color:#475569;width:100px;">Price</th><th style="background:#f1f5f9;padding:8px 12px;border:1px solid #e2e8f0;text-align:right;font-size:12px;color:#475569;width:100px;">VAT</th><th style="background:#f1f5f9;padding:8px 12px;border:1px solid #e2e8f0;text-align:right;font-size:12px;color:#475569;width:100px;">Total</th></tr></thead><tbody>'+itemRows+'</tbody></table>';
      allHtml+='<div style="text-align:right;font-size:14px;margin-top:12px;">';
      allHtml+='<div>Subtotal: <strong>'+fmt$(d.subtotal)+'</strong></div>';
      allHtml+='<div>VAT: <strong>'+fmt$(d.total_vat)+'</strong></div>';
      allHtml+='<div style="font-size:16px;border-top:2px solid #e2e8f0;padding-top:6px;margin-top:6px;">Total: <strong>'+fmt$(d.total_amount)+'</strong></div>';
      allHtml+='<div style="color:#16a34a;">Paid: <strong>'+fmt$(d.amount_paid)+'</strong></div>';
      allHtml+='<div style="color:#dc2626;">Due: <strong>'+fmt$(d.amount_due)+'</strong></div>';
      allHtml+='</div>';
      if(d.notes)allHtml+='<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;padding:12px;margin-top:16px;font-size:12px;color:#64748b;"><strong>Notes:</strong> '+d.notes+'</div>';
      allHtml+='<div style="margin-top:30px;text-align:center;font-size:10px;color:#94a3b8;border-top:1px solid #e2e8f0;padding-top:8px;">Generated on '+new Date().toLocaleDateString('en-GB')+' &mdash; Noor Hotel PRG</div>';
      allHtml+='</div>';
    });
    const printHtml='<!DOCTYPE html><html><head><meta charset="UTF-8"/><title>Invoice Batch Print</title><style>@page{size:A4;margin:15mm;}body{font-family:Arial,Helvetica,sans-serif;color:#1e293b;margin:0;padding:0;font-size:13px;}</style></head><body>'+allHtml+'</body></html>';
    const win=window.open('','_blank','width=800,height=600');
    win.document.write(printHtml);
    win.document.close();
    win.focus();
    setTimeout(()=>{win.print();},500);
  }catch(e){toast(e.message,false);}
}
async function showInvForm(){
  try{
    const[chlRes,paRes]=await Promise.all([api('/challans?status=dispatched&limit=500'),api('/parties?page=1&limit=100')]);
    _invChallans=chlRes.data.items;
    const parties=paRes.data.items;
    let pOpts='';parties.forEach(p=>{pOpts+='<option value="'+p.id+'">'+p.name+'</option>';});
    let h='<div class="p-6"><div class="flex items-center justify-between mb-6"><h3 class="text-lg font-bold">New Invoice</h3><button onclick="closeModal()" class="text-slate-400 hover:text-slate-600 text-xl">&times;</button></div>';
    h+='<form onsubmit="saveInv(event)" class="space-y-4">';
    h+='<div class="grid grid-cols-2 gap-4">';
    h+='<div><label class="block text-xs font-semibold text-slate-600 mb-1">Party *</label><select name="party_id" required onchange="filterInvChallansByParty()" class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm outline-none"><option value="">Select party</option>'+pOpts+'</select></div>';
    h+='<div><label class="block text-xs font-semibold text-slate-600 mb-1">Date *</label><input name="date" type="date" value="'+new Date().toISOString().slice(0,10)+'" required class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm outline-none"/></div>';
    h+='</div>';
    h+='<div><label class="block text-xs font-semibold text-slate-600 mb-1">Due Date *</label><input name="due_date" type="date" required class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm outline-none"/></div>';
    h+='<div><label class="block text-xs font-semibold text-slate-600 mb-2">Challans *</label>';
    h+='<input id="chlSearchInput" type="text" placeholder="Search by challan, product, PO..." oninput="filterInvChallans()" class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm outline-none mb-2"/>';
    h+='<div id="chlList" class="space-y-1 max-h-48 overflow-y-auto">';
    h+='<div class="text-xs text-slate-400 py-2">Select a party to view challans</div>';
    h+='</div></div>';
    h+='<div><label class="block text-xs font-semibold text-slate-600 mb-1">Notes</label><textarea name="notes" rows="2" class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm outline-none"></textarea></div>';
    h+='<div class="flex justify-end gap-2 pt-2"><button type="button" onclick="closeModal()" class="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg">Cancel</button><button type="submit" class="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm font-medium">Create Invoice</button></div>';
    h+='</form></div>';
    openModal(h);
  }catch(e){toast(e.message,false);}
}
function filterInvChallansByParty(){
  const partyId=document.querySelector('select[name="party_id"]').value;
  const list=document.getElementById('chlList');
  if(!partyId){list.innerHTML='<div class="text-xs text-slate-400 py-2">Select a party to view challans</div>';return;}
  const filtered=_invChallans.filter(c=>String(c.party_id)===String(partyId));
  let h='';
  filtered.forEach(c=>{
    const search=(c.challan_number+' '+(c.product_name||'')+' '+(c.po_number||'')+' '+(c.party_name||'')).toLowerCase();
    h+='<label class="flex items-center gap-2 p-2 bg-slate-50 rounded text-sm cursor-pointer hover:bg-slate-100 chl-item" data-search="'+search+'">';
    h+='<input type="checkbox" name="challan_ids" value="'+c.id+'" class="rounded text-blue-500"/>';
    h+='<span class="font-mono text-xs">'+c.challan_number+'</span> - <span class="text-slate-500">'+(c.product_name||c.po_number||c.delivery_number||'-')+'</span>';
    h+='</label>';
  });
  if(filtered.length===0)h='<div class="text-xs text-slate-400 py-2">No dispatched challans for this party</div>';
  list.innerHTML=h;
  document.getElementById('chlSearchInput').value='';
}
function filterInvChallans(){
  const q=document.getElementById('chlSearchInput').value.toLowerCase();
  document.querySelectorAll('#chlList .chl-item').forEach(el=>{
    el.style.display=el.dataset.search.includes(q)?'':'none';
  });
}
async function saveInv(e){
  e.preventDefault();
  const fd=new FormData(e.target);
  const cbs=document.querySelectorAll('input[name="challan_ids"]:checked');
  const challan_ids=[];cbs.forEach(cb=>{challan_ids.push(parseInt(cb.value));});
  if(challan_ids.length===0){toast('Select at least one challan',false);return;}
  const body={party_id:parseInt(fd.get('party_id')),user_id:user.id,date:fd.get('date'),due_date:fd.get('due_date'),notes:fd.get('notes'),challan_ids};
  try{await api('/invoices',{method:'POST',body:JSON.stringify(body)});closeModal();toast('Invoice created');render_invoices();}catch(e){toast(e.message,false);}
}
async function viewInvoice(id){
  try{
    const r=await api('/invoices/'+id);
    const d=r.data;
    let h='<div class="p-6"><div class="flex items-center justify-between mb-6"><h3 class="text-lg font-bold">'+d.invoice_number+'</h3><button onclick="closeModal()" class="text-slate-400 hover:text-slate-600 text-xl">&times;</button></div>';
    h+='<div class="grid grid-cols-2 gap-4 mb-4 text-sm">';
    h+='<div><span class="text-slate-500">Party:</span> <strong>'+(d.party_name||'N/A')+'</strong></div>';
    h+='<div><span class="text-slate-500">Status:</span> <span class="text-[10px] px-2 py-0.5 rounded-full '+statusColor(d.status)+'">'+d.status+'</span></div>';
    h+='<div><span class="text-slate-500">Date:</span> '+fmtDate(d.date)+'</div>';
    h+='<div><span class="text-slate-500">Due:</span> '+fmtDate(d.due_date)+'</div>';
    h+='</div>';
    if(d.challans&&d.challans.length){
      h+='<div class="mb-4"><span class="text-slate-500 text-sm">Challans:</span>';
      h+='<div class="mt-2 space-y-2">';
      d.challans.forEach(c=>{
        h+='<div class="flex items-center gap-3 p-2 bg-slate-50 rounded-lg border border-slate-200">';
        h+='<span class="font-mono text-xs font-semibold text-slate-700">'+c.challan_number+'</span>';
        h+='<span class="text-xs text-slate-400">|</span>';
        h+='<span class="text-xs text-slate-500">'+(c.product_name||c.po_number||'-')+'</span>';
        h+='<span class="text-xs text-slate-400">|</span>';
        h+='<span class="text-xs text-slate-500">'+(c.party_name||'-')+'</span>';
        h+='<span class="text-xs text-slate-400">|</span>';
        h+='<span class="text-xs text-slate-500">'+fmtDate(c.challan_date)+'</span>';
        h+='<span class="text-[10px] px-2 py-0.5 rounded-full '+statusColor(c.challan_status)+'">'+c.challan_status+'</span>';
        h+='</div>';
      });
      h+='</div></div>';
    }
    h+='<table class="w-full text-sm mb-4"><thead><tr class="bg-slate-50 border-b border-slate-200"><th class="px-3 py-2 text-left text-xs font-semibold text-slate-500">Product</th><th class="px-3 py-2 text-right text-xs font-semibold text-slate-500">Qty</th><th class="px-3 py-2 text-right text-xs font-semibold text-slate-500">Price</th><th class="px-3 py-2 text-right text-xs font-semibold text-slate-500">VAT</th><th class="px-3 py-2 text-right text-xs font-semibold text-slate-500">Total</th></tr></thead><tbody>';
    d.items.forEach(it=>{
      h+='<tr class="border-b border-slate-100"><td class="px-3 py-2">'+it.product_name+'</td><td class="px-3 py-2 text-right">'+it.quantity+'</td><td class="px-3 py-2 text-right">'+fmt$(it.unit_price)+'</td><td class="px-3 py-2 text-right">'+it.vat_rate+'% ('+fmt$(it.vat_amount)+')</td><td class="px-3 py-2 text-right font-semibold">'+fmt$(it.total)+'</td></tr>';
    });
    h+='</tbody></table>';
    h+='<div class="grid grid-cols-3 gap-4 text-sm border-t border-slate-200 pt-4">';
    h+='<div><span class="text-slate-500">Subtotal:</span> <strong>'+fmt$(d.subtotal)+'</strong></div>';
    h+='<div><span class="text-slate-500">VAT:</span> <strong>'+fmt$(d.total_vat)+'</strong></div>';
    h+='<div><span class="text-slate-500">Total:</span> <strong class="text-lg">'+fmt$(d.total_amount)+'</strong></div>';
    h+='</div>';
    h+='<div class="grid grid-cols-2 gap-4 text-sm mt-2">';
    h+='<div class="text-green-600"><span class="text-slate-500">Paid:</span> <strong>'+fmt$(d.amount_paid)+'</strong></div>';
    h+='<div class="text-red-600"><span class="text-slate-500">Due:</span> <strong>'+fmt$(d.amount_due)+'</strong></div>';
    h+='</div>';
    h+='<div class="flex justify-end mt-4"><button onclick="printInvoice('+d.id+')" class="px-4 py-2 bg-purple-500 hover:bg-purple-600 text-white rounded-lg text-sm font-medium">Print Invoice</button></div>';
    h+='</div>';
    openModal(h);
  }catch(e){toast(e.message,false);}
}
async function printInvoice(id){
  try{
    const r=await api('/invoices/'+id);
    const d=r.data;
    let chlRows='';
    if(d.challans&&d.challans.length){
      chlRows=d.challans.map((c,i)=>'<tr><td style="padding:6px 12px;border:1px solid #e2e8f0;">'+(i+1)+'</td><td style="padding:6px 12px;border:1px solid #e2e8f0;font-weight:600;">'+c.challan_number+'</td><td style="padding:6px 12px;border:1px solid #e2e8f0;">'+(c.product_name||c.po_number||'-')+'</td><td style="padding:6px 12px;border:1px solid #e2e8f0;">'+fmtDate(c.challan_date)+'</td><td style="padding:6px 12px;border:1px solid #e2e8f0;text-align:center;"><span style="padding:2px 8px;border-radius:12px;font-size:11px;background:#dbeafe;color:#1d4ed8;">'+c.challan_status+'</span></td></tr>').join('');
    }
    let itemRows='';
    d.items.forEach((it,i)=>{
      itemRows+='<tr><td style="padding:8px 12px;border:1px solid #e2e8f0;">'+(i+1)+'</td><td style="padding:8px 12px;border:1px solid #e2e8f0;">'+it.product_name+'</td><td style="padding:8px 12px;border:1px solid #e2e8f0;text-align:center;">'+it.quantity+'</td><td style="padding:8px 12px;border:1px solid #e2e8f0;text-align:right;">'+fmt$(it.unit_price)+'</td><td style="padding:8px 12px;border:1px solid #e2e8f0;text-align:right;">'+fmt$(it.vat_amount)+'</td><td style="padding:8px 12px;border:1px solid #e2e8f0;text-align:right;font-weight:bold;">'+fmt$(it.total)+'</td></tr>';
    });
    const today=new Date().toLocaleDateString('en-GB');
    const printHtml='<!DOCTYPE html><html><head><meta charset="UTF-8"/><title>Invoice '+d.invoice_number+'</title><style>@page{size:A4;margin:15mm;}body{font-family:Arial,Helvetica,sans-serif;color:#1e293b;margin:0;padding:20px;font-size:13px;}h1{font-size:22px;margin:0;color:#0f172a;}.header{border-bottom:3px solid #2563eb;padding-bottom:12px;margin-bottom:16px;}.info-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px 24px;margin-bottom:16px;font-size:13px;}.info-grid span.label{color:#64748b;font-weight:600;}table.items{width:100%;border-collapse:collapse;margin-bottom:16px;}table.items th{background:#f1f5f9;padding:8px 12px;border:1px solid #e2e8f0;text-align:left;font-size:12px;color:#475569;text-transform:uppercase;letter-spacing:0.5px;}table.items td{padding:8px 12px;border:1px solid #e2e8f0;}.totals{text-align:right;font-size:14px;margin-top:12px;}.totals div{margin-bottom:4px;}.notes{background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;padding:12px;margin-bottom:20px;font-size:12px;color:#64748b;}.footer{margin-top:30px;text-align:center;font-size:10px;color:#94a3b8;border-top:1px solid #e2e8f0;padding-top:8px;}</style></head><body>'
      +'<div class="header"><h1>INVOICE</h1><p style="color:#64748b;margin:4px 0 0;font-size:12px;">Noor Hotel PRG</p></div>'
      +'<div class="info-grid">'
      +'<div><span class="label">Invoice No:</span> <strong>'+d.invoice_number+'</strong></div>'
      +'<div><span class="label">Date:</span> '+fmtDate(d.date)+'</div>'
      +'<div><span class="label">Party:</span> <strong>'+(d.party_name||'N/A')+'</strong></div>'
      +'<div><span class="label">Due Date:</span> '+fmtDate(d.due_date)+'</div>'
      +'<div><span class="label">Status:</span> '+d.status+'</div>'
      +'</div>'
      +(d.challans&&d.challans.length?'<h3 style="font-size:14px;margin:16px 0 8px;color:#475569;">Challans</h3><table class="items"><thead><tr><th style="width:40px;">#</th><th>Challan No</th><th>Product/PO</th><th>Date</th><th style="width:100px;text-align:center;">Status</th></tr></thead><tbody>'+chlRows+'</tbody></table>':'')
      +'<h3 style="font-size:14px;margin:16px 0 8px;color:#475569;">Items</h3>'
      +'<table class="items"><thead><tr><th style="width:40px;">#</th><th>Product</th><th style="width:80px;text-align:center;">Qty</th><th style="width:100px;text-align:right;">Price</th><th style="width:100px;text-align:right;">VAT</th><th style="width:100px;text-align:right;">Total</th></tr></thead><tbody>'
      +itemRows+'</tbody></table>'
      +'<div class="totals">'
      +'<div>Subtotal: <strong>'+fmt$(d.subtotal)+'</strong></div>'
      +'<div>VAT: <strong>'+fmt$(d.total_vat)+'</strong></div>'
      +'<div style="font-size:16px;border-top:2px solid #e2e8f0;padding-top:6px;margin-top:6px;">Total: <strong>'+fmt$(d.total_amount)+'</strong></div>'
      +'<div style="color:#16a34a;">Paid: <strong>'+fmt$(d.amount_paid)+'</strong></div>'
      +'<div style="color:#dc2626;">Due: <strong>'+fmt$(d.amount_due)+'</strong></div>'
      +'</div>'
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
