async function render_parties(page=1){
  document.getElementById('content').innerHTML='<div class="text-center py-12 text-slate-400">Loading parties...</div>';
  try{
    const res=await api('/parties?page='+page+'&limit=10');
    const items=res.data.items,total=res.data.total;
    let h='<div class="fade">';
    h+='<div class="flex items-center justify-between mb-6">';
    h+='<h3 class="text-lg font-bold text-slate-800">Parties <span class="text-sm font-normal text-slate-400">('+total+')</span></h3>';
    h+='<button onclick="showPartyForm()" class="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm font-medium transition-colors">+ Add Party</button>';
    h+='</div>';
    h+='<div class="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden"><table class="w-full text-sm"><thead><tr class="bg-slate-50 border-b border-slate-200">';
    h+='<th class="px-4 py-3 text-left text-xs font-semibold text-slate-500">Name</th>';
    h+='<th class="px-4 py-3 text-left text-xs font-semibold text-slate-500">Type</th>';
    h+='<th class="px-4 py-3 text-left text-xs font-semibold text-slate-500">Contact</th>';
    h+='<th class="px-4 py-3 text-left text-xs font-semibold text-slate-500">Phone</th>';
    h+='<th class="px-4 py-3 text-left text-xs font-semibold text-slate-500">Email</th>';
    h+='<th class="px-4 py-3 text-center text-xs font-semibold text-slate-500">Agreement</th>';
    h+='<th class="px-4 py-3 text-center text-xs font-semibold text-slate-500">Actions</th>';
    h+='</tr></thead><tbody>';
    if(items.length===0)h+='<tr><td colspan="7" class="px-4 py-8 text-center text-slate-400">No parties found</td></tr>';
    items.forEach(p=>{
      const tb=p.type==='supplier'?'bg-blue-100 text-blue-700':p.type==='customer'?'bg-green-100 text-green-700':'bg-purple-100 text-purple-700';
      let agmtBadge='';
      if(p.has_agreement && p.agreement_type){
        const isExpired=p.agreement_end_date && new Date(p.agreement_end_date)<new Date();
        const isExpiringSoon=p.agreement_end_date && !isExpired && (new Date(p.agreement_end_date)-new Date())/(1000*60*60*24)<=30;
        if(isExpired) agmtBadge='<span class="text-[10px] px-2 py-0.5 rounded-full bg-red-100 text-red-700">Expired</span>';
        else if(isExpiringSoon) agmtBadge='<span class="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">'+p.agreement_type+' (Expiring)</span>';
        else agmtBadge='<span class="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">'+p.agreement_type+'</span>';
      }else{
        agmtBadge='<span class="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-400">None</span>';
      }
      h+='<tr class="border-b border-slate-100 hover:bg-slate-50">';
      h+='<td class="px-4 py-3 font-medium">'+p.name+'</td>';
      h+='<td class="px-4 py-3"><span class="text-[10px] px-2 py-0.5 rounded-full '+tb+'">'+p.type+'</span></td>';
      h+='<td class="px-4 py-3 text-slate-500">'+(p.contact_person||'-')+'</td>';
      h+='<td class="px-4 py-3 text-slate-500">'+(p.phone||'-')+'</td>';
      h+='<td class="px-4 py-3 text-slate-500">'+(p.email||'-')+'</td>';
      h+='<td class="px-4 py-3 text-center">'+agmtBadge+'</td>';
      h+='<td class="px-4 py-3 text-center">';
      h+='<button onclick=\'showPartyForm('+JSON.stringify(p)+')\' class="text-xs text-blue-500 hover:text-blue-700 mr-2">Edit</button>';
      h+='<button onclick="deleteParty('+p.id+')" class="text-xs text-red-500 hover:text-red-700">Del</button>';
      h+='</td></tr>';
    });
    h+='</tbody></table></div>';
    h+=pagination(total,10,page,'render_parties');
    h+='</div>';
    document.getElementById('content').innerHTML=h;
  }catch(e){document.getElementById('content').innerHTML='<div class="text-red-500 text-sm p-6">'+e.message+'</div>';}
}
function showPartyForm(p){
  const isEdit=!!p;
  const ha=isEdit?!!p.has_agreement:false;
  const agType=isEdit?(p.agreement_type||''):'';
  const agStart=isEdit?(p.agreement_start_date||''):'';
  const agEnd=isEdit?(p.agreement_end_date||''):'';
  const agValue=isEdit?(p.agreement_value||''):'';
  const agNotes=isEdit?(p.agreement_notes||''):'';

  const agreementTypes=['Annual','Quarterly','Monthly','Custom'];
  let agTypeOpts='<option value="">Select Type</option>';
  agreementTypes.forEach(t=>{ agTypeOpts+='<option value="'+t+'"'+(agType===t?' selected':'')+'>'+t+'</option>'; });

  openModal('<div class="p-6"><div class="flex items-center justify-between mb-6"><h3 class="text-lg font-bold">'+(isEdit?'Edit':'New')+' Party</h3><button onclick="closeModal()" class="text-slate-400 hover:text-slate-600 text-xl">&times;</button></div>'+
    '<form onsubmit="saveParty(event,'+(isEdit?p.id:'null')+')" class="space-y-4">'+
      '<div class="grid grid-cols-2 gap-4">'+
        '<div><label class="block text-xs font-semibold text-slate-600 mb-1">Name *</label><input name="name" value="'+(isEdit?p.name:'')+'" required class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"/></div>'+
        '<div><label class="block text-xs font-semibold text-slate-600 mb-1">Type *</label><select name="type" required class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none">'+
          '<option value="supplier"'+(isEdit&&p.type==='supplier'?' selected':'')+'>Supplier</option>'+
          '<option value="customer"'+(isEdit&&p.type==='customer'?' selected':'')+'>Customer</option>'+
          '<option value="both"'+(isEdit&&p.type==='both'?' selected':'')+'>Both</option>'+
        '</select></div>'+
      '</div>'+
      '<div class="grid grid-cols-2 gap-4">'+
        '<div><label class="block text-xs font-semibold text-slate-600 mb-1">Contact Person</label><input name="contact_person" value="'+(isEdit?(p.contact_person||''):'')+'" class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"/></div>'+
        '<div><label class="block text-xs font-semibold text-slate-600 mb-1">Phone</label><input name="phone" value="'+(isEdit?(p.phone||''):'')+'" class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"/></div>'+
      '</div>'+
      '<div><label class="block text-xs font-semibold text-slate-600 mb-1">Email</label><input name="email" type="email" value="'+(isEdit?(p.email||''):'')+'" class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"/></div>'+
      '<div><label class="block text-xs font-semibold text-slate-600 mb-1">Address</label><textarea name="address" rows="2" class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none">'+(isEdit?(p.address||''):'')+'</textarea></div>'+

      '<div class="border-t border-slate-200 pt-4 mt-4">'+
        '<div class="flex items-center gap-2 mb-3">'+
          '<label class="text-xs font-semibold text-slate-600">Long Term Agreement</label>'+
          '<label class="relative inline-flex items-center cursor-pointer"><input type="checkbox" name="has_agreement" value="1" '+(ha?'checked':'')+' onchange="toggleAgreement(this)" class="sr-only peer"><div class="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[\'\'] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border after:border-slate-300 after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-500"></div></label>'+
        '</div>'+
        '<div id="agreementFields" class="space-y-3 '+(ha?'':'hidden')+'">'+
          '<div class="grid grid-cols-2 gap-4">'+
            '<div><label class="block text-xs font-semibold text-slate-600 mb-1">Agreement Type</label><select name="agreement_type" class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none">'+agTypeOpts+'</select></div>'+
            '<div><label class="block text-xs font-semibold text-slate-600 mb-1">Agreement Value</label><input name="agreement_value" type="number" step="0.01" value="'+agValue+'" placeholder="e.g. 50000" class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"/></div>'+
          '</div>'+
          '<div class="grid grid-cols-2 gap-4">'+
            '<div><label class="block text-xs font-semibold text-slate-600 mb-1">Start Date</label><input name="agreement_start_date" type="date" value="'+agStart+'" class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"/></div>'+
            '<div><label class="block text-xs font-semibold text-slate-600 mb-1">End Date</label><input name="agreement_end_date" type="date" value="'+agEnd+'" class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"/></div>'+
          '</div>'+
          '<div><label class="block text-xs font-semibold text-slate-600 mb-1">Notes</label><textarea name="agreement_notes" rows="2" class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none" placeholder="Agreement terms & conditions...">'+agNotes+'</textarea></div>'+
        '</div>'+
      '</div>'+

      '<div class="flex justify-end gap-2 pt-2"><button type="button" onclick="closeModal()" class="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg">Cancel</button><button type="submit" class="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm font-medium">'+(isEdit?'Update':'Create')+'</button></div>'+
    '</form></div>');
}
function toggleAgreement(cb){
  const fields=document.getElementById('agreementFields');
  if(cb.checked) fields.classList.remove('hidden');
  else fields.classList.add('hidden');
}
async function saveParty(e,id){
  e.preventDefault();
  const fd=new FormData(e.target);
  const body=Object.fromEntries(fd);
  body.has_agreement=fd.has_agreement==='1'?1:0;
  if(body.agreement_value) body.agreement_value=parseFloat(body.agreement_value);
  else body.agreement_value=null;
  if(!body.agreement_start_date) body.agreement_start_date=null;
  if(!body.agreement_end_date) body.agreement_end_date=null;
  if(!body.agreement_type) body.agreement_type=null;
  if(!body.agreement_notes) body.agreement_notes=null;
  try{
    if(id)await api('/parties/'+id,{method:'PUT',body:JSON.stringify(body)});
    else await api('/parties',{method:'POST',body:JSON.stringify(body)});
    closeModal();toast(id?'Party updated':'Party created');render_parties();
  }catch(e){toast(e.message,false);}
}
async function deleteParty(id){
  if(!confirm('Delete this party?'))return;
  try{await api('/parties/'+id,{method:'DELETE'});toast('Party deleted');render_parties();}catch(e){toast(e.message,false);}
}
