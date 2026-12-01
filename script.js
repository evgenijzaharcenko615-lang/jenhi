const catalog = document.querySelector('.catalog-grid');
const cartItems = document.querySelector('#cart-items');
const cartCount = document.querySelector('#cart-count');
const cartTotal = document.querySelector('#cart-total');
const cartDialog = document.querySelector('#cart-dialog');
const openCartButton = document.querySelector('#open-cart');
const cart = new Map();
const searchInputs = document.querySelectorAll('#store-search');
const searchableCards = Array.from(document.querySelectorAll('.game-card'));
const searchStatus = document.querySelector('#search-status');
const categoryButtons = document.querySelectorAll('[data-category-filter]');
const clearCategoryButton = document.querySelector('#clear-category-filter');
const categoryKeywords = {
    action: ['екшен', 'шутер', 'стелс', 'action'],
    rpg: ['rpg', 'рольова', 'рольові'],
    strategy: ['стратег', 'покрокова', 'автоматизація', 'колонія'],
    adventure: ['пригод', 'дослідження', 'відкритий світ', 'платформер'],
};
let activeCategory = '';
const formatPrice = (price) =>
    new Intl.NumberFormat('uk-UA', {
        style: 'currency',
        currency: 'UAH',
        maximumFractionDigits: 0,
    }).format(price);

function filterGames(value) {
    const query = value.trim().toLocaleLowerCase('uk');
    const terms = query.split(/\s+/).filter(Boolean);
    let resultCount = 0;

    searchableCards.forEach((card) => {
        const searchableText = `${card.dataset.name || ''} ${card.textContent}`.toLocaleLowerCase(
            'uk',
        );
        const gameGenres = card.querySelector('.game-info p')?.textContent.toLocaleLowerCase('uk') || '';
        const matchesText = terms.every((term) => searchableText.includes(term));
        const matchesCategory =
            !activeCategory || categoryKeywords[activeCategory].some((keyword) => gameGenres.includes(keyword));
        card.hidden = !matchesText || !matchesCategory;
        if (!card.hidden) resultCount += 1;
    });

    if (searchStatus) {
        const selectedCategory = Array.from(categoryButtons)
            .find((button) => button.dataset.categoryFilter === activeCategory)
            ?.textContent.trim();
        searchStatus.hidden = !query && !activeCategory;
        searchStatus.textContent =
            resultCount === 0
                ? 'За вибраними умовами ігор не знайдено.'
                : `Знайдено ігор: ${resultCount}${selectedCategory ? ` · Категорія: ${selectedCategory}` : ''}`;
    }

    return resultCount;
}

const initialSearch = new URLSearchParams(window.location.search).get('q') || '';
searchInputs.forEach((input) => {
    input.value = initialSearch;
    input.addEventListener('input', () => filterGames(input.value));
    input.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter' || !input.value.trim()) return;

        if (!catalog) {
            window.location.href = `store.html?q=${encodeURIComponent(input.value.trim())}`;
            return;
        }

        event.preventDefault();
        document.querySelector('.game-card:not([hidden])')?.scrollIntoView({
            behavior: 'smooth',
            block: 'center',
        });
    });
});

categoryButtons.forEach((button) => {
    button.addEventListener('click', () => {
        const selectedCategory = button.dataset.categoryFilter;
        activeCategory = activeCategory === selectedCategory ? '' : selectedCategory;
        categoryButtons.forEach((categoryButton) => {
            const isSelected = categoryButton.dataset.categoryFilter === activeCategory;
            categoryButton.classList.toggle('active', isSelected);
            categoryButton.setAttribute('aria-pressed', String(isSelected));
        });
        if (clearCategoryButton) clearCategoryButton.hidden = !activeCategory;
        filterGames(searchInputs[0]?.value || '');
        document.querySelector('#popular')?.scrollIntoView({ behavior: 'smooth' });
    });
});

clearCategoryButton?.addEventListener('click', () => {
    activeCategory = '';
    categoryButtons.forEach((button) => {
        button.classList.remove('active');
        button.setAttribute('aria-pressed', 'false');
    });
    clearCategoryButton.hidden = true;
    filterGames(searchInputs[0]?.value || '');
    document.querySelector('#popular')?.scrollIntoView({ behavior: 'smooth' });
});

if (initialSearch) {
    filterGames(initialSearch);
    document.querySelector('.game-card:not([hidden])')?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
    });
}

function renderCart() {
    document.querySelectorAll('.catalog-grid .game-card').forEach((card) => {
        const inCart = cart.has(card.dataset.gameId);
        card.classList.toggle('in-cart', inCart);
        const info = card.querySelector('.game-info');
        const button = card.querySelector('[data-add-to-cart]');
        if (!info || !button) return;

        let badge = info.querySelector('.in-cart-badge');
        if (inCart && !badge) {
            badge = document.createElement('span');
            badge.className = 'in-cart-badge';
            badge.textContent = 'У кошику';
            info.prepend(badge);
        }
        if (badge) badge.hidden = !inCart;
        button.textContent = inCart ? 'Додати ще' : 'До кошика';
    });

    if (!cartItems || !cartCount || !cartTotal) return;

    cartItems.replaceChildren();
    let itemCount = 0;
    let total = 0;

    if (cart.size === 0) {
        const emptyMessage = document.createElement('li');
        emptyMessage.className = 'cart-empty';
        emptyMessage.textContent = 'Кошик порожній — додайте гру з каталогу.';
        cartItems.append(emptyMessage);
    }

    cart.forEach((item, id) => {
        itemCount += item.quantity;
        total += item.price * item.quantity;

        const row = document.createElement('li');
        row.className = 'cart-item';
        const title = document.createElement('span');
        title.className = 'cart-item-title';
        title.textContent = item.name;

        const controls = document.createElement('div');
        controls.className = 'cart-item-controls';
        const decrease = document.createElement('button');
        decrease.type = 'button';
        decrease.dataset.cartAction = 'decrease';
        decrease.dataset.gameId = id;
        decrease.setAttribute('aria-label', `Зменшити кількість: ${item.name}`);
        decrease.textContent = '−';
        const quantity = document.createElement('span');
        quantity.textContent = String(item.quantity);
        const increase = document.createElement('button');
        increase.type = 'button';
        increase.dataset.cartAction = 'increase';
        increase.dataset.gameId = id;
        increase.setAttribute('aria-label', `Збільшити кількість: ${item.name}`);
        increase.textContent = '+';
        const price = document.createElement('strong');
        price.textContent = formatPrice(item.price * item.quantity);

        controls.append(decrease, quantity, increase);
        row.append(title, controls, price);
        cartItems.append(row);
    });

    cartCount.textContent = String(itemCount);
    cartTotal.textContent = formatPrice(total);
}

document.querySelectorAll('.catalog-grid').forEach((gameGrid) => {
    gameGrid.addEventListener('click', (event) => {
        const button = event.target.closest('[data-add-to-cart]');
        if (!button) return;

        const card = button.closest('.game-card');
        if (!card) return;

        const id = card.dataset.gameId;
        const item = cart.get(id);
        if (item) {
            item.quantity += 1;
        } else {
            cart.set(id, {
                name: card.dataset.name,
                price: Number(card.dataset.price),
                quantity: 1,
            });
        }
        renderCart();
    });
});

if (cartItems) {
    cartItems.addEventListener('click', (event) => {
        const button = event.target.closest('[data-cart-action]');
        if (!button) return;

        const item = cart.get(button.dataset.gameId);
        if (!item) return;

        if (button.dataset.cartAction === 'increase') item.quantity += 1;
        if (button.dataset.cartAction === 'decrease') {
            item.quantity -= 1;
            if (item.quantity === 0) cart.delete(button.dataset.gameId);
        }
        renderCart();
    });
}

document.querySelector('#clear-cart')?.addEventListener('click', () => {
    cart.clear();
    renderCart();
});

openCartButton?.addEventListener('click', () => {
    cartDialog?.showModal();
});

document.querySelector('#close-cart')?.addEventListener('click', () => {
    cartDialog?.close();
});

cartDialog?.addEventListener('close', () => {
    openCartButton?.setAttribute('aria-expanded', 'false');
});

openCartButton?.addEventListener('click', () => {
    openCartButton.setAttribute('aria-expanded', 'true');
});

cartDialog?.addEventListener('click', (event) => {
    if (event.target === cartDialog) cartDialog.close();
});

document.querySelectorAll('.slider-controls button').forEach((button) => {
    button.addEventListener('click', () => {
        if (!catalog) return;
        const cards = Array.from(catalog.children);
        if (button.textContent.includes('›')) {
            catalog.append(cards[0]);
        } else {
            catalog.prepend(cards[cards.length - 1]);
        }
    });
});

renderCart();
