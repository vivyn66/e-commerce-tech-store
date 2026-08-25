import { api } from './api.js';
import { showToast, updateHeaderUI } from './auth.js';

let selectedCategoryId = null;
let searchQuery = '';

// Local shopping cart helpers
export function getCart() {
    const cart = localStorage.getItem('cart');
    return cart ? JSON.parse(cart) : [];
}

export function saveCart(cart) {
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartBadge();
}

export function updateCartBadge() {
    const badge = document.getElementById('cart-badge-count');
    if (!badge) return;
    const cart = getCart();
    const count = cart.reduce((sum, item) => sum + item.quantity, 0);
    badge.textContent = count;
    badge.style.display = count > 0 ? 'flex' : 'none';
}

export function addToCart(product, qty = 1) {
    if (product.stock <= 0) {
        showToast('Sorry, this product is currently out of stock.', 'error');
        return;
    }

    let cart = getCart();
    const existingIndex = cart.findIndex(item => item.id === product.id);

    if (existingIndex > -1) {
        if (cart[existingIndex].quantity + qty > product.stock) {
            showToast(`Cannot add more. Available stock: ${product.stock}`, 'warning');
            return;
        }
        cart[existingIndex].quantity += qty;
    } else {
        cart.push({
            id: product.id,
            name: product.name,
            price: product.price,
            imageUrl: product.imageUrl,
            stock: product.stock,
            quantity: qty
        });
    }

    saveCart(cart);
    showToast(`Added "${product.name}" to cart!`, 'success');
}

// Render product list dynamically
async function loadProducts() {
    const grid = document.getElementById('products-grid');
    const statsText = document.getElementById('catalog-stats-text');
    if (!grid) return;

    grid.innerHTML = '<div style="grid-column:1/-1; text-align:center; padding: 3rem;">Loading catalog...</div>';

    try {
        let endpoint = '/products';
        const params = [];
        if (selectedCategoryId) {
            params.push(`categoryId=${selectedCategoryId}`);
        }
        if (searchQuery.trim()) {
            params.push(`search=${encodeURIComponent(searchQuery.trim())}`);
        }
        if (params.length > 0) {
            endpoint += `?${params.join('&')}`;
        }

        const products = await api.get(endpoint);
        grid.innerHTML = '';

        if (statsText) {
            statsText.textContent = `Showing ${products.length} product(s)`;
        }

        if (products.length === 0) {
            grid.innerHTML = '<div style="grid-column:1/-1; text-align:center; padding:3rem; color:var(--text-muted);">No products found matching the criteria.</div>';
            return;
        }

        products.forEach(product => {
            const card = document.createElement('div');
            card.className = 'product-card';
            card.innerHTML = `
                <div class="product-image-container">
                    <span class="category-badge">${product.category.name}</span>
                    <img src="${product.imageUrl || 'https://images.unsplash.com/photo-1531297484001-80022131f5a1?w=500'}" alt="${product.name}">
                </div>
                <div class="product-info">
                    <h3 class="product-title">${product.name}</h3>
                    <p class="product-desc">${product.description || 'No description available.'}</p>
                    <div class="product-footer">
                        <span class="product-price">$${product.price.toFixed(2)}</span>
                        <div class="action-btns" style="gap:0.75rem;">
                            <button class="btn-secondary view-detail-btn" style="padding:0.5rem 1rem; font-size:0.8rem;" data-id="${product.id}">Specs</button>
                            <button class="btn-add-cart-icon add-to-cart-btn" data-id="${product.id}" title="Add to Cart">
                                <span style="font-weight:bold; font-size: 1.1rem;">+</span>
                            </button>
                        </div>
                    </div>
                </div>
            `;

            // Bind Specs modal toggle
            card.querySelector('.view-detail-btn').onclick = (e) => {
                e.stopPropagation();
                openProductModal(product.id);
            };

            // Bind Add to Cart
            card.querySelector('.add-to-cart-btn').onclick = (e) => {
                e.stopPropagation();
                addToCart(product);
            };

            grid.appendChild(card);
        });

    } catch (err) {
        grid.innerHTML = `<div style="grid-column:1/-1; text-align:center; padding:3rem; color:var(--error);">Failed to load products: ${err.message}</div>`;
    }
}

// Render filters sidebar
async function loadCategories() {
    const list = document.getElementById('category-list');
    if (!list) return;

    try {
        const categories = await api.get('/categories');
        list.innerHTML = `
            <div class="category-item active" id="cat-all">All Products</div>
        `;

        document.getElementById('cat-all').onclick = () => {
            setActiveCategory(null);
        };

        categories.forEach(cat => {
            const item = document.createElement('div');
            item.className = 'category-item';
            item.id = `cat-${cat.id}`;
            item.textContent = cat.name;
            item.onclick = () => {
                setActiveCategory(cat.id);
            };
            list.appendChild(item);
        });

    } catch (err) {
        list.innerHTML = `<div style="color:var(--error); font-size:0.9rem;">Failed to load categories.</div>`;
    }
}

function setActiveCategory(catId) {
    selectedCategoryId = catId;
    
    // Manage class toggles
    document.querySelectorAll('.category-item').forEach(item => {
        item.classList.remove('active');
    });

    if (catId === null) {
        document.getElementById('cat-all').classList.add('active');
    } else {
        const selectedEl = document.getElementById(`cat-${catId}`);
        if (selectedEl) selectedEl.classList.add('active');
    }

    loadProducts();
}

// Product Details Modal toggle
async function openProductModal(productId) {
    const overlay = document.getElementById('modal-overlay');
    const modalContent = document.getElementById('modal-content-details');
    if (!overlay || !modalContent) return;

    overlay.classList.add('active');
    modalContent.innerHTML = '<div style="text-align:center; padding: 2rem;">Fetching product specifications...</div>';

    try {
        const product = await api.get(`/products/${productId}`);
        
        // Parse specifications JSON securely
        let specsHtml = '<p style="color:var(--text-muted); font-size:0.9rem;">No technical specifications listed.</p>';
        if (product.specifications) {
            try {
                const specs = JSON.parse(product.specifications);
                let rows = '';
                for (const [key, val] of Object.entries(specs)) {
                    rows += `
                        <tr>
                            <td class="specs-label">${key}</td>
                            <td class="specs-value">${val}</td>
                        </tr>
                    `;
                }
                if (rows) {
                    specsHtml = `
                        <table class="specs-table">
                            <tbody>${rows}</tbody>
                        </table>
                    `;
                }
            } catch (jsonErr) {
                // Fallback if not pure JSON
                specsHtml = `<p style="font-size:0.9rem;">${product.specifications}</p>`;
            }
        }

        const isOutOfStock = product.stock <= 0;

        modalContent.innerHTML = `
            <div class="product-detail-grid">
                <div class="product-detail-img">
                    <img src="${product.imageUrl || 'https://images.unsplash.com/photo-1531297484001-80022131f5a1?w=500'}" alt="${product.name}">
                </div>
                <div class="product-detail-info">
                    <span class="detail-category">${product.category.name}</span>
                    <h2 class="detail-title">${product.name}</h2>
                    <div class="detail-price">$${product.price.toFixed(2)}</div>
                    <div class="detail-stock ${isOutOfStock ? 'stock-out' : 'stock-in'}">
                        ${isOutOfStock ? 'Out of Stock' : `In Stock (${product.stock} units available)`}
                    </div>
                    <p class="detail-desc">${product.description || 'No detailed description available.'}</p>
                    
                    <button class="btn-primary add-to-cart-detail-btn" style="margin-top:auto;" ${isOutOfStock ? 'disabled' : ''}>
                        Add To Shopping Cart
                    </button>
                </div>
            </div>
            <div class="specs-section">
                <h3 class="specs-title">Technical Specifications</h3>
                ${specsHtml}
            </div>
        `;

        modalContent.querySelector('.add-to-cart-detail-btn').onclick = () => {
            addToCart(product);
            overlay.classList.remove('active');
        };

    } catch (err) {
        modalContent.innerHTML = `<div style="color:var(--error); text-align:center; padding:2rem;">Failed to fetch specs: ${err.message}</div>`;
    }
}

// Init execution
document.addEventListener('DOMContentLoaded', () => {
    loadCategories();
    loadProducts();
    updateCartBadge();
    updateHeaderUI();

    // Bind Close Modal actions
    const modalClose = document.getElementById('modal-close');
    const overlay = document.getElementById('modal-overlay');
    if (modalClose && overlay) {
        modalClose.onclick = () => overlay.classList.remove('active');
        overlay.onclick = (e) => {
            if (e.target === overlay) overlay.classList.remove('active');
        };
    }

    // Search bar submit actions
    const searchForm = document.getElementById('search-form');
    if (searchForm) {
        searchForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const input = searchForm.querySelector('input');
            searchQuery = input.value;
            loadProducts();
        });
    }
});
