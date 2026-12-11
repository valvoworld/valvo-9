
// Country indicator: use visitor IP country (country-level only), with Indonesia fallback.
(async function setVisitorCountry() {
  const flagEl = document.querySelector('#country-flag');
  const currencyEl = document.querySelector('#currency-code');
  const wrapper = document.querySelector('#visitor-currency');
  if (!flagEl || !currencyEl) return;

  const flagUrlFromCode = code => `https://flagcdn.com/w20/${String(code || 'ID').toLowerCase()}.png`;

  try {
    const response = await fetch('https://ipapi.co/json/', { headers: { Accept: 'application/json' }, cache: 'no-store' });
    if (!response.ok) throw new Error('Country lookup unavailable');
    const visitor = await response.json();
    const countryCode = String(visitor.country_code || '').toUpperCase();
    const currencyCode = String(visitor.currency || '').toUpperCase();
    if (!/^[A-Z]{2}$/.test(countryCode) || !/^[A-Z]{3}$/.test(currencyCode)) throw new Error('Invalid country data');
    flagEl.src = flagUrlFromCode(countryCode);
    flagEl.alt = visitor.country_name || countryCode;
    currencyEl.textContent = currencyCode;
    if (wrapper) wrapper.title = `${visitor.country_name || countryCode} · detected by IP`;
  } catch (error) {
    // Keep the visible Indonesia flag and IDR label if lookup is blocked or unavailable.
    flagEl.src = flagUrlFromCode('ID');
    flagEl.alt = 'Indonesia';
    currencyEl.textContent = 'IDR';
    if (wrapper) wrapper.title = 'Indonesia · default currency';
  }
})();


// VALVO — independent page navigation (no long-page scrolling between main menus)
const pageButtons = [...document.querySelectorAll('[data-page]')];
const pageViews = [...document.querySelectorAll('[data-view]')];
const pageLinks = [...document.querySelectorAll('[data-page-link]')];
const nav = document.querySelector('.main-nav');
const navBar = document.querySelector('.nav-bar');
const menuButton = document.querySelector('.menu-toggle');

function showPage(page, updateUrl = true) {
  const exists = pageViews.some(view => view.dataset.view === page);
  if (!exists) page = 'home';

  pageViews.forEach(view => {
    const active = view.dataset.view === page;
    view.classList.toggle('active', active);
    view.setAttribute('aria-hidden', String(!active));
  });
  pageButtons.forEach(button => {
    const active = button.dataset.page === page;
    button.classList.toggle('active', active);
    if (active) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });

  nav?.classList.remove('mobile-open');
  navBar?.classList.remove('mobile-nav-open');
  menuButton?.setAttribute('aria-expanded', 'false');
  window.scrollTo({ top: 0, behavior: 'instant' });
  if (updateUrl) history.replaceState(null, '', `#${page}`);
}

pageButtons.forEach(button => {
  button.addEventListener('click', () => showPage(button.dataset.page));
});
pageLinks.forEach(link => {
  link.addEventListener('click', event => {
    event.preventDefault();
    showPage(link.dataset.pageLink);
  });
});

if (menuButton && nav) {
  menuButton.addEventListener('click', () => {
    const open = menuButton.getAttribute('aria-expanded') === 'true';
    menuButton.setAttribute('aria-expanded', String(!open));
    nav.classList.toggle('mobile-open', !open);
    navBar?.classList.toggle('mobile-nav-open', !open);
  });
}

const initialPage = location.hash.replace('#', '');
showPage(['home', 'collection', 'community', 'about'].includes(initialPage) ? initialPage : 'home', false);

// Current storefront campaign label. Change this one value when campaign changes (e.g. SALE).
const VALVO_CAMPAIGN = 'PRE-ORDER';
document.querySelectorAll('[data-campaign-badge], [data-current-campaign]').forEach(el => el.textContent = VALVO_CAMPAIGN);
const poCampaignLabel = document.querySelector('#po-campaign-label');
if (poCampaignLabel) poCampaignLabel.textContent = `${VALVO_CAMPAIGN} FORM`;

// Collection catalog: live search, category/availability/collection filters and sorting.
const cards = [...document.querySelectorAll('.product-card')];
const catalogSeenDesigns = new Set();
cards.filter(card => card.dataset.category === 'tees').forEach(card => {
  const key = card.querySelector('.product-detail-trigger')?.dataset.product || card.dataset.name;
  if (catalogSeenDesigns.has(key)) card.dataset.variantOnly = 'true'; else catalogSeenDesigns.add(key);
});
const search = null; // Search field removed from the collection interface.
const empty = document.querySelector('#empty-state');
const sort = document.querySelector('#sort-products');

function updateProducts() {
  const term = (search?.value || '').toLowerCase();
  const categories = [...document.querySelectorAll('.category-filter:checked')].map(input => input.value);
  const availability = document.querySelector('input[name="availability"]:checked')?.value || 'all';
  const collection = document.querySelector('input[name="collection"]:checked')?.value || 'all';

  let visible = cards.filter(card => {
    if (card.dataset.variantOnly === 'true') return false;
    const matchesName = card.dataset.name.toLowerCase().includes(term);
    const matchesCategory = !categories.length || categories.includes(card.dataset.category);
    const matchesAvailability = availability === 'all' || card.dataset.available === 'yes';
    const matchesCollection = collection === 'all' || card.dataset.collection === collection;
    return matchesName && matchesCategory && matchesAvailability && matchesCollection;
  });

  if (sort?.value === 'az') visible.sort((a, b) => a.dataset.name.localeCompare(b.dataset.name));
  if (sort?.value === 'za') visible.sort((a, b) => b.dataset.name.localeCompare(a.dataset.name));
  if (sort?.value === 'price-low') visible.sort((a, b) => Number(a.querySelector('.product-detail-trigger')?.dataset.price || 0) - Number(b.querySelector('.product-detail-trigger')?.dataset.price || 0));
  if (sort?.value === 'price-high') visible.sort((a, b) => Number(b.querySelector('.product-detail-trigger')?.dataset.price || 0) - Number(a.querySelector('.product-detail-trigger')?.dataset.price || 0));

  const grid = document.querySelector('#product-grid');
  visible.forEach(card => grid.appendChild(card));
  cards.forEach(card => { card.hidden = !visible.includes(card); });
  if (empty) empty.hidden = visible.length !== 0;
}

[sort, ...document.querySelectorAll('.category-filter'),
 ...document.querySelectorAll('input[name="availability"],input[name="collection"]')]
  .filter(Boolean).forEach(control => control.addEventListener('input', updateProducts));

// Mobile collection controls: compact Filter and Sort buttons, matching the reference layout.
const mobileFilterTrigger = document.querySelector('.mobile-filter-trigger');
const mobileSortTrigger = document.querySelector('.mobile-sort-trigger');
const mobileSortMenu = document.querySelector('.mobile-sort-menu');
const filterPanel = document.querySelector('.filters');
mobileFilterTrigger?.addEventListener('click', () => {
  const open = filterPanel?.classList.toggle('mobile-filter-open');
  mobileFilterTrigger.setAttribute('aria-expanded', String(Boolean(open)));
  if (open) {
    mobileSortMenu.hidden = true;
    mobileSortTrigger?.setAttribute('aria-expanded', 'false');
  }
});
mobileSortTrigger?.addEventListener('click', () => {
  const open = mobileSortMenu.hidden;
  mobileSortMenu.hidden = !open;
  mobileSortTrigger.setAttribute('aria-expanded', String(open));
  if (open) {
    filterPanel?.classList.remove('mobile-filter-open');
    mobileFilterTrigger?.setAttribute('aria-expanded', 'false');
  }
});
mobileSortMenu?.querySelectorAll('[data-sort-value]').forEach(option => option.addEventListener('click', () => {
  if (sort) sort.value = option.dataset.sortValue;
  updateProducts();
  mobileSortMenu.hidden = true;
  mobileSortTrigger?.setAttribute('aria-expanded', 'false');
}));
document.querySelectorAll('.category-filter').forEach(control => control.addEventListener('change', () => {
  updateProducts();
  filterPanel?.classList.remove('mobile-filter-open');
  mobileFilterTrigger?.setAttribute('aria-expanded', 'false');
}));




// VALVO product detail gallery: primary product photo, print/material detail, alternate colorway.
const detailModal = document.querySelector('#product-detail-modal');
const detailMainImage = document.querySelector('#detail-main-image');
const detailThumbnails = document.querySelector('#detail-thumbnails');
const detailTitle = document.querySelector('#detail-title');
const detailVariant = document.querySelector('#detail-variant');
const detailPrice = document.querySelector('.detail-price');
const detailDescription = document.querySelector('#detail-description');
const detailSize = document.querySelector('#detail-size');
const detailQtyOutput = document.querySelector('#detail-quantity-value');
const detailOrder = document.querySelector('#detail-order');
const detailAddCart = document.querySelector('#detail-add-cart');
const detailColorOptions = document.querySelector('#detail-color-options');
let activeDetail = { product:'', meta:'', price:0, image:'', description:'', category:'', qty:1, size:'', photos:[], variants:[] };
const teeGallery = {
  BLACK: ['assets/tee-black-main.webp','assets/tee-black-collar.webp','assets/tee-black-hem.webp'],
  WHITE: ['assets/tee-white-main.webp','assets/tee-white-collar.webp','assets/tee-white-hem.webp']
};
function renderDetailPhotos(photos) {
  activeDetail.photos = photos.filter(Boolean).slice(0,3);
  if (detailMainImage) detailMainImage.style.backgroundImage = `url("${activeDetail.photos[0]}")`;
  if (!detailThumbnails) return;
  detailThumbnails.innerHTML = activeDetail.photos.map((src,i)=>`<button type="button" class="detail-thumb ${i===0?'active':''}" style="background-image:url('${src}')" aria-label="View product photo ${i+1}" data-photo="${src}"></button>`).join('');
  detailThumbnails.querySelectorAll('.detail-thumb').forEach(thumb=>thumb.addEventListener('click',()=>{
    detailMainImage.style.backgroundImage=`url("${thumb.dataset.photo}")`;
    detailThumbnails.querySelectorAll('.detail-thumb').forEach(item=>item.classList.toggle('active',item===thumb));
  }));
}
function openProductDetail(trigger) {
  const product=trigger.dataset.product || 'VALVO Essential Tee';
  const group=[...document.querySelectorAll('.product-detail-trigger')].filter(item=>item.dataset.product===product);
  const color=trigger.dataset.color || 'BLACK';
  activeDetail={product,meta:trigger.dataset.meta||'DROP 001 · BLACK',price:Number(trigger.dataset.price||189000),image:trigger.dataset.image||'',description:trigger.dataset.description||'Plain regular-fit crewneck tee.',category:'tees',qty:1,size:'',variants:group,color};
  if(detailTitle) detailTitle.textContent=product.toUpperCase();
  document.querySelectorAll('[data-current-campaign]').forEach(el => el.textContent = VALVO_CAMPAIGN);
  if(detailVariant) detailVariant.textContent=color;
  if(detailPrice) detailPrice.textContent=`Rp${activeDetail.price.toLocaleString('id-ID')}`;
  if(detailDescription) detailDescription.textContent=activeDetail.description;
  renderDetailPhotos(teeGallery[color] || teeGallery.BLACK);
  if(detailColorOptions){
    const colorTriggers=['BLACK','WHITE'].map(c=>group.find(item=>item.dataset.color===c)).filter(Boolean);
    detailColorOptions.innerHTML=colorTriggers.map(item=>`<button type="button" class="detail-color-option ${item.dataset.color===color?'active':''}" data-color="${item.dataset.color}" aria-label="${item.dataset.color}" title="${item.dataset.color}"><span></span><small>${item.dataset.color}</small></button>`).join('');
    detailColorOptions.querySelectorAll('.detail-color-option').forEach(option=>option.addEventListener('click',()=>{
      const selected=group.find(item=>item.dataset.color===option.dataset.color);
      if(!selected)return;
      activeDetail.color=selected.dataset.color; activeDetail.meta=selected.dataset.meta; activeDetail.image=selected.dataset.image; activeDetail.price=Number(selected.dataset.price||activeDetail.price); activeDetail.description=selected.dataset.description||activeDetail.description;
      if(detailVariant)detailVariant.textContent=activeDetail.color;
      if(detailPrice)detailPrice.textContent=`Rp${activeDetail.price.toLocaleString('id-ID')}`;
      if(detailDescription)detailDescription.textContent=activeDetail.description;
      renderDetailPhotos(teeGallery[activeDetail.color] || teeGallery.BLACK);
      detailColorOptions.querySelectorAll('.detail-color-option').forEach(x=>x.classList.toggle('active',x===option));
    }));
  }
  if(detailQtyOutput)detailQtyOutput.textContent='1';
  if(detailSize){detailSize.innerHTML='<option value="">SELECT SIZE</option><option>S</option><option>M</option><option>L</option><option>XL</option><option>XXL</option>';detailSize.value='';}
  detailModal?.classList.add('is-open');detailModal?.setAttribute('aria-hidden','false');document.body.classList.add('detail-open');
}
function closeProductDetail(){detailModal?.classList.remove('is-open');detailModal?.setAttribute('aria-hidden','true');document.body.classList.remove('detail-open');}
document.querySelectorAll('.product-detail-trigger').forEach(button=>button.addEventListener('click',()=>openProductDetail(button)));
document.querySelectorAll('.product-card').forEach(card => card.addEventListener('click', event => {
  if (event.target.closest('button, a, input, select, textarea')) return;
  const trigger = card.querySelector('.product-detail-trigger');
  if (trigger) openProductDetail(trigger);
}));
document.querySelectorAll('[data-detail-close]').forEach(button=>button.addEventListener('click',closeProductDetail));
document.querySelector('#detail-minus')?.addEventListener('click',()=>{activeDetail.qty=Math.max(1,activeDetail.qty-1);if(detailQtyOutput)detailQtyOutput.textContent=String(activeDetail.qty);});
document.querySelector('#detail-plus')?.addEventListener('click',()=>{activeDetail.qty=Math.min(20,activeDetail.qty+1);if(detailQtyOutput)detailQtyOutput.textContent=String(activeDetail.qty);});
detailSize?.addEventListener('change',()=>{activeDetail.size=detailSize.value;});
detailOrder?.addEventListener('click',()=>{
  if(!detailSize?.value){detailSize?.focus();return;} closeProductDetail();
  const proxy=document.createElement('button');proxy.dataset.product=activeDetail.product;proxy.dataset.meta=activeDetail.meta;proxy.dataset.price=String(activeDetail.price);proxy.dataset.category=activeDetail.category;openPreorder(proxy);
  const sizeField=poForm?.querySelector('[name="size"]');const qtyField=poForm?.querySelector('[name="quantity"]');if(sizeField)sizeField.value=detailSize.value;if(qtyField)qtyField.value=String(activeDetail.qty);updatePreorderSummary();
});


// VALVO CART — persistent client-side cart with responsive header badge and WhatsApp checkout.
const CART_STORAGE_KEY = 'valvo-cart-v1';
let valvoCart = [];
try { valvoCart = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) || '[]'); if (!Array.isArray(valvoCart)) valvoCart = []; } catch { valvoCart = []; }
const headerCart = document.querySelector('#header-cart');
const headerCartCount = document.querySelector('#header-cart-count');
const cartModal = document.querySelector('#cart-modal');
const cartItemsEl = document.querySelector('#cart-items');
const cartEmptyEl = document.querySelector('#cart-empty');
const cartFooterEl = document.querySelector('#cart-footer');
const cartSubtotalEl = document.querySelector('#cart-subtotal');
const cartItemsCountEl = document.querySelector('#cart-items-count');
const addedModal = document.querySelector('#cart-added-modal');
const money = value => `Rp${Number(value || 0).toLocaleString('id-ID')}`;
const cartTotalQty = () => valvoCart.reduce((sum,item)=>sum + Number(item.qty || 0),0);
function saveCart(){ try{localStorage.setItem(CART_STORAGE_KEY,JSON.stringify(valvoCart));}catch{} renderCart(); }
function renderCart(){
  const count=cartTotalQty();
  if(headerCart){headerCart.hidden=count===0;headerCart.setAttribute('aria-label',`Open cart, ${count} items`);}
  if(headerCartCount)headerCartCount.textContent=String(count);
  if(cartItemsCountEl)cartItemsCountEl.textContent=`(${count})`;
  const footerCount=document.querySelector('#cart-footer-count');if(footerCount)footerCount.textContent=String(count);
  if(cartItemsEl)cartItemsEl.innerHTML=valvoCart.map((item,index)=>`<article class="cart-line"><div class="cart-line-image" style="background-image:url('${item.image}')"></div><div class="cart-line-info"><strong>${item.name}</strong><span>${item.color} · SIZE ${item.size}</span><b>${money(item.price)}</b><div class="cart-line-actions"><button type="button" data-cart-qty="-1" data-cart-index="${index}" aria-label="Decrease quantity">−</button><span>${item.qty}</span><button type="button" data-cart-qty="1" data-cart-index="${index}" aria-label="Increase quantity">+</button><button type="button" class="cart-remove" data-cart-remove="${index}">REMOVE</button></div></div><strong class="cart-line-total">${money(item.price*item.qty)}</strong></article>`).join('');
  const subtotal=valvoCart.reduce((sum,item)=>sum+item.price*item.qty,0);
  if(cartSubtotalEl)cartSubtotalEl.textContent=money(subtotal);
  if(cartEmptyEl)cartEmptyEl.hidden=count!==0;
  if(cartFooterEl)cartFooterEl.hidden=count===0;
  renderCartRecommendations();
}

function renderCartRecommendations(){
  const host=document.querySelector('#cart-recent-list');if(!host)return;
  const cards=[...document.querySelectorAll('.product-card')].slice(0,6);
  host.innerHTML=cards.map(card=>{const trigger=card.querySelector('.product-detail-trigger');if(!trigger)return '';const image=trigger.dataset.image||'';const name=trigger.dataset.product||'VALVO';const color=trigger.dataset.color||'';const price=Number(trigger.dataset.price||0);return `<article class="cart-recent-card"><button type="button" class="cart-recent-image" style="background-image:url('${image}')" data-recent-product="${name}" data-recent-color="${color}" aria-label="View ${name} ${color}"></button><strong>${name.toUpperCase()}</strong><span>${money(price)}</span></article>`}).join('');
}

function openCart(){renderCart();cartModal?.classList.add('is-open');cartModal?.setAttribute('aria-hidden','false');document.body.classList.add('cart-open');}
function closeCart(){cartModal?.classList.remove('is-open');cartModal?.setAttribute('aria-hidden','true');document.body.classList.remove('cart-open');}
function closeAdded(){addedModal?.classList.remove('is-open');addedModal?.setAttribute('aria-hidden','true');}
function addActiveDetailToCart(){
  if(!detailSize?.value){detailSize?.focus();return;}
  const item={name:activeDetail.product,color:activeDetail.color||'BLACK',size:detailSize.value,price:Number(activeDetail.price),qty:Number(activeDetail.qty||1),image:activeDetail.image||teeGallery[activeDetail.color]?.[0]||'assets/tee-black-main.webp'};
  const existing=valvoCart.find(x=>x.name===item.name&&x.color===item.color&&x.size===item.size);
  if(existing)existing.qty=Math.min(99,existing.qty+item.qty);else valvoCart.push(item);
  saveCart();closeProductDetail();
  const img=document.querySelector('#added-item-image');if(img)img.style.backgroundImage=`url('${item.image}')`;
  const name=document.querySelector('#added-item-name');if(name)name.textContent=`${item.name} · ${item.color} / SIZE ${item.size}`;
  const price=document.querySelector('#added-item-price');if(price)price.textContent=money(item.price);
  const qty=document.querySelector('#added-item-qty');if(qty)qty.textContent=`${item.qty} item${item.qty>1?'s':''}`;
  addedModal?.classList.add('is-open');addedModal?.setAttribute('aria-hidden','false');
}
detailAddCart?.addEventListener('click',addActiveDetailToCart);
headerCart?.addEventListener('click',openCart);
document.querySelectorAll('[data-cart-close]').forEach(el=>el.addEventListener('click',closeCart));
document.querySelectorAll('[data-added-close]').forEach(el=>el.addEventListener('click',closeAdded));
document.querySelector('#added-view-cart')?.addEventListener('click',()=>{closeAdded();openCart();});
document.querySelector('#added-buy-now')?.addEventListener('click',()=>{closeAdded();checkoutCart();});
cartItemsEl?.addEventListener('click',event=>{
  const qtyButton=event.target.closest('[data-cart-qty]');
  const removeButton=event.target.closest('[data-cart-remove]');
  if(qtyButton){const i=Number(qtyButton.dataset.cartIndex);if(!valvoCart[i])return;valvoCart[i].qty+=Number(qtyButton.dataset.cartQty);if(valvoCart[i].qty<=0)valvoCart.splice(i,1);saveCart();}
  if(removeButton){valvoCart.splice(Number(removeButton.dataset.cartRemove),1);saveCart();}
});
function checkoutCart(){
  if(!valvoCart.length)return;
  const lines=valvoCart.map(item=>`${item.name} / ${item.color} / SIZE ${item.size} / QTY ${item.qty} / ${money(item.price*item.qty)}`).join('\n');
  const subtotal=valvoCart.reduce((sum,item)=>sum+item.price*item.qty,0);
  const message=`HALO VALVO! SAYA INGIN CHECKOUT CART:\n\n${lines}\n\nSUBTOTAL: ${money(subtotal)}\n\nMohon konfirmasi ketersediaan dan proses pemesanan.`;
  window.open(`https://wa.me/${VALVO_WHATSAPP}?text=${encodeURIComponent(message)}`,'_blank','noopener');
}
document.querySelector('#cart-checkout')?.addEventListener('click',checkoutCart);
const recentList=document.querySelector('#cart-recent-list');recentList?.addEventListener('click',event=>{const card=event.target.closest('[data-recent-product]');if(!card)return;const match=[...document.querySelectorAll('.product-detail-trigger')].find(el=>el.dataset.product===card.dataset.recentProduct&&el.dataset.color===card.dataset.recentColor);match?.click();closeCart();});
document.querySelector('[data-recent-prev]')?.addEventListener('click',()=>recentList?.scrollBy({left:-220,behavior:'smooth'}));
document.querySelector('[data-recent-next]')?.addEventListener('click',()=>recentList?.scrollBy({left:220,behavior:'smooth'}));
renderCart();

// VALVO PRE-ORDER — collect buyer and product details, then hand off to WhatsApp.
const VALVO_WHATSAPP = '6285956688921';
const poModal = document.querySelector('#po-modal');
const poForm = document.querySelector('#po-form');
const poProductName = document.querySelector('#po-product-name');
const poProductDescription = document.querySelector('#po-product-description');
const poTotalPrice = document.querySelector('#po-total-price');
const poSizeField = poForm?.querySelector('[name="size"]');
const poQuantityField = poForm?.querySelector('[name="quantity"]');
let selectedPreorder = { product: '', meta: '', price: 0 }; 
function formatRupiah(value){return `Rp${Number(value||0).toLocaleString('id-ID')}`;}
function updatePreorderSummary(){
  if(!selectedPreorder.product)return;
  const size=poSizeField?.value || '—';
  const qty=Math.max(1,Number(poQuantityField?.value||1));
  const color=(selectedPreorder.meta.split('·').pop()||'').trim();
  if(poProductName)poProductName.textContent=selectedPreorder.product;
  if(poProductDescription)poProductDescription.textContent=`${formatRupiah(selectedPreorder.price)} · ${color} · SIZE ${size}`;
  if(poTotalPrice)poTotalPrice.textContent=formatRupiah(selectedPreorder.price*qty);
}

function openPreorder(button) {
  selectedPreorder = {
    product: button.dataset.product || 'VALVO Product',
    meta: button.dataset.meta || '',
    price: Number(button.dataset.price || 0),
    category: button.dataset.category || 'tees'
  };
  updatePreorderSummary();
  if (poCampaignLabel) poCampaignLabel.textContent = `${VALVO_CAMPAIGN} FORM`;
  const sizeSelect = poForm?.querySelector('[name="size"]');
  if (sizeSelect && selectedPreorder.category === 'caps') {
    sizeSelect.innerHTML = '<option value="" disabled selected>Select size</option><option value="ONE SIZE">ONE SIZE</option>';
  } else if (sizeSelect) {
    sizeSelect.innerHTML = '<option value="" disabled selected>Select size</option><option value="S">S</option><option value="M">M</option><option value="L">L</option><option value="XL">XL</option><option value="XXL">XXL</option>';
  }
  poModal?.classList.add('is-open');
  poModal?.setAttribute('aria-hidden', 'false');
  document.body.classList.add('po-open');
  updatePreorderSummary();
  poForm?.querySelector('[name="size"]')?.focus();
}

function closePreorder() {
  poModal?.classList.remove('is-open');
  poModal?.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('po-open');
}

document.querySelectorAll('.product-order').forEach(button => {
  button.addEventListener('click', () => {
    button.dataset.category = button.closest('.product-card')?.dataset.category || 'tees';
    openPreorder(button);
  });
});

poSizeField?.addEventListener('change',updatePreorderSummary);
poQuantityField?.addEventListener('input',updatePreorderSummary);

document.querySelectorAll('[data-po-close]').forEach(button => {
  button.addEventListener('click', closePreorder);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && poModal?.classList.contains('is-open')) closePreorder();
  if (event.key === 'Escape' && detailModal?.classList.contains('is-open')) closeProductDetail();
});

poForm?.addEventListener('submit', event => {
  event.preventDefault();
  if (!poForm.reportValidity()) return;
  const data = new FormData(poForm);
  const message = [
    'HALO VALVO! SAYA INGIN MELAKUKAN PRE-ORDER.',
    '',
    `Produk: ${selectedPreorder.product}`,
    `Detail: ${selectedPreorder.meta}`,
    `Ukuran: ${data.get('size')}`,
    `Jumlah: ${data.get('quantity')}`,
    `Harga estimasi per pcs: Rp${selectedPreorder.price.toLocaleString('id-ID')}`,
    `Subtotal estimasi: Rp${(selectedPreorder.price * Number(data.get('quantity') || 1)).toLocaleString('id-ID')}`,
    '',
    `Nama: ${data.get('name')}`,
    `Nomor WhatsApp: ${data.get('phone')}`,
    `Alamat pengiriman: ${data.get('address') || 'Akan saya kirim setelah konfirmasi'}`,
    '',
    'Mohon konfirmasi total harga, biaya pengiriman, metode pembayaran, dan estimasi pengiriman. Saya memahami pesanan diproses setelah konfirmasi dari tim VALVO.'
  ].join('\n');
  const url = `https://wa.me/${VALVO_WHATSAPP}?text=${encodeURIComponent(message)}`;
  window.open(url, '_blank', 'noopener,noreferrer');
  closePreorder();
});


// v55 — deterministic 500ms intro color cycle + tap-to-enter
(() => {
  const splash = document.getElementById('entry-splash');
  if (!splash) return;
  const logo = splash.querySelector('.entry-splash-logo img');
  const hint = splash.querySelector('.entry-splash-hint');
  const palettes = [
    { bg: '#ed1c24', logo: 'none', hint: '#080808' }, // red / black
    { bg: '#2457e6', logo: 'none', hint: '#080808' }, // blue / black
    { bg: '#20a34a', logo: 'none', hint: '#080808' }, // green / black
    { bg: '#050505', logo: 'brightness(0) saturate(100%) invert(14%) sepia(98%) saturate(6330%) hue-rotate(355deg) brightness(101%) contrast(110%)', hint: '#ed1c24' } // black / red
  ];
  let paletteIndex = 0;
  const applyPalette = () => {
    const palette = palettes[paletteIndex];
    splash.style.backgroundColor = palette.bg;
    if (logo) logo.style.filter = palette.logo;
    if (hint) hint.style.color = palette.hint;
    paletteIndex = (paletteIndex + 1) % palettes.length;
  };
  applyPalette();
  const cycle = window.setInterval(applyPalette, 500);
  const enterHome = () => {
    if (splash.classList.contains('is-opening')) return;
    window.clearInterval(cycle);
    if (logo) logo.style.filter = 'none';
    splash.classList.add('is-opening');
    window.setTimeout(() => splash.remove(), 950);
  };
  splash.addEventListener('click', enterHome, { once: true });
})();
