// ============================================================
// DASHBOARD — KPI, Grafik Kesehatan Aset, Filter Dinamis & Export
// ============================================================

// --- DASHBOARD KPIS & CONDITION COUNTER ---
function renderKPIs() {
    const branchVal = safeGetValue('branchSelector', 'ALL');
    
    // Filter aset berdasarkan cabang aktif (null-safe)
    const scopedAssets = branchVal === 'ALL' ? assets : assets.filter(a => {
        const c = String(a.cabang || '');
        return c.startsWith(branchVal) || branchVal.startsWith(c);
    });
    
    // Filter log riwayat berdasarkan cabang aktif (null-safe)
    const scopedLogs = branchVal === 'ALL' ? historyLogs : historyLogs.filter(h => {
        const c = String(h.cabang || '');
        return c.startsWith(branchVal) || branchVal.startsWith(c);
    });

    const totalAsset = scopedAssets.length;
    
    // Hitung unik aset yang sudah terscan
    const scannedAssetIds = new Set(scopedLogs.map(h => String(h.assetId).trim().toLowerCase()));
    const totalScanned = scopedAssets.filter(a => scannedAssetIds.has(String(a.id).trim().toLowerCase())).length;
    const totalPending = Math.max(0, totalAsset - totalScanned);

    let scannedPct = totalAsset > 0 ? Math.round((totalScanned / totalAsset) * 100) : 0;
    if (totalScanned > 0 && scannedPct === 0) {
        scannedPct = Number(((totalScanned / totalAsset) * 100).toFixed(1)); // Menghasilkan angka desimal misal: 0.2
    }
    
    // SINKRONISASI PERSENTASE PENDING: Jika ada desimal, hitung sisa akurat dari 100%
    let pendingPct = totalAsset > 0 ? Math.round((totalPending / totalAsset) * 100) : 0;
    if (totalScanned > 0 && typeof scannedPct === 'number' && !Number.isInteger(scannedPct)) {
        pendingPct = (100 - scannedPct).toFixed(1); // Menghasilkan 99.8%
    } else if (totalScanned > 0 && totalPending === totalAsset) {
        pendingPct = 100;
    } else if (totalScanned === totalAsset) {
        pendingPct = 0;
    }

    // 1. Update Teks Kartu KPI Utama (Format angka ribuan id-ID)
    const fmtTotal = totalAsset.toLocaleString('id-ID');
    const fmtScanned = totalScanned.toLocaleString('id-ID');
    const fmtPending = totalPending.toLocaleString('id-ID');

    safeSetText('cardTotalAsset', fmtTotal);
    safeSetText('cardScannedAsset', fmtScanned);
    safeSetText('cardPendingAsset', fmtPending);
    safeSetText('cardScannedPct', `${scannedPct}%`);
    safeSetText('cardPendingPct', `${pendingPct}%`);

    // 2. Update Hero Banner Dynamic SVG Progress Ring & Teks Progres
    safeSetText('dashOverallRing', `${scannedPct}%`);
    safeSetText('dashOverallText', `${fmtScanned} / ${fmtTotal}`);
    safeSetText('dashHeroScannedCount', fmtScanned);
    safeSetText('dashHeroPendingCount', fmtPending);

    const ringArc = document.getElementById('dashOverallRingArc');
    if (ringArc) {
        const circumference = 2 * Math.PI * 50; // r = 50 -> 314.16
        const clampedPct = Math.max(0, Math.min(100, Number(scannedPct) || 0));
        ringArc.style.strokeDasharray = `${circumference.toFixed(2)}`;
        ringArc.style.strokeDashoffset = `${(circumference * (1 - clampedPct / 100)).toFixed(2)}`;
    }
    
    const descLabel = branchVal === 'ALL' ? 'Master Data Internal' : `Business Area: ${branchVal}`;
    safeSetText('labelFilterDesc', descLabel);

    // 3. Hitung Kondisi Berdasarkan Perspektif Aktif (Aset vs Label)
    let countGood = 0;
    let countLight = 0;
    let countHeavy = 0;
    let countLost = 0;

    scopedLogs.forEach(h => {
        const targetVal = activeStatusType === 'aset' ? (h.statusAset || "") : (h.statusLabel || "");
        const st = String(targetVal).trim().toLowerCase();

        // Urutan pengecekan wajib dari yang spesifik ke umum
        if (st.includes('baik')) {
            countGood++;
        } else if (st.includes('berat')) {
            countHeavy++; // Rusak Berat dicek duluan
        } else if (st.includes('ringan') || (st.includes('rusak') && !st.includes('berat'))) {
            countLight++; // Rusak Ringan
        } else if (st.includes('hilang') || st.includes('tidak')) {
            countLost++;
        }
    });

    // Update Angka di Grid Kondisi & Legenda Grafik
    safeSetText('insightGood', countGood);
    safeSetText('insightLight', countLight);
    safeSetText('insightHeavy', countHeavy);
    safeSetText('insightLost', countLost);

    safeSetText('legGood', countGood);
    safeSetText('legLight', countLight);
    safeSetText('legHeavy', countHeavy);
    safeSetText('legLost', countLost);
    safeSetText('chartTotalScannedLabel', `${scopedLogs.length} Unit Verifikasi`);

    // 4. Render Visual Multi-Color Progress Bar Chart
    const progressBarEl = document.getElementById('multiColorProgressBar');
    if (progressBarEl) {
        const totalScannedLogs = scopedLogs.length;
        if (totalScannedLogs === 0) {
            progressBarEl.innerHTML = `<div style="width: 100%" class="bg-slate-200 rounded-full transition-all duration-500" title="Belum ada data scan"></div>`;
        } else {
            const pGood = (countGood / totalScannedLogs) * 100;
            const pLight = (countLight / totalScannedLogs) * 100;
            const pHeavy = (countHeavy / totalScannedLogs) * 100;
            const pLost = (countLost / totalScannedLogs) * 100;

            progressBarEl.innerHTML = `
                <div style="width: ${pGood}%" class="bg-emerald-500 h-full rounded-l-full transition-all duration-500" title="Kondisi Baik: ${countGood}"></div>
                <div style="width: ${pLight}%" class="bg-amber-500 h-full transition-all duration-500" title="Rusak Ringan: ${countLight}"></div>
                <div style="width: ${pHeavy}%" class="bg-rose-500 h-full transition-all duration-500" title="Rusak Berat: ${countHeavy}"></div>
                <div style="width: ${pLost}%" class="bg-slate-700 h-full rounded-r-full transition-all duration-500" title="Hilang: ${countLost}"></div>
            `;
        }
    }

    // 5. Render Live Activity Feed (3 Scan Terakhir)
    const feedContainer = document.getElementById('liveActivityFeed');
    if (feedContainer) {
        if (scopedLogs.length === 0) {
            feedContainer.innerHTML = `<div class="text-center py-6 text-slate-400 text-xs">Belum ada aktivitas scan untuk cabang ini.</div>`;
        } else {
            const latestLogs = [...scopedLogs].reverse().slice(0, 3);
            let feedHtml = '';
            
            latestLogs.forEach(log => {
                let rawTime = String(log.waktuScan || "").trim();
                let displayTime = rawTime;
                if (rawTime.includes("GMT") || rawTime.includes("T") || rawTime.length > 10) {
                    let d = new Date(rawTime);
                    if (!isNaN(d.getTime())) {
                        let h = String(d.getHours()).padStart(2, '0');
                        let m = String(d.getMinutes()).padStart(2, '0');
                        let s = String(d.getSeconds()).padStart(2, '0');
                        displayTime = `${h}:${m}:${s}`;
                    } else {
                        displayTime = "Baru saja";
                    }
                } else {
                    displayTime = rawTime.replace(/[.]/g, ':');
                }

                feedHtml += `
                    <div class="bg-slate-50 p-3 rounded-xl border border-slate-200/80 flex items-center justify-between gap-3 text-xs">
                        <div class="min-w-0 flex-1">
                            <div class="flex items-center gap-2">
                                <p class="font-bold text-slate-900 truncate font-mono text-xs">${escapeHtml(log.assetId)}</p>
                                <span class="text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 shrink-0">${escapeHtml(log.subNumber || '0')}</span>
                            </div>
                            <p class="text-[11px] text-slate-500 truncate mt-0.5">${escapeHtml(log.deskripsi || '-')}</p>
                        </div>
                        <div class="text-right shrink-0">
                            <span class="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded font-mono block">${escapeHtml(displayTime)}</span>
                            <span class="text-[10px] text-slate-400 font-semibold mt-1 block">${escapeHtml(log.lokasiOpname || log.lokasiSap || '-')}</span>
                        </div>
                    </div>
                `;
            });
            feedContainer.innerHTML = feedHtml;
        }
    }
}

function updateDashboardStats() {
    const selectedBranch = safeGetValue('branchSelector', 'ALL');

    // Filter aset berdasarkan cabang aktif
    const scopedAssets = selectedBranch === 'ALL' 
        ? assets 
        : assets.filter(a => a.cabang.startsWith(selectedBranch) || selectedBranch.startsWith(a.cabang));

    // Filter log riwayat berdasarkan cabang aktif
    const scopedLogs = selectedBranch === 'ALL'
        ? historyLogs
        : historyLogs.filter(h => h.cabang.startsWith(selectedBranch) || selectedBranch.startsWith(h.cabang));

    const totalAsset = scopedAssets.length;

    // Hitung unik aset yang sudah terscan
    const scannedAssetIds = new Set(scopedLogs.map(h => String(h.assetId).trim().toLowerCase()));
    const totalScanned = scopedAssets.filter(a => scannedAssetIds.has(String(a.id).trim().toLowerCase())).length;
    const totalPending = Math.max(0, totalAsset - totalScanned);

    const scannedPct = totalAsset > 0 ? Math.round((totalScanned / totalAsset) * 100) : 0;
    const pendingPct = totalAsset > 0 ? Math.round((totalPending / totalAsset) * 100) : 0;

    // Update Teks Kartu KPI (Format angka ribuan id-ID)
    const fmtTotal = totalAsset.toLocaleString('id-ID');
    const fmtScanned = totalScanned.toLocaleString('id-ID');
    const fmtPending = totalPending.toLocaleString('id-ID');

    safeSetText('cardTotalAsset', fmtTotal);
    safeSetText('cardScannedAsset', fmtScanned);
    safeSetText('cardPendingAsset', fmtPending);
    safeSetText('cardScannedPct', `${scannedPct}%`);
    safeSetText('cardPendingPct', `${pendingPct}%`);

    // Update Hero Banner Dynamic SVG Progress Ring
    safeSetText('dashOverallRing', `${scannedPct}%`);
    safeSetText('dashOverallText', `${fmtScanned} / ${fmtTotal}`);
    safeSetText('dashHeroScannedCount', fmtScanned);
    safeSetText('dashHeroPendingCount', fmtPending);

    const ringArc = document.getElementById('dashOverallRingArc');
    if (ringArc) {
        const circumference = 2 * Math.PI * 50;
        const clampedPct = Math.max(0, Math.min(100, Number(scannedPct) || 0));
        ringArc.style.strokeDasharray = `${circumference.toFixed(2)}`;
        ringArc.style.strokeDashoffset = `${(circumference * (1 - clampedPct / 100)).toFixed(2)}`;
    }

    const descLabel = selectedBranch === 'ALL' ? 'Semua Cabang Terdaftar' : `Business Area: ${selectedBranch}`;
    safeSetText('labelFilterDesc', descLabel);

    // --- HITUNG KONDISI FISIK DARI LOG (DIURUTKAN DARI YANG SPESIFIK) ---
    let countGood = 0;
    let countLight = 0;
    let countHeavy = 0;
    let countLost = 0;

    scopedLogs.forEach(h => {
        const targetVal = activeStatusType === 'aset' ? (h.statusAset || "") : (h.statusLabel || "");
        const st = String(targetVal).trim().toLowerCase();

        if (st.includes('baik')) {
            countGood++;
        } else if (st.includes('berat')) {
            countHeavy++; // Cek 'berat' terlebih dahulu agar tidak tertukar
        } else if (st.includes('ringan') || (st.includes('rusak') && !st.includes('berat'))) {
            countLight++;
        } else if (st.includes('hilang') || st.includes('tidak')) {
            countLost++;
        }
    });

    safeSetText('insightGood', countGood);
    safeSetText('insightLight', countLight);
    safeSetText('insightHeavy', countHeavy);
    safeSetText('insightLost', countLost);

    // Update Angka di Legenda Grafik
    safeSetText('legGood', countGood);
    safeSetText('legLight', countLight);
    safeSetText('legHeavy', countHeavy);
    safeSetText('legLost', countLost);
    safeSetText('chartTotalScannedLabel', `${scopedLogs.length} Unit Verifikasi`);

    // --- RENDER VISUAL MULTI-COLOR PROGRESS BAR CHART ---
    const progressBarEl = document.getElementById('multiColorProgressBar');
    if (progressBarEl) {
        const totalScannedLogs = scopedLogs.length;
        if (totalScannedLogs === 0) {
            progressBarEl.innerHTML = `<div style="width: 100%" class="bg-slate-200 rounded-full transition-all duration-500" title="Belum ada data scan"></div>`;
        } else {
            const pGood = (countGood / totalScannedLogs) * 100;
            const pLight = (countLight / totalScannedLogs) * 100;
            const pHeavy = (countHeavy / totalScannedLogs) * 100;
            const pLost = (countLost / totalScannedLogs) * 100;

            progressBarEl.innerHTML = `
                <div style="width: ${pGood}%" class="bg-emerald-500 h-full rounded-l-full transition-all duration-500" title="Kondisi Baik: ${countGood}"></div>
                <div style="width: ${pLight}%" class="bg-amber-500 h-full transition-all duration-500" title="Rusak Ringan: ${countLight}"></div>
                <div style="width: ${pHeavy}%" class="bg-rose-500 h-full transition-all duration-500" title="Rusak Berat: ${countHeavy}"></div>
                <div style="width: ${pLost}%" class="bg-slate-700 h-full rounded-r-full transition-all duration-500" title="Hilang: ${countLost}"></div>
            `;
        }
    }
}

// Fungsi untuk mengubah sudut pandang analisis di dashboard (Aset vs Label)
function setDashboardPerspective(perspectiveType) {
    activeStatusType = perspectiveType; // 'aset' atau 'label'

    const btnAset = document.getElementById('dashBtnAset');
    const btnLabel = document.getElementById('dashBtnLabel');

    if (perspectiveType === 'aset') {
        if (btnAset) btnAset.className = "px-3 py-1.5 rounded-lg text-xs font-bold transition bg-daihatsu-600 text-white shadow-xs";
        if (btnLabel) btnLabel.className = "px-3 py-1.5 rounded-lg text-xs font-bold transition text-slate-600 hover:text-slate-900";
    } else {
        if (btnLabel) btnLabel.className = "px-3 py-1.5 rounded-lg text-xs font-bold transition bg-daihatsu-600 text-white shadow-xs";
        if (btnAset) btnAset.className = "px-3 py-1.5 rounded-lg text-xs font-bold transition text-slate-600 hover:text-slate-900";
    }

    // Perbarui perhitungan grafik dan angka di kartu kondisi secara real-time
    renderKPIs();
}

       // --- FUNGSI NAVIGASI KLIK KARTU KPI DASHBOARD ---
function filterMasterFromDashboard(statusType) {
    if (statusType === 'ALL') {
        // Jika kartu "Total Aset Terdaftar" diklik -> Buka halaman Daftar Master Aset
        currentMasterStatusFilter = 'ALL';
        switchView('masterdata');
    } else {
        // Jika kartu "Aset Terscan" ('SCANNED') atau "Belum Di-scan" ('PENDING') diklik -> Buka halaman khusus tabel dinamis
        activeDashboardFilterType = statusType; 
        switchView('scannedAssetView');
    }
}

// --- FUNGSI Klik KARTU KONDISI (MEMBAWA STATUS PERSPEKTIF AKTIF) ---
function filterMasterFromCondition(conditionName) {
    activeDashboardFilterType = 'CONDITION'; 
    activeConditionFilter = conditionName;
    // activeStatusType sudah bernilai 'aset' atau 'label' sesuai tombol switch yang sedang aktif di dashboard!
    switchView('scannedAssetView');
}

// Fungsi tombol switch kategori (Status Aset vs Status Label)
function setDamageCategory(statusType) {
    activeStatusType = statusType; // 'aset' atau 'label'
    
    const btnAset = document.getElementById('btnSwitchAset');
    const btnLabel = document.getElementById('btnSwitchLabel');
    
    if (statusType === 'aset') {
        if (btnAset) btnAset.className = "px-3 py-1.5 rounded-lg text-xs font-bold transition bg-daihatsu-600 text-white shadow-xs";
        if (btnLabel) btnLabel.className = "px-3 py-1.5 rounded-lg text-xs font-bold transition bg-slate-200 text-slate-700 hover:bg-slate-300";
    } else {
        if (btnLabel) btnLabel.className = "px-3 py-1.5 rounded-lg text-xs font-bold transition bg-daihatsu-600 text-white shadow-xs";
        if (btnAset) btnAset.className = "px-3 py-1.5 rounded-lg text-xs font-bold transition bg-slate-200 text-slate-700 hover:bg-slate-300";
    }
    
    renderDynamicFilteredTable();
}

// --- RENDER TABEL RINCIAN DENGAN JUDUL & LABEL DINAMIS YANG SESUAI ---
function renderDynamicFilteredTable() {
    const searchVal = safeGetValue('filterSearchInput').toLowerCase().trim();
    const branchVal = safeGetValue('branchSelector', 'ALL');
    const tbody = document.getElementById('filterTableBody');
    const thead = document.getElementById('filterTableHead');
    const banner = document.getElementById('filterViewBanner');
    const badge = document.getElementById('filterViewBadge');
    const titleEl = document.getElementById('filterViewTitle');
    const descEl = document.getElementById('filterViewDesc');

    if (!tbody || !thead) return;
    tbody.innerHTML = '';

    const scopedMasterAssets = branchVal === 'ALL' ? assets : assets.filter(a => a.cabang.startsWith(branchVal) || branchVal.startsWith(a.cabang));
    const scopedLogs = branchVal === 'ALL' ? historyLogs : historyLogs.filter(h => h.cabang.startsWith(branchVal) || branchVal.startsWith(h.cabang));
    const scannedAssetIds = new Set(scopedLogs.map(h => String(h.assetId).trim().toLowerCase()));

    let targetData = [];

    // Definisikan style warna gelap yang konsisten untuk banner rincian di semua menu
    const darkBannerStyle = "bg-gradient-to-r from-slate-900 via-astra-900 to-slate-950 text-white rounded-2xl p-5 sm:p-6 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all border border-slate-700/60";

    if (activeDashboardFilterType === 'SCANNED') {
        targetData = scopedLogs.filter(item => {
            const searchTarget = `${item.assetId} ${item.subNumber} ${item.deskripsi} ${item.lokasiSap} ${item.lokasiOpname} ${item.keterangan || ''}`.toLowerCase();
            return searchTarget.includes(searchVal);
        });

        if (banner) banner.className = darkBannerStyle;
        if (badge) {
            badge.className = "text-[10px] sm:text-xs font-bold uppercase tracking-wider text-emerald-300 bg-emerald-950/90 px-3 py-1 rounded-full inline-flex items-center gap-1.5 border border-emerald-500/40 shadow-xs";
            badge.innerHTML = `<i class="fa-solid fa-circle-check text-[10px]"></i> Verified Asset Log`;
        }
        if (titleEl) titleEl.innerText = "Daftar Aset yang Sudah Terscan";
        if (descEl) descEl.innerText = "Rekapitulasi unit aset yang telah berhasil diverifikasi fisiknya di lapangan.";

        thead.innerHTML = `
            <tr>
                <th class="py-3 px-3 text-center w-12">NO</th>
                <th class="py-3 px-3">Tanggal Scan</th>
                <th class="py-3 px-3">Nomor Aset + Sub</th>
                <th class="py-3 px-3">Business Area</th>
                <th class="py-3 px-3">Deskripsi Aset</th>
                <th class="py-3 px-3">Lokasi (SAP)</th>
                <th class="py-3 px-3">Lokasi (Opname)</th>
                <th class="py-3 px-3">Waktu Scan</th>
                <th class="py-3 px-3">Status Aset</th>
                <th class="py-3 px-3">Status Label</th>
                <th class="py-3 px-3 text-center">Foto Temuan</th>
                <th class="py-3 px-3">Keterangan</th>
            </tr>
        `;

    } else if (activeDashboardFilterType === 'PENDING') {
        const pendingAssets = scopedMasterAssets.filter(a => !scannedAssetIds.has(String(a.id).trim().toLowerCase()));
        targetData = pendingAssets.filter(item => {
            const searchTarget = `${item.id} ${item.subNumber} ${item.deskripsi} ${item.lokasi}`.toLowerCase();
            return searchTarget.includes(searchVal);
        });

        if (banner) banner.className = darkBannerStyle;
        if (badge) {
            badge.className = "text-[10px] sm:text-xs font-bold uppercase tracking-wider text-daihatsu-300 bg-daihatsu-950/90 px-3 py-1 rounded-full inline-flex items-center gap-1.5 border border-daihatsu-500/40 shadow-xs";
            badge.innerHTML = `<i class="fa-solid fa-hourglass-half text-[10px]"></i> Pending Verification`;
        }
        if (titleEl) titleEl.innerText = "Daftar Aset yang Belum Di-scan";
        if (descEl) descEl.innerText = "Daftar unit sisa target opname yang belum dipindai fisiknya di cabang ini.";

        thead.innerHTML = `
            <tr>
                <th class="py-3 px-3 text-center w-12">NO</th>
                <th class="py-3 px-3">Asset ID</th>
                <th class="py-3 px-3">Sub-Number</th>
                <th class="py-3 px-3">Business Area</th>
                <th class="py-3 px-3">Asset Description</th>
                <th class="py-3 px-3">Capitalized On</th>
                <th class="py-3 px-3">Room (Lokasi SAP)</th>
                <th class="py-3 px-3 text-center">Aksi Cepat</th>
            </tr>
        `;

    } else if (activeDashboardFilterType === 'CONDITION') {
        targetData = scopedLogs.filter(item => {
            const targetVal = activeStatusType === 'aset' ? (item.statusAset || "") : (item.statusLabel || "");
            const itemVal = String(targetVal).trim().toLowerCase();
            const filterVal = String(activeConditionFilter).trim().toLowerCase();
    
            let matchCondition = false;
            
            if (filterVal.includes('berat')) {
                matchCondition = itemVal.includes('berat');
            } else if (filterVal.includes('ringan') || filterVal.includes('rusak')) {
                // Mengakomodasi 'statusAset' (Rusak Ringan) maupun 'statusLabel' (Rusak / Sobek)
                if (activeStatusType === 'label') {
                    matchCondition = itemVal.includes('rusak') || itemVal.includes('sobek') || itemVal.includes('tidak');
                } else {
                    matchCondition = itemVal.includes('ringan') || (itemVal.includes('rusak') && !itemVal.includes('berat'));
                }
            } else if (filterVal.includes('baik')) {
                matchCondition = itemVal.includes('baik');
            } else if (filterVal.includes('hilang') || filterVal.includes('tidak')) {
                matchCondition = itemVal.includes('hilang') || itemVal.includes('tidak');
            } else {
                matchCondition = itemVal === filterVal || itemVal.includes(filterVal);
            }
    
            const searchTarget = `${item.assetId} ${item.subNumber} ${item.deskripsi} ${item.lokasiSap} ${item.keterangan || ''}`.toLowerCase();
            return matchCondition && searchTarget.includes(searchVal);
        });

        // Label teks dinamis untuk banner rincian (Menampilkan apakah ini Aset atau Label)
        const perspectiveLabel = activeStatusType === 'aset' ? 'Status Fisik Aset' : 'Status Label Barcode';

        if (banner) banner.className = darkBannerStyle;
        if (badge) {
            badge.className = "text-[10px] sm:text-xs font-bold uppercase tracking-wider text-amber-300 bg-amber-950/90 px-3 py-1 rounded-full inline-flex items-center gap-1.5 border border-amber-500/50 shadow-xs";
            badge.innerHTML = `<i class="fa-solid fa-chart-pie text-[10px]"></i> Condition Breakdown (${activeStatusType.toUpperCase()})`;
        }
        if (titleEl) titleEl.innerText = `Rincian - ${perspectiveLabel}: ${activeConditionFilter}`;
        if (descEl) descEl.innerText = `Menampilkan daftar unit berdasarkan kriteria ${perspectiveLabel.toLowerCase()} yang dipilih dari dashboard.`;
        
        thead.innerHTML = `
            <tr>
                <th class="py-3 px-3 text-center w-12">NO</th>
                <th class="py-3 px-3">Tanggal Scan</th>
                <th class="py-3 px-3">Nomor Aset + Sub</th>
                <th class="py-3 px-3">Business Area</th>
                <th class="py-3 px-3">Deskripsi Aset</th>
                <th class="py-3 px-3">Lokasi (SAP)</th>
                <th class="py-3 px-3">Lokasi (Opname)</th>
                <th class="py-3 px-3">Waktu Scan</th>
                <th class="py-3 px-3">Status Aset</th>
                <th class="py-3 px-3">Status Label</th>
                <th class="py-3 px-3 text-center">Foto Temuan</th>
                <th class="py-3 px-3">Keterangan</th>
            </tr>
        `;
    }

    safeSetText('filterViewTotalCount', `${targetData.length} Unit`);

    if (targetData.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="12" class="text-center py-8 text-slate-400">
                    <i class="fa-solid fa-box-open text-2xl mb-1 block"></i>
                    Tidak ada data aset ditemukan untuk filter ini.
                </td>
            </tr>`;
    } else {
        targetData.forEach((item, index) => {
            const tr = document.createElement('tr');
            tr.className = "hover:bg-slate-50 transition border-b border-slate-100 text-xs";

            if (activeDashboardFilterType === 'PENDING') {
                const safeId = escapeHtml(item.id);
                const safeSub = escapeHtml(item.subNumber || '0');
                tr.innerHTML = `
                    <td class="py-2.5 px-3 text-center font-mono text-slate-400 font-bold">${index + 1}</td>
                    <td class="py-2.5 px-3 font-mono font-bold text-slate-900">${safeId}</td>
                    <td class="py-2.5 px-3 font-mono text-slate-600">${safeSub}</td>
                    <td class="py-2.5 px-3 font-semibold text-slate-700">${escapeHtml(item.cabang)}</td>
                    <td class="py-2.5 px-3 font-semibold text-slate-800">${escapeHtml(item.deskripsi)}</td>
                    <td class="py-2.5 px-3 font-mono text-slate-500 text-[11px]">${escapeHtml(item.capitalizedOn || '-')}</td>
                    <td class="py-2.5 px-3"><span class="bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-mono text-[11px]">${escapeHtml(item.lokasi)}</span></td>
                    <td class="py-2.5 px-3 text-center">
                        <button type="button" data-id="${safeId}" data-sub="${safeSub}" onclick="openOpnameById(this.dataset.id, this.dataset.sub, 'Manual')" class="bg-daihatsu-50 hover:bg-daihatsu-100 text-daihatsu-700 border border-daihatsu-200 px-2.5 py-1 rounded-lg text-xs font-bold transition inline-flex items-center gap-1 shadow-2xs">
                            <i class="fa-solid fa-clipboard-check"></i>
                            <span>Opname</span>
                        </button>
                    </td>
                `;
            } else {
                const isAsetBaik = item.statusAset === 'Baik';
                const asetBadge = isAsetBaik
                    ? `<span class="bg-emerald-100 text-emerald-800 font-semibold px-2 py-0.5 rounded-full text-[10px]">${item.statusAset}</span>`
                    : `<span class="bg-rose-100 text-rose-800 font-bold px-2 py-0.5 rounded-full text-[10px]">${item.statusAset}</span>`;

                const isLabelBaik = item.statusLabel === 'Baik';
                const labelBadge = isLabelBaik
                    ? `<span class="bg-emerald-50 text-emerald-700 font-medium px-2 py-0.5 rounded text-[10px]">Baik</span>`
                    : `<span class="bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded text-[10px]">${item.statusLabel}</span>`;

                let fotoHtml = `<span class="text-slate-400 italic">-</span>`;
                if (item.asetTemuan) {
                    if (item.asetTemuan.startsWith("http")) {
                        fotoHtml = `<a href="${item.asetTemuan}" target="_blank" class="px-2 py-1 bg-astra-50 text-astra-700 border border-astra-200 rounded font-bold text-[10px]">Drive</a>`;
                    } else {
                        fotoHtml = `<button onclick="viewPhotoDetail('${item.asetTemuan}')" class="p-0.5 rounded border border-rose-300 bg-white"><img src="${item.asetTemuan}" class="w-8 h-8 object-cover rounded"></button>`;
                    }
                }

                tr.innerHTML = `
                    <td class="py-2.5 px-3 text-center font-mono text-slate-400 font-bold">${index + 1}</td>
                    <td class="py-2.5 px-3 font-mono text-slate-600 whitespace-nowrap">${formatDisplayDate(item.tanggalScan)}</td>
                    <td class="py-2.5 px-3 font-mono font-bold text-slate-900 whitespace-nowrap">${item.assetId} ${item.subNumber || '0'}</td>
                    <td class="py-2.5 px-3 font-semibold text-slate-700">${item.cabang}</td>
                    <td class="py-2.5 px-3 font-semibold text-slate-800">${item.deskripsi}</td>
                    <td class="py-2.5 px-3 font-mono text-slate-600">${item.lokasiSap || '-'}</td>
                    <td class="py-2.5 px-3 font-mono font-bold text-slate-800">${item.lokasiOpname || '-'}</td>
                    <td class="py-2.5 px-3 font-mono text-slate-500 whitespace-nowrap">${formatDisplayTime(item.waktuScan)}</td>
                    <td class="py-2.5 px-3 whitespace-nowrap">${asetBadge}</td>
                    <td class="py-2.5 px-3 whitespace-nowrap">${labelBadge}</td>
                    <td class="py-2.5 px-3 text-center whitespace-nowrap">${fotoHtml}</td>
                    <td class="py-2.5 px-3 text-slate-600 max-w-xs truncate">${item.keterangan || '-'}</td>
                `;
            }
            tbody.appendChild(tr);
        });
    }
    safeSetText('filterTableCountSummary', `Menampilkan ${targetData.length} unit`);
}

// --- FUNGSI EXPORT EXCEL SESUAI DATA RINCIAN YANG TAMPIL ---
function exportFilterViewToExcel() {
    try {
        const searchVal = safeGetValue('filterSearchInput').toLowerCase().trim();
        const branchVal = safeGetValue('branchSelector', 'ALL');
        
        const scopedMasterAssets = branchVal === 'ALL' 
            ? assets 
            : assets.filter(a => a.cabang.startsWith(branchVal) || branchVal.startsWith(a.cabang));

        const scopedLogs = branchVal === 'ALL' 
            ? historyLogs 
            : historyLogs.filter(h => h.cabang.startsWith(branchVal) || branchVal.startsWith(h.cabang));

        const scannedAssetIds = new Set(scopedLogs.map(h => String(h.assetId).trim().toLowerCase()));

        let exportData = [];
        let filename = "";

        if (activeDashboardFilterType === 'SCANNED') {
            const targetData = scopedLogs.filter(item => {
                const searchTarget = `${item.assetId} ${item.subNumber} ${item.deskripsi} ${item.lokasiSap} ${item.lokasiOpname} ${item.keterangan || ''}`.toLowerCase();
                return searchTarget.includes(searchVal);
            });

            exportData = targetData.map((h, i) => ({
                "NO": i + 1,
                "Tanggal Scan": formatDisplayDate(h.tanggalScan),
                "ID Asset": h.assetId,
                "Sub-Number": h.subNumber || '0',
                "Business Area": h.cabang,
                "Asset Description": h.deskripsi,
                "Lokasi (SAP)": h.lokasiSap,
                "Lokasi (Opname)": h.lokasiOpname,
                "Waktu Scan": h.waktuScan,
                "Status Aset": h.statusAset,
                "Status Label": h.statusLabel,
                "Keterangan": h.keterangan || "-"
            }));
            filename = `Aset_Terscan_${branchVal}_${new Date().toISOString().slice(0,10)}.xlsx`;

        } else if (activeDashboardFilterType === 'PENDING') {
            const pendingAssets = scopedMasterAssets.filter(a => !scannedAssetIds.has(String(a.id).trim().toLowerCase()));
            const targetData = pendingAssets.filter(item => {
                const searchTarget = `${item.id} ${item.subNumber} ${item.deskripsi} ${item.lokasi}`.toLowerCase();
                return searchTarget.includes(searchVal);
            });

            exportData = targetData.map((a, i) => ({
                "NO": i + 1,
                "ID Asset": a.id,
                "Sub-Number": a.subNumber || '0',
                "Business Area": a.cabang,
                "Asset Description": a.deskripsi,
                "Capitalized On": a.capitalizedOn || '-',
                "Room (Lokasi SAP)": a.lokasi,
                "Status": "Belum Di-scan"
            }));
            filename = `Aset_Belum_Discan_${branchVal}_${new Date().toISOString().slice(0,10)}.xlsx`;

        } else if (activeDashboardFilterType === 'CONDITION') {
            // SINKRONISASI LOGIKA FILTER EKSPOR DENGAN TABEL RINCIAN
            const targetData = scopedLogs.filter(item => {
                const targetVal = activeStatusType === 'aset' ? (item.statusAset || "") : (item.statusLabel || "");
                const itemVal = String(targetVal).trim().toLowerCase();
                const filterVal = String(activeConditionFilter).trim().toLowerCase();

                let matchCondition = false;
                if (filterVal.includes('baik')) {
                    matchCondition = itemVal.includes('baik');
                } else if (filterVal.includes('ringan') || filterVal.includes('rusak')) {
                    matchCondition = itemVal.includes('ringan') || itemVal.includes('rusak');
                } else if (filterVal.includes('berat')) {
                    matchCondition = itemVal.includes('berat');
                } else if (filterVal.includes('hilang') || filterVal.includes('tidak')) {
                    matchCondition = itemVal.includes('hilang') || itemVal.includes('tidak');
                } else {
                    matchCondition = itemVal === filterVal || itemVal.includes(filterVal);
                }

                const searchTarget = `${item.assetId} ${item.subNumber} ${item.deskripsi} ${item.lokasiSap} ${item.keterangan || ''}`.toLowerCase();
                return matchCondition && searchTarget.includes(searchVal);
            });

            exportData = targetData.map((h, i) => ({
                "NO": i + 1,
                "Tanggal Scan": formatDisplayDate(h.tanggalScan),
                "ID Asset": h.assetId,
                "Sub-Number": h.subNumber || '0',
                "Business Area": h.cabang,
                "Asset Description": h.deskripsi,
                "Lokasi (SAP)": h.lokasiSap,
                "Lokasi (Opname)": h.lokasiOpname,
                "Waktu Scan": h.waktuScan,
                "Status Aset": h.statusAset,
                "Status Label": h.statusLabel,
                "Keterangan": h.keterangan || "-"
            }));
            filename = `Rincian_${activeStatusType}_${activeConditionFilter}_${branchVal}_${new Date().toISOString().slice(0,10)}.xlsx`;
        }

        if (exportData.length === 0) {
            showToast('Tidak Ada Data', 'Tidak ada data pada tabel rincian ini untuk diexport.', 'warning');
            return;
        }

        const worksheet = XLSX.utils.json_to_sheet(exportData);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Rincian_Filtered");
        XLSX.writeFile(workbook, filename);
        showToast('Export Berhasil', 'File Excel rincian berhasil diunduh.', 'success');
    } catch (err) {
        console.error(err);
        showToast('Gagal Export', 'Terjadi kesalahan saat memproses file Excel.', 'warning');
    }
}
