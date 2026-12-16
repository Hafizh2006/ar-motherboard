/* ==========================================================================
   AR Motherboard - logika utama
   Dipakai oleh ar.html (mode AR dengan kamera) dan viewer.html (mode 3D).
   ========================================================================== */
(function () {
  'use strict';

  const CFG = window.APP_CONFIG;
  const MODE = document.body.getAttribute('data-mode') || 'ar';
  const CALIB = /[?&]calibrate\b/.test(location.search);
  const rad = (d) => (d * Math.PI) / 180;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const $ = (s) => document.querySelector(s);

  /* ------------------------------------------------------------------
     Komponen A-Frame: menormalkan ukuran, arah, dan posisi model .glb
     supaya apa pun ukuran aslinya, model pas di atas marker.
     (Didaftarkan di <head>, sebelum <a-scene> dibaca.)
  ------------------------------------------------------------------ */
  AFRAME.registerComponent('fit-model', {
    schema: { size: { default: 1 }, rotation: { type: 'vec3' }, lift: { default: 0 } },
    init: function () {
      this.el.addEventListener('model-loaded', () => this.fit());
    },
    fit: function () {
      const THREE = AFRAME.THREE;
      const d = this.data;
      const obj = this.el.object3D;
      const root = this.el.getObject3D('mesh');
      if (!root) return;

      obj.position.set(0, 0, 0);
      obj.scale.set(1, 1, 1);
      obj.quaternion.identity();
      root.updateMatrixWorld(true);

      const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rad(d.rotation.x), rad(d.rotation.y), rad(d.rotation.z)));
      const box = new THREE.Box3();
      const m = new THREE.Matrix4();
      const v = new THREE.Vector3();

      root.traverse((o) => {
        if (!o.isMesh || !o.geometry) return;
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        const b = o.geometry.boundingBox;
        m.multiplyMatrices(inv, o.matrixWorld);
        for (let i = 0; i < 8; i++) {
          v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z)
            .applyMatrix4(m)
            .applyQuaternion(q);
          box.expandByPoint(v);
        }
      });
      if (box.isEmpty()) return;

      const size = box.getSize(new THREE.Vector3());
      const c = box.getCenter(new THREE.Vector3());
      const s = d.size / Math.max(size.x, size.y, size.z);

      obj.quaternion.copy(q);
      obj.scale.setScalar(s);
      obj.position.set(-c.x * s, -box.min.y * s + d.lift, -c.z * s);
    }
  });

  /* ------------------------------------------------------------------
     Mulai setelah halaman dan scene siap
  ------------------------------------------------------------------ */
  document.addEventListener('DOMContentLoaded', () => {
    const scene = $('a-scene');
    buildUI();
    if (scene.hasLoaded) start(scene);
    else scene.addEventListener('loaded', () => start(scene));
  });

  /* ------------------------------------------------------------------
     Antarmuka (dibuat lewat JS agar dipakai bersama oleh kedua halaman)
  ------------------------------------------------------------------ */
  function buildUI() {
    const root = document.createElement('div');
    root.className = 'ui-root';
    root.innerHTML =
      '<header class="topbar">' +
        '<a class="btn" href="index.html">&lsaquo; Beranda</a>' +
        '<div class="status" id="status" data-state="search"></div>' +
        '<button class="btn" id="btn-reset" type="button">Reset</button>' +
      '</header>' +
      '<div class="pins attn" id="pins"></div>' +
      '<div class="toast" id="toast"></div>' +
      '<div class="hint" id="hint"></div>' +
      '<section class="sheet" id="sheet" aria-live="polite"></section>' +
      '<nav class="chips" id="chips" aria-label="Daftar komponen"></nav>' +
      '<div class="loading" id="loading"><div class="spinner"></div><p>Memuat model 3D&hellip;</p></div>';
    if (CALIB) {
      root.insertAdjacentHTML('beforeend',
        '<aside class="calib" id="calib">' +
          '<strong>Mode kalibrasi</strong>' +
          '<p id="calib-msg">Pilih nama komponen di bawah, lalu ketuk bagian yang sesuai pada model.</p>' +
          '<textarea id="calib-out" rows="5" readonly></textarea>' +
          '<button class="btn gold" id="calib-copy" type="button">Salin posisi</button>' +
        '</aside>');
    }
    document.body.appendChild(root);
  }

  function start(scene) {
    const THREE = AFRAME.THREE;
    const H = CFG.hotspots;
    const marker = $('#marker');
    const pivot = $('#pivot');
    const board = $('#board');
    const pinsEl = $('#pins');
    const chipsEl = $('#chips');
    const sheet = $('#sheet');
    const statusEl = $('#status');
    const toastEl = $('#toast');
    const hintEl = $('#hint');
    const loadingEl = $('#loading');

    let modelReady = false;
    let active = null;
    let calibTarget = null;
    let scale = 1;
    let firstFound = false;
    let toastTimer = 0;
    const pos = {};
    const anchors = {};
    const pinEls = {};
    const chipEls = {};

    /* ---------- Hotspot: titik 3D, tombol pin, dan chip ---------- */
    H.forEach((h, i) => {
      pos[h.id] = h.position.slice();
      const a = new THREE.Object3D();
      a.position.fromArray(h.position);
      pivot.object3D.add(a);
      anchors[h.id] = a;

      const pin = document.createElement('button');
      pin.type = 'button';
      pin.className = 'pin';
      pin.style.setProperty('--c', h.color);
      pin.setAttribute('aria-label', h.name);
      pin.innerHTML = '<b>' + (i + 1) + '</b><span class="pin-label">' + esc(h.short) + '</span>';
      pin.addEventListener('click', () => select(h.id));
      pinsEl.appendChild(pin);
      pinEls[h.id] = pin;

      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'chip';
      chip.style.setProperty('--c', h.color);
      chip.innerHTML = '<b>' + (i + 1) + '</b>' + esc(h.short);
      chip.addEventListener('click', () => select(h.id));
      chipsEl.appendChild(chip);
      chipEls[h.id] = chip;
    });

    /* ---------- Model ---------- */
    board.setAttribute('fit-model', {
      size: CFG.model.size,
      rotation: { x: CFG.model.rotation[0], y: CFG.model.rotation[1], z: CFG.model.rotation[2] },
      lift: CFG.model.lift
    });
    board.addEventListener('model-loaded', () => { modelReady = true; loadingEl.classList.add('done'); });
    board.addEventListener('model-error', () => {
      // Model tidak ditemukan: tampilkan papan sementara agar AR tetap bisa diuji.
      const geo = new THREE.BoxGeometry(1, 0.04, 0.8);
      const mat = new THREE.MeshStandardMaterial({ color: 0x1f7a52, roughness: 0.6 });
      board.setObject3D('mesh', new THREE.Mesh(geo, mat));
      board.components['fit-model'].fit();
      modelReady = true;
      loadingEl.classList.add('done');
      toast('Model ' + CFG.model.url + ' tidak ditemukan. Menampilkan papan sementara.', 9000, true);
    });
    board.setAttribute('gltf-model', 'url(' + CFG.model.url + ')');

    /* ---------- Status, toast, hint ---------- */
    function setStatus(state, text) { statusEl.setAttribute('data-state', state); statusEl.textContent = text; }
    function toast(text, ms, isError) {
      toastEl.textContent = text;
      toastEl.classList.toggle('error', !!isError);
      toastEl.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toastEl.classList.remove('show'), ms || 4500);
    }
    function showHint(html) { hintEl.innerHTML = html; hintEl.classList.add('show'); }
    function hideHint() { hintEl.classList.remove('show'); }

    if (MODE === 'ar') {
      marker.object3D.visible = false;
      setStatus('search', 'Arahkan kamera ke marker');
      if (!window.isSecureContext) {
        showHint('<h2>Kamera butuh HTTPS</h2><p>Halaman ini dibuka lewat alamat tidak aman, jadi browser memblokir kamera. Buka lewat alamat <b>https://</b>, atau coba <a href="viewer.html">mode 3D tanpa kamera</a>.</p>');
      } else {
        showHint('<h2>Arahkan kamera ke marker</h2><p>Marker ada di halaman <a href="index.html">Beranda</a>. Buka di layar lain atau cetak, lalu tahan kamera tegak lurus ke arahnya.</p>');
      }
      window.addEventListener('camera-error', () => {
        setStatus('error', 'Kamera tidak aktif');
        showHint('<h2>Kamera tidak bisa dipakai</h2><p>Izinkan akses kamera pada pengaturan browser, lalu muat ulang halaman. Atau coba <a href="viewer.html">mode 3D tanpa kamera</a>.</p>');
      });
    } else {
      setStatus('viewer', 'Mode 3D, tanpa kamera');
      fitViewerCamera();
      window.addEventListener('resize', fitViewerCamera);
    }

    function fitViewerCamera() {
      const cam = $('#viewer-cam');
      if (!cam) return;
      const aspect = window.innerWidth / window.innerHeight;
      const t = Math.tan(rad(22.5));
      const dist = 0.72 / (t * Math.min(1, aspect));
      cam.object3D.position.set(0, dist * 0.616, dist * 0.788);
    }

    /* ---------- Pilih hotspot dan panel informasi ---------- */
    function select(id) {
      pinsEl.classList.remove('attn');
      H.forEach((h) => {
        pinEls[h.id].classList.toggle('active', h.id === id);
        chipEls[h.id].classList.toggle('active', h.id === id);
      });
      chipEls[id].scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });

      if (CALIB) {
        calibTarget = id;
        const h = H.find((x) => x.id === id);
        $('#calib-msg').textContent = 'Sekarang ketuk bagian "' + h.name + '" pada model.';
        return;
      }

      active = id;
      const i = H.findIndex((x) => x.id === id);
      const h = H[i];
      const rows = (h.facts || []).map((f) => '<dt>' + esc(f[0]) + '</dt><dd>' + esc(f[1]) + '</dd>').join('');
      sheet.style.setProperty('--c', h.color);
      sheet.innerHTML =
        '<div class="sheet-head"><span class="dot"></span><h2>' + esc(h.name) + '</h2>' +
        '<button class="x" type="button" aria-label="Tutup">&times;</button></div>' +
        '<p>' + esc(h.summary) + '</p>' +
        (rows ? '<dl>' + rows + '</dl>' : '') +
        '<div class="sheet-nav"><button type="button" data-d="-1">&lsaquo; Sebelumnya</button>' +
        '<button type="button" data-d="1">Berikutnya &rsaquo;</button></div>';
      sheet.classList.add('open');
      sheet.scrollTop = 0;
      sheet.querySelector('.x').addEventListener('click', closeSheet);
      sheet.querySelectorAll('[data-d]').forEach((b) => b.addEventListener('click', () => {
        const n = (i + Number(b.getAttribute('data-d')) + H.length) % H.length;
        select(H[n].id);
      }));
    }
    function closeSheet() {
      active = null;
      sheet.classList.remove('open');
      H.forEach((h) => { pinEls[h.id].classList.remove('active'); chipEls[h.id].classList.remove('active'); });
    }

    /* ---------- Posisi pin di layar (proyeksi 3D ke 2D) ---------- */
    const v = new THREE.Vector3();
    function updatePins(visible) {
      const cam = scene.camera;
      const canvas = scene.canvas;
      const show = visible && modelReady && cam && canvas;
      pinsEl.classList.toggle('off', !show);
      if (!show) return;
      const r = canvas.getBoundingClientRect();
      cam.updateMatrixWorld();
      H.forEach((h) => {
        const a = anchors[h.id];
        a.updateWorldMatrix(true, false);
        a.getWorldPosition(v).project(cam);
        const pin = pinEls[h.id];
        if (v.z > 1) { pin.style.display = 'none'; return; }
        pin.style.display = '';
        const x = r.left + (v.x * 0.5 + 0.5) * r.width;
        const y = r.top + (-v.y * 0.5 + 0.5) * r.height;
        pin.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) translate(-50%,-50%)';
      });
    }

    let wasVisible = null;
    function loop() {
      const visible = MODE === 'viewer' ? true : marker.object3D.visible;
      if (visible !== wasVisible) {
        wasVisible = visible;
        if (MODE === 'ar') {
          if (visible) {
            hideHint();
            setStatus('found', 'Marker terdeteksi');
            if (!firstFound) {
              firstFound = true;
              toast(CALIB ? 'Ketuk komponen di bawah, lalu ketuk lokasinya pada model.' : 'Geser untuk memutar, cubit untuk memperbesar, ketuk titik bernomor untuk info.', 6000);
            }
          } else {
            setStatus('search', 'Marker hilang, arahkan lagi');
            if (!firstFound) showHint(hintEl.innerHTML);
          }
        }
      }
      updatePins(visible);
      requestAnimationFrame(loop);
    }
    if (MODE === 'viewer') {
      toast(CALIB ? 'Pilih komponen di bawah, lalu klik lokasinya pada model.' : 'Geser untuk memutar, gulir atau cubit untuk memperbesar, ketuk titik bernomor untuk info.', 6000);
    }
    requestAnimationFrame(loop);

    /* ---------- Putar dan zoom (1 jari = putar, 2 jari/gulir = zoom) ---------- */
    const pts = new Map();
    let pinchD = 0;
    const isUI = (t) => !!(t.closest && t.closest('button, a, .sheet, .chips, .calib, .topbar'));
    const dist = () => { const p = Array.from(pts.values()); return Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y); };
    const setScale = (s) => { scale = Math.min(3, Math.max(0.4, s)); pivot.object3D.scale.setScalar(scale); };

    window.addEventListener('pointerdown', (e) => {
      if (isUI(e.target)) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: Date.now() });
      if (pts.size === 2) pinchD = dist();
    });
    window.addEventListener('pointermove', (e) => {
      const p = pts.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x;
      p.x = e.clientX; p.y = e.clientY;
      if (pts.size === 1) {
        pivot.object3D.rotation.y += dx * 0.012;
      } else if (pts.size === 2) {
        const d = dist();
        if (pinchD) setScale(scale * (d / pinchD));
        pinchD = d;
      }
    });
    const endPointer = (e) => {
      const p = pts.get(e.pointerId);
      if (!p) return;
      pts.delete(e.pointerId);
      pinchD = 0;
      const moved = Math.hypot(e.clientX - p.sx, e.clientY - p.sy);
      if (CALIB && e.type === 'pointerup' && pts.size === 0 && moved < 8 && Date.now() - p.t < 500) calibTap(e.clientX, e.clientY);
    };
    window.addEventListener('pointerup', endPointer);
    window.addEventListener('pointercancel', endPointer);
    window.addEventListener('wheel', (e) => {
      if (isUI(e.target)) return;
      setScale(scale * (e.deltaY < 0 ? 1.08 : 0.92));
    }, { passive: true });

    $('#btn-reset').addEventListener('click', () => {
      pivot.object3D.rotation.set(0, 0, 0);
      setScale(1);
      closeSheet();
    });

    /* ---------- Mode kalibrasi: ketuk model untuk mendapat koordinat ---------- */
    function updateCalibOut() {
      $('#calib-out').value = H.map((h) => '      position: [' + pos[h.id].join(', ') + ']  // ' + h.id).join('\n');
    }
    function calibTap(cx, cy) {
      const mesh = board.getObject3D('mesh');
      if (!mesh) return;
      const r = scene.canvas.getBoundingClientRect();
      const ndc = new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
      const rc = new THREE.Raycaster();
      rc.setFromCamera(ndc, scene.camera);
      const hit = rc.intersectObject(mesh, true)[0];
      if (!hit) { $('#calib-msg').textContent = 'Ketukan tidak mengenai model. Coba lagi tepat di atas model.'; return; }
      pivot.object3D.updateWorldMatrix(true, false);
      const local = pivot.object3D.worldToLocal(hit.point.clone());
      const p = [local.x, local.y, local.z].map((n) => Math.round(n * 1000) / 1000);
      if (!calibTarget) { $('#calib-msg').textContent = 'Titik ini: [' + p.join(', ') + ']. Pilih komponen di bawah untuk menyimpannya.'; return; }
      pos[calibTarget] = p;
      anchors[calibTarget].position.fromArray(p);
      const h = H.find((x) => x.id === calibTarget);
      $('#calib-msg').textContent = h.name + ' disimpan di [' + p.join(', ') + ']. Pilih komponen lain, atau salin hasilnya.';
      updateCalibOut();
    }
    if (CALIB) {
      updateCalibOut();
      $('#calib-copy').addEventListener('click', () => {
        const ta = $('#calib-out');
        ta.select();
        const done = () => { $('#calib-msg').textContent = 'Tersalin. Tempel ke js/config.js pada masing-masing hotspot.'; };
        if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(ta.value).then(done, () => { document.execCommand('copy'); done(); });
        else { document.execCommand('copy'); done(); }
      });
    }
  }
})();
