// ============================================================
// MASTER ASSETS — Tabel Master Aset, Paginasi, Tambah & Hapus Aset
// ============================================================

// --- TABLE 1 RENDERING ---
function renderTable() {
    const searchVal = safeGetValue('tableSearchInput').toLowerCase().trim();
    const branchVal = safeGetValue('branchSelector', 'ALL');
    const roomVal = safeGetValue('roomFilter', 'ALL');
    const tbody = document.getElementById('assetTableBody');

    if (!tbody) return;
    tbody.innerHTML = '';

    // Ambil ID aset yang sudah terscan berdasarkan cabang aktif di header
    const scopedLogs = branchVal === 'ALL' ? historyLogs : historyLogs.filter(h => {
        const hCabang = String(h.cabang || '');
        return hCabang.startsWith(branchVal) || branchVal.startsWith(hCabang);
    });
    const scannedAssetIds = new Set(scopedLogs.map(h => String(h.assetId || '').trim().toLowerCase()));

    const filtered = assets.filter(item => {
        const itemIdRaw = String(item.id || item["ID Asset"] || "").trim();
        const itemId = itemIdRaw.toLowerCase();
        const itemSub = String(item.subNumber !== undefined && item.subNumber !== null ? item.subNumber : '0').toLowerCase();
        const itemDesc = String(item.deskripsi || '').toLowerCase();
        const itemLoc = String(item.lokasi || '');
        const itemCabang = String(item.cabang || '');

        const matchSearch = itemId.includes(searchVal) ||
                            itemSub.includes(searchVal) ||
                            itemDesc.includes(searchVal) ||
                            itemLoc.toLowerCase().includes(searchVal);
        const matchBranch = branchVal === 'ALL' || itemCabang.startsWith(branchVal) || branchVal.startsWith(itemCabang);
        const matchRoom = roomVal === 'ALL' || itemLoc === roomVal;

        // Filter status berdasarkan kartu KPI dashboard yang diklik
        const isScanned = scannedAssetIds.has(itemId);
        let matchStatus = true;
        if (currentMasterStatusFilter === 'SCANNED') {
            matchStatus = isScanned;
        } else if (currentMasterStatusFilter === 'PENDING') {
            matchStatus = !isScanned;
        }

        return matchSearch && matchBranch && matchRoom && matchStatus;
    });

    const totalPages = Math.ceil(filtered.length / itemsPerPage) || 1;
    if (currentPage > totalPages) currentPage = totalPages;
    if (currentPage < 1) currentPage = 1;

    const startIndex = (currentPage - 1) * itemsPerPage;
    const paginatedItems = filtered.slice(startIndex, startIndex + itemsPerPage);

    if (filtered.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" class="text-center py-8 text-slate-400">
                    <i class="fa-solid fa-box-open text-2xl mb-1 block"></i>
                    Tidak ada data aset ditemukan dari database.
                </td>
            </tr>`;
    } else {
        paginatedItems.forEach(item => {
            const safeId = escapeHtml(item.id);
            const safeSub = escapeHtml(item.subNumber || '0');
            const safeCabang = escapeHtml(item.cabang);
            const safeDesc = escapeHtml(item.deskripsi);
            const safeCap = escapeHtml(item.capitalizedOn || '-');
            const safeLok = escapeHtml(item.lokasi);

            const tr = document.createElement('tr');
            tr.className = "hover:bg-slate-50 transition border-b border-slate-100 text-xs";
            tr.innerHTML = `
                <td class="py-3 px-3 sm:px-4 font-mono font-bold text-slate-900">${safeId}</td>
                <td class="py-3 px-3 sm:px-4 font-mono text-slate-600">${safeSub}</td>
                <td class="py-3 px-3 sm:px-4 text-slate-700 font-semibold">${safeCabang}</td>
                <td class="py-3 px-3 sm:px-4 font-semibold text-slate-800">${safeDesc}</td>
                <td class="py-3 px-3 sm:px-4 text-slate-500 font-mono text-[11px]">${safeCap}</td>
                <td class="py-3 px-3 sm:px-4"><span class="bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded font-mono text-[11px]">${safeLok}</span></td>
                <td class="py-3 px-3 sm:px-4 text-center">
                    <div class="flex items-center justify-center gap-1.5">
                        <!-- Tombol Opname Aman (bebas error kutip ganda) -->
                        <button type="button" data-id="${safeId}" data-sub="${safeSub}" onclick="openOpnameById(this.dataset.id, this.dataset.sub, 'Manual')" class="bg-daihatsu-50 hover:bg-daihatsu-100 text-daihatsu-700 border border-daihatsu-200 px-2.5 py-1 rounded-lg text-xs font-bold transition inline-flex items-center gap-1 shadow-2xs">
                            <i class="fa-solid fa-clipboard-check"></i>
                            <span>Opname</span>
                        </button>
                        
                        <!-- Tombol Hapus Aset dari Master & Database -->
                        <button type="button" data-id="${safeId}" data-sub="${safeSub}" onclick="deleteMasterAsset(this.dataset.id, this.dataset.sub)" class="px-2 py-1 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg text-xs font-bold transition flex items-center justify-center" title="Hapus Aset">
                            <i class="fa-solid fa-trash-can"></i>
                        </button>
                    </div>
                </td>
            `;
            tbody.appendChild(tr);
        });
    }

    const startCount = filtered.length === 0 ? 0 : startIndex + 1;
    const endCount = Math.min(startIndex + itemsPerPage, filtered.length);
    safeSetText('tableCountSummary', `Menampilkan ${startCount}-${endCount} dari total ${filtered.length} aset`);

    renderPaginationControls(totalPages);
}

function renderPaginationControls(totalPages) {
    const container = document.getElementById('paginationControls');
    if (!container) return;

    if (totalPages <= 1) {
        container.innerHTML = '';
        return;
    }

    let html = `
        <button onclick="changePage(${currentPage - 1})" ${currentPage === 1 ? 'disabled' : ''} class="px-2.5 py-1 text-xs rounded-lg border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 text-slate-700 font-semibold transition">
            <i class="fa-solid fa-chevron-left text-[10px]"></i>
        </button>
    `;

    let startPage = Math.max(1, currentPage - 1);
    let endPage = Math.min(totalPages, startPage + 2);
    if (endPage - startPage < 2) startPage = Math.max(1, endPage - 2);

    for (let p = startPage; p <= endPage; p++) {
        if (p === currentPage) {
            html += `<button class="px-2.5 py-1 text-xs rounded-lg bg-astra-600 text-white font-bold transition">${p}</button>`;
        } else {
            html += `<button onclick="changePage(${p})" class="px-2.5 py-1 text-xs rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-semibold transition">${p}</button>`;
        }
    }

    html += `
        <button onclick="changePage(${currentPage + 1})" ${currentPage === totalPages ? 'disabled' : ''} class="px-2.5 py-1 text-xs rounded-lg border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 text-slate-700 font-semibold transition">
            <i class="fa-solid fa-chevron-right text-[10px]"></i>
        </button>
    `;

    container.innerHTML = html;
}

function changePage(page) {
    currentPage = page;
    renderTable();
}

function resetPageAndRender() {
    currentPage = 1;
    renderTable();
}

function populateRoomFilterDropdown() {
    const selectEl = document.getElementById('roomFilter');
    if (!selectEl) return;

    const currentSelected = selectEl.value;
    const uniqueRooms = [...new Set(assets.map(a => String(a.lokasi || "").trim().toUpperCase()))].filter(Boolean);
    uniqueRooms.sort();

    let html = '<option value="ALL">Semua Ruangan</option>';
    uniqueRooms.forEach(room => {
        html += `<option value="${room}">${room}</option>`;
    });

    selectEl.innerHTML = html;

    if (uniqueRooms.includes(currentSelected)) {
        selectEl.value = currentSelected;
    }
}

function openAddAssetModal() {
    const modal = document.getElementById('addAssetModal');
    if (modal) modal.classList.remove('hidden');
}

function closeAddAssetModal() {
    const modal = document.getElementById('addAssetModal');
    if (modal) modal.classList.add('hidden');
}

function saveNewAsset(e) {
    e.preventDefault();
    if (!requireAuthSession()) return;
    const id = safeGetValue('newAssetId').trim();
    const sub = safeGetValue('newAssetSubNumber', '0').trim();
    const cabang = safeGetValue('newAssetCabang').trim();
    const desc = safeGetValue('newAssetDesc').trim();
    const cap = safeGetValue('newAssetCapitalized').trim();
    const room = safeGetValue('newAssetRoom').trim().toUpperCase();

    if (!id || !desc || !room) {
        showToast('Input Tidak Lengkap', 'ID Asset, Deskripsi, dan Room wajib diisi.', 'warning');
        return;
    }

    showToast('Menyimpan...', 'Menambahkan aset baru ke database...', 'info');

    const newAsset = {
        id: id,
        subNumber: sub || '0',
        cabang: cabang,
        deskripsi: desc,
        capitalizedOn: cap || '-',
        lokasi: room
    };

    // Kirim ke database lewat Proxy Vercel
    fetch(PROXY_API_URL, {
        method: 'POST',
        headers: getAuthHeaders(true),
        body: JSON.stringify({
            action: "addMasterAsset",
            data: newAsset
        })
    })
    .then(res => {
        if (handleUnauthorizedResponse(res.status)) return null;
        return res.json();
    })
    .then(res => {
        if (!res) return;
        if (res.status === "success") {
            // Hapus duplikat dari array lokal jika sempat tersisa, lalu tambahkan yang baru
            assets = assets.filter(a => !(String(a.id) === String(id) && String(a.subNumber || '0') === String(sub || '0')));
            assets.unshift(newAsset);
            
            closeAddAssetModal();
            showToast('Berhasil Ditambahkan!', `Aset ${id} berhasil tersimpan ke Google Spreadsheet.`, 'success');

            renderKPIs();
            renderTable();
            renderRecapView();

            document.getElementById('newAssetId').value = '';
            document.getElementById('newAssetDesc').value = '';
            document.getElementById('newAssetRoom').value = '';
        } else {
            showToast('Gagal Simpan', res.message || 'Server gagal menambahkan aset.', 'warning');
        }
    })
    .catch(err => {
        console.error("Add Asset Error:", err);
        showToast('Koneksi Gagal', 'Tidak dapat terhubung ke server.', 'warning');
    });
}

function deleteMasterAsset(assetId, subNumber) {
    if (!requireAuthSession()) return;
    askConfirm(
        'Hapus Aset dari Database',
        `Apakah Anda yakin ingin menghapus Aset ID ${assetId} (Sub: ${subNumber})? Data akan terhapus permanen dari Google Spreadsheet.`,
        () => {
            showToast('Menghapus...', 'Menghapus aset dari database...', 'info');

            // Kirim request POST ke Proxy Vercel
            fetch(PROXY_API_URL, {
                method: 'POST',
                headers: getAuthHeaders(true),
                body: JSON.stringify({
                    action: "deleteMasterAsset",
                    assetId: assetId,
                    subNumber: subNumber
                })
            })
            .then(res => {
                if (handleUnauthorizedResponse(res.status)) return null;
                return res.json();
            })
            .then(res => {
                if (!res) return;
                if (res.status === "success") {
                    // Hapus dari array lokal setelah database sukses menghapusnya
                    assets = assets.filter(a => {
                        let idMatch = String(a.id || a["ID Asset"] || "").trim() === String(assetId).trim();
                        let subMatch = String(a.subNumber !== undefined ? a.subNumber : (a["Sub-Number"] !== undefined ? a["Sub-Number"] : "0")).trim() === String(subNumber || "0").trim();
                        return !(idMatch && subMatch);
                    });

                    renderTable();
                    renderKPIs();
                    
                    showToast('Berhasil Dihapus!', `Aset ${assetId} telah dihapus permanen dari Google Spreadsheet.`, 'success');
                } else {
                    showToast('Gagal Hapus', res.message || 'Server gagal menghapus data dari database.', 'warning');
                }
            })
            .catch(err => {
                console.error("Delete Master Error:", err);
                showToast('Koneksi Gagal', 'Tidak dapat terhubung ke server untuk menghapus aset.', 'warning');
            });
        }
    );
}
