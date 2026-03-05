
const API_BASE = 'http://localhost:3000/api';


let state = {
    products: [],
    cart: [],
    user: null,
    token: null
};


const mainContent = document.getElementById('main-content');
const homeLink = document.getElementById('home-link');
const navProducts = document.getElementById('nav-products');
const navAuth = document.getElementById('nav-auth');
const cartLink = document.getElementById('cart-link');
const cartCount = document.getElementById('cart-count');


function init() {

    const savedToken = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');
    const savedCart = localStorage.getItem('cart');

    if (savedToken && savedUser) {
        state.token = savedToken;
        state.user = JSON.parse(savedUser);
    }
    if (savedCart) {
        state.cart = JSON.parse(savedCart);
    }

    updateNavbar();
    updateCartCount();


    homeLink.addEventListener('click', (e) => { e.preventDefault(); renderProducts(); });
    navProducts.addEventListener('click', (e) => { e.preventDefault(); renderProducts(); });
    cartLink.addEventListener('click', (e) => { e.preventDefault(); renderCart(); });


    renderProducts();
}

function setContent(templateId) {
    const template = document.getElementById(templateId);
    mainContent.innerHTML = '';
    mainContent.appendChild(template.content.cloneNode(true));
}

function updateNavbar() {
    if (state.user) {
        navAuth.innerHTML = `<a href="#" id="logout-link">Logout (${state.user.name})</a>`;
        document.getElementById('logout-link').addEventListener('click', handleLogout);
    } else {
        navAuth.innerHTML = `<a href="#" id="login-link">Login</a>`;
        document.getElementById('login-link').addEventListener('click', (e) => {
            e.preventDefault();
            renderLogin();
        });
    }
}

function updateCartCount() {
    const totalItems = state.cart.reduce((sum, item) => sum + item.quantity, 0);
    cartCount.textContent = totalItems;
    localStorage.setItem('cart', JSON.stringify(state.cart));
}


async function fetchProducts() {
    try {
        const res = await fetch(`${API_BASE}/products`);
        if (!res.ok) throw new Error('Failed to fetch products');
        state.products = await res.json();
    } catch (err) {
        console.error(err);
        state.products = [];
    }
}


async function renderProducts() {
    setContent('products-template');
    const grid = document.getElementById('products-grid');

    if (state.products.length === 0) {
        await fetchProducts();
    }

    grid.innerHTML = '';

    if (state.products.length === 0) {
        grid.innerHTML = '<p>No products found.</p>';
        return;
    }

    state.products.forEach(product => {
        const card = document.createElement('div');
        card.className = 'product-card';
        card.innerHTML = `
            <img src="${product.image}" alt="${product.name}" class="product-img">
            <div class="product-info">
                <h3 class="product-title">${product.name}</h3>
                <p class="product-desc">${product.description.substring(0, 60)}...</p>
                <div class="product-price">ZAR ${product.price.toFixed(2)}</div>
                <button class="btn btn-primary btn-block add-to-cart-btn" data-id="${product.id}">Add to Cart</button>
            </div>
        `;
        grid.appendChild(card);
    });


    document.querySelectorAll('.add-to-cart-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = parseInt(e.target.dataset.id);
            addToCart(id);
        });
    });
}


function renderCart() {
    setContent('cart-template');
    const cartItemsContainer = document.getElementById('cart-items');
    const totalPriceEl = document.getElementById('cart-total-price');
    const checkoutBtn = document.getElementById('checkout-btn');
    const checkoutError = document.getElementById('checkout-error');

    cartItemsContainer.innerHTML = '';

    if (state.cart.length === 0) {
        cartItemsContainer.innerHTML = '<div class="empty-cart">Your cart is empty.</div>';
        totalPriceEl.textContent = 'ZAR 0.00';
        checkoutBtn.disabled = true;
        return;
    }

    let total = 0;

    state.cart.forEach((item, index) => {
        total += item.price * item.quantity;

        const cartRow = document.createElement('div');
        cartRow.className = 'cart-item';
        cartRow.innerHTML = `
            <img src="${item.image}" alt="${item.name}" class="cart-item-img">
            <div class="cart-item-info">
                <div class="cart-item-title">${item.name}</div>
                <div class="cart-item-price">ZAR ${(item.price * item.quantity).toFixed(2)}</div>
            </div>
            <div class="cart-item-actions">
                <div class="qty-control">
                    <button class="qty-btn" onclick="updateQuantity(${index}, -1)">-</button>
                    <span class="qty-display">${item.quantity}</span>
                    <button class="qty-btn" onclick="updateQuantity(${index}, 1)">+</button>
                </div>
                <button class="btn btn-danger" onclick="removeFromCart(${index})">Remove</button>
            </div>
        `;
        cartItemsContainer.appendChild(cartRow);
    });

    totalPriceEl.textContent = `ZAR ${total.toFixed(2)}`;

    checkoutBtn.addEventListener('click', async () => {
        if (!state.user) {
            checkoutError.textContent = 'Please login to place an order.';
            return;
        }

        try {
            checkoutBtn.textContent = 'Processing...';
            checkoutBtn.disabled = true;

            const res = await fetch(`${API_BASE}/orders`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${state.token}`
                },
                body: JSON.stringify({
                    items: state.cart,
                    totalPrice: total
                })
            });

            if (!res.ok) throw new Error('Order failed');


            state.cart = [];
            updateCartCount();
            renderCheckoutSuccess();

        } catch (err) {
            checkoutError.textContent = 'Failed to place order. Please try again.';
            checkoutBtn.textContent = 'Proceed to Checkout';
            checkoutBtn.disabled = false;
        }
    });
}

function renderCheckoutSuccess() {
    setContent('checkout-template');
    document.getElementById('back-home-btn').addEventListener('click', () => {
        renderProducts();
    });
}


function addToCart(productId) {
    const product = state.products.find(p => p.id === productId);
    if (!product) return;

    const existingItem = state.cart.find(item => item.id === productId);
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        state.cart.push({ ...product, quantity: 1 });
    }

    updateCartCount();
    alert(`${product.name} added to cart!`);
}


window.updateQuantity = function (index, change) {
    const item = state.cart[index];
    item.quantity += change;

    if (item.quantity <= 0) {
        removeFromCart(index);
    } else {
        updateCartCount();
        renderCart();
    }
};

window.removeFromCart = function (index) {
    state.cart.splice(index, 1);
    updateCartCount();
    renderCart();
};



function renderLogin() {
    setContent('login-template');

    document.getElementById('switch-to-register').addEventListener('click', (e) => {
        e.preventDefault();
        renderRegister();
    });

    document.getElementById('login-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;
        const errEl = document.getElementById('login-error');

        try {
            const res = await fetch(`${API_BASE}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });
            const data = await res.json();

            if (!res.ok) throw new Error(data.error);


            state.token = data.token;
            state.user = data.user;
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
            updateNavbar();
            renderProducts();

        } catch (err) {
            errEl.textContent = err.message;
        }
    });
}

function renderRegister() {
    setContent('register-template');

    document.getElementById('switch-to-login').addEventListener('click', (e) => {
        e.preventDefault();
        renderLogin();
    });

    document.getElementById('register-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('reg-name').value;
        const email = document.getElementById('reg-email').value;
        const password = document.getElementById('reg-password').value;
        const errEl = document.getElementById('reg-error');

        try {
            const res = await fetch(`${API_BASE}/auth/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, email, password })
            });
            const data = await res.json();

            if (!res.ok) throw new Error(data.error);


            renderLogin();
            document.getElementById('login-email').value = email;
            document.getElementById('login-error').style.color = 'var(--success)';
            document.getElementById('login-error').textContent = 'Registration successful. Please login.';

        } catch (err) {
            errEl.textContent = err.message;
        }
    });
}

function handleLogout(e) {
    if (e) e.preventDefault();
    state.token = null;
    state.user = null;
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    updateNavbar();
    renderProducts();
}



init();
