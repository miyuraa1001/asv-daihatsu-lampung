// ============================================================
// OPNAME VERIFICATION — Modal Opname, Foto Bukti, & Simpan Log
// ============================================================

// --- OPNAME MODAL ACTIONS ---
function openOpnameModal(assetObj, method) {
    const activeUser = localStorage.getItem('asv_active_user');
    if (!activeUser) {
        showToast('Login Diperlukan', 'Silakan masuk/login terlebih dahulu untuk melakukan verifikasi aset.', 'warning');
        openLoginModal();
        return;
    }

    activeOpnameAsset = assetObj;
    
    let detectedMethod = method || (window.isLastOpnameManual ? 'Manual' : 'Scan');
    activeOpnameMethod = String(detectedMethod).trim();
    activeEvidencePhoto = null;

    safeSetText('opnameModalDeskripsi', assetObj.deskripsi);
    safeSetText('opnameModalNomorSub', `${assetObj.id} ${assetObj.subNumber || '0'}`);
    safeSetText('opnameModalCabang', `${assetObj.cabang} - ${branchNames[assetObj.cabang] || ''}`);
    safeSetText('opnameModalLokasiSAP', assetObj.lokasi);

    const lokasiInput = document.getElementById('opnameInputLokasiActual');
    if (lokasiInput) lokasiInput.value = assetObj.lokasi;

    const isManual = activeOpnameMethod.toLowerCase().includes('manual');
    const finalMethodText = isManual ? 'Manual' : 'Scan';

    // Set nilai ke ID yang baru
    const metodeInput = document.getElementById('opnameModalInputMetodeFinal');
    if (metodeInput) {
        metodeInput.value = finalMethodText;
    }

    window.isLastOpnameManual = false;

    clearEvidencePhoto();
    toggleAttachmentHighlight();

    const modal = document.getElementById('opnameModal');
    if (modal) {
        modal.classList.remove('hidden');
    }
}

function closeOpnameModal() {
    const modal = document.getElementById('opnameModal');
    if (modal) modal.classList.add('hidden');
    activeOpnameAsset = null;
}

function toggleAttachmentHighlight() {
    const statusAset = safeGetValue('opnameInputStatusAset');
    const statusLabel = safeGetValue('opnameInputStatusLabel');
    const box = document.getElementById('temuanAttachmentBox');
    const badge = document.getElementById('temuanBadge');

    // Foto wajib HANYA jika status aset rusak atau label rusak. 
    // Jika "Hilang / Tidak Ditemukan" atau "Tidak Ada" label, foto bersifat opsional karena fisiknya tidak ada.
    const isAsetRusak = (statusAset === 'Rusak Ringan' || statusAset === 'Rusak Berat');
    const isLabelRusak = (statusLabel === 'Rusak'); // Sesuai pilihan "Rusak / Sobek / Pudar"
    const isWajibFoto = isAsetRusak || isLabelRusak;

    if (box && badge) {
        if (isWajibFoto) {
            box.className = "border-2 border-dashed border-rose-300 rounded-xl p-3 sm:p-4 bg-rose-50/60 transition space-y-2";
            badge.innerText = "Wajib Dilampirkan";
            badge.className = "text-[9px] font-bold text-rose-700 bg-rose-200 px-2 py-0.5 rounded-full";
        } else {
            box.className = "border border-dashed border-slate-300 rounded-xl p-3 sm:p-4 bg-slate-50 transition space-y-2";
            badge.innerText = "Opsional";
            badge.className = "text-[9px] font-bold text-slate-500 bg-slate-200 px-2 py-0.5 rounded-full";
        }
    }
}

function handleEvidencePhoto(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function (e) {
        activeEvidencePhoto = e.target.result;
        const previewImg = document.getElementById('temuanPreviewImg');
        const previewContainer = document.getElementById('temuanPreviewContainer');
        const btnRemove = document.getElementById('btnRemoveFoto');

        if (previewImg) previewImg.src = activeEvidencePhoto;
        if (previewContainer) previewContainer.classList.remove('hidden');
        if (btnRemove) btnRemove.classList.remove('hidden');

        showToast('Foto Terlampir', 'Foto bukti temuan berhasil dimuat.', 'success');
    };
    reader.readAsDataURL(file);
}

function handleCompressedPhoto(event) {
    const file = event.target.files[0];
    if (!file) return;

    showToast('Memproses Foto', 'Mengompres ukuran foto agar hemat Google Drive...', 'info');

    const reader = new FileReader();
    reader.onload = function (e) {
        const img = new Image();
        img.src = e.target.result;
        img.onload = function () {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');

            const MAX_WIDTH = 600;
            const MAX_HEIGHT = 600;
            let width = img.width;
            let height = img.height;

            if (width > height) {
                if (width > MAX_WIDTH) {
                    height *= MAX_WIDTH / width;
                    width = MAX_WIDTH;
                }
            } else {
                if (height > MAX_HEIGHT) {
                    width *= MAX_HEIGHT / height;
                    height = MAX_HEIGHT;
                }
            }

            canvas.width = width;
            canvas.height = height;
            ctx.drawImage(img, 0, 0, width, height);

            const compressedBase64 = canvas.toDataURL('image/jpeg', 0.6);
            activeEvidencePhoto = compressedBase64;
            const sizeInKb = Math.round((compressedBase64.length * 3) / 4 / 1024);

            const previewImg = document.getElementById('temuanPreviewImg');
            const previewContainer = document.getElementById('temuanPreviewContainer');
            const btnRemove = document.getElementById('btnRemoveFoto');
            const sizeInfo = document.getElementById('photoSizeInfo');

            if (previewImg) previewImg.src = compressedBase64;
            if (previewContainer) previewContainer.classList.remove('hidden');
            if (btnRemove) btnRemove.classList.remove('hidden');
            if (sizeInfo) sizeInfo.innerText = `Ukuran: ~${sizeInKb} KB (Sangat Hemat)`;

            showToast('Berhasil', `Foto berhasil dikompres (~${sizeInKb} KB).`, 'success');
        };
    };
    reader.readAsDataURL(file);
}

function clearEvidencePhoto() {
    activeEvidencePhoto = null;
    const cameraInput = document.getElementById('opnameCameraInput');
    if (cameraInput) cameraInput.value = "";
    const legacyInput = document.getElementById('opnameFotoInput');
    if (legacyInput) legacyInput.value = "";
    const previewContainer = document.getElementById('temuanPreviewContainer');
    if (previewContainer) previewContainer.classList.add('hidden');
    const btnRemove = document.getElementById('btnRemoveFoto');
    if (btnRemove) btnRemove.classList.add('hidden');
}

function viewPhotoDetail(src) {
    if (!src) return;
    const modal = document.getElementById('photoViewModal');
    const img = document.getElementById('photoViewImg');
    const downloadBtn = document.getElementById('downloadPhotoBtn');
    
    if (modal && img) {
        img.src = src;
        if (downloadBtn) {
            downloadBtn.href = src; // Mengatur link sumber download sesuai gambar aktif
            // Berikan nama file otomatis berdasarkan waktu agar unik
            downloadBtn.download = `Temuan_Aset_${new Date().getTime()}.jpg`;
        }
        modal.classList.remove('hidden');
    }
}

function closePhotoDetail() {
    const modal = document.getElementById('photoViewModal');
    if (modal) modal.classList.add('hidden');
}

function saveOpnameVerification() {
    if (!activeOpnameAsset) {
        showToast('Gagal Simpan', 'Data aset tidak valid atau belum dipilih.', 'error');
        return;
    }

    const currentAssetId = String(activeOpnameAsset.id || activeOpnameAsset["ID Asset"] || "").trim();
    const currentSubNumber = String(activeOpnameAsset.subNumber || activeOpnameAsset["Sub-Number"] || "0").trim();

    const statusAset = safeGetValue('opnameInputStatusAset', 'Baik');
    const statusLabel = safeGetValue('opnameInputStatusLabel', 'Baik');
    const keterangan = safeGetValue('opnameInputKeterangan', '').trim();

    const isAsetRusak = (statusAset === 'Rusak Ringan' || statusAset === 'Rusak Berat');
    const isLabelRusak = (statusLabel === 'Rusak'); 
    const isWajibFoto = isAsetRusak || isLabelRusak;

    if (isWajibFoto) {
        if (!activeEvidencePhoto && !keterangan) {
            playBeepSound('error');
            showToast('Foto & Keterangan Wajib!', 'Kondisi aset atau label rusak. Harap lampirkan foto dan keterangan.', 'warning');
            return;
        }
        if (!activeEvidencePhoto) {
            playBeepSound('error');
            showToast('Foto Bukti Wajib!', 'Silakan ambil foto bukti kerusakan terlebih dahulu.', 'warning');
            return;
        }
        if (!keterangan) {
            playBeepSound('error');
            showToast('Keterangan Wajib!', 'Harap isi kolom keterangan tambahan.', 'warning');
            document.getElementById('opnameInputKeterangan').focus();
            return;
        }
    }

    const alreadyScanned = historyLogs.some(h => {
        let hId = String(h.assetId || "").trim();
        let hSub = String(h.subNumber || "0").trim();
        return hId.toLowerCase() === currentAssetId.toLowerCase() && hSub.toLowerCase() === currentSubNumber.toLowerCase();
    });

    if (alreadyScanned) {
        closeOpnameModal();
        showToast('Aset Sudah Discan!', `Aset ID ${currentAssetId} sudah tercatat dalam riwayat.`, 'warning');
        playBeepSound('error');
        return;
    }

    const saveBtn = document.querySelector('button[onclick="saveOpnameVerification()"]');
    if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.innerHTML = `<i class="fa-solid fa-spinner animate-spin mr-1"></i> Menyimpan ke Database...`;
    }

    showToast('Menyimpan...', 'Mengirim data ke database...', 'info');

    const now = new Date();
    const dateStr = now.toLocaleDateString('id-ID', { day: '2-digit', month: '2-digit', year: 'numeric' }).replace(/\//g, '.');
    const timeStr = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

    const lokasiActual = safeGetValue('opnameInputLokasiActual', activeOpnameAsset.lokasi).trim();
    
    // Perbaikan: Ambil dari ID yang benar (opnameModalInputMetodeFinal)
    const metodeInputEl = document.getElementById('opnameModalInputMetodeFinal');
    let metode = (metodeInputEl && metodeInputEl.value.trim()) ? metodeInputEl.value.trim() : (activeOpnameMethod || 'Scan');
    metode = metode.toLowerCase().includes('manual') ? 'Manual' : 'Scan';

    const newHistoryLog = {
        tanggalScan: dateStr,
        assetId: currentAssetId,
        subNumber: currentSubNumber,
        cabang: activeOpnameAsset.cabang || "",
        deskripsi: activeOpnameAsset.deskripsi || "",
        lokasiSap: activeOpnameAsset.lokasi || "",
        lokasiOpname: lokasiActual,
        waktuScan: timeStr,
        statusAset: statusAset,
        statusLabel: statusLabel,
        metodeOpname: metode,
        asetTemuan: activeEvidencePhoto || null,
        keterangan: keterangan || "-"
    };

    if (!requireAuthSession()) return;

    // Aman tanpa hardcode token di frontend + validasi sesi & respons server
    fetch(PROXY_API_URL, {
        method: 'POST',
        headers: getAuthHeaders(true),
        body: JSON.stringify({ 
            action: "addLog", 
            data: newHistoryLog 
        })
    })
    .then(res => {
        if (handleUnauthorizedResponse(res.status)) return null;
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
    })
    .then(res => {
        if (saveBtn) {
            saveBtn.disabled = false;
            saveBtn.innerHTML = `<i class="fa-solid fa-check mr-1"></i> Simpan Log Opname`;
        }
        if (!res) return;

        if (res.status !== "success") {
            playBeepSound('error');
            showToast('Gagal Simpan', res.message || 'Server menolak penyimpanan log opname.', 'error');
            return;
        }

        closeOpnameModal();
        showToast('Berhasil Disimpan!', `Data opname aset ${currentAssetId} berhasil tersimpan.`, 'success');
        playBeepSound('success');

        historyLogs.unshift(newHistoryLog);
        renderKPIs();
        renderHistoryTable();
        renderRecapView();
        if (typeof loadLogsFromServer === 'function') {
            loadLogsFromServer(true);
        }
    })
    .catch(err => {
        console.error('Save Opname Error:', err);
        if (saveBtn) {
            saveBtn.disabled = false;
            saveBtn.innerHTML = `<i class="fa-solid fa-check mr-1"></i> Simpan Log Opname`;
        }
        playBeepSound('error');
        showToast('Gagal Terhubung', 'Data belum tersimpan ke server. Periksa koneksi internet lalu coba lagi.', 'error');
    });
}
