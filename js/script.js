(() => {
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const FREE_SHIPPING = 3000;

  const TEXT = {
    zh: {
      search: '搜尋商品', wish: '收藏清單', cart: '購物車', placeholder: '輸入商品名稱',
      noResult: '找不到符合的商品，換個關鍵字試試。', noWish: '還沒有收藏。點商品右上角的愛心就會出現在這裡。',
      noCart: '購物車是空的。', add: '加入購物車', total: '小計', checkout: '前往結帳',
      free: '已達免運門檻', left: n => `再買 ${n} 就免運`, added: '已加入購物車',
      saved: '已加入收藏', removed: '已從收藏移除', demo: '這是示範首頁，此功能尚未製作',
      less: '減少', more: '增加', remove: '移除', langLabel: 'Switch to English'
    },
    en: {
      search: 'Search', wish: 'Saved items', cart: 'Cart', placeholder: 'Product name',
      noResult: 'No matches. Try another word.', noWish: 'Nothing saved yet. Tap the heart on a product to keep it here.',
      noCart: 'Your cart is empty.', add: 'Add to cart', total: 'Subtotal', checkout: 'Check out',
      free: 'You have free shipping', left: n => `${n} away from free shipping`, added: 'Added to cart',
      saved: 'Saved', removed: 'Removed from saved items', demo: 'This is a demo homepage, so that part is not built',
      less: 'Decrease', more: 'Increase', remove: 'Remove', langLabel: '切換為中文'
    }
  };

  // 瀏覽器可能封鎖 localStorage，失敗時照常運作
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* 略過 */ } }
  };

  const money = n => 'NT$' + n.toLocaleString('en-US');
  const products = $$('.product').map(el => ({
    id: el.dataset.id, price: +el.dataset.price, img: $('.product-media img', el).src,
    zh: $('.product-name', el).textContent, en: $('.product-name', el).dataset.en
  }));
  const cart = new Map();
  const wish = new Set();
  let lang = 'zh';
  let mode = 'cart';
  const T = () => TEXT[lang];

  /* 語言：HTML 內是中文，英文放在 data-en、data-en-alt、data-en-label */
  const swaps = [];
  $$('[data-en]').forEach(el => swaps.push({ zh: el.textContent, en: el.dataset.en, set: v => { el.textContent = v; } }));
  $$('[data-en-alt]').forEach(el => swaps.push({ zh: el.alt, en: el.dataset.enAlt, set: v => { el.alt = v; } }));
  $$('[data-en-label]').forEach(el => swaps.push({ zh: el.getAttribute('aria-label'), en: el.dataset.enLabel, set: v => el.setAttribute('aria-label', v) }));

  function setLang(next) {
    lang = next;
    document.documentElement.lang = lang === 'zh' ? 'zh-Hant' : 'en';
    swaps.forEach(s => s.set(s[lang]));
    const btn = $('.lang');
    btn.textContent = lang === 'zh' ? 'EN' : '中文';
    btn.lang = lang === 'zh' ? 'en' : 'zh-Hant';
    btn.setAttribute('aria-label', T().langLabel);
  }
  $('.lang').addEventListener('click', () => {
    setLang(lang === 'zh' ? 'en' : 'zh');
    store.set('hiker-lang', lang);
  });

  let toastTimer;
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
  }

  function setCount(el, n) { el.textContent = n; el.hidden = n === 0; }
  function refresh() {
    setCount($('#cartCount'), [...cart.values()].reduce((a, b) => a + b, 0));
    setCount($('#wishCount'), wish.size);
    if (panel.open) renderPanel();
  }

  /* 側邊面板 */
  const panel = $('#panel');
  const input = $('#searchInput');

  function renderPanel() {
    const t = T();
    let list = products;
    if (mode === 'cart') list = products.filter(p => cart.has(p.id));
    if (mode === 'wish') list = products.filter(p => wish.has(p.id));
    if (mode === 'search') {
      const q = input.value.trim().toLowerCase();
      list = products.filter(p => (p.zh + ' ' + p.en).toLowerCase().includes(q));
    }
    $('#panelTitle').textContent = t[mode];
    input.hidden = mode !== 'search';
    input.placeholder = t.placeholder;
    input.setAttribute('aria-label', t.search);

    const empty = { cart: t.noCart, wish: t.noWish, search: t.noResult }[mode];
    $('#panelList').innerHTML = list.length ? list.map(p => `
      <li><img src="${p.img}" alt=""><div><b>${p[lang]}</b>${money(p.price)}</div>${mode === 'cart'
        ? `<div class="item-actions"><div class="qty"><button type="button" data-qty="-1" data-id="${p.id}" aria-label="${t.less} ${p[lang]}">−</button><span>${cart.get(p.id)}</span><button type="button" data-qty="1" data-id="${p.id}" aria-label="${t.more} ${p[lang]}">+</button></div><button class="remove" type="button" data-remove="${p.id}" aria-label="${t.remove} ${p[lang]}">${t.remove}</button></div>`
        : `<button class="btn btn-buy" type="button" data-add="${p.id}">${t.add}</button>`}</li>`).join('')
      : `<li class="empty">${empty}</li>`;

    const foot = $('#panelFoot');
    foot.hidden = mode !== 'cart' || !list.length;
    if (!foot.hidden) {
      const total = list.reduce((sum, p) => sum + p.price * cart.get(p.id), 0);
      const msg = total >= FREE_SHIPPING ? t.free : t.left(money(FREE_SHIPPING - total));
      foot.innerHTML = `<p>${msg}</p><progress max="${FREE_SHIPPING}" value="${Math.min(total, FREE_SHIPPING)}" aria-label="${msg}"></progress>
        <p class="sum"><span>${t.total}</span><span>${money(total)}</span></p>
        <button class="btn btn-buy" type="button" data-checkout>${t.checkout}</button>`;
    }
  }

  function openPanel(next) {
    mode = next;
    input.value = '';
    renderPanel();
    panel.showModal();
    if (mode === 'search') input.focus();
  }
  input.addEventListener('input', renderPanel);
  $('#panelClose').addEventListener('click', () => panel.close());

  /* 手機選單 */
  const nav = $('#nav');
  const menuBtn = $('.menu-btn');
  function setMenu(open) {
    nav.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', open);
    $('use', menuBtn).setAttribute('href', open ? '#i-close' : '#i-menu');
  }
  menuBtn.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  nav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menuBtn.focus(); }
  });

  /* 點擊事件 */
  document.addEventListener('click', e => {
    if (e.target === panel) { panel.close(); return; }
    const el = e.target.closest('[data-panel], [data-add], [data-qty], [data-remove], [data-demo], [data-checkout], .wish');
    if (!el) return;

    if (el.dataset.panel) { setMenu(false); openPanel(el.dataset.panel); return; }
    if (el.dataset.add) {
      el.dataset.add.split(' ').forEach(id => cart.set(id, (cart.get(id) || 0) + 1));
      refresh();
      // 從搜尋或收藏加入時直接切到購物車，提示才不會被面板蓋住
      if (panel.open) { mode = 'cart'; renderPanel(); $('#panelClose').focus(); } else toast(T().added);
      return;
    }
    if (el.dataset.qty) {
      const { id, qty } = el.dataset;
      const n = cart.get(id) + Number(qty);
      if (n > 0) cart.set(id, n); else cart.delete(id);
      refresh();
      ($(`[data-id="${id}"][data-qty="${qty}"]`, panel) || $('#panelClose')).focus();
      return;
    }
    if (el.dataset.remove) {
      cart.delete(el.dataset.remove);
      refresh();
      ($('[data-remove]', panel) || $('#panelClose')).focus();
      return;
    }
    if (el.matches('.wish')) {
      const { id } = el.closest('.product').dataset;
      const on = !wish.has(id);
      if (on) wish.add(id); else wish.delete(id);
      el.setAttribute('aria-pressed', on);
      refresh();
      toast(on ? T().saved : T().removed);
      return;
    }
    e.preventDefault();
    if (panel.open) panel.close();
    toast(T().demo);
  });

  $('#newsletter').addEventListener('submit', e => { e.preventDefault(); toast(T().demo); });

  // 可用 ?lang=en 或 ?lang=zh 直接開啟指定語言
  const wanted = new URLSearchParams(location.search).get('lang') || store.get('hiker-lang');
  setLang(wanted === 'en' ? 'en' : 'zh');
})();
