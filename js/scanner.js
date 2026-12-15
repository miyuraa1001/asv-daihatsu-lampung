// ============================================================
// BARCODE & QR SCANNER — Kamera Live, Upload Foto, & Input Manual
// ============================================================

// --- CAMERA STREAM & SCANNER ---
let scannedPreviewAsset = null;

let scannedRawBarcode = "";

let isBarcodeDetected = false;

function openScanMethodModal() {
    const modal = document.getElementById('scanMethodModal');
    if (modal) modal.classList.remove('hidden');
}

function closeScanMethodModal() {
    const modal = document.getElementById('scanMethodModal');
    if (modal) modal.classList.add('hidden');
}

function selectLiveCameraScan() {
    closeScanMethodModal();
    openCameraModal();
}

function openCameraModal() {
    scannedPreviewAsset = null;
    scannedRawBarcode = "";
    isBarcodeDetected = false;

    safeSetText('previewScanCode', '-');
    const contentBox = document.getElementById('previewAssetContent');
    if (contentBox) contentBox.innerHTML = 'Belum ada barcode yang terpindai. Arahkan kamera ke stiker...';
    
    const badgeText = document.getElementById('scannerStatusText');
    const badgeDot = document.getElementById('scannerStatusDot');
    const laser = document.getElementById('laserLine');
    if (badgeText) badgeText.innerText = "Kamera Standby - Arahkan ke Barcode";
    if (badgeDot) badgeDot.className = "w-2 h-2 rounded-full bg-emerald-500 animate-pulse";
    if (laser) laser.style.display = "block";

    const actionBtn = document.getElementById('btnProcessCameraPreview');
    if (actionBtn) {
        actionBtn.disabled = true;
        actionBtn.className = "flex-1 px-4 py-2.5 bg-slate-300 text-slate-500 text-xs font-bold rounded-xl shadow-xs transition flex items-center justify-center gap-1.5 cursor-not-allowed";
    }

    const modal = document.getElementById('cameraModal');
    if (modal) modal.classList.remove('hidden');
    initCameraStream();
}

async function stopActiveScanner() {
    if (html5QrCodeScanner) {
        try { 
            if (html5QrCodeScanner.isScanning) {
                await html5QrCodeScanner.stop(); 
            }
        } catch (e) {}
        try { html5QrCodeScanner.clear(); } catch (e) {}
        html5QrCodeScanner = null;
    }
}

async function resetActiveScanner() {
    isBarcodeDetected = false;
    scannedPreviewAsset = null;
    scannedRawBarcode = "";

    safeSetText('previewScanCode', '-');
    const contentBox = document.getElementById('previewAssetContent');
    if (contentBox) contentBox.innerHTML = 'Melanjutkan pemindaian... Arahkan kamera ke barcode.';

    const badgeText = document.getElementById('scannerStatusText');
    const badgeDot = document.getElementById('scannerStatusDot');
    const laser = document.getElementById('laserLine');
    if (badgeText) badgeText.innerText = "Kamera Standby - Arahkan ke Barcode";
    if (badgeDot) badgeDot.className = "w-2 h-2 rounded-full bg-emerald-500 animate-pulse";
    if (laser) laser.style.display = "block";

    const btnRescan = document.getElementById('btnRescanCamera');
    const actionBtn = document.getElementById('btnProcessCameraPreview');
    if (btnRescan) btnRescan.classList.add('hidden');
    if (actionBtn) {
        actionBtn.disabled = true;
        actionBtn.className = "flex-1 px-4 py-2.5 bg-slate-300 text-slate-500 text-xs font-bold rounded-xl shadow-xs transition flex items-center justify-center gap-1.5 cursor-not-allowed";
    }

    if (html5QrCodeScanner) {
        try {
            await html5QrCodeScanner.resume();
        } catch (e) {}
    }
}

async function initCameraStream() {
    const overlay = document.getElementById('cameraStatusOverlay');
    if (overlay) {
        overlay.classList.remove('hidden');
        overlay.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin text-2xl text-astra-400 mb-2"></i><p class="text-xs">Menginisialisasi Kamera...</p>';
    }

    await stopActiveScanner();

    try {
        html5QrCodeScanner = new Html5Qrcode("cameraReader");
        const config = { fps: 15, qrbox: { width: 250, height: 120 } };

        const qrCodeSuccessCallback = async (decodedText) => {
            if (isBarcodeDetected) return;

            let rawText = decodedText.trim();
            if (rawText.length < 8) return; 

            let cleanedText = rawText.replace(/[-_]/g, " ");
            let parts = cleanedText.split(/\s+/);
            let scannedId = parts[0].trim().toLowerCase();
            let scannedSub = (parts[1] || "0").trim().toLowerCase();

            let foundAsset = assets.find(a => {
                let dbId = String(a.id || a["ID Asset"] || "").trim().toLowerCase();
                let dbSub = String(a.subNumber !== undefined ? a.subNumber : (a["Sub-Number"] !== undefined ? a["Sub-Number"] : "0")).trim().toLowerCase();
                return dbId === scannedId && dbSub === scannedSub;
            }) || assets.find(a => {
                let dbId = String(a.id || a["ID Asset"] || "").trim().toLowerCase();
                return dbId === scannedId;
            });

            if (!foundAsset) {
                playBeepSound('error');
                showToast('Tidak Terdaftar', `Barcode ${scannedId} tidak ditemukan di database.`, 'warning');
                return;
            }

            isBarcodeDetected = true; 
            playBeepSound('success');
            scannedRawBarcode = rawText;

            try {
                if (html5QrCodeScanner && html5QrCodeScanner.isScanning) {
                    await html5QrCodeScanner.pause(true); 
                }
            } catch (e) {}

            const badgeText = document.getElementById('scannerStatusText');
            const badgeDot = document.getElementById('scannerStatusDot');
            const laser = document.getElementById('laserLine');
            if (badgeText) badgeText.innerText = "Aset Ditemukan & Dikunci!";
            if (badgeDot) badgeDot.className = "w-2 h-2 rounded-full bg-emerald-500";
            if (laser) laser.style.display = "none";

            const inputEl = document.getElementById('mainBarcodeInput');
            if (inputEl) inputEl.value = rawText;

            scannedPreviewAsset = foundAsset;
            safeSetText('previewScanCode', rawText);

            const contentBox = document.getElementById('previewAssetContent');
            const actionBtn = document.getElementById('btnProcessCameraPreview');
            const btnRescan = document.getElementById('btnRescanCamera');

            if (contentBox) {
                contentBox.innerHTML = `
                    <div class="text-emerald-700 font-bold flex items-center gap-1 mb-0.5">
                        <i class="fa-solid fa-circle-check"></i> Aset Ditemukan di Database!
                    </div>
                    <p class="font-bold text-slate-900">${escapeHtml(foundAsset.deskripsi)}</p>
                    <p class="text-[11px] text-slate-500 font-mono">Cabang: ${escapeHtml(foundAsset.cabang)} | Ruangan: ${escapeHtml(foundAsset.lokasi)}</p>
                `;
            }

            if (btnRescan) btnRescan.classList.remove('hidden');
            if (actionBtn) {
                actionBtn.disabled = false;
                actionBtn.className = "flex-1 px-4 py-2.5 bg-daihatsu-600 hover:bg-daihatsu-700 text-white text-xs font-bold rounded-xl shadow-md transition flex items-center justify-center gap-1.5 cursor-pointer animate-bounce";
            }
        };

        await html5QrCodeScanner.start(
            { facingMode: "environment" },
            config,
            qrCodeSuccessCallback,
            (errorMessage) => {}
        );

        if (overlay) overlay.classList.add('hidden');
    } catch (err) {
        if (overlay) {
            overlay.innerHTML = `
                <div class="text-center p-3 text-rose-400 space-y-1">
                    <i class="fa-solid fa-triangle-exclamation text-xl mb-1"></i>
                    <p class="text-xs font-bold">Gagal Mengakses Kamera</p>
                    <p class="text-[10px] text-slate-300">Pastikan izin kamera di browser sudah diaktifkan.</p>
                </div>
            `;
        }
    }
}

async function closeCameraModal() {
    isBarcodeDetected = false;
    if (typeof html5QrCodeScanner !== 'undefined' && html5QrCodeScanner) {
        try {
            if (html5QrCodeScanner.isScanning) {
                await html5QrCodeScanner.stop();
            }
            html5QrCodeScanner.clear();
        } catch (e) {}
        html5QrCodeScanner = null;
    }

    const modal = document.getElementById('cameraModal');
    if (modal) modal.classList.add('hidden');
}

function processScanFromCameraModal() {
    if (!scannedPreviewAsset) {
        showToast('Belum Ada Barcode', 'Arahkan kamera ke barcode terlebih dahulu.', 'warning');
        return;
    }

    closeCameraModal();

    const todayStr = new Date().toLocaleDateString('id-ID', { day: '2-digit', month: '2-digit', year: 'numeric' }).replace(/\//g, '.');
    const alreadyScannedToday = historyLogs.some(h => {
        let hId = String(h.assetId || "").trim().toLowerCase();
        let hSub = String(h.subNumber || "0").trim().toLowerCase();
        let hDate = String(h.tanggalScan || "").trim();
        
        return hId === String(scannedPreviewAsset.id).trim().toLowerCase() && 
               hSub === String(scannedPreviewAsset.subNumber || "0").trim().toLowerCase() && 
               hDate === todayStr;
    });

    if (alreadyScannedToday) {
        playBeepSound('error');
        showToast('Aset Sudah Terscan', `Aset ${scannedPreviewAsset.id} sudah pernah dipindai hari ini.`, 'warning');
        return;
    }

    openOpnameModal(scannedPreviewAsset, 'Scan');
}

function handleFileScan(event) {
    const file = event.target.files[0];
    if (!file) return;

    const html5QrCode = new Html5Qrcode("cameraReader");
    html5QrCode.scanFile(file, true)
        .then(decodedText => {
            const inputEl = document.getElementById('mainBarcodeInput');
            if (inputEl) inputEl.value = decodedText;
            triggerOpnameLookup('Scan');
        })
        .catch(() => {
            showToast('Barcode Tidak Terbaca', 'Pastikan foto barcode terlihat jelas dan fokus.', 'warning');
        });
}

function handleImageBarcodeUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    closeScanMethodModal();
    showToast('Memindai Gambar', 'Membaca barcode dari foto...', 'info');

    const html5QrCode = new Html5Qrcode("cameraReader");
    html5QrCode.scanFile(file, true)
        .then(decodedText => {
            html5QrCode.clear();
            const inputEl = document.getElementById('mainBarcodeInput');
            if (inputEl) inputEl.value = decodedText;
            playBeepSound('success');
            triggerOpnameLookup('Scan');
        })
        .catch(err => {
            html5QrCode.clear();
            playBeepSound('error');
            showToast('Gagal Membaca', 'Barcode tidak ditemukan pada foto yang diambil. Coba ulangi.', 'error');
        });
}

function handleNativeCameraScan(event) {
    const file = event.target.files[0];
    if (!file) return;

    showToast('Memindai Foto', 'Mendeteksi barcode dari foto kamera HP...', 'info');

    const html5QrCode = new Html5Qrcode("cameraReader");
    
    html5QrCode.scanFile(file, true)
        .then(decodedText => {
            html5QrCode.clear();
            let rawText = decodedText.trim();
            if (rawText.length < 8) {
                showToast('Tidak Valid', 'Barcode terlalu pendek atau tidak terbaca.', 'warning');
                return;
            }

            playBeepSound('success');
            const inputEl = document.getElementById('mainBarcodeInput');
            if (inputEl) inputEl.value = rawText;

            let cleanedText = rawText.replace(/[-_]/g, " ");
            let parts = cleanedText.split(/\s+/);
            let scannedId = parts[0].trim().toLowerCase();
            let scannedSub = (parts[1] || "0").trim().toLowerCase();

            // Cari aset di master data
            let foundAsset = assets.find(a => {
                let dbId = String(a.id || a["ID Asset"] || "").trim().toLowerCase();
                let dbSub = String(a.subNumber !== undefined ? a.subNumber : (a["Sub-Number"] !== undefined ? a["Sub-Number"] : "0")).trim().toLowerCase();
                return dbId === scannedId && dbSub === scannedSub;
            }) || assets.find(a => {
                let dbId = String(a.id || a["ID Asset"] || "").trim().toLowerCase();
                return dbId === scannedId;
            });

            if (!foundAsset) {
                playBeepSound('error');
                showToast('Tidak Terdaftar', `Nomor Aset "${rawText}" tidak ada di Master Data.`, 'warning');
                return;
            }

            // Cek duplikat harian
            const todayStr = new Date().toLocaleDateString('id-ID', { day: '2-digit', month: '2-digit', year: 'numeric' }).replace(/\//g, '.');
            const alreadyScannedToday = historyLogs.some(h => {
                let hId = String(h.assetId || "").trim().toLowerCase();
                let hSub = String(h.subNumber || "0").trim().toLowerCase();
                let hDate = String(h.tanggalScan || "").trim();
                return hId === String(foundAsset.id).trim().toLowerCase() && 
                       hSub === String(foundAsset.subNumber || "0").trim().toLowerCase() && 
                       hDate === todayStr;
            });

            if (alreadyScannedToday) {
                playBeepSound('error');
                showToast('Aset Sudah Terscan', `Aset ${foundAsset.id} sudah pernah dipindai hari ini.`, 'warning');
                return;
            }

            // PENTING: Buka modal verifikasi agar petugas bisa klik tombol "Simpan Log Opname"
            openOpnameModal(foundAsset, 'Scan');
        })
        .catch(err => {
            html5QrCode.clear();
            playBeepSound('error');
            showToast('Barcode Tidak Terbaca', 'Pastikan foto stiker barcode jelas dan fokus.', 'warning');
        });
}

// Handler khusus untuk foto barcode kamera HP dengan metode 'Scan'
function handleNativeCameraScanWithMethod(event, methodType = 'Scan') {
    const file = event.target.files[0];
    if (!file) return;

    showToast('Memindai Foto', 'Mendeteksi barcode dari foto kamera HP...', 'info');

    const html5QrCode = new Html5Qrcode("cameraReader");
    
    html5QrCode.scanFile(file, true)
        .then(decodedText => {
            html5QrCode.clear();
            let rawText = decodedText.trim();
            if (rawText.length < 8) {
                showToast('Tidak Valid', 'Barcode terlalu pendek atau tidak terbaca.', 'warning');
                return;
            }

            playBeepSound('success');
            const inputEl = document.getElementById('mainBarcodeInput');
            if (inputEl) inputEl.value = rawText;

            let cleanedText = rawText.replace(/[-_]/g, " ");
            let parts = cleanedText.split(/\s+/);
            let scannedId = parts[0].trim().toLowerCase();
            let scannedSub = (parts[1] || "0").trim().toLowerCase();

            let foundAsset = assets.find(a => {
                let dbId = String(a.id || a["ID Asset"] || "").trim().toLowerCase();
                let dbSub = String(a.subNumber !== undefined ? a.subNumber : (a["Sub-Number"] !== undefined ? a["Sub-Number"] : "0")).trim().toLowerCase();
                return dbId === scannedId && dbSub === scannedSub;
            }) || assets.find(a => {
                let dbId = String(a.id || a["ID Asset"] || "").trim().toLowerCase();
                return dbId === scannedId;
            });

            if (!foundAsset) {
                playBeepSound('error');
                showToast('Tidak Terdaftar', `Nomor Aset "${rawText}" tidak ada di Master Data.`, 'warning');
                return;
            }

            const todayStr = new Date().toLocaleDateString('id-ID', { day: '2-digit', month: '2-digit', year: 'numeric' }).replace(/\//g, '.');
            const alreadyScannedToday = historyLogs.some(h => {
                let hId = String(h.assetId || "").trim().toLowerCase();
                let hSub = String(h.subNumber || "0").trim().toLowerCase();
                let hDate = String(h.tanggalScan || "").trim();
                return hId === String(foundAsset.id).trim().toLowerCase() && 
                       hSub === String(foundAsset.subNumber || "0").trim().toLowerCase() && 
                       hDate === todayStr;
            });

            if (alreadyScannedToday) {
                playBeepSound('error');
                showToast('Aset Sudah Terscan', `Aset ${foundAsset.id} sudah pernah dipindai hari ini.`, 'warning');
                return;
            }

            // Buka modal dengan parameter methodType ('Scan')
            openOpnameModal(foundAsset, methodType);
        })
        .catch(err => {
            html5QrCode.clear();
            playBeepSound('error');
            showToast('Barcode Tidak Terbaca', 'Pastikan foto stiker barcode jelas dan fokus.', 'warning');
        });
}

// 1. Membuka modal custom input manual
function openManualInputPrompt() {
    closeScanMethodModal();
    const modal = document.getElementById('manualInputModal');
    const inputField = document.getElementById('manualAssetCodeInput');
    
    if (modal && inputField) {
        inputField.value = '';
        modal.classList.remove('hidden');
        setTimeout(() => inputField.focus(), 100); // Otomatis fokus ke kotak teks saat modal terbuka
    }
}

// 2. Menutup modal custom input manual
function closeManualInputModal() {
    const modal = document.getElementById('manualInputModal');
    if (modal) modal.classList.add('hidden');
}

       function submitManualAssetCode() {
    const manualId = safeGetValue('manualAssetCodeInput').trim();
    if (!manualId) {
        showToast('Input Kosong', 'Harap masukkan ID Asset terlebih dahulu.', 'warning');
        return;
    }

    const queryId = manualId.toLowerCase();

    let foundAsset = assets.find(a => {
        let dbId = String(a.id || a["ID Asset"] || "").trim().toLowerCase();
        return dbId === queryId;
    });

    if (!foundAsset) {
        playBeepSound('error');
        showToast('Aset Tidak Ditemukan', `ID Asset "${manualId}" tidak terdaftar di Master Aset.`, 'warning');
        return;
    }

    closeManualInputModal();
    playBeepSound('success');
    
    // Kirim secara eksplisit 'Manual' sebagai metode opname
    openOpnameModal(foundAsset, 'Manual');
}

// --- OPNAME LOOKUP & SCAN HANDLERS ---
function triggerOpnameLookup(method = 'Scan') {
    const inputEl = document.getElementById('mainBarcodeInput');
    if (!inputEl) return;

    const barcodeText = inputEl.value.trim();
    if (!barcodeText) {
        playBeepSound('error');
        showToast('Input Kosong', 'Harap masukkan ID Asset barcode terlebih dahulu.', 'warning');
        return;
    }

    let cleanedText = barcodeText.replace(/[-_]/g, " ");
    let parts = cleanedText.split(/\s+/);
    let scannedId = parts[0].trim().toLowerCase();
    let scannedSub = (parts[1] || "0").trim().toLowerCase();

    let foundAsset = assets.find(a => {
        let dbId = String(a.id || a["ID Asset"] || "").trim().toLowerCase();
        let dbSub = String(a.subNumber !== undefined ? a.subNumber : (a["Sub-Number"] !== undefined ? a["Sub-Number"] : "0")).trim().toLowerCase();
        return dbId === scannedId && dbSub === scannedSub;
    }) || assets.find(a => {
        let dbId = String(a.id || a["ID Asset"] || "").trim().toLowerCase();
        return dbId === scannedId;
    });

    if (!foundAsset) {
        playBeepSound('error');
        showToast('Aset Tidak Ditemukan', `Nomor Barcode "${barcodeText}" tidak terdaftar di Master Aset.`, 'warning');
        return;
    }

    // Meneruskan parameter method secara tegas ('Scan' atau 'Manual')
    openOpnameModal(foundAsset, method);
}

function fillBarcodeInput(assetId) {
    const inputEl = document.getElementById('mainBarcodeInput');
    if (inputEl) inputEl.value = assetId;
}
