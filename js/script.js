// =========================================================
// 1. استرجاع البيانات المحفوظة (السلة، المستخدم، الشير، الخصومات)
// =========================================================
let cart = JSON.parse(localStorage.getItem('tevoraCart')) || [];
let shareCount = parseInt(localStorage.getItem('tevoraShares')) || 0;
let giftClaimed = localStorage.getItem('tevoraGiftClaimed') === 'true';
let appliedPromo = JSON.parse(localStorage.getItem('tevoraPromo')) || null;

// تحديث رقم السلة فوق في شريط التنقل
function updateCartCount() {
    const cartLink = document.querySelector('nav a[href="cart.html"]');
    if (cartLink) {
        cartLink.textContent = `سلة المشتريات (${cart.length})`;
    }
}
updateCartCount();

// التحقق لو المستخدم مسجل دخوله وعرض اسمه فوق
const savedUser = localStorage.getItem('tevoraUser');
const loginLink = document.querySelector('nav a[href="login.html"]');
if (savedUser && loginLink) {
    loginLink.textContent = `مرحباً، ${savedUser}`;
}

// =========================================================
// 2. إضافة نظام الخصومات (السعر قبل وبعد الخصم) تلقائياً على المنتجات
// =========================================================
const discountMap = {
    0: 15,  // خصم 15% على المنتج الأول
    2: 20,  // خصم 20%
    4: 10,  // خصم 10%
    5: 25,  // خصم 25%
    8: 15,
    10: 20,
    13: 15,
    16: 20,
    20: 10,
    24: 25,
    28: 15,
    34: 20,
    40: 15,
    46: 10,
    53: 20,
    58: 15
};

const allCards = document.querySelectorAll('.products .card');
allCards.forEach((card, idx) => {
    const priceEl = card.querySelector('.price');
    if (priceEl && discountMap[idx]) {
        const discountPercent = discountMap[idx];
        const currentPrice = parseInt(priceEl.textContent.replace(/[^0-9]/g, ''));
        const oldPrice = Math.round(currentPrice / (1 - discountPercent / 100));

        // إضافة شارة نسبة الخصم لو مفيش شارة أو جنبها
        if (!card.querySelector('.badge')) {
            const badge = document.createElement('span');
            badge.className = 'badge';
            badge.style.background = '#dc3545';
            badge.style.color = '#fff';
            badge.textContent = `خصم ${discountPercent}%`;
            card.prepend(badge);
        }

        // عرض السعر القديم مشطوب والسعر الجديد بعد الخصم
        priceEl.innerHTML = `
            <span style="text-decoration: line-through; color: #888; font-size: 14px; margin-left: 8px; font-weight: normal;">
                ${oldPrice.toLocaleString()} ج.م
            </span>
            <span style="color: #d4af37; font-weight: bold;">
                ${currentPrice.toLocaleString()} ج.م
            </span>
        `;
        card.setAttribute('data-final-price', currentPrice);
    } else if (priceEl) {
        const currentPrice = parseInt(priceEl.textContent.replace(/[^0-9]/g, ''));
        card.setAttribute('data-final-price', currentPrice);
    }
});

// =========================================================
// 3. تشغيل أزرار الإضافة للسلة في الصفحة الرئيسية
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
        alert(`تم إضافة "${name}" إلى سلة المشتريات!`);
    });
});

// =========================================================
// 4. صفحة السلة (cart.html): حساب الشحن + كود الخصم + الإجمالي النهائي
// =========================================================
const validPromos = {
    'TEVORA10': { type: 'percent', value: 10, label: 'خصم 10% (عجلة الحظ)' },
    'TEVORA20': { type: 'percent', value: 20, label: 'خصم 20% (عجلة الحظ)' },
    'GIFT50':   { type: 'fixed',   value: 50, label: 'خصم 50 ج.م' },
    'FREESHIP': { type: 'ship',    value: 0,  label: 'شحن مجاني بالكامل' }
};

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
        let subtotal = 0;

        cart.forEach((item, index) => {
            subtotal += item.price;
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

        // إضافة واجهة اختيار المحافظة للشحن + إدخال كود الخصم داخل السلة
        const selectedRegion = localStorage.getItem('tevoraShipRegion') || 'cairo';
        let baseShipping = selectedRegion === 'cairo' ? 50 : 75;
        if (subtotal >= 3000) baseShipping = 0; // شحن مجاني للطلبات فوق 3000 ج.م

        let discountAmount = 0;
        let promoNote = '';
        if (appliedPromo && validPromos[appliedPromo.code]) {
            const p = validPromos[appliedPromo.code];
            if (p.type === 'percent') {
                discountAmount = Math.round(subtotal * (p.value / 100));
            } else if (p.type === 'fixed') {
                discountAmount = Math.min(subtotal, p.value);
            } else if (p.type === 'ship') {
                baseShipping = 0;
            }
            promoNote = `<div style="color:#16a34a; font-size:14px; margin-top:6px;">✅ الكود المُفعّل: <strong>${appliedPromo.code}</strong> (${p.label})</div>`;
        }

        const finalTotal = Math.max(0, subtotal - discountAmount + baseShipping);

        cartItemsContainer.innerHTML += `
            <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:15px; margin-top:15px;">
                <div style="margin-bottom:12px;">
                    <label style="font-weight:bold; color:#0a192f; display:block; margin-bottom:6px;">🚚 منطقة التوصيل (الشحن مجاني للطلبات فوق 3,000 ج.م):</label>
                    <select id="shippingRegion" onchange="changeShippingRegion(this.value)" style="width:100%; padding:9px; border:1px solid #cbd5e1; border-radius:6px; font-size:14px;">
                        <option value="cairo" ${selectedRegion === 'cairo' ? 'selected' : ''}>القاهرة والجيزة (50 ج.م)</option>
                        <option value="gov" ${selectedRegion === 'gov' ? 'selected' : ''}>باقي المحافظات (75 ج.م)</option>
                    </select>
                </div>
                <div>
                    <label style="font-weight:bold; color:#0a192f; display:block; margin-bottom:6px;">🎟️ لديك كود خصم من عجلة الحظ؟</label>
                    <div style="display:flex; gap:8px;">
                        <input type="text" id="promoInput" value="${appliedPromo ? appliedPromo.code : ''}" placeholder="اكتب الكود هنا مثل TEVORA10" style="flex:1; padding:9px; border:1px solid #cbd5e1; border-radius:6px; text-transform:uppercase;">
                        <button type="button" onclick="applyPromoCode()" style="background:#0a192f; color:#d4af37; border:1px solid #d4af37; padding:9px 16px; border-radius:6px; cursor:pointer; font-weight:bold;">تطبيق</button>
                    </div>
                    ${promoNote}
                </div>
            </div>
        `;

        totalPriceElement.innerHTML = `
            <div style="font-size:15px; color:#475569; font-weight:normal; line-height:1.9;">
                <div>مجموع المنتجات: <strong>${subtotal.toLocaleString()} ج.م</strong></div>
                <div>مصاريف الشحن: <strong>${baseShipping === 0 ? 'مجاناً (0 ج.م)' : baseShipping + ' ج.م'}</strong></div>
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
        alert(`مبروك! تم تفعيل كود الخصم (${code}) بنجاح.`);
        renderCart();
    } else {
        alert('كود الخصم غير صحيح! جربي لف عجلة الحظ في الصفحة الرئيسية للحصول على كود.');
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
// 5. تأكيد الطلب وتسجيل الدخول والفلترة والبحث
// =========================================================
const checkoutForm = document.getElementById('checkout-form');
if (checkoutForm) {
    checkoutForm.addEventListener('submit', (e) => {
        e.preventDefault();
        if (cart.length === 0) {
            alert('السلة فارغة! أضيفي منتجات أولاً من الصفحة الرئيسية.');
            return;
        }
        alert('تم استلام طلبك بنجاح من متجر TEVORA! سيتم التواصل معك قريباً لتأكيد التوصيل.');
        localStorage.removeItem('tevoraCart');
        localStorage.removeItem('tevoraPromo');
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
// 6. نافذة عرض تفاصيل المنتج (Quick View)
// =========================================================
const modalHTML = `
<div id="productModal" style="display:none; position:fixed; inset:0; background:rgba(10,25,47,0.85); z-index:9999; justify-content:center; align-items:center; padding:20px;">
    <div style="background:#fff; border:2px solid #d4af37; border-radius:15px; max-width:450px; width:100%; padding:25px; text-align:center; position:relative; box-shadow:0 15px 40px rgba(0,0,0,0.4);">
        <span id="closeModal" style="position:absolute; top:12px; left:18px; font-size:28px; font-weight:bold; color:#0a192f; cursor:pointer;">&times;</span>
        <img id="modalImg" src="" alt="" style="width:100%; height:240px; object-fit:contain; border-radius:10px; margin-bottom:15px; background:#f8f9fa;">
        <h2 id="modalTitle" style="color:#0a192f; margin-bottom:10px; font-size:22px;"></h2>
        <p id="modalDesc" style="color:#555; line-height:1.6; margin-bottom:15px; font-size:15px;"></p>
        <div id="modalPrice" style="color:#d4af37; font-size:22px; font-weight:bold; margin-bottom:20px;"></div>
        <button id="modalAddBtn" class="btn" style="width:100%; padding:12px; font-size:16px;">أضف إلى السلة</button>
    </div>
</div>`;
document.body.insertAdjacentHTML('beforeend', modalHTML);

const modal = document.getElementById('productModal');
let selectedProduct = null;

document.querySelectorAll('.products .card').forEach(card => {
    const img = card.querySelector('img');
    const title = card.querySelector('h3');
    [img, title].forEach(el => {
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
        alert(`تم إضافة "${selectedProduct.name}" إلى سلة المشتريات!`);
        modal.style.display = 'none';
    }
};

// =========================================================
// 7. عجلة الحظ التفاعلية + نظام الشير لـ 10 أصدقاء لربح هدية
// =========================================================
const gamificationHTML = `
<!-- أزرار عائمة على جانب الشاشة -->
<div style="position:fixed; bottom:20px; left:20px; z-index:9990; display:flex; flex-direction:column; gap:10px;">
    <button id="openWheelBtn" style="background:#0a192f; color:#d4af37; border:2px solid #d4af37; padding:12px 16px; border-radius:50px; font-weight:bold; cursor:pointer; box-shadow:0 6px 18px rgba(0,0,0,0.3); font-size:14px;">
        🎡 عجلة الحظ والخصومات
    </button>
    <button id="openShareBtn" style="background:#d4af37; color:#0a192f; border:2px solid #0a192f; padding:12px 16px; border-radius:50px; font-weight:bold; cursor:pointer; box-shadow:0 6px 18px rgba(0,0,0,0.3); font-size:14px;">
        🎁 شارك واربح هدية (<span id="floatingShareCount">${shareCount}</span>/10)
    </button>
</div>

<!-- نافذة عجلة الحظ -->
<div id="wheelModal" style="display:none; position:fixed; inset:0; background:rgba(10,25,47,0.88); z-index:10000; justify-content:center; align-items:center; padding:20px;">
    <div style="background:#fff; border:3px solid #d4af37; border-radius:18px; max-width:400px; width:100%; padding:25px; text-align:center; position:relative;">
        <span id="closeWheelModal" style="position:absolute; top:10px; left:16px; font-size:28px; cursor:pointer; color:#0a192f;">&times;</span>
        <h2 style="color:#0a192f; margin-bottom:8px;">🎡 عجلة حظ TEVORA</h2>
        <p style="color:#555; font-size:14px; margin-bottom:18px;">لفّ العجلة واحصل على كود خصم فوري على مشترياتك!</p>
        
        <div style="position:relative; width:220px; height:220px; margin:0 auto 20px;">
            <div style="position:absolute; top:-14px; left:50%; transform:translateX(-50%); font-size:24px; z-index:2; color:#dc3545;">▼</div>
            <div id="wheelCircle" style="width:100%; height:100%; border-radius:50%; border:6px solid #0a192f; transition:transform 3.5s cubic-bezier(0.17, 0.67, 0.12, 0.99); background: conic-gradient(#0a192f 0deg 90deg, #d4af37 90deg 180deg, #1e3a8a 180deg 270deg, #b45309 270deg 360deg); display:flex; align-items:center; justify-content:center; color:#fff; font-weight:bold; box-shadow:0 8px 20px rgba(0,0,0,0.25);">
                <div style="background:#fff; color:#0a192f; width:64px; height:64px; border-radius:50%; display:flex; align-items:center; justify-content:center; font-size:13px; font-weight:bold; border:3px solid #d4af37;">TEVORA</div>
            </div>
        </div>

        <div id="wheelResult" style="margin-bottom:15px; font-weight:bold; color:#16a34a; min-height:24px; font-size:15px;"></div>
        <button id="spinBtn" style="background:#0a192f; color:#d4af37; border:2px solid #d4af37; padding:12px 28px; border-radius:8px; font-size:16px; font-weight:bold; cursor:pointer; width:100%;">لفّ العجلة الآن!</button>
    </div>
</div>

<!-- نافذة الشير لـ 10 أصدقاء -->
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

// تشغيل منطق عجلة الحظ
const wheelModal = document.getElementById('wheelModal');
const wheelCircle = document.getElementById('wheelCircle');
const wheelResult = document.getElementById('wheelResult');
const spinBtn = document.getElementById('spinBtn');

document.getElementById('openWheelBtn').onclick = () => wheelModal.style.display = 'flex';
document.getElementById('closeWheelModal').onclick = () => wheelModal.style.display = 'none';

const wheelPrizes = [
    { label: 'خصم 10% — كود: TEVORA10', code: 'TEVORA10' },
    { label: 'شحن مجاني — كود: FREESHIP', code: 'FREESHIP' },
    { label: 'خصم 20% — كود: TEVORA20', code: 'TEVORA20' },
    { label: 'خصم 50 ج.م — كود: GIFT50', code: 'GIFT50' }
];

let currentRotation = 0;
spinBtn.onclick = () => {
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
        appliedPromo = { code: won.code };
        spinBtn.disabled = false;
        renderCart();
    }, 3600);
};

// تشغيل منطق الشير لـ 10 أصدقاء والهدية
const shareModal = document.getElementById('shareModal');
document.getElementById('openShareBtn').onclick = () => shareModal.style.display = 'flex';
document.getElementById('closeShareModal').onclick = () => shareModal.style.display = 'none';

document.getElementById('doShareBtn').onclick = () => {
    const user = localStorage.getItem('tevoraUser');
    if (!user) {
        alert('من فضلك سجّل دخولك أولاً حتى يتم احتساب نقاط المشاركة لحسابك!');
        window.location.href = 'login.html';
        return;
    }

    // نسخ رابط المتجر للمشاركة
    const siteUrl = window.location.origin + window.location.pathname.replace('cart.html', 'index.html').replace('login.html', 'index.html');
    if (navigator.clipboard) {
        navigator.clipboard.writeText(siteUrl).catch(() => {});
    }

    if (shareCount < 10) {
        shareCount++;
        localStorage.setItem('tevoraShares', shareCount);
        document.getElementById('floatingShareCount').textContent = shareCount;
        document.getElementById('modalShareCount').textContent = shareCount;
        document.getElementById('shareProgressBar').style.width = `${shareCount * 10}%`;
        document.getElementById('shareStatusMsg').textContent = `✅ تم نسخ رابط المتجر! شاركه مع صديقك (${shareCount} من 10)`;
    }

    if (shareCount >= 10 && !giftClaimed) {
        giftClaimed = true;
        localStorage.setItem('tevoraGiftClaimed', 'true');
        cart.push({ name: 'ساعة ذكية رياضية ضد الماء (هدية الشير)', price: 0 });
        localStorage.setItem('tevoraCart', JSON.stringify(cart));
        updateCartCount();
        renderCart();
        document.getElementById('shareStatusMsg').innerHTML = '🎉 مبروك! أكملت 10 مشاركات وتمت إضافة <strong>ساعة ذكية مجانية (0 ج.م)</strong> إلى سلتك!';
        alert('🎉 مبروك يا ' + user + '! أكملت 10 مشاركات وتمت إضافة هديتك المجانية إلى سلة المشتريات!');
    } else if (giftClaimed) {
        document.getElementById('shareStatusMsg').textContent = '🎁 لقد حصلت بالفعل على هديتك المجانية في السلة!';
    }
};
