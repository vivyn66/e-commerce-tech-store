import { api } from './api.js';
import { showToast, isLoggedIn, getUserRole, updateHeaderUI } from './auth.js';

let allCategories = [];
let editingProductId = null;

// Route guard: Redirect immediately if user is not administrator
function checkAdminAuth() {
    if (!isLoggedIn() || getUserRole() !== 'ROLE_ADMIN') {
        showToast('Access denied. Administrator privileges required.', 'error');
        window.location.href = 'index.html';
        return false;
    }
    return true;
}

// Tab Switching inside Dashboard
function setupAdminTabs() {
    const tabs = document.querySelectorAll('.admin-tab');
    const sections = document.querySelectorAll('.admin-content-section');

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const target = tab.getAttribute('data-target');
            
            tabs.forEach(t => t.classList.remove('active'));
            sections.forEach(s => s.classList.remove('active'));

            tab.classList.add('active');
            const targetSection = document.getElementById(target);
            if (targetSection) targetSection.classList.add('active');

            // Load section specific data
            if (target === 'sec-products') loadAdminProducts();
            else if (target === 'sec-categories') loadAdminCategories();
            else if (target === 'sec-orders') loadAdminOrders();
        });
    });
}

// Fetch Metrics for dashboard cards
async function loadMetrics() {
    try {
        const products = await api.get('/products');
        const categories = await api.get('/categories');
        const orders = await api.get('/orders', true);

        // Compute metrics
        const totalSales = orders
            .filter(o => o.status === 'COMPLETED' || o.status === 'SHIPPED')
            .reduce((sum, o) => sum + o.totalAmount, 0);

        document.getElementById('metric-sales').textContent = `$${totalSales.toFixed(2)}`;
        document.getElementById('metric-orders').textContent = orders.length;
        document.getElementById('metric-products').textContent = products.length;
        document.getElementById('metric-categories').textContent = categories.length;

    } catch (err) {
        showToast('Failed to load dashboard metrics: ' + err.message, 'error');
    }
}

// ----------------------------------------------------
// PRODUCT OPERATIONS
// ----------------------------------------------------
async function loadAdminProducts() {
    const tbody = document.getElementById('products-table-body');
    if (!tbody) return;

    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;">Loading products list...</td></tr>';

    try {
        const products = await api.get('/products');
        tbody.innerHTML = '';

        products.forEach(p => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>#${p.id}</strong></td>
                <td>${p.name}</td>
                <td>${p.category.name}</td>
                <td><strong>$${p.price.toFixed(2)}</strong></td>
                <td>${p.stock}</td>
                <td>
                    <div class="action-btns">
                        <button class="btn-icon edit edit-prod-btn" data-id="${p.id}" title="Edit Specifications">✏</button>
                        <button class="btn-icon delete delete-prod-btn" data-id="${p.id}" title="Remove Product">&times;</button>
                    </div>
                </td>
            `;

            tr.querySelector('.edit-prod-btn').onclick = () => openProductForm(p);
            tr.querySelector('.delete-prod-btn').onclick = () => deleteProduct(p.id);

            tbody.appendChild(tr);
        });
    } catch (err) {
        tbody.innerHTML = `<tr><td colspan="6" style="color:var(--error); text-align:center;">Error: ${err.message}</td></tr>`;
    }
}

async function populateCategoryDropdown() {
    const dropdown = document.getElementById('prod-category');
    if (!dropdown) return;

    try {
        allCategories = await api.get('/categories');
        dropdown.innerHTML = '<option value="">-- Choose Category --</option>';
        allCategories.forEach(cat => {
            dropdown.innerHTML += `<option value="${cat.id}">${cat.name}</option>`;
        });
    } catch (err) {
        showToast('Failed to fetch categories list: ' + err.message, 'error');
    }
}

function openProductForm(product = null) {
    const overlay = document.getElementById('modal-overlay-product');
    const titleEl = document.getElementById('product-modal-title');
    const form = document.getElementById('product-form');
    
    if (!overlay || !form) return;

    overlay.classList.add('active');
    populateCategoryDropdown();

    if (product) {
        editingProductId = product.id;
        titleEl.textContent = 'Edit Product specifications';
        document.getElementById('prod-name').value = product.name;
        document.getElementById('prod-price').value = product.price;
        document.getElementById('prod-stock').value = product.stock;
        document.getElementById('prod-image').value = product.imageUrl || '';
        document.getElementById('prod-desc').value = product.description || '';
        document.getElementById('prod-specs').value = product.specifications || '';
        
        // Delay setting category to ensure list has populated
        setTimeout(() => {
            document.getElementById('prod-category').value = product.category.id;
        }, 100);
    } else {
        editingProductId = null;
        titleEl.textContent = 'Add New Product';
        form.reset();
    }
}

async function handleProductSubmit(e) {
    e.preventDefault();

    const name = document.getElementById('prod-name').value.trim();
    const price = parseFloat(document.getElementById('prod-price').value);
    const stock = parseInt(document.getElementById('prod-stock').value);
    const categoryId = parseInt(document.getElementById('prod-category').value);
    const imageUrl = document.getElementById('prod-image').value.trim();
    const description = document.getElementById('prod-desc').value.trim();
    const specifications = document.getElementById('prod-specs').value.trim();

    if (!name || isNaN(price) || isNaN(stock) || !categoryId) {
        showToast('Please fill in all required fields.', 'warning');
        return;
    }

    const payload = {
        name,
        price,
        stock,
        categoryId,
        imageUrl: imageUrl || null,
        description: description || null,
        specifications: specifications || null
    };

    try {
        if (editingProductId) {
            await api.put(`/products/${editingProductId}`, payload, true);
            showToast('Product specifications updated.', 'success');
        } else {
            await api.post('/products', payload, true);
            showToast('New product added to catalog.', 'success');
        }

        document.getElementById('modal-overlay-product').classList.remove('active');
        loadAdminProducts();
        loadMetrics();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

async function deleteProduct(id) {
    if (!confirm('Are you sure you want to delete this product? This action is permanent.')) return;
    try {
        await api.delete(`/products/${id}`, true);
        showToast('Product deleted from inventory.', 'success');
        loadAdminProducts();
        loadMetrics();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

// ----------------------------------------------------
// CATEGORY OPERATIONS
// ----------------------------------------------------
async function loadAdminCategories() {
    const tbody = document.getElementById('categories-table-body');
    if (!tbody) return;

    tbody.innerHTML = '<tr><td colspan="4" style="text-align:center;">Loading categories list...</td></tr>';

    try {
        const categories = await api.get('/categories');
        tbody.innerHTML = '';

        categories.forEach(cat => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>#${cat.id}</strong></td>
                <td>${cat.name}</td>
                <td>${cat.description || 'No description'}</td>
                <td>
                    <button class="btn-icon delete delete-cat-btn" data-id="${cat.id}" title="Delete Category">&times;</button>
                </td>
            `;

            tr.querySelector('.delete-cat-btn').onclick = () => deleteCategory(cat.id);
            tbody.appendChild(tr);
        });
    } catch (err) {
        tbody.innerHTML = `<tr><td colspan="4" style="color:var(--error); text-align:center;">Error: ${err.message}</td></tr>`;
    }
}

async function handleCategorySubmit(e) {
    e.preventDefault();

    const name = document.getElementById('cat-name').value.trim();
    const description = document.getElementById('cat-desc').value.trim();

    if (!name) {
        showToast('Category name is required.', 'warning');
        return;
    }

    try {
        await api.post('/categories', { name, description }, true);
        showToast('New category created.', 'success');
        document.getElementById('modal-overlay-category').classList.remove('active');
        document.getElementById('category-form').reset();
        loadAdminCategories();
        loadMetrics();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

async function deleteCategory(id) {
    if (!confirm('Warning: Deleting a category will also affect associated products. Proceed?')) return;
    try {
        await api.delete(`/categories/${id}`, true);
        showToast('Category removed successfully.', 'success');
        loadAdminCategories();
        loadMetrics();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

// ----------------------------------------------------
// ORDER OPERATIONS (ADMIN VIEWS)
// ----------------------------------------------------
async function loadAdminOrders() {
    const tbody = document.getElementById('orders-table-body');
    if (!tbody) return;

    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;">Loading system orders...</td></tr>';

    try {
        const orders = await api.get('/orders', true);
        tbody.innerHTML = '';

        orders.forEach(o => {
            const dateStr = new Date(o.createdAt).toLocaleDateString('en-US', {
                year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
            });

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>#${o.id}</strong></td>
                <td>${o.user.username}</td>
                <td>${dateStr}</td>
                <td><strong>$${o.totalAmount.toFixed(2)}</strong></td>
                <td>
                    <span class="status-badge ${o.status.toLowerCase()}">${o.status}</span>
                </td>
                <td>
                    <select class="admin-order-status-select" data-id="${o.id}">
                        <option value="PENDING" ${o.status === 'PENDING' ? 'selected' : ''}>PENDING</option>
                        <option value="COMPLETED" ${o.status === 'COMPLETED' ? 'selected' : ''}>COMPLETED</option>
                        <option value="SHIPPED" ${o.status === 'SHIPPED' ? 'selected' : ''}>SHIPPED</option>
                        <option value="CANCELLED" ${o.status === 'CANCELLED' ? 'selected' : ''}>CANCELLED</option>
                    </select>
                </td>
            `;

            // Bind status change dropdown
            tr.querySelector('.admin-order-status-select').onchange = (e) => {
                updateOrderStatus(o.id, e.target.value);
            };

            tbody.appendChild(tr);
        });
    } catch (err) {
        tbody.innerHTML = `<tr><td colspan="6" style="color:var(--error); text-align:center;">Error: ${err.message}</td></tr>`;
    }
}

async function updateOrderStatus(orderId, newStatus) {
    try {
        await api.put(`/orders/${orderId}/status?status=${newStatus}`, {}, true);
        showToast(`Order #${orderId} status changed to ${newStatus}.`, 'success');
        loadAdminOrders();
        loadMetrics();
    } catch (err) {
        showToast('Failed to change status: ' + err.message, 'error');
    }
}

// ----------------------------------------------------
// INITIALIZATION
// ----------------------------------------------------
document.addEventListener('DOMContentLoaded', () => {
    if (!checkAdminAuth()) return;

    updateHeaderUI();
    loadMetrics();
    setupAdminTabs();

    // Load initial products section
    loadAdminProducts();

    // Bind Close Modals
    document.querySelectorAll('.modal-close').forEach(btn => {
        btn.onclick = () => {
            document.querySelectorAll('.modal-overlay').forEach(o => o.classList.remove('active'));
        };
    });

    document.querySelectorAll('.modal-overlay').forEach(overlay => {
        overlay.onclick = (e) => {
            if (e.target === overlay) {
                overlay.classList.remove('active');
            }
        };
    });

    // Form buttons action mappings
    const addProductBtn = document.getElementById('btn-add-product-modal');
    if (addProductBtn) {
        addProductBtn.onclick = () => openProductForm(null);
    }

    const addCategoryBtn = document.getElementById('btn-add-category-modal');
    if (addCategoryBtn) {
        addCategoryBtn.onclick = () => {
            document.getElementById('modal-overlay-category').classList.add('active');
        };
    }

    // Bind form submissions
    const productForm = document.getElementById('product-form');
    if (productForm) productForm.onsubmit = handleProductSubmit;

    const categoryForm = document.getElementById('category-form');
    if (categoryForm) categoryForm.onsubmit = handleCategorySubmit;
});
