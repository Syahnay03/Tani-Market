TC_READY.then(async (user) => {
  if (!user) return;

  const qs = new URLSearchParams(window.location.search);
  const orderId = qs.get('orderId');
  const view = byId('payView');
  const alertBox = byId('alertBox');
  let methods = null;
  let forceChooser = false;

  if (!orderId) { showAlert(alertBox, 'Pesanan tidak ditemukan'); return; }
  if (qs.get('new')) showAlert(alertBox, 'Pesanan berhasil dibuat. Selesaikan pembayaran sebelum batas waktu agar stok Anda tidak dilepas.', 'success');

  async function load() {
    try {
      const [d, m] = await Promise.all([apiRequest('/payments/order/' + encodeURIComponent(orderId)), apiRequest('/payments/methods')]);
      methods = m.data;
      render(d.data);
    } catch (err) {
      handleApiError(err, alertBox);
    }
  }

  async function pay(method, order, channel) {
    alertBox.classList.add('d-none');
    try {
      const res = await apiRequest('/payments', { method: 'POST', body: { orderId: Number(orderId), method, channel: channel || undefined } });
      const p = res.data.payment;
      if (method === 'SIMULATION') {
        window.location.href = '/buyer/order-detail.html?id=' + order.id + '&paid=1';
      } else if (method === 'GATEWAY' && p.redirectUrl && p.redirectUrl.startsWith('https://')) {
        window.location.href = p.redirectUrl;
      } else {
        forceChooser = false;
        load();
      }
    } catch (err) {
      handleApiError(err, alertBox);
    }
  }

  function summaryPanel(order) {
    return h('div', { class: 'panel mb-3' },
      h('div', { class: 'd-flex justify-content-between flex-wrap gap-2' },
        h('div', {},
          h('div', { class: 'small text-muted' }, 'Invoice'),
          h('h5', { class: 'text-tc mb-1' }, order.invoiceNumber),
          order.expiresAt ? h('div', { class: 'small text-danger' }, 'Bayar sebelum ' + formatDateTime(order.expiresAt)) : null
        ),
        h('div', { class: 'text-end' },
          h('div', { class: 'small text-muted' }, 'Total pembayaran'),
          h('div', { class: 'price-big' }, formatRupiah(order.totalAmount)))
      )
    );
  }

  const MANUAL = ['BANK_TRANSFER', 'EWALLET', 'QRIS'];

  function optionCard(title, desc, ...buttons) {
    return h('div', { class: 'addr-card mb-2' },
      h('div', { class: 'fw-semibold' }, title),
      h('div', { class: 'small text-muted mb-2' }, desc),
      h('div', { class: 'd-flex gap-2 flex-wrap' }, buttons.flat(Infinity)));
  }

  function chooser(order) {
    const box = h('div', { class: 'panel mb-3' }, h('h6', { class: 'text-tc mb-3' }, 'Pilih metode pembayaran'));

    if (methods.simulation.enabled) {
      box.appendChild(optionCard('Bayar simulasi',
        'Untuk pengembangan dan uji coba. Tidak ada uang sungguhan yang berpindah; pesanan langsung ditandai lunas.',
        h('button', { type: 'button', class: 'btn btn-tc btn-sm', onClick: () => pay('SIMULATION', order) }, 'Bayar (simulasi)')));
    }

    if (methods.bankTransfer.enabled) {
      box.appendChild(optionCard('Transfer bank',
        'Transfer manual ke rekening toko lalu unggah bukti pembayaran. Admin akan memverifikasi.',
        methods.bankTransfer.banks.map((b) =>
          h('button', { type: 'button', class: 'btn btn-outline-tc btn-sm', onClick: () => pay('BANK_TRANSFER', order, b.code) }, b.name))));
    }

    if (methods.ewallet.enabled) {
      box.appendChild(optionCard('E-wallet',
        'Kirim sesuai nominal ke akun e-wallet toko lalu unggah bukti pembayaran. Admin akan memverifikasi.',
        methods.ewallet.wallets.map((w) =>
          h('button', { type: 'button', class: 'btn btn-outline-tc btn-sm', onClick: () => pay('EWALLET', order, w.code) }, w.name))));
    }

    if (methods.qris.enabled) {
      box.appendChild(optionCard('QRIS',
        'Scan kode QRIS dengan aplikasi bank atau e-wallet apa pun, lalu unggah bukti pembayaran. Admin akan memverifikasi.',
        h('button', { type: 'button', class: 'btn btn-outline-tc btn-sm', onClick: () => pay('QRIS', order) }, 'Bayar dengan QRIS')));
    }

    if (methods.gateway.enabled) {
      box.appendChild(optionCard('Bayar online (payment gateway)',
        'Anda akan diarahkan ke halaman pembayaran gateway.',
        h('button', { type: 'button', class: 'btn btn-outline-tc btn-sm', onClick: () => pay('GATEWAY', order) }, 'Bayar online')));
    }
    return box;
  }

  function copyButton(text) {
    const btn = h('button', { type: 'button', class: 'btn btn-sm btn-outline-secondary ms-2 py-0' }, 'Salin');
    btn.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(text); btn.textContent = 'Tersalin'; } catch (e) { btn.textContent = 'Gagal'; }
      setTimeout(() => { btn.textContent = 'Salin'; }, 1500);
    });
    return btn;
  }

  // Pembayaran manual (transfer bank / e-wallet / QRIS): tujuan, nominal, lalu unggah bukti
  function manualPanel(order, payment) {
    const d = payment.destination || {};
    const fileInput = h('input', { type: 'file', class: 'form-control', accept: 'image/jpeg,image/png,image/webp' });
    const sendBtn = h('button', { type: 'button', class: 'btn btn-tc', onClick: send }, 'Kirim bukti pembayaran');

    async function send() {
      alertBox.classList.add('d-none');
      const file = fileInput.files[0];
      if (!file) return showAlert(alertBox, 'Pilih file bukti pembayaran terlebih dahulu');
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return showAlert(alertBox, 'Bukti harus berupa gambar JPG, PNG, atau WebP');
      if (file.size > 2 * 1024 * 1024) return showAlert(alertBox, 'Ukuran bukti maksimal 2 MB');

      const fd = new FormData();
      fd.append('proof', file);
      sendBtn.disabled = true;
      try {
        await apiRequest('/payments/' + payment.id + '/proof', { method: 'POST', body: fd });
        showAlert(alertBox, 'Bukti pembayaran terkirim. Menunggu verifikasi admin.', 'success');
        load();
      } catch (err) {
        sendBtn.disabled = false;
        handleApiError(err, alertBox);
      }
    }

    // QRIS dinamis: kode QR dibuat dari payload yang sudah memuat nominal. Bila tidak ada, pakai gambar QRIS statis.
    function qrisImage() {
      if (d.qrisPayload && window.qrcode) {
        try {
          const qr = window.qrcode(0, 'M');
          qr.addData(d.qrisPayload);
          qr.make();
          return h('div', { class: 'text-center my-2' }, h('img', { src: qr.createDataURL(6, 4), alt: 'Kode QRIS dengan nominal', class: 'qris-img' }));
        } catch (e) { /* jatuh ke gambar statis */ }
      }
      const url = (methods.qris && methods.qris.imageUrl) || d.imageUrl;
      if (!url) return h('div', { class: 'alert alert-warning small' }, 'Gambar QRIS belum tersedia. Hubungi admin atau pilih metode lain.');
      const img = h('img', { src: url, alt: 'Kode QRIS', class: 'qris-img' });
      const box = h('div', { class: 'text-center my-2' }, img);
      img.addEventListener('error', () => {
        box.textContent = '';
        box.appendChild(h('div', { class: 'alert alert-warning small' }, 'Gambar QRIS tidak dapat dimuat. Hubungi admin atau pilih metode lain.'));
      });
      return box;
    }
    const qrisIsDynamic = Boolean(d.qrisPayload && window.qrcode);

    const amountRow = h('div', { class: 'info-row' }, h('span', {}, 'Jumlah (bayar tepat)'), h('span', { class: 'fw-semibold text-tc' }, formatRupiah(order.totalAmount)));
    let title;
    let rows;
    if (payment.method === 'QRIS') {
      title = 'Scan QRIS berikut';
      rows = [
        qrisImage(),
        d.merchantName ? h('div', { class: 'info-row' }, h('span', {}, 'Nama merchant'), h('span', {}, d.merchantName)) : null,
        amountRow,
        h('div', { class: 'form-text' }, qrisIsDynamic
          ? 'Nominal sudah terisi otomatis saat Anda memindai. Pastikan jumlah yang tampil di aplikasi sama dengan di atas.'
          : 'Masukkan nominal di atas saat membayar, karena QRIS toko tidak menampilkan nominal otomatis.'),
      ];
    } else if (payment.method === 'EWALLET') {
      title = 'Kirim ke akun ' + (d.label || 'e-wallet') + ' berikut';
      rows = [
        h('div', { class: 'info-row' }, h('span', {}, 'E-wallet'), h('span', {}, d.label || '-')),
        h('div', { class: 'info-row' }, h('span', {}, 'Nomor'), h('span', {}, h('span', { class: 'fw-semibold' }, d.number || '-'), d.number ? copyButton(d.number) : null)),
        d.accountName ? h('div', { class: 'info-row' }, h('span', {}, 'Atas nama'), h('span', {}, d.accountName)) : null,
        amountRow,
      ];
    } else {
      title = 'Transfer ke rekening berikut';
      rows = [
        h('div', { class: 'info-row' }, h('span', {}, 'Bank'), h('span', {}, d.label || '-')),
        h('div', { class: 'info-row' }, h('span', {}, 'No. rekening'), h('span', {}, h('span', { class: 'fw-semibold' }, d.number || '-'), d.number ? copyButton(d.number) : null)),
        h('div', { class: 'info-row' }, h('span', {}, 'Atas nama'), h('span', {}, d.accountName || '-')),
        amountRow,
        payment.channel === 'BANK_1' && methods.bankTransfer.isSample
          ? h('div', { class: 'alert alert-warning small mt-3 mb-0' }, 'Rekening di atas adalah data contoh untuk pengembangan. Admin perlu mengganti dengan rekening sebenarnya sebelum aplikasi dipakai.')
          : null,
      ];
    }

    return h('div', { class: 'panel mb-3' },
      h('h6', { class: 'text-tc' }, title),
      rows,
      h('hr'),
      h('label', { class: 'form-label' }, 'Unggah bukti pembayaran (JPG, PNG, atau WebP, maks. 2 MB)'),
      h('div', { class: 'd-flex gap-2 flex-wrap' }, h('div', { class: 'flex-grow-1' }, fileInput), sendBtn),
      h('div', { class: 'mt-3' },
        h('button', { type: 'button', class: 'btn btn-sm btn-outline-secondary', onClick: () => { forceChooser = true; load(); } }, 'Pilih metode lain'))
    );
  }

  function render({ order, payments, active }) {
    view.textContent = '';
    view.appendChild(summaryPanel(order));

    if (order.status !== 'PENDING_PAYMENT') {
      const paid = ['PAID', 'PROCESSING', 'SHIPPED', 'COMPLETED'].includes(order.status);
      view.appendChild(
        h('div', { class: 'panel' },
          h('p', { class: paid ? 'text-success fw-semibold' : 'text-muted' },
            paid ? 'Pembayaran untuk pesanan ini sudah diterima.' : 'Pesanan ini tidak lagi menunggu pembayaran.'),
          h('a', { href: '/buyer/order-detail.html?id=' + order.id, class: 'btn btn-tc btn-sm' }, 'Lihat pesanan'))
      );
      return;
    }

    if (active && active.status === 'WAITING_CONFIRMATION') {
      view.appendChild(
        h('div', { class: 'panel' },
          h('div', {}, paymentStatusBadge('WAITING_CONFIRMATION')),
          h('p', { class: 'mt-2' }, 'Bukti pembayaran Anda sudah dikirim dan sedang diverifikasi admin. Pesanan tidak dapat dibatalkan selama verifikasi berlangsung.'),
          h('div', { class: 'd-flex gap-2' },
            h('button', { type: 'button', class: 'btn btn-outline-tc btn-sm', onClick: async () => { try { await openProof(active.id); } catch (e) { handleApiError(e, alertBox); } } }, 'Lihat bukti yang dikirim'),
            h('a', { href: '/buyer/order-detail.html?id=' + order.id, class: 'btn btn-outline-secondary btn-sm' }, 'Lihat pesanan'))
        )
      );
      return;
    }

    const lastFailed = payments.find((p) => p.status === 'FAILED' && p.rejectionReason);
    if (lastFailed && !(active && active.status === 'PENDING')) {
      view.appendChild(h('div', { class: 'alert alert-danger' }, 'Pembayaran sebelumnya ditolak. Alasan: ' + lastFailed.rejectionReason + '. Silakan coba lagi.'));
    }

    if (!forceChooser && active && active.status === 'PENDING' && MANUAL.includes(active.method)) {
      view.appendChild(manualPanel(order, active));
      return;
    }
    if (!forceChooser && active && active.status === 'PENDING' && active.method === 'GATEWAY' && active.redirectUrl && active.redirectUrl.startsWith('https://')) {
      view.appendChild(
        h('div', { class: 'panel mb-3' },
          h('p', {}, 'Transaksi gateway sudah dibuat. Lanjutkan pembayaran di halaman gateway.'),
          h('a', { href: active.redirectUrl, class: 'btn btn-tc' }, 'Lanjutkan pembayaran'),
          h('button', { type: 'button', class: 'btn btn-sm btn-outline-secondary ms-2', onClick: () => { forceChooser = true; load(); } }, 'Pilih metode lain'))
      );
      return;
    }

    view.appendChild(chooser(order));
    view.appendChild(h('a', { href: '/buyer/orders.html', class: 'btn btn-outline-secondary btn-sm' }, 'Bayar nanti'));
  }

  load();
});
