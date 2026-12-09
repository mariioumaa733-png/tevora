// استرجاع المنتجات المحفوظة في السلة أو بدء قائمة جديدة
let cart = JSON.parse(localStorage.getItem('tevoraCart')) || [];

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

// 1. لو إحنا في الصفحة الرئيسية (index.html): تشغيل أزرار الإضافة للسلة
const addButtons = document.querySelectorAll('.products .btn');
addButtons.forEach(button => {
    button.addEventListener('click', () => {
        const card = button.parentElement;
        const name = card.querySelector('h3').textContent;
        const priceText = card.querySelector('.price').textContent;
        const price = parseInt(priceText.replace(/[^0-9]/g, ''));

        cart.push({ name, price });
        localStorage.setItem('tevoraCart', JSON.stringify(cart));
        updateCartCount();
        alert(`تم إضافة "${name}" إلى سلة المشتريات!`);
    });
});

// 2. دالة عرض المنتجات وحساب الإجمالي في صفحة السلة (cart.html)
function renderCart() {
    const cartItemsContainer = document.getElementById('cart-items');
    const totalPriceElement = document.getElementById('total-price');

    if (cartItemsContainer && totalPriceElement) {
        if (cart.length === 0) {
            cartItemsContainer.innerHTML = '<p>السلة فارغة حالياً.. ارجعي للصفحة الرئيسية واختاري منتجاتك!</p>';
            totalPriceElement.textContent = 'الإجمالي: 0 ج.م';
            return;
        }

        cartItemsContainer.innerHTML = '';
        let total = 0;

        cart.forEach((item, index) => {
            total += item.price;
            cartItemsContainer.innerHTML += `
                <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #eee; padding: 10px 0;">
                    <span>${index + 1}. ${item.name}</span>
                    <div>
                        <strong style="margin-left: 15px;">${item.price.toLocaleString()} ج.م</strong>
                        <button onclick="removeItem(${index})" style="background: #dc3545; color: white; border: none; padding: 4px 10px; border-radius: 4px; cursor: pointer;">حذف</button>
                    </div>
                </div>
            `;
        });

        totalPriceElement.textContent = `الإجمالي: ${total.toLocaleString()} ج.م`;
    }
}

// دالة حذف منتج معين من السلة
function removeItem(index) {
    cart.splice(index, 1);
    localStorage.setItem('tevoraCart', JSON.stringify(cart));
    updateCartCount();
    renderCart();
}

renderCart();

// 3. تشغيل زر تأكيد الطلب في صفحة السلة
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
        window.location.href = 'index.html';
    });
}

// 4. تشغيل فورم تسجيل الدخول في صفحة (login.html)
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
// 5. تشغيل فلترة المنتجات حسب القسم عند الضغط على القائمة فوق
const filterLinks = document.querySelectorAll('nav a[data-filter]');
const productCards = document.querySelectorAll('.products .card');

filterLinks.forEach(link => {
    link.addEventListener('click', (e) => {
        const filter = link.getAttribute('data-filter');
        if (filter === 'all') return; // لو ضغط على الرئيسية يفتح الصفحة كاملة عادي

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
// تشغيل شريط البحث اللحظي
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

// 6. نافذة عرض تفاصيل المنتج (Quick View) عند الضغط على الصورة أو العنوان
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
                const priceText = card.querySelector('.price').textContent;
                const price = parseInt(priceText.replace(/[^0-9]/g, ''));

                document.getElementById('modalImg').src = img.src;
                document.getElementById('modalTitle').textContent = name;
                document.getElementById('modalDesc').textContent = desc;
                document.getElementById('modalPrice').textContent = priceText;
                selectedProduct = { name, price };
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