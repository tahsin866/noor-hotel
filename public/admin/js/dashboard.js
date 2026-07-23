async function render_dashboard(){
  document.getElementById('content').innerHTML='<div class="text-center py-12 text-slate-400">Loading dashboard...</div>';
  try{
    const[p,pa,r,q,po,d,ch,inv,pay]=await Promise.all([
      api('/products?page=1&limit=1'),api('/parties?page=1&limit=1'),
      api('/rfqs?page=1&limit=1'),api('/quotations?page=1&limit=1'),
      api('/purchase-orders?page=1&limit=1'),api('/deliveries?page=1&limit=1'),
      api('/challans?page=1&limit=1'),api('/invoices?page=1&limit=1'),
      api('/payments?page=1&limit=1'),
    ]);
    const stats=[
      {label:'Products',value:p.data.total,color:'bg-blue-500',icon:'📦'},
      {label:'Parties',value:pa.data.total,color:'bg-purple-500',icon:'👥'},
      {label:'RFQs',value:r.data.total,color:'bg-amber-500',icon:'📋'},
      {label:'Quotations',value:q.data.total,color:'bg-indigo-500',icon:'📝'},
      {label:'Purchase Orders',value:po.data.total,color:'bg-cyan-500',icon:'🛒'},
      {label:'Deliveries',value:d.data.total,color:'bg-emerald-500',icon:'🚚'},
      {label:'Challans',value:ch.data.total,color:'bg-pink-500',icon:'📄'},
      {label:'Invoices',value:inv.data.total,color:'bg-orange-500',icon:'💰'},
      {label:'Payments',value:pay.data.total,color:'bg-green-500',icon:'✅'},
    ];
    let h='<div class="fade">';
    h+='<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">';
    stats.forEach(s=>{
      h+=`<div class="bg-white rounded-xl p-5 shadow-sm border border-slate-200 flex items-center gap-4 hover:shadow-md transition-shadow">
        <div class="w-12 h-12 ${s.color}/10 rounded-xl flex items-center justify-center text-2xl">${s.icon}</div>
        <div><p class="text-2xl font-bold text-slate-800">${s.value}</p><p class="text-xs text-slate-500">${s.label}</p></div>
      </div>`;
    });
    h+='</div>';
    h+='<div class="bg-white rounded-xl p-6 shadow-sm border border-slate-200 mb-6"><h3 class="text-sm font-semibold text-slate-700 mb-4">Business Workflow Chain</h3><div class="flex flex-wrap items-center gap-2">';
    const chain=['RFQ','Quotation','PO','Delivery','Challan','Invoice','Payment'];
    chain.forEach((c,i)=>{
      h+=`<span class="px-3 py-1.5 bg-slate-100 text-slate-700 rounded-lg text-xs font-medium">${c}</span>`;
      if(i<chain.length-1)h+='<svg class="w-4 h-4 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/></svg>';
    });
    h+='</div></div>';
    h+='<div class="grid grid-cols-1 lg:grid-cols-2 gap-4">';
    h+=`<div class="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
      <h3 class="text-sm font-semibold text-slate-700 mb-3">Quick Actions</h3>
      <div class="space-y-2">
        <button onclick="navigate('rfqs')" class="w-full text-left px-4 py-3 bg-blue-50 hover:bg-blue-100 rounded-lg text-sm text-blue-700 font-medium transition-colors">+ Create RFQ</button>
        <button onclick="navigate('products')" class="w-full text-left px-4 py-3 bg-slate-50 hover:bg-slate-100 rounded-lg text-sm text-slate-700 font-medium transition-colors">Manage Products</button>
        <button onclick="navigate('invoices')" class="w-full text-left px-4 py-3 bg-green-50 hover:bg-green-100 rounded-lg text-sm text-green-700 font-medium transition-colors">View Invoices</button>
      </div>
    </div>`;
    h+=`<div class="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
      <h3 class="text-sm font-semibold text-slate-700 mb-3">Recent Invoices</h3>
      <div class="space-y-2" id="recentInvoices">Loading...</div>
    </div>`;
    h+='</div></div>';
    document.getElementById('content').innerHTML=h;
    const ri=document.getElementById('recentInvoices');
    const invData=await api('/invoices?page=1&limit=5');
    if(invData.data.items.length===0){ri.innerHTML='<p class="text-xs text-slate-400">No invoices yet.</p>';return;}
    ri.innerHTML=invData.data.items.map(inv=>`
      <div class="flex items-center justify-between py-2 border-b border-slate-100 last:border-0">
        <div><p class="text-xs font-semibold text-slate-700">${inv.invoice_number}</p><p class="text-[10px] text-slate-400">${inv.party_name||'N/A'} &middot; ${fmtDate(inv.date)}</p></div>
        <div class="text-right"><p class="text-xs font-bold text-slate-800">$${fmt$(inv.total_amount)}</p><span class="text-[10px] px-1.5 py-0.5 rounded ${statusColor(inv.status)}">${inv.status}</span></div>
      </div>
    `).join('');
  }catch(e){document.getElementById('content').innerHTML='<div class="text-red-500 text-sm p-6">'+e.message+'</div>';}
}
