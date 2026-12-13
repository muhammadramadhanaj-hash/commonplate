(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const rp = n => 'Rp' + n.toLocaleString('id-ID');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dishes = $$('.dish');
  const menu = Object.fromEntries(dishes.map(d => [d.dataset.id, {name: d.dataset.name, price: +d.dataset.price, cat: d.dataset.cat}]));
  document.documentElement.classList.add('js');

  // status buka, pakai jam Semarang (WIB)
  const [h, m] = new Intl.DateTimeFormat('en-GB', {hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta'}).format(new Date()).split(':').map(Number);
  const now = h * 60 + m, open = now >= 600 && now < 1410;
  $('#status').textContent = open ? 'Buka sekarang · tutup 23.30' : 'Sedang tutup · buka lagi 10.00';
  $('#status').classList.toggle('open', open);

  // pesanan
  let cart = {};
  try { cart = JSON.parse(localStorage.getItem('cp-cart')) || {}; } catch {}
  for (const id in cart) if (!menu[id]) delete cart[id];
  let toastTimer;
  const toast = text => {
    const t = $('#toast'); t.textContent = text; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 1800);
  };
  function render() {
    const list = Object.entries(cart);
    let sum = 0, count = 0;
    $('#items').innerHTML = list.map(([id, q]) => {
      const d = menu[id]; sum += d.price * q; count += q;
      return `<li><img src="img/p/${id}.webp" alt=""><div><b>${d.name}</b>${rp(d.price)}</div>
        <div class="qty"><button type="button" data-id="${id}" data-step="-1" aria-label="Kurangi ${d.name}">−</button>${q}<button type="button" data-id="${id}" data-step="1" aria-label="Tambah ${d.name}">+</button></div></li>`;
    }).join('');
    $('#count').textContent = count;
    $('#total').textContent = rp(sum);
    $('#dempty').hidden = count > 0;
    const send = $('#send');
    send.setAttribute('aria-disabled', !count);
    const lines = list.map(([id, q]) => `- ${q}x ${menu[id].name} (${rp(menu[id].price * q)})`);
    const nama = $('#nama').value.trim(), note = $('#catatan').value.trim();
    const msg = ['Halo Common Plate, saya mau pesan:', ...lines, `Perkiraan total: ${rp(sum)}`, nama && `Nama: ${nama}`, note && `Catatan: ${note}`].filter(Boolean).join('\n');
    if (count) send.href = 'https://wa.me/6282322757380?text=' + encodeURIComponent(msg); else send.removeAttribute('href');
    try { localStorage.setItem('cp-cart', JSON.stringify(cart)); } catch {}
  }
  function add(id, step = 1) {
    cart[id] = (cart[id] || 0) + step;
    if (cart[id] < 1) delete cart[id];
    render();
    if (step > 0) {
      const b = $('#openCart'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump');
      toast(menu[id].name + ' masuk pesanan');
    }
  }
  const drawer = on => {
    $('#drawer').classList.toggle('open', on); $('#shade').classList.toggle('open', on);
    $('#drawer').inert = !on;
    (on ? $('#closeCart') : $('#openCart')).focus({preventScroll: true});
  };
  $('#openCart').onclick = () => drawer(true);
  $('#closeCart').onclick = $('#shade').onclick = () => drawer(false);
  addEventListener('keydown', e => { if (e.key === 'Escape' && $('#drawer').classList.contains('open')) drawer(false); });
  $('#items').onclick = e => { const b = e.target.closest('button'); if (b) add(b.dataset.id, +b.dataset.step); };
  $('#nama').oninput = $('#catatan').oninput = render;
  dishes.forEach(d => d.querySelector('.add').onclick = () => add(d.dataset.id));
  $$('[data-add]').forEach(b => b.onclick = () => add(b.dataset.add));

  // saring dan cari
  let cat = 'all';
  function filter() {
    const q = $('#search').value.trim().toLowerCase();
    let shown = 0;
    dishes.forEach(d => {
      const ok = (cat === 'all' || d.dataset.cat === cat) && d.dataset.name.toLowerCase().includes(q);
      d.hidden = !ok; shown += ok;
    });
    $('#empty').hidden = shown > 0;
  }
  $$('.chip').forEach(c => c.onclick = () => {
    $$('.chip').forEach(x => x.classList.toggle('on', x === c));
    cat = c.dataset.cat; filter();
  });
  $('#search').oninput = filter;

  // hero berputar
  const thumbs = $$('.thumb'), img = $('#heroImg');
  let cur = 0, timer, swap;
  function show(i) {
    cur = (i + thumbs.length) % thumbs.length;
    const t = thumbs[cur].dataset;
    thumbs.forEach((x, n) => x.classList.toggle('on', n === cur));
    img.classList.add('out');
    clearTimeout(swap);
    swap = setTimeout(() => {
      img.src = `img/p/${t.id}.webp`; img.alt = t.name + ' Common Plate';
      $('#heroName').textContent = t.name; $('#heroPrice').textContent = rp(+t.price);
      img.classList.replace('out', 'in'); void img.offsetWidth; img.classList.remove('in');
    }, still ? 0 : 280);
  }
  const play = () => { clearInterval(timer); if (!still) timer = setInterval(() => show(cur + 1), 4200); };
  thumbs.forEach((t, i) => t.onclick = () => { show(i); play(); });
  $('#heroAdd').onclick = () => add(thumbs[cur].dataset.id);
  $('#stage').onpointerenter = () => clearInterval(timer);
  $('#stage').onpointerleave = play;
  play();

  // pilihkan menu acak (hanya makanan utama dan camilan)
  const pool = Object.keys(menu).filter(id => menu[id].cat !== 'tambahan');
  const picker = $('#picker');
  let picked, spin;
  const paint = id => {
    $('#pickImg').src = `img/p/${id}.webp`;
    $('#pickName').textContent = menu[id].name; $('#pickPrice').textContent = rp(menu[id].price);
  };
  function roll() {
    clearInterval(spin);
    let n = 0;
    const last = pool[Math.floor(Math.random() * pool.length)];
    $('#pickAdd').disabled = true;
    const done = () => { picked = last; paint(last); $('#pickAdd').disabled = false; };
    if (still) return done();
    spin = setInterval(() => {
      paint(pool[Math.floor(Math.random() * pool.length)]);
      if (++n > 14) { clearInterval(spin); done(); }
    }, 90);
  }
  $('#pick').onclick = () => { picker.showModal(); roll(); };
  $('#pickAgain').onclick = roll;
  $('#pickClose').onclick = () => picker.close();
  $('#pickAdd').onclick = () => { add(picked); picker.close(); drawer(true); };

  // muncul saat digulir
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('seen'); io.unobserve(e.target); } }), {threshold: .12});
    $$('.reveal').forEach(el => io.observe(el));
  } else $$('.reveal').forEach(el => el.classList.add('seen'));
  render();
})();
