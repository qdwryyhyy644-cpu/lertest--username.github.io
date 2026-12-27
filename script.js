
                <div class="product-price">${p.price} د.ج/ Firebase Config
const firebaseConfig = {
  apiKey: "AIzaSyC3Y1n6gd-XtJdv-7UKOesb9-Lgc2lII0c",
  authDomain: "otour-elfakhama-cf76d.firebaseapp.com",
  projectId: "otour-elfakhama-cf76d",
  storageBucket: "otour-elfakhama-cf76d.firebasestorage.app",
  messagingSenderId: "843441752510",
  appId: "1:843441752510:web:94b201def5ea9510c491ef",
  databaseURL: "https://otour-elfakhama-cf76d-default-rtdb.firebaseio.com"
};

if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);
const db = firebase.database();

let allProducts = [];
let cart = [];
let targetCategory = 'الكل';
let whatsappNumber = "213656708603";

// جلب المنتجات والإعدادات من Firebase
function fetchProducts() {
    const container = document.getElementById('products-container');
    if (container) {
        container.innerHTML = '<p style="text-align:center; grid-column:1/-1; color:#94a3b8; padding:40px;">جاري تحميل العطور الفاخرة...</p>';
    }
    
    // جلب رقم الواتساب المحدث من اللوحة
    db.ref("settings/whatsapp").on('value', snap => {
        if (snap.exists() && snap.val()) whatsappNumber = snap.val();
    });

    // جلب المنتجات
    db.ref("products").on('value', snapshot => {
        allProducts = [];
        if (snapshot.exists()) {
            snapshot.forEach(doc => {
                allProducts.push({ id: doc.key, ...doc.val() });
            });
        }
        renderProducts();
    });
}

// عرض المنتجات بأسلوب السلايدر المتعدد مع إظهار الوصف والكمية
function renderProducts() {
    const container = document.getElementById('products-container');
    if (!container) return;
    container.innerHTML = '';

    const filtered = targetCategory === 'الكل' 
        ? allProducts 
        : allProducts.filter(p => p.category === targetCategory);

    if (filtered.length === 0) {
        container.innerHTML = '<p style="text-align:center; grid-column:1/-1; color:#888; padding:40px;">لا توجد عطور في هذا التصنيف حالياً.</p>';
        return;
    }

    filtered.forEach(p => {
        // استخراج قائمة الصور المتاحة
        let productImages = [];
        if (p.images && Array.isArray(p.images) && p.images.length > 0) {
            productImages = p.images;
        } else if (p.image) {
            productImages = [p.image];
        } else {
            productImages = ['https://via.placeholder.com/300?text=بدون+صورة'];
        }
        
        let imgsHTML = productImages.map(img => `<img src="${img}" alt="${p.name}" loading="lazy">`).join('');
        
        // التحكم في معرض الصور
        let arrowsHTML = '';
        let dotsHTML = '';
        if (productImages.length > 1) {
            arrowsHTML = `
                <button class="slider-arrow prev" onclick="moveSlider('${p.id}', -1)">❯</button>
                <button class="slider-arrow next" onclick="moveSlider('${p.id}', 1)">❮</button>
            `;
            dotsHTML = `<div class="slider-dots" id="dots-${p.id}">` + 
                productImages.map((_, idx) => `<span class="dot ${idx === 0 ? 'active' : ''}"></span>`).join('') + 
                `</div>`;
        }

        // قراءة الوصف من بيانات المنتج
        const descriptionText = p.desc || p.description || '';

        // قراءة الكمية المتوفرة بالمخزن
        const stockCount = p.stock !== undefined ? p.stock : (p.quantity !== undefined ? p.quantity : null);
        const stockHTML = stockCount !== null 
            ? `<div class="product-stock" style="font-size:0.85rem; color:#22c55e; text-align:left; margin-top:6px; margin-bottom:8px; font-weight:600;">الكمية المتوفرة: ${stockCount}</div>`
            : '';

        const card = document.createElement('div');
        card.className = 'product-card';
        card.innerHTML = `
            <div class="slider-container">
                <div class="slider-images" id="slider-${p.id}" onscroll="updateDots('${p.id}')">
                    ${imgsHTML}
                </div>
                ${arrowsHTML}
                ${dotsHTML}
            </div>
            <div class="product-info">
                <h3>${p.name}</h3>
                ${descriptionText ? `<p class="product-desc" style="margin: 6px 0; color: #cbd5e1; font-size: 0.88rem; line-height: 1.4;">${descriptionText}</p>` : ''}
                
                <div class="product-price">${p.price}$</div>
                
                ${stockHTML}

                <div class="qty-control">
                    <button class="qty-btn" onclick="changeCardQty('${p.id}', 1)">+</button>
                    <span class="qty-value" id="card-qty-${p.id}">1</span>
                    <button class="qty-btn" onclick="changeCardQty('${p.id}', -1)">-</button>
                </div>

                <button class="add-btn" onclick="addToCart('${p.id}')">إضافة للسلة 🛒</button>
            </div>
        `;
        container.appendChild(card);
    });
}

// التمرير بالأسهم للصور
function moveSlider(prodId, direction) {
    const slider = document.getElementById(`slider-${prodId}`);
    if (!slider) return;
    const scrollAmount = slider.clientWidth;
    slider.scrollBy({ left: -direction * scrollAmount, behavior: 'smooth' });
}

// تحديث مؤشر النقاط أثناء التمرير
function updateDots(prodId) {
    const slider = document.getElementById(`slider-${prodId}`);
    const dotsContainer = document.getElementById(`dots-${prodId}`);
    if (!slider || !dotsContainer) return;

    const scrollIndex = Math.round(Math.abs(slider.scrollLeft) / slider.clientWidth);
    const dots = dotsContainer.querySelectorAll('.dot');
    dots.forEach((dot, idx) => {
        if (idx === scrollIndex) {
            dot.classList.add('active');
        } else {
            dot.classList.remove('active');
        }
    });
}

// تصفية التصنيفات
function filterCategory(cat, btn) {
    targetCategory = cat;
    document.querySelectorAll('.cat-btn').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
    renderProducts();
}

// تعديل الكمية المطلوبة في بطاقة المنتج
function changeCardQty(id, delta) {
    const qtySpan = document.getElementById(`card-qty-${id}`);
    if (!qtySpan) return;
    let currentQty = parseInt(qtySpan.innerText) || 1;
    currentQty += delta;
    if (currentQty < 1) currentQty = 1;
    qtySpan.innerText = currentQty;
}

// إضافة المنتج للسلة
function addToCart(id) {
    const prod = allProducts.find(p => p.id === id);
    if (!prod) return;

    const qtySpan = document.getElementById(`card-qty-${id}`);
    const qtyToAdd = qtySpan ? parseInt(qtySpan.innerText) || 1 : 1;

    const item = cart.find(i => i.id === id);
    if (item) {
        item.qty += qtyToAdd;
    } else {
        cart.push({ ...prod, qty: qtyToAdd });
    }
    
    if (qtySpan) qtySpan.innerText = 1;

    updateCartUI();
    toggleCart(true);
}

function changeQty(id, delta) {
    const item = cart.find(i => i.id === id);
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) cart = cart.filter(i => i.id !== id);
    updateCartUI();
}

function removeFromCart(id) {
    cart = cart.filter(i => i.id !== id);
    updateCartUI();
}

// تحديث واجهة السلة
function updateCartUI() {
    const list = document.getElementById('cart-items-list');
    if (!list) return;
    list.innerHTML = '';
    let total = 0;
    let count = 0;

    cart.forEach(item => {
        total += item.price * item.qty;
        count += item.qty;

        const el = document.createElement('div');
        el.className = 'cart-item';
        el.innerHTML = `
            <div class="cart-item-details">
                <div style="font-weight:bold; color:#fff;">${item.name}</div>
                <div class="gold-text">${item.price} $× ${item.qty}</div>
            </div>
            <div style="display:flex; align-items:center; gap:5px;">
                <button class="qty-btn" onclick="changeQty('${item.id}', 1)">+</button>
                <span class="qty-value">${item.qty}</span>
                <button class="qty-btn" onclick="changeQty('${item.id}', -1)">-</button>
                <button class="remove-btn" onclick="removeFromCart('${item.id}')">×</button>
            </div>
        `;
        list.appendChild(el);
    });

    const totalEl = document.getElementById('cart-total');
    const countEl = document.getElementById('cart-count');
    if (totalEl) totalEl.innerText = total + '$';
    if (countEl) countEl.innerText = count;
}

function toggleCart(forceOpen = false) {
    const drawer = document.getElementById('cart-drawer');
    if (drawer) {
        if (forceOpen) {
            drawer.classList.add('active', 'open');
        } else {
            drawer.classList.toggle('active');
            drawer.classList.toggle('open');
        }
    }
}

function openCheckoutModal() {
    if (cart.length === 0) {
        alert("السلة فارغة!");
        return;
    }
    document.getElementById('checkout-modal').style.display = 'flex';
}

function closeCheckoutModal() {
    document.getElementById('checkout-modal').style.display = 'none';
}

// إرسال الطلب وحفظه
async function submitOrder(e) {
    e.preventDefault();
    
    const name = document.getElementById('cust-name').value;
    const phone = document.getElementById('cust-phone').value;
    const state = document.getElementById('cust-state').value;
    const address = document.getElementById('cust-address').value;

    let total = 0;
    let orderDetails = [];
    let text = `📦 طلب جديد من: ${name}\n`;
    text += `📞 الهاتف: ${phone}\n`;
    text += `🏙 الولاية: ${state}\n`;
    text += `🏠 العنوان: ${address}\n\n`;
    text += `🛒 الطلبيات:\n`;

    cart.forEach(i => {
        const itemTotal = i.price * i.qty;
        total += itemTotal;
        text += `- ${i.name} (${i.qty}) -> ${itemTotal} $\n`;
        orderDetails.push({ name: i.name, qty: i.qty, price: i.price });
    });

    text += `\n💰 الإجمالي: ${total} $`;

    try {
        await db.ref("orders").push({
            customerName: name,
            phone: phone,
            state: state,
            address: address,
            items: orderDetails,
            total: total,
            createdAt: Date.now()
        });
    } catch (err) {
        console.error("خطأ أثناء حفظ الطلب:", err);
    }

    closeCheckoutModal();
    toggleCart(false);
    cart = [];
    updateCartUI();

    const toast = document.getElementById('success-toast');
    if (toast) {
        toast.style.display = 'block';
        setTimeout(() => { toast.style.display = 'none'; }, 4000);
    }

    // فتح تطبيق الواتساب بالرسالة المنسقة
    window.open(`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(text)}`, '_blank');
}

// بدء التشغيل والجلب التلقائي
fetchProducts();
