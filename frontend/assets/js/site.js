/* Navbar, footer, dan penjaga halaman untuk halaman berlayout publik */
const Site = (function () {
  async function refreshCartCount() {
    const u = Auth.getUser();
    if (!Auth.getToken() || !u || u.role !== 'BUYER') return;
    try {
      const res = await apiRequest('/cart/count');
      const badge = byId('cartBadge');
      if (!badge) return;
      const n = res.data.count;
      badge.textContent = String(n);
      badge.classList.toggle('d-none', n < 1);
    } catch (e) { /* abaikan */ }
  }

  function render(active) {
    const navEl = byId('siteNav');
    const footEl = byId('siteFooter');
    const u = Auth.getToken() ? Auth.getUser() : null;

    const searchInput = h('input', {
      type: 'search',
      class: 'form-control',
      placeholder: 'Cari produk segar...',
      'aria-label': 'Cari produk',
      value: new URLSearchParams(window.location.search).get('search') || '',
    });
    const form = h('form', {
      class: 'flex-grow-1 nav-search',
      style: 'max-width:480px',
      onSubmit: (e) => {
        e.preventDefault();
        const q = searchInput.value.trim();
        window.location.href = '/pages/catalog.html' + (q ? '?search=' + encodeURIComponent(q) : '');
      },
    }, searchInput);

    const right = h('div', { class: 'd-flex align-items-center gap-2 ms-auto' });
    if (u && u.role === 'BUYER') {
      right.appendChild(
        h('a', { href: '/pages/cart.html', class: 'btn btn-outline-tc btn-sm position-relative' },
          'Keranjang', h('span', { id: 'cartBadge', class: 'cart-badge d-none' }, '0'))
      );
      right.appendChild(h('a', { href: '/buyer/dashboard.html', class: 'btn btn-tc btn-sm' }, 'Akun Saya'));
      refreshCartCount();
    } else if (u) {
      right.appendChild(h('a', { href: Auth.homeFor(u.role), class: 'btn btn-tc btn-sm' }, 'Dashboard'));
    } else {
      right.appendChild(h('a', { href: '/pages/login.html', class: 'btn btn-outline-tc btn-sm' }, 'Masuk'));
      right.appendChild(h('a', { href: '/pages/register.html', class: 'btn btn-tc btn-sm' }, 'Daftar'));
    }

    const link = (text, href, key) =>
      h('a', { href, class: 'nav-link-tc' + (key === active ? ' active' : '') }, text);

    navEl.appendChild(
      h('div', { class: 'container d-flex align-items-center gap-3 flex-wrap' },
        h('a', { href: '/pages/index.html', class: 'tc-brand' }, h('img', { src: '/assets/images/tanimarket.png', alt: '', class: 'tc-logo' }), 'Tani', h('span', {}, 'Market')),
        h('div', { class: 'd-none d-md-flex gap-3 small' }, link('Beranda', '/pages/index.html', 'home'), link('Katalog', '/pages/catalog.html', 'catalog')),
        form,
        right
      )
    );

    if (footEl) {
      footEl.appendChild(h('div', {}, '© 2026 TaniMarket – Connecting Farmers to Consumers'));
    }
  }

  // Hanya pembeli yang boleh mengakses halaman ini
  async function requireBuyer() {
    const next = encodeURIComponent(window.location.pathname + window.location.search);
    if (!Auth.getToken()) {
      window.location.replace('/pages/login.html?next=' + next);
      return null;
    }
    try {
      const res = await apiRequest('/auth/me');
      const user = res.data.user;
      Auth.save(Auth.getToken(), user);
      if (user.role !== 'BUYER') {
        window.location.replace(Auth.homeFor(user.role));
        return null;
      }
      return user;
    } catch (e) {
      Auth.clear();
      window.location.replace('/pages/login.html?next=' + next);
      return null;
    }
  }

  return { render, requireBuyer, refreshCartCount };
})();
