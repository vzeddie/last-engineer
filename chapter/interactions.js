// Help follows the actual controls in the current scene, including changes
// from disassembly. It never consults the inventory of hidden components.
(() => {
  const menu=document.getElementById('shipMenu');
  const toggle=document.getElementById('showHints');
  const key='meridian.hands.hints';
  try {toggle.checked=localStorage.getItem(key)==='on';} catch {}
  const apply=()=>document.documentElement.classList.toggle('hints',toggle.checked);
  apply();
  toggle.onchange=()=>{
    apply();
    try {localStorage.setItem(key,toggle.checked?'on':'off');} catch {}
  };

  function listItems() {
    if(!menu.open) return;
    const list=document.getElementById('itemList');
    const items=new Set();
    for(const button of document.querySelectorAll('#workspace button:enabled')) {
      if(button.closest('[hidden],.ghostLid') || !button.getClientRects().length) continue;
      const name=button.getAttribute('aria-label') || button.title || button.textContent.trim();
      if(name) items.add(name);
    }
    list.replaceChildren();
    for(const name of items) {
      const item=document.createElement('li');
      item.textContent=name;
      list.append(item);
    }
  }
  new MutationObserver(listItems).observe(menu,{attributeFilter:['open']});
})();
