// =========================================================
// 1. استرجاع البيانات المحفوظة (السلة، المفضلة، التقييمات، الشير، الخصومات)
// =========================================================
let cart = JSON.parse(localStorage.getItem('tevoraCart')) || [];
let wishlist = JSON.parse(localStorage.getItem('tevoraWishlist')) || [];
let reviewsDB = JSON.parse(localStorage.getItem('tevoraReviews')) || {};
let shareCount = parseInt(localStorage.getItem('tevoraShares')) || 0;
let giftClaimed = localStorage.getItem('tevoraGiftClaimed') === 'true';
let appliedPromo = JSON.parse(localStorage.getItem('tevoraPromo')) || null;

// رقم واتساب استقبال الطلبات (بالصيغة الدولية)
const STORE_WHATSAPP_NUMBER = '201024563133';

// =========================================================
// 2. شريط عروض رأس السنة 2027 والشحن المجاني في أعلى الموقع
// =========================================================
const promoBannerHTML = `
<div id="newYearBanner" style="background: linear-gradient(90deg, #0a192f, #1e3a8a, #0a192f); color: #fff; text-align: center; padding: 10px 15px; font-size: 14px; border-bottom: 2px solid #d4af37; position: relative; z-index: 9998;">
    🎄✨ <strong style="color:#d4af37;">عروض رأس السنة 2027 في TEVORA:</strong> خصومات تصل إلى <strong>25%</strong> + 🚚 <strong>شحن مجاني</strong> للطلبات فوق 1,500 ج.م أو باستخدام كود <span style="background:#d4af37; color:#0a192f; padding:2px 8px; border-radius:4px; font-weight:bold;">NEWYEAR2027</span> ✨🎁
</div>`;
document.body.insertAdjacentHTML('afterbegin', promoBannerHTML);

// =========================================================
// 3. أيقونة السلة العائمة الظاهرة دائماً بعدد الطلبات + تحديث الشريط العلوي
// =========================================================
if (!window.location.pathname.includes('cart.html')) {
    const floatingCartHTML = `
    <a href="cart.html" id="floatingCartWidget" title="اذهب إلى سلة المشتريات" style="position:fixed; bottom:20px; right:20px; z-index:9995; background:#0a192f; color:#d4af37; border:2px solid #d4af37; width:62px; height:62px; border-radius:50%; display:flex; align-items:center; justify-content:center; text-decoration:none; box-shadow:0 8px 22px rgba(0,0,0,0.35); font-size:26px;">
        🛒
        <span id="floatingCartBadge" style="position:absolute; top:-4px; left:-4px; background:#dc3545; color:#fff; font-size:13px; font-weight:bold; min-width:24px; height:24px; border-radius:50%; display:flex; align-items:center; justify-content:center; border:2px solid #fff; padding:0 5px;">
            ${cart.length}
        </span>
    </a>`;
    document.body.insertAdjacentHTML('beforeend', floatingCartHTML);
}

function updateCartCount() {
    const cartLink = document.querySelector('nav a[href="cart.html"]');
    if (cartLink) {
        cartLink.innerHTML = `🛒 سلة المشتريات <span style="background:#dc3545; color:#fff; padding:2px 8px; border-radius:12px; font-size:12px; font-weight:bold; margin-right:4px;">${cart.length}</span>`;
    }
    const floatingBadge = document.getElementById('floatingCartBadge');
    if (floatingBadge) {
        floatingBadge.textContent = cart.length;
    }
}
updateCartCount();

function updateWishlistCount() {
    const wishBadge = document.getElementById('floatingWishCount');
    if (wishBadge) wishBadge.textContent = wishlist.length;
}

const savedUser = localStorage.getItem('tevoraUser');
const loginLink = document.querySelector('nav a[href="login.html"]');
if (savedUser && loginLink) {
    loginLink.textContent = `مرحباً، ${savedUser}`;
}

// =========================================================
// 4. تجهيز المنتجات: الخصومات + زرار المفضلة ❤️ + عرض التقييم بالنجوم ⭐
// =========================================================
const discountMap = {
    0: 15, 2: 20, 4: 10, 5: 25, 8: 15, 10: 20, 13: 15, 16: 20,
    20: 10, 24: 25, 28: 15, 34: 20, 40: 15, 46: 10, 53: 20, 58: 15
};

function getAverageStars(productName) {
    const list = reviewsDB[productName] || [];
    if (list.length === 0) return { avg: 5, count: 0 };
    const sum = list.reduce((acc, r) => acc + r.rating, 0);
    return { avg: (sum / list.length).toFixed(1), count: list.length };
}

function renderCardStars(card, productName) {
    let starBox = card.querySelector('.card-stars-box');
    if (!starBox) {
        starBox = document.createElement('div');
        starBox.className = 'card-stars-box';
        starBox.style.cssText = 'color:#f59e0b; font-size:14px; margin:6px 0; cursor:pointer;';
        const priceEl = card.querySelector('.price');
        if (priceEl) card.insertBefore(starBox, priceEl);
    }
    const { avg, count } = getAverageStars(productName);
    const fullStars = Math.round(avg);
    const starsStr = '★'.repeat(fullStars) + '☆'.repeat(5 - fullStars);
    starBox.innerHTML = `${starsStr} <span style="color:#64748b; font-size:12px;">(${count > 0 ? avg + ' - ' + count + ' تقييم' : 'قيّم المنتج'})</span>`;
}

const allCards = document.querySelectorAll('.products .card');
allCards.forEach((card, idx) => {
    card.style.position = 'relative';
    const titleEl = card.querySelector('h3');
    const imgEl = card.querySelector('img');
    const priceEl = card.querySelector('.price');
    const productName = titleEl ? titleEl.textContent : `منتج ${idx + 1}`;
    const productImg = imgEl ? imgEl.src : '';

    let finalPrice = 0;
    if (priceEl && discountMap[idx]) {
        const discountPercent = discountMap[idx];
        const currentPrice = parseInt(priceEl.textContent.replace(/[^0-9]/g, ''));
        const oldPrice = Math.round(currentPrice / (1 - discountPercent / 100));
        finalPrice = currentPrice;

        if (!card.querySelector('.badge')) {
            const badge = document.createElement('span');
            badge.className = 'badge';
            badge.style.background = '#dc3545';
            badge.style.color = '#fff';
            badge.textContent = `خصم ${discountPercent}%`;
            card.prepend(badge);
        }

        priceEl.innerHTML = `
            <span style="text-decoration: line-through; color: #888; font-size: 14px; margin-left: 8px; font-weight: normal;">
                ${oldPrice.toLocaleString()} ج.م
            </span>
            <span style="color: #d4af37; font-weight: bold;">
                ${currentPrice.toLocaleString()} ج.م
            </span>
        `;
    } else if (priceEl) {
        finalPrice = parseInt(priceEl.textContent.replace(/[^0-9]/g, ''));
    }
    card.setAttribute('data-final-price', finalPrice);

    const isFav = wishlist.some(item => item.name === productName);
    const favBtn = document.createElement('button');
    favBtn.type = 'button';
    favBtn.title = 'أضف إلى المفضلة';
    favBtn.innerHTML = isFav ? '❤️' : '🤍';
    favBtn.style.cssText = 'position:absolute; top:10px; left:10px; background:#fff; border:1px solid #e2e8f0; width:36px; height:36px; border-radius:50%; font-size:18px; cursor:pointer; box-shadow:0 2px 8px rgba(0,0,0,0.15); z-index:5; display:flex; align-items:center; justify-content:center;';
    
    favBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const existingIndex = wishlist.findIndex(item => item.name === productName);
        if (existingIndex > -1) {
            wishlist.splice(existingIndex, 1);
            favBtn.innerHTML = '🤍';
        } else {
            wishlist.push({ name: productName, price: finalPrice, img: productImg });
            favBtn.innerHTML = '❤️';
        }
        localStorage.setItem('tevoraWishlist', JSON.stringify(wishlist));
        updateWishlistCount();
    });
    card.appendChild(favBtn);

    renderCardStars(card, productName);
});

// =========================================================
// 5. أزرار الإضافة للسلة في الصفحة الرئيسية
// =========================================================
const addButtons = document.querySelectorAll('.products .btn');
addButtons.forEach(button => {
    button.addEventListener('click', () => {
        const card = button.parentElement;
        const name = card.querySelector('h3').textContent;
        const price = parseInt(card.getAttribute('data-final-price')) || 0;

        cart.push({ name, price });
        localStorage.setItem('tevoraCart', JSON.stringify(cart));
        updateCartCount();
        alert(`تم إضافة "${name}" إلى سلة المشتريات! (عدد الطلبات في السلة: ${cart.length})`);
    });
});

// =========================================================
// 6. صفحة السلة (cart.html): الشحن المجاني + عروض رأس السنة + كود الخصم
// =========================================================
const validPromos = {
    'NEWYEAR2027': { type: 'percent', value: 15, label: 'عرض رأس السنة 2027 (خصم 15% + شحن مجاني)', freeShip: true },
    'TEVORA10':    { type: 'percent', value: 10, label: 'خصم 10% (عجلة الحظ)' },
    'TEVORA20':    { type: 'percent', value: 20, label: 'خصم 20% (عجلة الحظ)' },
    'GIFT50':      { type: 'fixed',   value: 50, label: 'خصم 50 ج.م' },
    'FREESHIP':    { type: 'ship',    value: 0,  label: 'شحن مجاني بالكامل', freeShip: true }
};

function calculateCartTotals() {
    let subtotal = 0;
    cart.forEach(item => { subtotal += item.price; });

    const selectedRegion = localStorage.getItem('tevoraShipRegion') || 'cairo';
    let baseShipping = selectedRegion === 'cairo' ? 50 : 75;
    if (subtotal >= 1500) baseShipping = 0;

    let discountAmount = 0;
    let promoCodeUsed = '';
    if (appliedPromo && validPromos[appliedPromo.code]) {
        const p = validPromos[appliedPromo.code];
        promoCodeUsed = appliedPromo.code;
        if (p.type === 'percent') {
            discountAmount = Math.round(subtotal * (p.value / 100));
        } else if (p.type === 'fixed') {
            discountAmount = Math.min(subtotal, p.value);
        }
        if (p.freeShip || p.type === 'ship') {
            baseShipping = 0;
        }
    }

    const finalTotal = Math.max(0, subtotal - discountAmount + baseShipping);
    return { subtotal, baseShipping, discountAmount, finalTotal, selectedRegion, promoCodeUsed };
}

function renderCart() {
    const cartItemsContainer = document.getElementById('cart-items');
    const totalPriceElement = document.getElementById('total-price');

    if (cartItemsContainer && totalPriceElement) {
        if (cart.length === 0) {
            cartItemsContainer.innerHTML = '<p>السلة فارغة حالياً.. ارجعي للصفحة الرئيسية واختاري منتجاتك!</p>';
            totalPriceElement.innerHTML = 'الإجمالي: 0 ج.م';
            return;
        }

        cartItemsContainer.innerHTML = '';
        cart.forEach((item, index) => {
            const isGift = item.price === 0;
            cartItemsContainer.innerHTML += `
                <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #eee; padding: 10px 0;">
                    <span>${index + 1}. ${item.name} ${isGift ? '<strong style="color:#16a34a;">(هدية مجانية 🎁)</strong>' : ''}</span>
                    <div>
                        <strong style="margin-left: 15px; color: ${isGift ? '#16a34a' : '#0a192f'};">${item.price === 0 ? 'مجاناً (0 ج.م)' : item.price.toLocaleString() + ' ج.م'}</strong>
                        <button onclick="removeItem(${index})" style="background: #dc3545; color: white; border: none; padding: 4px 10px; border-radius: 4px; cursor: pointer;">حذف</button>
                    </div>
                </div>
            `;
        });

        const { subtotal, baseShipping, discountAmount, finalTotal, selectedRegion } = calculateCartTotals();
        let promoNote = '';
        if (appliedPromo && validPromos[appliedPromo.code]) {
            promoNote = `<div style="color:#16a34a; font-size:14px; margin-top:6px;">✅ الكود المُفعّل: <strong>${appliedPromo.code}</strong> (${validPromos[appliedPromo.code].label})</div>`;
        }

        cartItemsContainer.innerHTML += `
            <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:15px; margin-top:15px;">
                <div style="margin-bottom:12px;">
                    <label style="font-weight:bold; color:#0a192f; display:block; margin-bottom:6px;">🚚 منطقة التوصيل (عرض الشحن المجاني للطلبات فوق 1,500 ج.م):</label>
                    <select id="shippingRegion" onchange="changeShippingRegion(this.value)" style="width:100%; padding:9px; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                        <option value="cairo" ${selectedRegion === 'cairo' ? 'selected' : ''}>القاهرة والجيزة (50 ج.م)</option>
                        <option value="gov" ${selectedRegion === 'gov' ? 'selected' : ''}>باقي المحافظات (75 ج.م)</option>
                    </select>
                </div>
                <div>
                    <label style="font-weight:bold; color:#0a192f; display:block; margin-bottom:6px;">🎄 كود خصم رأس السنة أو عجلة الحظ:</label>
                    <div style="display:flex; gap:8px;">
                        <input type="text" id="promoInput" value="${appliedPromo ? appliedPromo.code : ''}" placeholder="جرب NEWYEAR2027 أو TEVORA10" style="flex:1; padding:9px; border:1px solid #cbd5e1; border-radius:6px; text-transform:uppercase;">
                        <button type="button" onclick="applyPromoCode()" style="background:#0a192f; color:#d4af37; border:1px solid #d4af37; padding:9px 16px; border-radius:6px; cursor:pointer; font-weight:bold;">تطبيق</button>
                    </div>
                    ${promoNote}
                </div>
            </div>
        `;

        totalPriceElement.innerHTML = `
            <div style="font-size:15px; color:#475569; font-weight:normal; line-height:1.9;">
                <div>عدد الطلبات/المنتجات في السلة: <strong>${cart.length} منتج</strong></div>
                <div>مجموع المنتجات: <strong>${subtotal.toLocaleString()} ج.م</strong></div>
                <div>مصاريف الشحن: <strong style="color:${baseShipping === 0 ? '#16a34a' : '#0a192f'};">${baseShipping === 0 ? 'مجاناً 🎉 (0 ج.م)' : baseShipping + ' ج.م'}</strong></div>
                ${discountAmount > 0 ? `<div style="color:#16a34a;">قيمة الخصم: <strong>- ${discountAmount.toLocaleString()} ج.م</strong></div>` : ''}
                <div style="font-size:20px; color:#0a192f; font-weight:bold; margin-top:8px; border-top:1px dashed #cbd5e1; padding-top:8px;">
                    الإجمالي النهائي: <span style="color:#d4af37;">${finalTotal.toLocaleString()} ج.م</span>
                </div>
            </div>
        `;
    }
}

window.changeShippingRegion = function(val) {
    localStorage.setItem('tevoraShipRegion', val);
    renderCart();
};

window.applyPromoCode = function() {
    const input = document.getElementById('promoInput');
    if (!input) return;
    const code = input.value.trim().toUpperCase();
    if (validPromos[code]) {
        appliedPromo = { code };
        localStorage.setItem('tevoraPromo', JSON.stringify(appliedPromo));
        alert(`مبروك! تم تفعيل كود (${code}) بنجاح.`);
        renderCart();
    } else {
        alert('كود الخصم غير صحيح! استخدم NEWYEAR2027 لعروض رأس السنة أو لف عجلة الحظ.');
    }
};

function removeItem(index) {
    cart.splice(index, 1);
    localStorage.setItem('tevoraCart', JSON.stringify(cart));
    updateCartCount();
    renderCart();
}

renderCart();

// =========================================================
// 7. تأكيد الطلب وإرساله مباشرة إلى واتساب المتجر + تسجيل الدخول والفلترة
// =========================================================
const checkoutForm = document.getElementById('checkout-form');
if (checkoutForm) {
    checkoutForm.addEventListener('submit', (e) => {
        e.preventDefault();
        if (cart.length === 0) {
            alert('السلة فارغة! أضيفي منتجات أولاً من الصفحة الرئيسية.');
            return;
        }

        // جمع بيانات العميل من حقول الفورم في صفحة السلة
        const inputs = checkoutForm.querySelectorAll('input, textarea, select');
        let customerDetails = [];
        inputs.forEach(inp => {
            if (inp.type !== 'submit' && inp.value.trim()) {
                const label = inp.placeholder || inp.name || 'بيانات العميل';
                customerDetails.push(`- ${label}: ${inp.value.trim()}`);
            }
        });

        const { subtotal, baseShipping, discountAmount, finalTotal, selectedRegion, promoCodeUsed } = calculateCartTotals();
        const regionText = selectedRegion === 'cairo' ? 'القاهرة والجيزة' : 'باقي المحافظات';
        const itemsText = cart.map((item, idx) => `${idx + 1}. ${item.name} (${item.price === 0 ? 'هدية مجانية 0 ج.م' : item.price + ' ج.م'})`).join('\n');

        let whatsappMsg = `🛍️ *طلب جديد من متجر TEVORA*\n`;
        whatsappMsg += `────────────────────\n`;
        if (customerDetails.length > 0) {
            whatsappMsg += `👤 *بيانات العميل:*\n${customerDetails.join('\n')}\n`;
            whatsappMsg += `────────────────────\n`;
        }
        whatsappMsg += `📦 *المنتجات المطلوبة (${cart.length}):*\n${itemsText}\n`;
        whatsappMsg += `────────────────────\n`;
        whatsappMsg += `💰 مجموع المنتجات: ${subtotal.toLocaleString()} ج.م\n`;
        whatsappMsg += `🚚 الشحن (${regionText}): ${baseShipping === 0 ? 'مجاناً (0 ج.م)' : baseShipping + ' ج.م'}\n`;
        if (discountAmount > 0) {
            whatsappMsg += `🎟️ الخصم (${promoCodeUsed}): -${discountAmount.toLocaleString()} ج.م\n`;
        }
        whatsappMsg += `✅ *الإجمالي النهائي المطلوب: ${finalTotal.toLocaleString()} ج.م*`;

        const waUrl = `https://wa.me/${STORE_WHATSAPP_NUMBER}?text=${encodeURIComponent(whatsappMsg)}`;

        alert('جاري تحويلك إلى واتساب لإرسال تفاصيل طلبك مباشرة إلى إدارة متجر TEVORA!');
        localStorage.removeItem('tevoraCart');
        localStorage.removeItem('tevoraPromo');
        window.open(waUrl, '_blank');
        window.location.href = 'index.html';
    });
}

const loginForm = document.getElementById('login-form');
if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email').value;
        const username = email.split('@')[0];
        localStorage.setItem('tevoraUser', username);
        alert(`أهلاً بك في متجر TEVORA يا ${username}!`);
        window.location.href = 'index.html';
    });
}

const filterLinks = document.querySelectorAll('nav a[data-filter]');
const productCards = document.querySelectorAll('.products .card');

filterLinks.forEach(link => {
    link.addEventListener('click', (e) => {
        const filter = link.getAttribute('data-filter');
        if (filter === 'all') return;

        e.preventDefault();
        productCards.forEach(card => {
            if (card.getAttribute('data-category') === filter) {
                card.style.display = 'block';
            } else {
                card.style.display = 'none';
            }
        });
    });
});

const searchInput = document.getElementById('searchInput');
if (searchInput) {
    searchInput.addEventListener('input', function () {
        const keyword = this.value.toLowerCase().trim();
        const cards = document.querySelectorAll('.card');
        cards.forEach(card => {
            const text = card.textContent.toLowerCase();
            card.style.display = text.includes(keyword) ? '' : 'none';
        });
    });
}

// =========================================================
// 8. نافذة تفاصيل المنتج + التقييم بالـ 5 نجوم والتعليقات (Reviews)
// =========================================================
const modalHTML = `
<div id="productModal" style="display:none; position:fixed; inset:0; background:rgba(10,25,47,0.85); z-index:9999; justify-content:center; align-items:center; padding:15px; overflow-y:auto;">
    <div style="background:#fff; border:2px solid #d4af37; border-radius:15px; max-width:480px; width:100%; padding:22px; text-align:center; position:relative; box-shadow:0 15px 40px rgba(0,0,0,0.4); max-height:90vh; overflow-y:auto;">
        <span id="closeModal" style="position:absolute; top:10px; left:16px; font-size:28px; font-weight:bold; color:#0a192f; cursor:pointer;">&times;</span>
        <img id="modalImg" src="" alt="" style="width:100%; height:190px; object-fit:contain; border-radius:10px; margin-bottom:10px; background:#f8f9fa;">
        <h2 id="modalTitle" style="color:#0a192f; margin-bottom:6px; font-size:20px;"></h2>
        <p id="modalDesc" style="color:#555; line-height:1.5; margin-bottom:10px; font-size:14px;"></p>
        <div id="modalPrice" style="color:#d4af37; font-size:20px; font-weight:bold; margin-bottom:14px;"></div>
        <button id="modalAddBtn" class="btn" style="width:100%; padding:11px; font-size:15px; margin-bottom:18px;">أضف إلى السلة</button>

        <div style="border-top:1px solid #e2e8f0; padding-top:14px; text-align:right;">
            <h4 style="color:#0a192f; margin-bottom:8px; font-size:15px;">⭐ قيّم هذا المنتج واكتب رأيك:</h4>
            <div id="starSelector" style="font-size:26px; color:#f59e0b; cursor:pointer; margin-bottom:8px; user-select:none;">
                <span data-val="1">★</span><span data-val="2">★</span><span data-val="3">★</span><span data-val="4">★</span><span data-val="5">★</span>
                <span id="selectedRatingText" style="font-size:13px; color:#475569; margin-right:8px;">(5 من 5 نجوم)</span>
            </div>
            <div style="display:flex; gap:6px; margin-bottom:12px;">
                <input type="text" id="reviewCommentInput" placeholder="اكتب تعليقك (ممتاز / يحتاج تحسين...)" style="flex:1; padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px; font-size:13px;">
                <button type="button" id="submitReviewBtn" style="background:#0a192f; color:#d4af37; border:1px solid #d4af37; padding:8px 14px; border-radius:6px; font-size:13px; font-weight:bold; cursor:pointer;">نشر</button>
            </div>
            <div id="reviewsList" style="max-height:140px; overflow-y:auto; display:flex; flex-direction:column; gap:8px;"></div>
        </div>
    </div>
</div>`;
document.body.insertAdjacentHTML('beforeend', modalHTML);

const modal = document.getElementById('productModal');
let selectedProduct = null;
let selectedCardRef = null;
let currentChosenStars = 5;

function updateStarSelectorUI(val) {
    currentChosenStars = val;
    document.querySelectorAll('#starSelector span[data-val]').forEach(s => {
        const starVal = parseInt(s.getAttribute('data-val'));
        s.textContent = starVal <= val ? '★' : '☆';
    });
    document.getElementById('selectedRatingText').textContent = `(${val} من 5 نجوم)`;
}

document.querySelectorAll('#starSelector span[data-val]').forEach(s => {
    s.addEventListener('click', () => {
        updateStarSelectorUI(parseInt(s.getAttribute('data-val')));
    });
});

function renderModalReviews(productName) {
    const listEl = document.getElementById('reviewsList');
    const productReviews = reviewsDB[productName] || [];
    if (productReviews.length === 0) {
        listEl.innerHTML = '<p style="font-size:13px; color:#94a3b8; text-align:center;">لا توجد تعليقات بعد.. كن أول من يقيّم هذا المنتج!</p>';
        return;
    }
    listEl.innerHTML = productReviews.map(r => `
        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:8px 10px; font-size:13px;">
            <div style="display:flex; justify-content:space-between; margin-bottom:4px;">
                <strong style="color:#0a192f;">👤 ${r.user}</strong>
                <span style="color:#f59e0b;">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</span>
            </div>
            <div style="color:#334155;">${r.comment}</div>
        </div>
    `).join('');
}

document.getElementById('submitReviewBtn').onclick = () => {
    if (!selectedProduct) return;
    const commentInput = document.getElementById('reviewCommentInput');
    const comment = commentInput.value.trim();
    if (!comment) {
        alert('من فضلك اكتب تعليقك أولاً!');
        return;
    }
    const reviewerName = localStorage.getItem('tevoraUser') || 'عميل TEVORA';
    if (!reviewsDB[selectedProduct.name]) {
        reviewsDB[selectedProduct.name] = [];
    }
    reviewsDB[selectedProduct.name].unshift({
        user: reviewerName,
        rating: currentChosenStars,
        comment
    });
    localStorage.setItem('tevoraReviews', JSON.stringify(reviewsDB));
    commentInput.value = '';
    renderModalReviews(selectedProduct.name);
    if (selectedCardRef) {
        renderCardStars(selectedCardRef, selectedProduct.name);
    }
};

document.querySelectorAll('.products .card').forEach(card => {
    const img = card.querySelector('img');
    const title = card.querySelector('h3');
    const starsBox = card.querySelector('.card-stars-box');
    [img, title, starsBox].forEach(el => {
        if (el) {
            el.style.cursor = 'pointer';
            el.addEventListener('click', () => {
                const name = title.textContent;
                const desc = card.querySelector('p').textContent;
                const finalPrice = parseInt(card.getAttribute('data-final-price')) || 0;

                document.getElementById('modalImg').src = img.src;
                document.getElementById('modalTitle').textContent = name;
                document.getElementById('modalDesc').textContent = desc;
                document.getElementById('modalPrice').textContent = `${finalPrice.toLocaleString()} ج.م`;
                selectedProduct = { name, price: finalPrice };
                selectedCardRef = card;
                updateStarSelectorUI(5);
                renderModalReviews(name);
                modal.style.display = 'flex';
            });
        }
    });
});

document.getElementById('closeModal').onclick = () => modal.style.display = 'none';
modal.onclick = (e) => { if (e.target === modal) modal.style.display = 'none'; };
document.getElementById('modalAddBtn').onclick = () => {
    if (selectedProduct) {
        cart.push(selectedProduct);
        localStorage.setItem('tevoraCart', JSON.stringify(cart));
        updateCartCount();
        alert(`تم إضافة "${selectedProduct.name}" إلى سلة المشتريات! (عدد الطلبات في السلة: ${cart.length})`);
        modal.style.display = 'none';
    }
};

// =========================================================
// 9. عجلة الحظ (مرة كل 24 ساعة بتايمر) + المفضلة + الشير لـ 10 أصدقاء
// =========================================================
const gamificationHTML = `
<div style="position:fixed; bottom:20px; left:20px; z-index:9990; display:flex; flex-direction:column; gap:8px;">
    <button id="openWishlistBtn" style="background:#fff; color:#dc3545; border:2px solid #dc3545; padding:10px 15px; border-radius:50px; font-weight:bold; cursor:pointer; box-shadow:0 6px 18px rgba(0,0,0,0.25); font-size:13px;">
        ❤️ المفضلة (<span id="floatingWishCount">${wishlist.length}</span>)
    </button>
    <button id="openWheelBtn" style="background:#0a192f; color:#d4af37; border:2px solid #d4af37; padding:10px 15px; border-radius:50px; font-weight:bold; cursor:pointer; box-shadow:0 6px 18px rgba(0,0,0,0.3); font-size:13px;">
        🎡 عجلة الحظ والخصومات
    </button>
    <button id="openShareBtn" style="background:#d4af37; color:#0a192f; border:2px solid #0a192f; padding:10px 15px; border-radius:50px; font-weight:bold; cursor:pointer; box-shadow:0 6px 18px rgba(0,0,0,0.3); font-size:13px;">
        🎁 شارك واربح هدية (<span id="floatingShareCount">${shareCount}</span>/10)
    </button>
</div>

<div id="wishlistModal" style="display:none; position:fixed; inset:0; background:rgba(10,25,47,0.88); z-index:10000; justify-content:center; align-items:center; padding:20px;">
    <div style="background:#fff; border:3px solid #d4af37; border-radius:18px; max-width:440px; width:100%; padding:22px; text-align:right; position:relative; max-height:85vh; overflow-y:auto;">
        <span id="closeWishlistModal" style="position:absolute; top:10px; left:16px; font-size:28px; cursor:pointer; color:#0a192f;">&times;</span>
        <h2 style="color:#0a192f; margin-bottom:12px; text-align:center;">❤️ قائمة المنتجات المفضلة</h2>
        <div id="wishlistItemsContainer" style="display:flex; flex-direction:column; gap:10px;"></div>
    </div>
</div>

<div id="wheelModal" style="display:none; position:fixed; inset:0; background:rgba(10,25,47,0.88); z-index:10000; justify-content:center; align-items:center; padding:20px;">
    <div style="background:#fff; border:3px solid #d4af37; border-radius:18px; max-width:400px; width:100%; padding:25px; text-align:center; position:relative;">
        <span id="closeWheelModal" style="position:absolute; top:10px; left:16px; font-size:28px; cursor:pointer; color:#0a192f;">&times;</span>
        <h2 style="color:#0a192f; margin-bottom:8px;">🎡 عجلة حظ TEVORA</h2>
        <p style="color:#555; font-size:14px; margin-bottom:18px;">لفّ العجلة مرة كل 24 ساعة واحصل على كود خصم فوري!</p>
        
        <div style="position:relative; width:210px; height:210px; margin:0 auto 18px;">
            <div style="position:absolute; top:-14px; left:50%; transform:translateX(-50%); font-size:24px; z-index:2; color:#dc3545;">▼</div>
            <div id="wheelCircle" style="width:100%; height:100%; border-radius:50%; border:6px solid #0a192f; transition:transform 3.5s cubic-bezier(0.17, 0.67, 0.12, 0.99); background: conic-gradient(#0a192f 0deg 90deg, #d4af37 90deg 180deg, #1e3a8a 180deg 270deg, #b45309 270deg 360deg); display:flex; align-items:center; justify-content:center; color:#fff; font-weight:bold; box-shadow:0 8px 20px rgba(0,0,0,0.25);">
                <div style="background:#fff; color:#0a192f; width:62px; height:62px; border-radius:50%; display:flex; align-items:center; justify-content:center; font-size:13px; font-weight:bold; border:3px solid #d4af37;">TEVORA</div>
            </div>
        </div>

        <div id="wheelResult" style="margin-bottom:12px; font-weight:bold; color:#16a34a; min-height:24px; font-size:15px;"></div>
        <div id="wheelTimerBox" style="display:none; background:#fef2f2; border:1px solid #fecaca; color:#b91c1c; padding:10px; border-radius:8px; margin-bottom:12px; font-size:14px; font-weight:bold;">
            ⏳ المحاولة القادمة متاحة بعد: <span id="wheelCountdown" dir="ltr">24:00:00</span>
        </div>
        <button id="spinBtn" style="background:#0a192f; color:#d4af37; border:2px solid #d4af37; padding:12px 28px; border-radius:8px; font-size:16px; font-weight:bold; cursor:pointer; width:100%;">لفّ العجلة الآن!</button>
    </div>
</div>

<div id="shareModal" style="display:none; position:fixed; inset:0; background:rgba(10,25,47,0.88); z-index:10000; justify-content:center; align-items:center; padding:20px;">
    <div style="background:#fff; border:3px solid #d4af37; border-radius:18px; max-width:420px; width:100%; padding:25px; text-align:center; position:relative;">
        <span id="closeShareModal" style="position:absolute; top:10px; left:16px; font-size:28px; cursor:pointer; color:#0a192f;">&times;</span>
        <h2 style="color:#0a192f; margin-bottom:8px;">🎁 شارك واربح منتج هدية!</h2>
        <p style="color:#555; font-size:14px; line-height:1.6; margin-bottom:15px;">
            سجّل دخولك وشارك رابط متجر <strong>TEVORA</strong> مع <strong>10 من أصدقائك</strong>، واحصل فوراً على <strong>ساعة ذكية رياضية مجاناً (0 ج.م)</strong> داخل سلتك!
        </p>

        <div style="background:#f1f5f9; border-radius:12px; padding:12px; margin-bottom:15px;">
            <div style="font-size:15px; font-weight:bold; color:#0a192f; margin-bottom:8px;">
                تقدمك الحالي: <span id="modalShareCount" style="color:#d4af37; font-size:20px;">${shareCount}</span> / 10 أصدقاء
            </div>
            <div style="width:100%; height:12px; background:#cbd5e1; border-radius:6px; overflow:hidden;">
                <div id="shareProgressBar" style="width:${Math.min(100, shareCount * 10)}%; height:100%; background:#16a34a; transition:width 0.3s;"></div>
            </div>
        </div>

        <button id="doShareBtn" style="background:#16a34a; color:#fff; border:none; padding:12px 20px; border-radius:8px; font-size:15px; font-weight:bold; cursor:pointer; width:100%; margin-bottom:10px;">
            📤 مشاركة رابط المتجر مع صديق الآن
        </button>
        <div id="shareStatusMsg" style="font-size:13px; color:#0a192f; font-weight:bold;"></div>
    </div>
</div>
`;
document.body.insertAdjacentHTML('beforeend', gamificationHTML);

const wishlistModal = document.getElementById('wishlistModal');
function renderWishlistModal() {
    const container = document.getElementById('wishlistItemsContainer');
    if (wishlist.length === 0) {
        container.innerHTML = '<p style="text-align:center; color:#64748b; padding:15px;">قائمة المفضلة فارغة حالياً.. اضغط على علامة القلب 🤍 على أي منتج لحفظه هنا!</p>';
        return;
    }
    container.innerHTML = wishlist.map((item, idx) => `
        <div style="display:flex; justify-content:space-between; align-items:center; border:1px solid #e2e8f0; border-radius:10px; padding:10px;">
            <div>
                <div style="font-weight:bold; color:#0a192f; font-size:14px;">${item.name}</div>
                <div style="color:#d4af37; font-weight:bold; font-size:13px;">${item.price.toLocaleString()} ج.م</div>
            </div>
            <div style="display:flex; gap:6px;">
                <button onclick="moveWishToCart(${idx})" style="background:#0a192f; color:#d4af37; border:none; padding:6px 10px; border-radius:6px; font-size:12px; cursor:pointer;">أضف للسلة</button>
                <button onclick="removeWishItem(${idx})" style="background:#dc3545; color:#fff; border:none; padding:6px 10px; border-radius:6px; font-size:12px; cursor:pointer;">حذف</button>
            </div>
        </div>
    `).join('');
}

window.moveWishToCart = function(idx) {
    const item = wishlist[idx];
    if (item) {
        cart.push({ name: item.name, price: item.price });
        localStorage.setItem('tevoraCart', JSON.stringify(cart));
        updateCartCount();
        alert(`تم نقل "${item.name}" إلى سلة المشتريات!`);
    }
};

window.removeWishItem = function(idx) {
    wishlist.splice(idx, 1);
    localStorage.setItem('tevoraWishlist', JSON.stringify(wishlist));
    updateWishlistCount();
    renderWishlistModal();
};

document.getElementById('openWishlistBtn').onclick = () => {
    renderWishlistModal();
    wishlistModal.style.display = 'flex';
};
document.getElementById('closeWishlistModal').onclick = () => wishlistModal.style.display = 'none';

const wheelModal = document.getElementById('wheelModal');
const wheelCircle = document.getElementById('wheelCircle');
const wheelResult = document.getElementById('wheelResult');
const spinBtn = document.getElementById('spinBtn');
const wheelTimerBox = document.getElementById('wheelTimerBox');
const wheelCountdown = document.getElementById('wheelCountdown');
const TWENTY_FOUR_HOURS = 24 * 60 * 60 * 1000;
let wheelTimerInterval = null;

function updateWheelCooldownUI() {
    const lastSpin = parseInt(localStorage.getItem('tevoraLastSpinTime')) || 0;
    const now = Date.now();
    const diff = (lastSpin + TWENTY_FOUR_HOURS) - now;

    if (diff > 0) {
        spinBtn.disabled = true;
        spinBtn.style.opacity = '0.5';
        spinBtn.style.cursor = 'not-allowed';
        spinBtn.textContent = 'تم استخدام محاولتك اليومية';
        wheelTimerBox.style.display = 'block';

        const hrs = String(Math.floor(diff / (1000 * 60 * 60))).padStart(2, '0');
        const mins = String(Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))).padStart(2, '0');
        const secs = String(Math.floor((diff % (1000 * 60)) / 1000)).padStart(2, '0');
        wheelCountdown.textContent = `${hrs}:${mins}:${secs}`;
    } else {
        spinBtn.disabled = false;
        spinBtn.style.opacity = '1';
        spinBtn.style.cursor = 'pointer';
        spinBtn.textContent = 'لفّ العجلة الآن!';
        wheelTimerBox.style.display = 'none';
        if (wheelTimerInterval) {
            clearInterval(wheelTimerInterval);
            wheelTimerInterval = null;
        }
    }
}

document.getElementById('openWheelBtn').onclick = () => {
    wheelModal.style.display = 'flex';
    updateWheelCooldownUI();
    if (!wheelTimerInterval) {
        wheelTimerInterval = setInterval(updateWheelCooldownUI, 1000);
    }
};
document.getElementById('closeWheelModal').onclick = () => wheelModal.style.display = 'none';

const wheelPrizes = [
    { label: 'خصم 10% — كود: TEVORA10', code: 'TEVORA10' },
    { label: 'شحن مجاني — كود: FREESHIP', code: 'FREESHIP' },
    { label: 'خصم 20% — كود: TEVORA20', code: 'TEVORA20' },
    { label: 'خصم 50 ج.م — كود: GIFT50', code: 'GIFT50' }
];

let currentRotation = 0;
spinBtn.onclick = () => {
    const lastSpin = parseInt(localStorage.getItem('tevoraLastSpinTime')) || 0;
    if (Date.now() - lastSpin < TWENTY_FOUR_HOURS) {
        updateWheelCooldownUI();
        return;
    }

    spinBtn.disabled = true;
    wheelResult.textContent = 'جاري لف العجلة...';
    const randomIndex = Math.floor(Math.random() * wheelPrizes.length);
    const extraSpins = 1440 + (randomIndex * 90) + 45;
    currentRotation += extraSpins;
    wheelCircle.style.transform = `rotate(${currentRotation}deg)`;

    setTimeout(() => {
        const won = wheelPrizes[randomIndex];
        wheelResult.innerHTML = `🎉 مبروك! كسبت: ${won.label}<br><span style="font-size:12px; color:#555;">(تم حفظ الكود وتطبيقه تلقائياً في السلة!)</span>`;
        localStorage.setItem('tevoraPromo', JSON.stringify({ code: won.code }));
        localStorage.setItem('tevoraLastSpinTime', Date.now().toString());
        appliedPromo = { code: won.code };
        renderCart();
        updateWheelCooldownUI();
        if (!wheelTimerInterval) {
            wheelTimerInterval = setInterval(updateWheelCooldownUI, 1000);
        }
    }, 3600);
};

const shareModal = document.getElementById('shareModal');
document.getElementById('openShareBtn').onclick = () => shareModal.style.display = 'flex';
document.getElementById('close
