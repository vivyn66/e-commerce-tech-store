import { api } from './api.js';
import { getCart, saveCart, updateCartBadge } from './app.js';
import { showToast, isLoggedIn, updateHeaderUI } from './auth.js';

// Load cart details on checkout screen
function loadCartItems() {
    const list = document.getElementById('cart-items-list');
    const mainContainer = document.getElementById('cart-main-container');
    const emptyContainer = document.getElementById('cart-empty-container');
    
    if (!list) return;

    const cart = getCart();
    if (cart.length === 0) {
        mainContainer.style.display = 'none';
        emptyContainer.style.display = 'block';
        updateSummary(0);
        return;
    }

    mainContainer.style.display = 'grid';
    emptyContainer.style.display = 'none';
    list.innerHTML = '';

    let subtotal = 0;

    cart.forEach(item => {
        const rowTotal = item.price * item.quantity;
        subtotal += rowTotal;

        const row = document.createElement('div');
        row.className = 'cart-item-row';
        row.innerHTML = `
            <div class="cart-item-img">
                <img src="${item.imageUrl || 'https://images.unsplash.com/photo-1531297484001-80022131f5a1?w=500'}" alt="${item.name}">
            </div>
            <div class="cart-item-details">
                <h4>${item.name}</h4>
                <p>Unit Price: $${item.price.toFixed(2)}</p>
            </div>
            <div class="cart-quantity-selector">
                <button class="cart-qty-btn qty-minus" data-id="${item.id}">-</button>
                <span class="cart-qty-val">${item.quantity}</span>
                <button class="cart-qty-btn qty-plus" data-id="${item.id}">+</button>
            </div>
            <div class="cart-item-subtotal">$${rowTotal.toFixed(2)}</div>
            <div class="cart-item-remove" data-id="${item.id}" title="Remove Item">&times;</div>
        `;

        // Bind Qty Minus
        row.querySelector('.qty-minus').onclick = () => updateQty(item.id, -1);
        
        // Bind Qty Plus
        row.querySelector('.qty-plus').onclick = () => updateQty(item.id, 1);

        // Bind Remove
        row.querySelector('.cart-item-remove').onclick = () => removeItem(item.id);

        list.appendChild(row);
    });

    updateSummary(subtotal);
}

function updateQty(id, delta) {
    let cart = getCart();
    const item = cart.find(item => item.id === id);
    if (!item) return;

    if (item.quantity + delta <= 0) {
        removeItem(id);
        return;
    }

    // Verify stock availability
    if (delta > 0 && item.quantity + delta > item.stock) {
        showToast(`Cannot add more. Available stock: ${item.stock}`, 'warning');
        return;
    }

    item.quantity += delta;
    saveCart(cart);
    loadCartItems();
}

function removeItem(id) {
    let cart = getCart();
    const item = cart.find(item => item.id === id);
    cart = cart.filter(item => item.id !== id);
    saveCart(cart);
    loadCartItems();
    if (item) {
        showToast(`Removed "${item.name}" from shopping cart.`, 'info');
    }
}

function updateSummary(subtotal) {
    const subtotalEl = document.getElementById('summary-subtotal');
    const shippingEl = document.getElementById('summary-shipping');
    const totalEl = document.getElementById('summary-total');
    
    if (!subtotalEl) return;

    const shipping = subtotal > 0 ? (subtotal > 500 ? 0 : 25) : 0; // Free shipping over $500
    const total = subtotal + shipping;

    subtotalEl.textContent = `$${subtotal.toFixed(2)}`;
    shippingEl.textContent = shipping === 0 ? 'FREE' : `$${shipping.toFixed(2)}`;
    totalEl.textContent = `$${total.toFixed(2)}`;
}

// Render detailed order confirmation receipt screen
function displayOrderConfirmation(order) {
    const mainContainer = document.getElementById('cart-main-container');
    const emptyContainer = document.getElementById('cart-empty-container');
    const confirmationContainer = document.getElementById('order-confirmation-container');
    const confirmationContent = document.getElementById('order-confirmation-content');

    if (!confirmationContent || !confirmationContainer) return;

    // Hide shopping cart and empty views
    if (mainContainer) mainContainer.style.display = 'none';
    if (emptyContainer) emptyContainer.style.display = 'none';

    // Show order confirmation section
    confirmationContainer.style.display = 'grid';

    // Format Date / Time
    const orderDate = new Date(order.createdAt);
    const formattedDate = isNaN(orderDate.getTime()) ? order.createdAt : orderDate.toLocaleString();

    // Map ordered product line items
    let productsRowsHtml = '';
    if (order.items && order.items.length > 0) {
        order.items.forEach(item => {
            const itemSubtotal = item.price * item.quantity;
            productsRowsHtml += `
                <div class="cart-item-row" style="grid-template-columns: 80px 1fr auto auto; border-bottom: 1px solid var(--border); padding-bottom: 1rem; margin-bottom: 1rem; gap: 1.5rem; align-items: center;">
                    <div class="cart-item-img">
                        <img src="${item.product.imageUrl || 'https://images.unsplash.com/photo-1531297484001-80022131f5a1?w=500'}" alt="${item.product.name}" style="max-width: 90%; max-height: 90%;">
                    </div>
                    <div class="cart-item-details">
                        <h4 style="font-size: 1.05rem; font-weight: 700; margin-bottom: 0.25rem;">${item.product.name}</h4>
                        <p style="font-size: 0.8rem; color: var(--text-muted);">Price: $${item.price.toFixed(2)}</p>
                    </div>
                    <div style="font-weight: 600; font-size: 0.9rem; text-align: center; min-width: 60px;">
                        Qty: ${item.quantity}
                    </div>
                    <div class="cart-item-subtotal" style="font-weight: 800; font-size: 1.1rem; text-align: right; min-width: 100px;">
                        $${itemSubtotal.toFixed(2)}
                    </div>
                </div>
            `;
        });
    }

    confirmationContent.innerHTML = `
        <div style="text-align:center; margin-bottom: 2rem; border-bottom: 1px solid var(--border); padding-bottom: 2rem;">
            <div style="font-size: 4rem; color: var(--success); margin-bottom: 1rem;">✔</div>
            <h2 style="font-size: 2rem; font-weight: 800; margin-bottom: 0.5rem; background: var(--accent-gradient); -webkit-background-clip: text; -webkit-text-fill-color: transparent;">Order Placed Successfully!</h2>
            <p style="color: var(--text-secondary); font-size: 1rem;">Thank you for shopping with NextGen Tech. Your order has been recorded.</p>
        </div>

        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 2rem; margin-bottom: 2.5rem;">
            <div class="summary-card" style="margin: 0; padding: 1.5rem; background: var(--bg-primary);">
                <h4 style="font-size: 1.1rem; font-weight: 800; margin-bottom: 1rem; color: var(--accent);">Order Details</h4>
                <div style="display: flex; flex-direction: column; gap: 0.75rem; font-size: 0.9rem; color: var(--text-secondary);">
                    <div style="display: flex; justify-content: space-between;">
                        <span>Order ID:</span>
                        <strong style="color: var(--text-primary);">#${order.id}</strong>
                    </div>
                    <div style="display: flex; justify-content: space-between; align-items: center;">
                        <span>Status:</span>
                        <span class="status-badge ${order.status.toLowerCase()}">${order.status}</span>
                    </div>
                    <div style="display: flex; justify-content: space-between;">
                        <span>Order Date:</span>
                        <strong style="color: var(--text-primary);">${formattedDate}</strong>
                    </div>
                </div>
            </div>

            <div class="summary-card" style="margin: 0; padding: 1.5rem; background: var(--bg-primary);">
                <h4 style="font-size: 1.1rem; font-weight: 800; margin-bottom: 1rem; color: var(--accent);">Delivery Information</h4>
                <div style="display: flex; flex-direction: column; gap: 0.5rem; font-size: 0.9rem; color: var(--text-secondary);">
                    <span>Shipping Address:</span>
                    <strong style="color: var(--text-primary); line-height: 1.4; word-break: break-word;">${order.shippingAddress}</strong>
                </div>
            </div>
        </div>

        <div style="margin-bottom: 2.5rem;">
            <h3 style="font-size: 1.25rem; font-weight: 800; margin-bottom: 1.5rem; padding-bottom: 0.5rem; border-bottom: 1px solid var(--border);">Ordered Items</h3>
            <div class="cart-items-list">
                ${productsRowsHtml}
            </div>
        </div>

        <div class="summary-card" style="background: var(--bg-primary); padding: 1.5rem; margin-bottom: 2.5rem;">
            <div style="display: flex; justify-content: space-between; align-items: center; font-size: 1.4rem; font-weight: 800;">
                <span>Total Paid:</span>
                <span style="color: var(--text-primary); font-size: 1.6rem;">$${order.totalAmount.toFixed(2)}</span>
            </div>
        </div>

        <div style="text-align: center;">
            <a href="index.html" class="btn-primary" style="padding: 0.85rem 2.5rem; font-size: 1rem;">
                Continue Shopping
            </a>
        </div>
    `;
}

// Checkout submit logic
async function handleCheckout(e) {
    e.preventDefault();

    if (!isLoggedIn()) {
        showToast('Please sign in to place an order.', 'warning');
        setTimeout(() => {
            window.location.href = 'auth.html';
        }, 1200);
        return;
    }

    const cart = getCart();
    if (cart.length === 0) {
        showToast('Your shopping cart is empty.', 'error');
        return;
    }

    const addressInput = document.getElementById('shipping-address');
    const submitBtn = document.getElementById('btn-place-order');

    const orderItems = cart.map(item => ({
        productId: item.id,
        quantity: item.quantity
    }));

    const payload = {
        shippingAddress: addressInput.value.trim(),
        items: orderItems
    };

    try {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Processing order...';

        const orderResult = await api.post('/orders', payload, true);
        
        showToast('Thank you! Your order has been placed successfully.', 'success');
        
        // Empty shopping cart locally ONLY after success confirmation
        saveCart([]);
        
        // Clear address input
        addressInput.value = '';

        // Display the detailed confirmation page
        displayOrderConfirmation(orderResult);

    } catch (err) {
        showToast('Checkout Failed: ' + err.message, 'error');
        submitBtn.disabled = false;
        submitBtn.textContent = 'Place Order';
    }
}

document.addEventListener('DOMContentLoaded', () => {
    updateHeaderUI();
    updateCartBadge();
    loadCartItems();

    const checkoutForm = document.getElementById('checkout-form');
    if (checkoutForm) {
        checkoutForm.addEventListener('submit', handleCheckout);
    }
});
