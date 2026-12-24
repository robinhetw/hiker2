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
      less: '減少', more: '增加', remove: '移除', langLabel: 'Switch to English', pause: '暫停輪播', play: '播放輪播', photo: '圖片', amount: '數量'
    },
    en: {
      search: 'Search', wish: 'Saved items', cart: 'Cart', placeholder: 'Product name',
      noResult: 'No matches. Try another word.', noWish: 'Nothing saved yet. Tap the heart on a product to keep it here.',
      noCart: 'Your cart is empty.', add: 'Add to cart', total: 'Subtotal', checkout: 'Check out',
      free: 'You have free shipping', left: n => `${n} away from free shipping`, added: 'Added to cart',
      saved: 'Saved', removed: 'Removed from saved items', demo: 'This is a demo homepage, so that part is not built',
      less: 'Decrease', more: 'Increase', remove: 'Remove', langLabel: '切換為中文', pause: 'Pause slides', play: 'Play slides', photo: 'Photo', amount: 'Quantity'
    }
  };

  // 商品說明視窗的文案：desc 為介紹，points 為特色
  const DETAILS = {
    duffel: {
      zh: { desc: '帆布袋身配上皮革前袋，可以手提，也可以扣上背帶肩背。', points: ['附肩背帶與頂部提把', '前方皮革拉鍊袋，放票卡和手機', '兩側扣帶可固定袋身'] },
      en: { desc: 'Canvas body with a leather front pocket. Carry it by the handle or clip on the shoulder strap.', points: ['Shoulder strap and top handle', 'Zipped leather front pocket for tickets and phone', 'Buckled straps hold the bag in shape'] }
    },
    knife: {
      zh: { desc: '一把收齊露營常用的小工具，軍綠色握把好握不滑。', points: ['刀片、剪刀、鉗子等 16 種功能', '握把尾端附指南針', '搭機時請放入託運行李'] },
      en: { desc: 'The small tools you reach for at camp, folded into one army green grip.', points: ['16 functions, including blade, scissors and pliers', 'Compass at the end of the handle', 'Pack it in checked luggage when you fly'] }
    },
    wallet: {
      zh: { desc: '復古刷色的皮革短夾，打開就看得到證件和常用卡片。', points: ['透明證件窗', '多個卡片夾層', '對折設計，好放口袋'] },
      en: { desc: 'A bifold in worn-look leather that keeps your ID and everyday cards in view.', points: ['Clear ID window', 'Several card slots', 'Folds flat for your pocket'] }
    },
    strap: {
      zh: { desc: '束緊行李箱，也讓你在轉盤上一眼認出自己的行李。', points: ['三碼密碼鎖，不用帶鑰匙', '長度可調整', '亮藍條紋，容易辨認'] },
      en: { desc: 'Holds your suitcase shut and makes it easy to spot on the carousel.', points: ['Three-digit lock, no key to carry', 'Adjustable length', 'Bright blue stripes stand out'] }
    },
    lock: {
      zh: { desc: '用彎曲的鋼索穿過拉鍊頭或置物櫃，一般鎖頭卡不進去的地方也能用。', points: ['三碼密碼鎖，不用帶鑰匙', '可彎曲的鋼索扣環', '體積小，好收納'] },
      en: { desc: 'A flexible cable loops through zip pulls and lockers where a rigid lock will not fit.', points: ['Three-digit lock, no key to carry', 'Flexible cable shackle', 'Small enough for any pocket'] }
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
  // 購物車與收藏存在瀏覽器，重新整理後保留；只接受現有商品與合理數量
  const known = id => products.some(p => p.id === id);
  function load(key) { try { const v = JSON.parse(store.get(key)); return Array.isArray(v) ? v : []; } catch { return []; } }
  const cart = new Map(load('hiker-cart').filter(e => Array.isArray(e) && known(e[0]) && Number.isInteger(e[1]) && e[1] > 0));
  const wish = new Set(load('hiker-wish').filter(known));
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
    renderPause();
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
    store.set('hiker-cart', JSON.stringify([...cart]));
    store.set('hiker-wish', JSON.stringify([...wish]));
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

  /* 商品說明視窗 */
  const detail = $('#detail');
  const MAX_QTY = 99;
  let amount = 1;
  let unitPrice = 0;
  function setAmount(n, price = unitPrice) {
    amount = Math.min(MAX_QTY, Math.max(1, n));
    unitPrice = price;
    $('#amount').textContent = amount;
    $('#amountSum').textContent = money(amount * unitPrice);
    $('[data-pick="-1"]', detail).disabled = amount === 1;
    $('[data-pick="1"]', detail).disabled = amount === MAX_QTY;
  }
  function openDetail(id) {
    const t = T();
    const p = products.find(x => x.id === id);
    const card = $(`.product[data-id="${id}"]`);
    const info = DETAILS[id][lang];
    const photos = $$('.product-media img', card).map(i => i.src);
    const icon = n => `<svg class="icon" aria-hidden="true"><use href="#i-${n}"/></svg>`;
    $('#detailCopy').innerHTML = `<h2 id="detailName">${p[lang]}</h2>
      <p class="rating">${$('.rating', card).innerHTML}</p>
      <p class="price">${$('.price', card).innerHTML}</p>
      <p>${info.desc}</p>
      <ul>${info.points.map(x => `<li>${icon('check')}<span>${x}</span></li>`).join('')}</ul>
      <div class="detail-order">
        <span id="amountLabel">${t.amount}</span>
        <div class="qty" role="group" aria-labelledby="amountLabel">
          <button type="button" data-pick="-1" aria-label="${t.less}">−</button>
          <output id="amount" aria-live="polite">1</output>
          <button type="button" data-pick="1" aria-label="${t.more}">+</button>
        </div>
        <span class="detail-sum">${t.total} <strong id="amountSum"></strong></span>
      </div>
      <button class="btn btn-buy" type="button" data-add="${id}">${icon('bag-plus')}<span>${t.add}</span></button>`;
    setAmount(1, p.price);
    const thumbs = $('#detailThumbs');
    thumbs.hidden = photos.length < 2;
    thumbs.innerHTML = photos.map((src, i) => `<button type="button" aria-label="${t.photo} ${i + 1}"><img src="${src}" alt=""></button>`).join('');
    const pick = i => {
      $('#detailImg').src = photos[i];
      $('#detailImg').alt = p[lang];
      [...thumbs.children].forEach((b, n) => b.setAttribute('aria-current', n === i));
    };
    [...thumbs.children].forEach((b, i) => b.addEventListener('click', () => pick(i)));
    pick(0);
    detail.showModal();
    detail.scrollTop = 0;
  }
  $('.detail-close').addEventListener('click', () => detail.close());

  /* 商品多圖：data-gallery 填第 2、3 張圖的路徑（空白分隔）。
     3 張依滑鼠左右位置切換、2 張 hover 換圖、沒填就不變化；手機左右滑動。載入失敗的圖會自動略過 */
  $$('.product[data-gallery]').forEach(card => {
    const media = $('.product-media', card);
    const main = $('img', media);
    const box = document.createElement('div');
    const bars = document.createElement('div');
    box.className = 'gallery';
    bars.className = 'gallery-bars';
    main.before(box);
    box.append(main);
    media.append(bars);
    let index = 0;
    const list = () => $$('img', box);
    function pick(i) {
      index = i;
      list().forEach((img, n) => img.classList.toggle('on', n === i));
      $$('i', bars).forEach((bar, n) => bar.classList.toggle('on', n === i));
    }
    function sync() {
      const n = list().length;
      media.classList.toggle('has-gallery', n > 1);
      bars.innerHTML = n > 1 ? '<i></i>'.repeat(n) : '';
      pick(0);
    }
    card.dataset.gallery.split(/\s+/).filter(Boolean).slice(0, 2).forEach(src => {
      const img = new Image(350, 270);
      img.alt = '';
      img.onerror = () => { img.remove(); sync(); };
      img.src = src;
      box.append(img);
    });
    sync();
    media.addEventListener('pointermove', e => {
      const n = list().length;
      if (e.pointerType !== 'mouse' || n < 2) return;
      const r = media.getBoundingClientRect();
      const i = n === 2 ? 1 : Math.min(n - 1, Math.max(0, Math.floor((e.clientX - r.left) / r.width * n)));
      if (i !== index) pick(i);
    });
    media.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') pick(0); });
    let x = 0;
    media.addEventListener('touchstart', e => { x = e.changedTouches[0].clientX; }, { passive: true });
    media.addEventListener('touchend', e => {
      const dx = e.changedTouches[0].clientX - x;
      const n = list().length;
      if (n > 1 && Math.abs(dx) > 30) pick((index + (dx < 0 ? 1 : n - 1)) % n);
    }, { passive: true });
  });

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
    if (e.target === detail) { detail.close(); return; }
    if (e.target.matches('.product-media img')) { openDetail(e.target.closest('.product').dataset.id); return; }
    const el = e.target.closest('[data-panel], [data-detail], [data-pick], [data-add], [data-qty], [data-remove], [data-demo], [data-checkout], .wish');
    if (!el) return;

    if (el.dataset.panel) { setMenu(false); openPanel(el.dataset.panel); return; }
    if (el.dataset.detail) { openDetail(el.dataset.detail); return; }
    if (el.dataset.pick) { setAmount(amount + Number(el.dataset.pick)); return; }
    if (el.dataset.add) {
      const count = detail.open ? amount : 1;
      el.dataset.add.split(' ').forEach(id => cart.set(id, (cart.get(id) || 0) + count));
      refresh();
      if (detail.open) { detail.close(); openPanel('cart'); return; }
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

  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  /* Hero 輪播：6 秒換一張；滑鼠停留、鍵盤操作、分頁隱藏或開啟面板時不換 */
  const hero = $('.hero');
  const photos = $$('.hero-photo');
  const copies = $$('.hero-slide');
  const dots = $$('.dot');
  const pauseBtn = $('.hero-pause');
  const INTERVAL = 6000;
  let current = 0;
  let playing = !calm.matches;
  let timer;

  function renderPause() {
    pauseBtn.setAttribute('aria-label', playing ? T().pause : T().play);
    $('use', pauseBtn).setAttribute('href', playing ? '#i-pause' : '#i-play');
  }
  function restart() {
    clearInterval(timer);
    if (playing) timer = setInterval(() => {
      if (!document.hidden && !panel.open && !detail.open && !hero.matches(':hover') && !hero.contains($(':focus-visible'))) show(current + 1);
    }, INTERVAL);
  }
  function show(n) {
    current = (n + photos.length) % photos.length;
    photos.forEach((el, i) => el.classList.toggle('active', i === current));
    copies.forEach((el, i) => { el.classList.toggle('active', i === current); el.inert = i !== current; });
    dots.forEach((el, i) => { if (i === current) el.setAttribute('aria-current', 'true'); else el.removeAttribute('aria-current'); });
  }
  $('.hero-controls').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b === pauseBtn) { playing = !playing; renderPause(); }
    else show(b.dataset.step ? current + Number(b.dataset.step) : Number(b.dataset.slide));
    restart();
  });
  let touch;
  hero.addEventListener('touchstart', e => { touch = e.changedTouches[0]; }, { passive: true });
  hero.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - touch.clientX;
    const dy = e.changedTouches[0].clientY - touch.clientY;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) { show(current + (dx < 0 ? 1 : -1)); restart(); }
  }, { passive: true });
  calm.addEventListener('change', () => { playing = !calm.matches; renderPause(); restart(); });
  restart();

  /* 視差：底圖移動得比內容慢；使用者設定減少動態時停用 */
  const appAd = $('#app');
  const header = $('.site-header');
  const PARALLAX = 160; // App 底圖最大位移 px，需小於 CSS 上下預留的 200px
  let queued = false;
  function parallax() {
    queued = false;
    const r = appAd.getBoundingClientRect();
    const p = (r.top + r.height / 2 - innerHeight / 2) / ((innerHeight + r.height) / 2);
    const shift = calm.matches ? 0 : -Math.max(-1, Math.min(1, p)) * PARALLAX;
    appAd.style.setProperty('--shift', shift.toFixed(1) + 'px');
    // Hero 只移動已捲到導覽列後方的距離的 35%，上緣不會露出空隙
    const h = hero.getBoundingClientRect();
    const passed = Math.max(0, Math.min(h.height, header.getBoundingClientRect().bottom - h.top));
    hero.style.setProperty('--shift', (calm.matches ? 0 : passed * 0.35).toFixed(1) + 'px');
  }
  function queueParallax() { if (!queued) { queued = true; requestAnimationFrame(parallax); } }
  addEventListener('scroll', queueParallax, { passive: true });
  addEventListener('resize', queueParallax);
  calm.addEventListener('change', queueParallax);
  parallax();

  $$('.product').forEach(el => $('.wish', el).setAttribute('aria-pressed', wish.has(el.dataset.id)));
  refresh();

  // 可用 ?lang=en 或 ?lang=zh 直接開啟指定語言
  const wanted = new URLSearchParams(location.search).get('lang') || store.get('hiker-lang');
  setLang(wanted === 'en' ? 'en' : 'zh');
})();
