const API = location.origin + '/api';
const token=()=>localStorage.getItem('erp_token');
const authHeaders=()=>({headers:{'Content-Type':'application/json','Authorization':'Bearer '+token()}});
async function api(path,opts={}){
  const res=await fetch(API+path,{...authHeaders(),...opts});
  const raw=await res.json();
  if(!res.ok) throw new Error(raw.error||raw.message||'Request failed');
  if(raw.pagination){raw.data={items:raw.data,total:raw.pagination.total};}
  return raw;
}
function logout(){localStorage.removeItem('erp_token');localStorage.removeItem('erp_user');window.location.href='/admin/login.html';}
function getUser(){try{return JSON.parse(localStorage.getItem('erp_user'));}catch{return null;}}
if(!token())window.location.href='/admin/login.html';
const user=getUser();

function openModal(html){const m=document.getElementById('modal');document.getElementById('modalInner').innerHTML=html;m.classList.remove('hidden');m.classList.add('flex');}
function closeModal(){const m=document.getElementById('modal');m.classList.add('hidden');m.classList.remove('flex');}
document.getElementById('modal').addEventListener('click',e=>{if(e.target.id==='modal')closeModal();});

function toast(msg,ok=true){
  const el=document.createElement('div');
  el.className='fixed top-4 right-4 z-[300] px-4 py-2.5 rounded-lg text-sm font-medium shadow-lg fade '+(ok?'bg-green-600 text-white':'bg-red-600 text-white');
  el.textContent=msg;
  document.body.appendChild(el);
  setTimeout(()=>{el.style.opacity='0';el.style.transition='opacity .3s';setTimeout(()=>el.remove(),300);},2500);
}

function fmt$(n){return Math.round(parseFloat(n||0)).toLocaleString('en-US');}
function fmtDate(d){return d?new Date(d).toLocaleDateString('en-GB'):'';}
function statusColor(s){
  const map={draft:'bg-slate-100 text-slate-600',pending:'bg-amber-100 text-amber-700',sent:'bg-blue-100 text-blue-700',accepted:'bg-green-100 text-green-700',rejected:'bg-red-100 text-red-700',confirmed:'bg-indigo-100 text-indigo-700',in_progress:'bg-cyan-100 text-cyan-700',partially_delivered:'bg-orange-100 text-orange-700',delivered:'bg-emerald-100 text-emerald-700',completed:'bg-green-100 text-green-700',cancelled:'bg-red-100 text-red-700',dispatched:'bg-purple-100 text-purple-700',partial:'bg-amber-100 text-amber-700',paid:'bg-green-100 text-green-700',partially_paid:'bg-amber-100 text-amber-700',overdue:'bg-red-100 text-red-700',fully_delivered:'bg-emerald-100 text-emerald-700',closed:'bg-slate-100 text-slate-600'};
  return map[s]||'bg-slate-100 text-slate-600';
}

function pagination(total,limit,page,loadFn){
  const pages=Math.ceil(total/limit);
  if(pages<=1)return'';
  let h='<div class="flex items-center justify-center gap-2 mt-4">';
  if(page>1)h+=`<button onclick="${loadFn}(${page-1})" class="px-3 py-1 text-xs rounded border border-slate-300 hover:bg-slate-50">Prev</button>`;
  h+=`<span class="text-xs text-slate-500">Page ${page} of ${pages}</span>`;
  if(page<pages)h+=`<button onclick="${loadFn}(${page+1})" class="px-3 py-1 text-xs rounded border border-slate-300 hover:bg-slate-50">Next</button>`;
  h+='</div>';return h;
}

function toggleDropdown(e){
  e.stopPropagation();
  const menu=e.currentTarget.closest('.dropdown-wrap').querySelector('.dropdown-menu');
  document.querySelectorAll('.dropdown-menu').forEach(m=>{if(m!==menu)m.classList.add('hidden');});
  menu.classList.toggle('hidden');
}
document.addEventListener('click',()=>{document.querySelectorAll('.dropdown-menu').forEach(m=>m.classList.add('hidden'));});
