const ICON_PACK_CATALOG = [
  { id: 'gaya-hidup', name: 'Gaya Hidup & Hobi', count: 10, desc: 'Olahraga, musik, game, skincare, fashion, streaming, dan gadget.', file: 'assets/icon-packs/gaya-hidup.json', preview: ['i-cat-ticket', 'i-cat-coffee', 'i-cat-bag', 'i-cat-book'] },
  { id: 'rumah-tangga', name: 'Rumah & Tagihan', count: 10, desc: 'Listrik, air, WiFi, pulsa, laundry, perabot, gas, dan tol.', file: 'assets/icon-packs/rumah-tangga.json', preview: ['i-cat-home', 'i-cat-fuel', 'i-cat-building', 'i-cat-tag'] },
  { id: 'bisnis-aset', name: 'Keuangan & Usaha', count: 10, desc: 'Saham, emas, toko, proyek, asuransi, donasi, paket, dan hotel.', file: 'assets/icon-packs/bisnis-aset.json', preview: ['i-cat-salary', 'i-cat-vault', 'i-cat-gift', 'i-cat-plane'] },
  { id: 'keluarga-anabul', name: 'Keluarga & Anabul', count: 8, desc: 'Susu anak, mainan, sekolah, makanan anabul, grooming, dan pasangan.', file: 'assets/icon-packs/keluarga-anabul.json', preview: ['i-cat-baby', 'i-cat-paw', 'i-cat-heart', 'i-cat-cart'] }
];

const ICON_PACKS_STORAGE_KEY = 'pawketDownloadedIconPacks_v1';

function getInstalledIconPacks() {
  try {
    const parsed = JSON.parse(localStorage.getItem(ICON_PACKS_STORAGE_KEY) || '{}');
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (_) { return {}; }
}

function saveInstalledIconPacks(packsMap) {
  try { localStorage.setItem(ICON_PACKS_STORAGE_KEY, JSON.stringify(packsMap)); } catch (_) {}
}

function injectIconPackIntoDom(packObj) {
  if (!packObj || !Array.isArray(packObj.icons)) return;
  const sprite = document.getElementById('pawketIconSprite') || document.querySelector('svg[width="0"]');
  if (!sprite) return;
  const svgNS = 'http://www.w3.org/2000/svg';
  packObj.icons.forEach(ic => {
    if (!ic?.id || !ic?.markup || !/^i-[a-z0-9-]+$/i.test(ic.id)) return;
    if (!document.getElementById(ic.id)) {
      const sym = document.createElementNS(svgNS, 'symbol');
      sym.setAttribute('id', ic.id);
      sym.setAttribute('viewBox', '0 0 24 24');
      sym.innerHTML = ic.markup;
      sprite.appendChild(sym);
    }
    if (!VALID_CAT_ICON_IDS.has(ic.id)) {
      VALID_CAT_ICON_IDS.add(ic.id);
      CATEGORY_ICON_OPTIONS.push({ id: ic.id, label: ic.label || ic.id, packId: packObj.id });
    }
  });
}

function restoreInstalledIconPacks() {
  const installed = getInstalledIconPacks();
  Object.values(installed).forEach(pack => injectIconPackIntoDom(pack));
}

function openIconPacksModal() {
  renderIconPacksModal();
  openModalDialog('iconPacksModal', closeIconPacksModal);
}

function closeIconPacksModal() {
  closeModalDialog('iconPacksModal');
}

function renderIconPacksModal() {
  const listEl = document.getElementById('iconPacksList');
  if (!listEl) return;
  const installed = getInstalledIconPacks();
  const totalInstalledIcons = Object.values(installed).reduce((a, p) => a + (p.icons?.length || 0), 0);
  const summaryEl = document.getElementById('iconPacksSummary');
  if (summaryEl) {
    summaryEl.innerText = totalInstalledIcons > 0
      ? `${17 + totalInstalledIcons} ikon siap dipakai (${Object.keys(installed).length} paket terpasang).`
      : '17 ikon bawaan aktif. Unduh paket tambahan agar pilihan ikon kategori lebih lengkap.';
  }

  listEl.innerHTML = ICON_PACK_CATALOG.map(meta => {
    const pack = installed[meta.id];
    const isInstalled = Boolean(pack);
    const previewHtml = isInstalled
      ? (pack.icons || []).slice(0, 6).map(ic => `<span class="pack-preview-ico" title="${escapeHtml(ic.label)}">${svgIcon(ic.id, 'ico ico-sm')}</span>`).join('')
      : meta.preview.map(id => `<span class="pack-preview-ico">${svgIcon(id, 'ico ico-sm')}</span>`).join('');

    return `
      <div class="pack-card">
        <div class="pack-card-top">
          <div style="min-width:0">
            <p style="font-weight:900;font-size:.94rem">${escapeHtml(meta.name)}</p>
            <p class="small muted">${escapeHtml(meta.desc)}</p>
          </div>
          <span class="trx-pill" style="flex-shrink:0">${meta.count} ikon</span>
        </div>
        <div class="pack-preview-row" aria-hidden="true">${previewHtml}</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          ${isInstalled
            ? `<span class="pack-installed-badge" role="status">${svgIcon('i-check', 'ico ico-sm')}<span>Terpasang</span></span>
               <button type="button" onclick="hapusPaketIkon('${meta.id}')" class="btn btn-sm txt-err">Hapus</button>`
            : `<button type="button" id="btnDlPack_${meta.id}" onclick="unduhPaketIkon('${meta.id}')" class="btn btn-primary btn-sm" style="flex:1">${svgIcon('i-download', 'ico ico-sm')}<span>Unduh Paket</span></button>`}
        </div>
      </div>
    `;
  }).join('');

  renderAssignCategoryIconSection();
}

async function unduhPaketIkon(packId) {
  const meta = ICON_PACK_CATALOG.find(p => p.id === packId);
  if (!meta) return;
  const btn = document.getElementById(`btnDlPack_${packId}`);
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = `${spinnerIcon('ico ico-sm spin')}<span>Mengunduh...</span>`;
  }
  try {
    const res = await fetch(meta.file);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const packObj = await res.json();
    if (!packObj || !Array.isArray(packObj.icons) || packObj.icons.length === 0) {
      throw new Error('Format paket ikon tidak valid.');
    }
    const installed = getInstalledIconPacks();
    installed[meta.id] = packObj;
    saveInstalledIconPacks(installed);
    injectIconPackIntoDom(packObj);
    showToast(`Paket "${meta.name}" (+${packObj.icons.length} ikon) berhasil diunduh.`, 'success');
    renderIconPacksModal();
    if (typeof renderAddMasterIconPicker === 'function') renderAddMasterIconPicker(selectedMasterIconId);
  } catch (_) {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = `${svgIcon('i-download', 'ico ico-sm')}<span>Unduh Paket</span>`;
    }
    showToast('Gagal mengunduh paket ikon. Pastikan file paket tersedia dan koneksi stabil.', 'error');
  }
}

function hapusPaketIkon(packId) {
  const installed = getInstalledIconPacks();
  const target = installed[packId];
  if (!target) return;
  const removedIds = new Set((target.icons || []).map(ic => ic.id));
  delete installed[packId];
  saveInstalledIconPacks(installed);

  for (let i = CATEGORY_ICON_OPTIONS.length - 1; i >= 0; i--) {
    if (removedIds.has(CATEGORY_ICON_OPTIONS[i].id)) CATEGORY_ICON_OPTIONS.splice(i, 1);
  }
  removedIds.forEach(id => {
    VALID_CAT_ICON_IDS.delete(id);
    const sym = document.getElementById(id);
    if (sym) sym.remove();
  });

  showToast(`Paket "${target.name}" dihapus.`, 'info');
  renderIconPacksModal();
  if (typeof renderAddMasterIconPicker === 'function') renderAddMasterIconPicker('i-cat-tag');
  if (typeof renderKategori === 'function') {
    if (tipeAktif === 'Tabungan') renderKategoriTabungan();
    else renderKategori();
  }
}

function renderAssignCategoryIconSection() {
  const sel = document.getElementById('assignCatSelect');
  const grid = document.getElementById('assignCatIconGrid');
  if (!sel || !grid) return;
  const allCats = [...new Set([
    ...(listKategori.keluar || []),
    ...(listKategori.masuk || []),
    ...(listKategori.tabungan || [])
  ].map(c => stripCategoryEmoji(c) || c).filter(Boolean))];
  if (allCats.length === 0) {
    sel.innerHTML = '<option value="">Belum ada kategori</option>';
    grid.innerHTML = '';
    return;
  }
  const prevVal = sel.value;
  sel.innerHTML = allCats.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
  if (prevVal && allCats.includes(prevVal)) sel.value = prevVal;
  renderAssignCatIconButtons();
}

function renderAssignCatIconButtons() {
  const sel = document.getElementById('assignCatSelect');
  const grid = document.getElementById('assignCatIconGrid');
  if (!sel || !grid || !sel.value) return;
  const curIcon = getCategoryIconId(sel.value);
  grid.innerHTML = CATEGORY_ICON_OPTIONS.map(opt => `
    <button type="button" class="icon-pick-btn" data-icon="${opt.id}" onclick="terapkanIkonKeKategori('${opt.id}')" aria-pressed="${String(opt.id === curIcon)}" aria-label="${escapeHtml(opt.label)}" title="${escapeHtml(opt.label)}">
      ${svgIcon(opt.id, 'ico')}
    </button>
  `).join('');
}

function terapkanIkonKeKategori(iconId) {
  const sel = document.getElementById('assignCatSelect');
  if (!sel || !sel.value) return;
  saveCategoryIconPref(sel.value, iconId);
  renderAssignCatIconButtons();
  if (tipeAktif === 'Tabungan') renderKategoriTabungan();
  else renderKategori();
  if (typeof renderKategoriDanBudget === 'function') renderKategoriDanBudget();
  showToast(`Ikon "${sel.value}" berhasil diperbarui.`, 'success');
}
