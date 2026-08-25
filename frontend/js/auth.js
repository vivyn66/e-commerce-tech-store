import { api } from './api.js';

// Show toast notifications centrally
export function showToast(message, type = 'success') {
    let container = document.querySelector('.toast-container');
    if (!container) {
        container = document.createElement('div');
        container.className = 'toast-container';
        document.body.appendChild(container);
    }
    
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
        <span>${message}</span>
        <span class="toast-close">&times;</span>
    `;
    
    container.appendChild(toast);
    
    // Auto dismiss after 4 seconds
    const timeoutId = setTimeout(() => {
        toast.style.animation = 'slideIn 0.3s reverse forwards';
        setTimeout(() => toast.remove(), 300);
    }, 4000);

    toast.querySelector('.toast-close').onclick = () => {
        clearTimeout(timeoutId);
        toast.remove();
    };
}

// User state check helpers
export function isLoggedIn() {
    return !!localStorage.getItem('token');
}

export function getUserRole() {
    return localStorage.getItem('role');
}

export function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    localStorage.removeItem('role');
    showToast('Logged out successfully.');
    setTimeout(() => {
        window.location.href = 'index.html';
    }, 1000);
}

// Initialize Auth View elements
document.addEventListener('DOMContentLoaded', () => {
    // Update Header Navigation UI depending on logged-in user
    updateHeaderUI();

    const loginTab = document.getElementById('login-tab');
    const registerTab = document.getElementById('register-tab');
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');

    if (loginTab && registerTab && loginForm && registerForm) {
        // Tab switching logic
        loginTab.addEventListener('click', () => {
            loginTab.classList.add('active');
            registerTab.classList.remove('active');
            loginForm.classList.add('active');
            registerForm.classList.remove('active');
        });

        registerTab.addEventListener('click', () => {
            registerTab.classList.add('active');
            loginTab.classList.remove('active');
            registerForm.classList.add('active');
            loginForm.classList.remove('active');
        });

        // Form submit listeners
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const usernameInput = loginForm.querySelector('#login-username');
            const passwordInput = loginForm.querySelector('#login-password');
            const submitBtn = loginForm.querySelector('button[type="submit"]');

            const payload = {
                username: usernameInput.value.trim(),
                password: passwordInput.value
            };

            try {
                submitBtn.disabled = true;
                submitBtn.textContent = 'Signing in...';
                
                const response = await api.post('/auth/login', payload);
                
                // Store auth details
                localStorage.setItem('token', response.token);
                localStorage.setItem('username', response.username);
                localStorage.setItem('role', response.role);

                showToast('Welcome back! Login successful.', 'success');
                
                setTimeout(() => {
                    if (response.role === 'ROLE_ADMIN') {
                        window.location.href = 'admin.html';
                    } else {
                        window.location.href = 'index.html';
                    }
                }, 1000);

            } catch (err) {
                showToast(err.message, 'error');
                submitBtn.disabled = false;
                submitBtn.textContent = 'Sign In';
            }
        });

        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const usernameInput = registerForm.querySelector('#register-username');
            const emailInput = registerForm.querySelector('#register-email');
            const passwordInput = registerForm.querySelector('#register-password');
            const submitBtn = registerForm.querySelector('button[type="submit"]');

            const payload = {
                username: usernameInput.value.trim(),
                email: emailInput.value.trim(),
                password: passwordInput.value
            };

            try {
                submitBtn.disabled = true;
                submitBtn.textContent = 'Creating account...';
                
                const response = await api.post('/auth/register', payload);
                showToast(response.message || 'Account created successfully! Please sign in.', 'success');
                
                // Switch to login tab
                setTimeout(() => {
                    loginTab.click();
                    usernameInput.value = '';
                    emailInput.value = '';
                    passwordInput.value = '';
                    submitBtn.disabled = false;
                    submitBtn.textContent = 'Register';
                }, 1500);

            } catch (err) {
                showToast(err.message, 'error');
                submitBtn.disabled = false;
                submitBtn.textContent = 'Register';
            }
        });
    }
});

// Update the common header dynamically
export function updateHeaderUI() {
    const authContainer = document.getElementById('header-auth-container');
    if (!authContainer) return;

    if (isLoggedIn()) {
        const username = localStorage.getItem('username');
        const role = localStorage.getItem('role');
        const isAdmin = role === 'ROLE_ADMIN';

        authContainer.innerHTML = `
            <div style="display:flex; align-items:center; gap: 1rem;">
                <span style="font-size: 0.9rem; font-weight:600; color:var(--text-secondary);">
                    Hi, <strong style="color:var(--text-primary);">${username}</strong>
                </span>
                ${isAdmin ? '<a href="admin.html" class="nav-link active" style="font-size:0.9rem;">Admin Panel</a>' : ''}
                <button id="logout-btn" class="user-btn" style="border-color:var(--error); color:var(--error);">
                    Logout
                </button>
            </div>
        `;

        document.getElementById('logout-btn').onclick = logout;
    } else {
        authContainer.innerHTML = `
            <a href="auth.html" class="btn-primary" style="padding: 0.5rem 1.2rem; font-size: 0.9rem;">
                Sign In
            </a>
        `;
    }
}
