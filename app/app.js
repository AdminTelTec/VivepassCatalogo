
// State
let products = []; // Will be loaded from catalogData
let filteredProducts = [];
let cart = [];
let currentFilter = 'all';
let searchTerm = '';

// DOM Elements
const grid = document.getElementById('productGrid');
const cartBtn = document.getElementById('cartBtn');
const cartSidebar = document.getElementById('cartSidebar');
const cartOverlay = document.getElementById('cartOverlay');
const closeCart = document.getElementById('closeCart');
const searchInput = document.getElementById('searchInput');
const stats = document.getElementById('stats');
const emptyState = document.getElementById('emptyState');
const cartItemsContainer = document.getElementById('cartItems');
const cartTotalEl = document.getElementById('cartTotal');
const cartCountEl = document.getElementById('cartCount');
const checkoutBtn = document.getElementById('checkoutBtn');
const filterBtns = document.querySelectorAll('.filter-btn');

// Constants
const WA_PHONE = '50254113908';

// Initialize
function init() {
    // Load from global variable provided by data.js
    if (typeof catalogData !== 'undefined') {
        // Sort: 
        // 1. Priority products (Tags: barreras, lpr)
        // 2. Brand (ZKTeco first)
        products = [...catalogData].sort((a, b) => {
            const priorityA = (a.tags && (a.tags.includes('barreras') || a.tags.includes('lpr'))) ? 1 : 0;
            const priorityB = (b.tags && (b.tags.includes('barreras') || b.tags.includes('lpr'))) ? 1 : 0;

            if (priorityA !== priorityB) return priorityB - priorityA;

            // If same priority, then ZKTeco first
            if (a.brand === 'ZKTeco' && b.brand !== 'ZKTeco') return -1;
            if (a.brand !== 'ZKTeco' && b.brand === 'ZKTeco') return 1;

            return 0;
        });
        filteredProducts = [...products];
        updateStats();
        renderGrid();
    } else {
        stats.textContent = 'Error: No se pudieron cargar los datos.';
    }

    // Event Listeners
    searchInput.addEventListener('input', handleSearch);

    filterBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            // Update UI
            filterBtns.forEach(b => {
                b.classList.remove('bg-brand-dark', 'text-white');
                b.classList.add('bg-gray-200', 'text-gray-600');
            });
            e.target.classList.remove('bg-gray-200', 'text-gray-600');
            e.target.classList.add('bg-brand-dark', 'text-white');

            // Set Filter
            currentFilter = e.target.dataset.filter;
            applyFilters();
        });
    });

    cartBtn.addEventListener('click', openCart);
    closeCart.addEventListener('click', hideCart);
    cartOverlay.addEventListener('click', hideCart);
    checkoutBtn.addEventListener('click', handleCheckout);

    // Fade out loader
    const loader = document.getElementById('loader');
    if (loader) {
        setTimeout(() => {
            loader.classList.add('opacity-0', 'pointer-events-none');
            setTimeout(() => loader.remove(), 700);
        }, 1500); // 1.5s delay for the "motion graphics" feel
    }
}

// Logic
function handleSearch(e) {
    searchTerm = e.target.value.toLowerCase().trim();
    applyFilters();
}

function applyFilters() {
    filteredProducts = products.filter(p => {
        const matchesSearch = (p.name && p.name.toLowerCase().includes(searchTerm)) ||
            (p.sku && p.sku.toLowerCase().includes(searchTerm));

        let matchesFilter = true;
        if (currentFilter !== 'all') {
            if (currentFilter.startsWith('tag:')) {
                const tag = currentFilter.replace('tag:', '');
                matchesFilter = p.tags && p.tags.includes(tag);
            } else {
                matchesFilter = p.brand === currentFilter;
            }
        }

        return matchesSearch && matchesFilter;
    });

    // pagination could go here, but for < 1000 items, simple render is fine
    renderGrid();
    updateStats();
}

function updateStats() {
    stats.textContent = `Mostrando ${filteredProducts.length} producto${filteredProducts.length !== 1 ? 's' : ''}`;
}

function renderGrid() {
    grid.innerHTML = '';

    if (filteredProducts.length === 0) {
        emptyState.classList.remove('hidden');
        return;
    }
    emptyState.classList.add('hidden');

    const fragment = document.createDocumentFragment();

    // Limit render for performance initially if list is huge (lazy load logic or slice)
    // We'll slice first 100 for responsiveness if list > 200, otherwise all
    const displayList = filteredProducts.slice(0, 100);

    displayList.forEach(product => {
        const card = document.createElement('div');
        card.className = 'card-hover bg-white rounded-xl overflow-hidden border border-gray-100 shadow-sm flex flex-col transition-all duration-300';

        const isHikvision = product.brand === 'Hikvision';
        const brandColor = isHikvision ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800';

        // Rounding up logic as requested
        const price = Math.ceil(product.price);
        const priceDisplay = price > 0 ? `Q${price.toLocaleString()}` : (isHikvision ? 'Consultar' : 'Q0.00');

        card.innerHTML = `
            <div class="p-5 flex-grow">
                <div class="flex justify-between items-start mb-3">
                    <span class="inline-block ${brandColor} text-xs px-2 py-1 rounded font-mono font-bold tracking-wide uppercase">
                        ${product.brand}
                    </span>
                    <span class="text-xs text-gray-400 font-mono">${product.sku}</span>
                </div>
                <h3 class="text-gray-800 font-medium mb-2 leading-snug line-clamp-3 min-h-[4.5rem]" title="${product.name}">${product.name}</h3>

                <div class="mt-4 flex items-end justify-between">
                    <div class="text-2xl font-bold text-gray-900">${priceDisplay}</div>
                    ${price > 0 ?
                `<button class="add-to-cart-btn bg-gray-100 hover:bg-brand-dark hover:text-white text-gray-700 w-10 h-10 rounded-full flex items-center justify-center transition-colors" data-sku="${product.sku}">
                            <i class="fas fa-plus"></i>
                        </button>`
                : ''}
                </div>
            </div>
            ${product.link ? `
            <a href="${product.link}" target="_blank" class="block bg-gray-50 hover:bg-brand-light text-brand-blue text-center py-3 text-sm font-semibold border-t transition-colors">
                 Ver Imagen / Ficha <i class="fas fa-external-link-alt ml-1"></i>
            </a>` : ''}
        `;

        fragment.appendChild(card);
    });

    grid.appendChild(fragment);

    // Re-attach listeners to new buttons
    document.querySelectorAll('.add-to-cart-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation(); // prevent card click if any
            const sku = btn.dataset.sku;
            addToCart(sku);
        });
    });
}

// Cart Logic
function addToCart(sku) {
    const product = products.find(p => p.sku === sku);
    if (!product) return;

    const existingItem = cart.find(item => item.sku === sku);
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({ ...product, quantity: 1 });
    }

    updateCartUI();

    // Animate cart button
    cartBtn.classList.add('scale-110', 'text-brand-blue');
    setTimeout(() => cartBtn.classList.remove('scale-110', 'text-brand-blue'), 200);
}

function removeFromCart(sku) {
    cart = cart.filter(item => item.sku !== sku);
    updateCartUI();
}

function updateQuantity(sku, delta) {
    const item = cart.find(i => i.sku === sku);
    if (item) {
        item.quantity += delta;
        if (item.quantity <= 0) {
            removeFromCart(sku);
        } else {
            updateCartUI();
        }
    }
}

function updateCartUI() {
    // Update Badge
    const count = cart.reduce((sum, item) => sum + item.quantity, 0);
    cartCountEl.textContent = count;
    if (count > 0) {
        cartCountEl.classList.remove('scale-0');
        cartCountEl.classList.add('scale-100');
    } else {
        cartCountEl.classList.remove('scale-100');
        cartCountEl.classList.add('scale-0');
    }

    // Update List
    cartItemsContainer.innerHTML = '';
    if (cart.length === 0) {
        cartItemsContainer.innerHTML = `
            <div class="flex flex-col items-center justify-center h-full text-gray-400">
                <i class="fas fa-shopping-basket text-4xl mb-3"></i>
                <p>Tu carrito está vacío</p>
            </div>`;
    } else {
        cart.forEach(item => {
            const price = Math.ceil(item.price);
            const el = document.createElement('div');
            el.className = 'flex items-center gap-3 bg-white p-3 rounded-lg border shadow-sm';
            el.innerHTML = `
                <div class="flex-grow">
                    <h4 class="text-sm font-medium line-clamp-2">${item.name}</h4>
                    <div class="text-xs text-gray-500 font-mono mt-1">${item.sku}</div>
                    <div class="text-sm font-bold text-brand-blue mt-1">Q${(price * item.quantity).toLocaleString()}</div>
                </div>
                <div class="flex flex-col items-center gap-1">
                    <button class="w-6 h-6 rounded bg-gray-100 hover:bg-gray-200 text-xs font-bold" onclick="updateQuantity('${item.sku}', 1)">+</button>
                    <span class="text-sm font-medium">${item.quantity}</span>
                    <button class="w-6 h-6 rounded bg-gray-100 hover:bg-gray-200 text-xs font-bold" onclick="updateQuantity('${item.sku}', -1)">-</button>
                </div>
            `;
            cartItemsContainer.appendChild(el);
        });
    }

    // Update Total
    const total = cart.reduce((sum, item) => sum + (Math.ceil(item.price) * item.quantity), 0);
    cartTotalEl.textContent = `Q${total.toLocaleString()}`;
}

// Sidebar Logic
function openCart() {
    cartSidebar.classList.remove('translate-x-full');
    cartOverlay.classList.remove('hidden');
    // small timeout for opacity transition
    setTimeout(() => cartOverlay.classList.remove('opacity-0'), 10);
}

function hideCart() {
    cartSidebar.classList.add('translate-x-full');
    cartOverlay.classList.add('opacity-0');
    setTimeout(() => cartOverlay.classList.add('hidden'), 300);
}

// Checkout Logic
function handleCheckout() {
    if (cart.length === 0) return;

    let message = "Hola, me gustaría ordenar los siguientes productos de Vivepass:\n\n";
    let total = 0;

    cart.forEach(item => {
        const price = Math.ceil(item.price);
        const subtotal = price * item.quantity;
        total += subtotal;
        message += `• *[${item.sku}]* ${item.name.substring(0, 30)}...\n   Cant: ${item.quantity} - Q${subtotal.toLocaleString()}\n`;
    });

    message += `\n*TOTAL: Q${total.toLocaleString()}*`;

    const encodedMessage = encodeURIComponent(message);
    const url = `https://wa.me/${WA_PHONE}?text=${encodedMessage}`;

    window.open(url, '_blank');
}

// Expose functions globally for inline onclick handlers if needed
window.updateQuantity = updateQuantity;

// Start
init();
