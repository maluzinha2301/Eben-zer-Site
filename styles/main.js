/* app.js — Ebenezer Ecommerce (único para todas as páginas) */
(function () {
  "use strict";

  // ========= Helpers =========
  const $  = (s, root=document) => root.querySelector(s);
  const $$ = (s, root=document) => Array.from(root.querySelectorAll(s));

  function on(root, event, selector, handler) {
    if (!root) return;
    root.addEventListener(event, (e) => {
      const match = e.target.closest(selector);
      if (match && root.contains(match)) handler.call(match, e);
    });
  }

  const debounce = (fn, wait=150) => {
    let t; return (...a)=>{ clearTimeout(t); t=setTimeout(()=>fn(...a), wait); };
  };

  // ========= Drawer (menu hambúrguer) =========
  const menuBtn = $('#menuBtn');
  const nav     = $('#mainNav');
  const overlay = $('#navOverlay');

  function toggleMenu(show){
    if (!nav) return;
    const willOpen = typeof show === 'boolean' ? show : !nav.classList.contains('show-menu');
    nav.classList.toggle('show-menu', willOpen);
    overlay && overlay.classList.toggle('active', willOpen);
    menuBtn && menuBtn.setAttribute('aria-expanded', String(willOpen));
    // opcional: bloquear scroll ao abrir
    document.body.style.overflow = willOpen ? 'hidden' : '';
  }

  menuBtn && menuBtn.addEventListener('click', ()=> toggleMenu());
  overlay && overlay.addEventListener('click', ()=> toggleMenu(false));
  window.addEventListener('keydown', (e)=>{ if(e.key === 'Escape') toggleMenu(false); });

  // Navegação estável no mobile: fecha drawer e só então navega
  $$('#mainNav a').forEach((a)=>{
    a.addEventListener('click', (e)=>{
      if (!nav) return;
      const isOpen = nav.classList.contains('show-menu');
      if (isOpen) {
        e.preventDefault();
        const href = a.getAttribute('href');
        toggleMenu(false);
        setTimeout(()=>{ window.location.href = href; }, 120);
      }
    }, {passive:false});
  });

  // Se clicar no <li>, encaminhar pro <a>
  $$('#mainNav li').forEach(li=>{
    li.addEventListener('click', ()=>{
      const a = li.querySelector('a'); if (a) a.click();
    });
  });

  // ========= Carrinho (localStorage) =========
  const CART_KEY = 'cart';
  const readCart = () => {
    try { return JSON.parse(localStorage.getItem(CART_KEY) || '[]'); }
    catch { return []; }
  };
  const writeCart = (items) => localStorage.setItem(CART_KEY, JSON.stringify(items));
  const cartBadge = $('#cartCounter');

  function updateCartBadge(){
    cartBadge && (cartBadge.textContent = readCart().length);
  }
  updateCartBadge();

  function addToCart(item){
    const cart = readCart();
    cart.push(item);
    writeCart(cart);
    updateCartBadge();
    alert(`${item.name} adicionado ao carrinho!`);
  }

  // ========= Produtos / Estoque (usado onde existir) =========
  // Estado interno com fallback para globais antigas (compatibilidade)
  const EBZ = (window.EBZ = window.EBZ || {});
  EBZ.estoque = window.estoque || [
    {nome:"Combo Gamer Maetion", img:"images/products/product-4.png", quantidade:1, preco:4000},
    {nome:"Msi GeFore Gtx 1650", img:"images/products/product-5.png", quantidade:1, preco:2000},
    {nome:"Duaisense PS5",      img:"images/products/product-6.png", quantidade:1, preco:3000},
    {nome:"Cadeira Gamer Frizzi", img:"images/products/product-7.png", quantidade:1, preco:8000},
  ];
  EBZ.vendas = window.vendas || [];

  // Expor para HTML legado que usa onclick="..."
  window.estoque = EBZ.estoque;
  window.vendas  = EBZ.vendas;

  const productContainer = $('#productContainer');

  function renderProducts(){
    if (!productContainer) return;
    productContainer.innerHTML = '';
    EBZ.estoque.forEach((p, i) => {
      if (p.quantidade !== undefined && p.quantidade <= 0) return;
      const card = document.createElement('div');
      card.className = 'product';
      card.dataset.index = i;
      card.dataset.name  = p.nome.toLowerCase();
      card.innerHTML = `
        <img src="${p.img}" alt="${p.nome}">
        <p class="product-name">${p.nome}</p>
        <p class="rate">&#9733;&#9733;&#9733;&#9733;&#9734;</p>
        <p class="product-price">R$ ${Number(p.preco).toFixed(2)}</p>
        <button class="add-to-cart">Adicionar ao carrinho</button>
      `;
      productContainer.appendChild(card);
    });
  }

  // Delegação: adicionar ao carrinho
  on(productContainer, 'click', '.add-to-cart', (e)=>{
    const card  = e.target.closest('.product');
    if (!card) return;
    const idx   = Number(card.dataset.index);
    const prod  = EBZ.estoque[idx];
    if (!prod) return;
    addToCart({ name: prod.nome, price: prod.preco, image: prod.img });
  });

  // Busca de produtos (quando existir input)
  const searchInput = $('#searchInput');
  if (searchInput) {
    const doFilter = () => {
      const q = searchInput.value.trim().toLowerCase();
      $$('#productContainer .product').forEach(el=>{
        const name = el.dataset.name || '';
        el.style.display = name.includes(q) ? 'flex':'none';
      });
    };
    searchInput.addEventListener('input', debounce(doFilter, 80));
  }

  // ========= Tabelas de Estoque/Vendas (quando existir) =========
  function atualizarTabelas(){
    const tEst = $('#tabelaEstoque tbody');
    const tVen = $('#tabelaVendas tbody');
    const tot  = $('#totais');

    if (tEst) tEst.innerHTML = '';
    if (tVen) tVen.innerHTML = '';

    let totalEstoque = 0, totalVendas = 0;

    EBZ.estoque.forEach((p,i)=>{
      totalEstoque += (p.quantidade||0) * (p.preco||0);
      if (tEst) {
        tEst.innerHTML += `
          <tr>
            <td>${p.nome}</td>
            <td>${p.quantidade ?? '-'}</td>
            <td>R$ ${(p.preco||0).toFixed(2)}</td>
            <td>
              <button onclick="venderProduto(${i})">Vender</button>
              <button onclick="removerProduto(${i})">Remover</button>
            </td>
          </tr>`;
      }
    });

    EBZ.vendas.forEach(p=>{
      totalVendas += (p.quantidade||0) * (p.preco||0);
      if (tVen) {
        tVen.innerHTML += `
          <tr>
            <td>${p.nome}</td>
            <td>${p.quantidade ?? '-'}</td>
            <td>R$ ${(p.preco||0).toFixed(2)}</td>
          </tr>`;
      }
    });

    if (tot) tot.textContent = `💰 Total Estoque: R$ ${totalEstoque.toFixed(2)} | 🛒 Total Vendas: R$ ${totalVendas.toFixed(2)}`;

    renderProducts();
  }

  function adicionarProduto(){
    const nome = ($('#nomeProduto')?.value || '').trim();
    const img  = ($('#imgProduto')?.value || '').trim() || "images/default.png";
    const qStr = $('#quantidadeProduto')?.value;
    const pStr = $('#precoProduto')?.value;

    const quantidade = Number.parseInt(qStr, 10);
    const preco      = Number.parseFloat(pStr);

    if (!nome || Number.isNaN(quantidade) || Number.isNaN(preco)) {
      alert("Preencha corretamente!");
      return;
    }
    EBZ.estoque.push({ nome, img, quantidade, preco });
    atualizarTabelas();

    // limpa
    if ($('#nomeProduto'))        $('#nomeProduto').value = '';
    if ($('#imgProduto'))         $('#imgProduto').value = '';
    if ($('#quantidadeProduto'))  $('#quantidadeProduto').value = '';
    if ($('#precoProduto'))       $('#precoProduto').value = '';
  }

  function venderProduto(i){
    const item = EBZ.estoque[i];
    if (!item || (item.quantidade|0) <= 0) return;
    EBZ.vendas.push({ nome: item.nome, quantidade: 1, preco: item.preco });
    item.quantidade--;
    if (item.quantidade === 0) EBZ.estoque.splice(i,1);
    atualizarTabelas();
  }

  function removerProduto(i){
    EBZ.estoque.splice(i,1);
    atualizarTabelas();
  }

  // Expor globais para onclick do HTML existente
  window.adicionarProduto = adicionarProduto;
  window.venderProduto    = venderProduto;
  window.removerProduto   = removerProduto;
  window.atualizarTabelas = atualizarTabelas;
  window.renderProducts   = renderProducts;

  // ========= Modal de Controle (quando existir) =========
  const modal = $('#modalControle');
  const abrirControle = $('#abrirControle');
  const fecharControle = $('#fecharControle');

  if (abrirControle && modal) {
    abrirControle.addEventListener('click', ()=> modal.style.display='block');
  }
  if (fecharControle && modal) {
    fecharControle.addEventListener('click', ()=> modal.style.display='none');
  }
  window.addEventListener('click', (e)=>{
    if (modal && e.target === modal) modal.style.display='none';
  });

  // ========= WhatsApp — carrinho (botão geral) =========
  const whatsappBtn = $('#whatsappBtn');
  if (whatsappBtn) {
    whatsappBtn.addEventListener('click', ()=>{
      const cart = readCart();
      if (!cart.length) { alert("O carrinho está vazio!"); return; }
      let msg = 'Olá! Gostaria de mais informações sobre:\n';
      cart.forEach(it => { msg += `- ${it.name} - R$ ${Number(it.price).toFixed(2)}\n`; });
      window.open(`https://wa.me/5511967040951?text=${encodeURIComponent(msg)}`, '_blank');
    });
  }

  // ========= Página Contatos (formulário) =========
  const formContato = $('#formContato');
  const btnEmail    = $('#btnEmail');
  if (formContato) {
    const WHATS = '5511967040951';
    const buildMessage = () => {
      const nome  = ($('#nome')?.value || '').trim();
      const email = ($('#email')?.value || '').trim();
      const assunto = $('#assunto')?.value || '';
      const msg   = ($('#mensagem')?.value || '').trim();
      return `Olá, sou ${nome} (${email}).\nAssunto: ${assunto}\n\n${msg}`;
    };

    formContato.addEventListener('submit', (e)=>{
      e.preventDefault();
      const txt = encodeURIComponent(buildMessage());
      window.open(`https://wa.me/${WHATS}?text=${txt}`, '_blank');
    });

    btnEmail && btnEmail.addEventListener('click', ()=>{
      const txt = encodeURIComponent(buildMessage());
      btnEmail.href = `mailto:contato@ebenezerecommerce.com.br?subject=Contato%20via%20site&body=${txt}`;
    });
  }

  // ========= Página Conta (abas) =========
  const tabBtns = $$('.tab-btn');
  const sections = {
    profile: $('#tab-profile'),
    security: $('#tab-security'),
    billing: $('#tab-billing'),
  };
  if (tabBtns.length) {
    tabBtns.forEach(btn=>{
      btn.addEventListener('click', ()=>{
        tabBtns.forEach(b=>b.classList.remove('active'));
        btn.classList.add('active');
        Object.values(sections).forEach(s=>{ if(s) s.style.display='none'; });
        const id = btn.dataset.tab;
        sections[id] && (sections[id].style.display='block');
      });
    });
  }

  // ========= Init =========
  // Renderiza produtos e tabelas apenas nas páginas que têm os elementos
  if (productContainer) renderProducts();
  // Se existir tabela (index), inicializa com estoque padrão
  if ($('#tabelaEstoque') || $('#tabelaVendas') || $('#totais')) atualizarTabelas();

})();
