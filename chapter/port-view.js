// The short dock receipt stays on deck. The full board opens on request.
function dock() {
  const q=M.supplies(s),r=s.receipt;
  const receipt=r?r.good+'/'+r.units+' accepted · +'+r.pay+' cr':'Docked · '+s.credits+' cr';
  return '<strong>'+receipt+'</strong> <span>'+(q.cooling?'Fridge running':'Fridge offline')+'</span>'+
    '<div class="portButtons">'+B('Contracts','port:jobs','class="primary"')+B('Outfitter','port:shop')+
    (q.water<q.capacity || s.stores.warm?B('Restock · free','resupply'):'')+'</div>';
}

function cargoIcon(job) {
  const stamp={
    seed:'<path fill="#a9d97a" d="M23 22h4v12h-4zm-8-4h7v2h3v6h-7v-3h-3zm12-3h9v5h-3v3h-7z"/>',
    medicine:'<path fill="#fff1d3" d="M22 16h6v6h6v6h-6v6h-6v-6h-6v-6h6z"/>',
    food:'<path fill="#ffab54" d="M15 21h17v5h-3v3h-4v3h-6v3h-4z"/><path fill="#a5c865" d="M28 20v-6h4v4h4v4h-7z"/>',
    freight:'<path fill="#e0ce9c" fill-rule="evenodd" d="M20 16h10l5 9-5 9H20l-5-9zm2 6v6h6v-6z"/>'
  }[job];
  const color={medicine:'#a84e42',seed:'#506948',food:'#945b30',freight:'#52647b'}[job];
  return `<svg aria-hidden="true" viewBox="0 0 50 44" shape-rendering="crispEdges">
    <path fill="#070d13" d="M1 39h48v4H1z"/><path fill="${color}" d="M3 8h44v31H3z"/>
    <path fill="#263135" d="M3 10h44v4H3zm5 0h5v29H8zm29 0h5v29h-5z"/>
    <path fill="#bca580" d="M2 6h46v5H2zm0 30h46v3H2zM8 15h2v17H8zm29 0h2v17h-2z"/>
    <path fill="#fff1c2" d="M3 5h44v2H3zM8 11h5v3H8zm29 0h5v3h-5z"/>${stamp}</svg>`;
}
function jobCard([id,j]) {
  const reason=M.port.blocked(s,id);
  const heat=M.port.overheats(s,id);
  const terms=id==='seed'?'Galley fridge · safe for '+(j.first-1)+' warm min. Then one loss every '+j.interval+' min.':
    j.service?'Needs '+(id==='food'?'Galley fridge':'Workshop freezer')+' · one loss per '+j.interval+' warm min.':
    'Dry freight · no refrigeration needed.';
  const alert=reason || (id==='seed' && M.donorOffline(s,'fridge')?'Fridge offline. Cargo will start warming at launch.':heat?'No fan. Heat will trip the '+j.service+' breaker one hour out.':'');
  return `<article class="job">${cargoIcon(id)}
    <div><small>${j.port} · ${duration(j.out+j.rest)}</small><h3>${j.name}</h3></div>
    <div class="rate">${j.units} × ${j.rate} cr<b>${j.units*j.rate} cr</b></div>
    <p>${terms}</p>${alert?'<strong>'+alert+'</strong>':''}
    ${reason?'':forecast('depart',id)}
    ${B(reason?'Unavailable':'Depart for '+j.port,'depart:'+id,reason?'disabled':'class="primary"')}</article>`;
}

function shopRow([id,item]) {
  const owned=M.port.owned(s,id),cost=item.price;
  const icon=item.tool?'<div class="implement '+id+'"><i></i></div>':sketch(id);
  const hint=item.tool?'Tool roll':id==='freezer'?'Workshop · unlocks frozen medicine runs':'Pouch · install by hand';
  return `<article class="stock">${icon}<div><h3>${item.tool||name(id)}</h3><p>${hint}</p></div>
    ${B(owned?'Owned':cost+' cr','buy:'+id,(owned || s.credits<cost?'disabled ':'')+'aria-label="'+(owned?'Owned ':'Buy ')+(item.tool||name(id))+' · '+cost+' cr"')}</article>`;
}

function portBoard(tab,message='') {
  if(!s.docked) return;
  const shop=tab==='shop',dialog=$('port'),r=s.receipt;
  $('portBalance').textContent=s.credits+' cr';
  $('portTabs').innerHTML=B('Contracts','port:jobs','aria-pressed="'+!shop+'"')+B('Outfitter','port:shop','aria-pressed="'+shop+'"');
  $('portNote').textContent=message || (shop?'Prices in credits. One of each item in stock.':r?
    r.good+' of '+r.units+' accepted × '+r.rate+' cr · Paid '+r.pay+' cr':'Paid per accepted crate.');
  $('portList').className=shop?'shop':'jobs';
  $('portList').innerHTML=shop?Object.entries(M.port.stock).map(shopRow).join(''):
    Object.entries(M.port.jobs).filter(([id])=>id!=='seed'||!s.chapter).map(jobCard).join('');
  if(!dialog.open) dialog.showModal();
  if(!message) $('portList').scrollTop=0;
}
