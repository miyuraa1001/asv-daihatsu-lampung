// ============================================================
// AUDIT HISTORY — Tabel Riwayat Scan, Hapus Log, & Export Excel
// ============================================================

// --- TABLE 2 HISTORY RENDERING ---
function renderHistoryTable() {
    const searchVal = safeGetValue('historySearchInput').toLowerCase().trim();
    const methodVal = safeGetValue('historyMethodFilter', 'ALL');
    const branchVal = safeGetValue('branchSelector', 'ALL');
    const tbody = document.getElementById('historyTableBody');

    if (!tbody) return;
    tbody.innerHTML = '';

    const filtered = historyLogs.filter(item => {
        const searchTarget = `${item.assetId} ${item.subNumber} ${item.deskripsi} ${item.lokasiSap} ${item.lokasiOpname} ${item.keterangan || ''}`.toLowerCase();
        const matchSearch = searchTarget.includes(searchVal);
        const matchMethod = methodVal === 'ALL' || item.metodeOpname === methodVal;
        const matchBranch = branchVal === 'ALL' || item.cabang.startsWith(branchVal) || branchVal.startsWith(item.cabang);

        return matchSearch && matchMethod && matchBranch;
    });

    safeSetText('histStatTotal', historyLogs.length);
    safeSetText('histStatValid', historyLogs.filter(h => h.statusAset === 'Baik').length);
    safeSetText('histStatDamaged', historyLogs.filter(h => h.statusAset !== 'Baik' || h.asetTemuan).length);
    safeSetText('histStatLabelIssue', historyLogs.filter(h => h.statusLabel !== 'Baik').length);

    if (filtered.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="14" class="text-center py-8 text-slate-400">
                    <i class="fa-solid fa-clock-rotate-left text-2xl mb-1 block"></i>
                    Belum ada riwayat stock opname tercatat.
                </td>
            </tr>`;
    } else {
        filtered.forEach((item, index) => {
            const isAsetBaik = item.statusAset === 'Baik';
            const asetBadge = isAsetBaik
                ? `<span class="bg-emerald-100 text-emerald-800 font-semibold px-2 py-0.5 rounded-full text-[10px]"><i class="fa-solid fa-circle-check text-[9px] mr-1"></i>${item.statusAset}</span>`
                : `<span class="bg-rose-100 text-rose-800 font-bold px-2 py-0.5 rounded-full text-[10px]"><i class="fa-solid fa-circle-exclamation text-[9px] mr-1"></i>${item.statusAset}</span>`;

            const isLabelBaik = item.statusLabel === 'Baik';
            const labelBadge = isLabelBaik
                ? `<span class="bg-emerald-50 text-emerald-700 font-medium px-2 py-0.5 rounded text-[10px] border border-emerald-200">Baik</span>`
                : `<span class="bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded text-[10px] border border-amber-300">${item.statusLabel}</span>`;

            const metodeBadge = item.metodeOpname === 'Scan'
                ? `<span class="font-medium text-astra-700 bg-astra-50 px-2 py-0.5 rounded border border-astra-200"><i class="fa-solid fa-barcode text-[9px] mr-1"></i>Scan</span>`
                : `<span class="font-medium text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200"><i class="fa-solid fa-keyboard text-[9px] mr-1"></i>Manual</span>`;

            // Di dalam fungsi renderHistoryTable()
            let fotoHtml = `<span class="text-slate-400 italic text-[11px]">-</span>`;
            if (item.asetTemuan) {
                let imgSrc = item.asetTemuan;
                
                if (imgSrc.startsWith("http")) {
                    // Jika berupa link Google Drive
                    fotoHtml = `
                        <div class="flex items-center justify-center">
                            <a href="${imgSrc}" target="_blank" title="Buka foto di Google Drive" class="px-2.5 py-1 bg-astra-50 hover:bg-astra-100 text-astra-700 border border-astra-200 rounded-lg text-[11px] font-bold transition flex items-center gap-1">
                                <i class="fa-solid fa-arrow-up-right-from-square"></i> Lihat Drive
                            </a>
                        </div>
                    `;
                } else {
                    // Jika berupa Base64 lama
                    fotoHtml = `
                        <div class="flex items-center justify-center">
                            <button onclick="viewPhotoDetail('${imgSrc}')" class="p-0.5 rounded-lg border border-rose-300 bg-white">
                                <img src="${imgSrc}" alt="Temuan" class="w-9 h-9 object-cover rounded">
                            </button>
                        </div>
                    `;
                }
            }

            const tr = document.createElement('tr');
            tr.className = "hover:bg-slate-50 transition border-b border-slate-100 text-xs";
            tr.innerHTML = `
                <td class="py-2.5 px-3 text-center font-mono text-slate-400 text-[11px] font-bold">${index + 1}</td>
                <td class="py-2.5 px-3 font-mono text-slate-600 whitespace-nowrap">${formatDisplayDate(item.tanggalScan)}</td>
                <td class="py-2.5 px-3 font-mono font-bold text-slate-900 whitespace-nowrap">${item.assetId} ${item.subNumber || '0'}</td>
                <td class="py-2.5 px-3 font-semibold text-slate-700">${item.cabang}</td>
                <td class="py-2.5 px-3 font-semibold text-slate-800">${item.deskripsi}</td>
                <td class="py-2.5 px-3 font-mono text-slate-600 bg-slate-50/60">${item.lokasiSap}</td>
                <td class="py-2.5 px-3 font-mono font-bold ${item.lokasiSap !== item.lokasiOpname ? 'text-amber-700 bg-amber-50' : 'text-slate-800'}">${item.lokasiOpname}</td>
                <td class="py-2.5 px-3 font-mono text-slate-500 whitespace-nowrap">${formatDisplayTime(item.waktuScan)}</td>
                <td class="py-2.5 px-3 whitespace-nowrap">${asetBadge}</td>
                <td class="py-2.5 px-3 whitespace-nowrap">${labelBadge}</td>
                <td class="py-2.5 px-3 whitespace-nowrap">${metodeBadge}</td>
                <td class="py-2.5 px-3 text-center whitespace-nowrap">${fotoHtml}</td> <!-- Kolom Foto Temuan yang pas -->
                <td class="py-2.5 px-3 text-slate-600 max-w-xs truncate" title="${item.keterangan || '-'}">${item.keterangan || '-'}</td> <!-- Kolom Keterangan yang pas -->
                <td class="py-2.5 px-3 text-center whitespace-nowrap">
                    <button onclick="deleteSingleLog('${item.assetId}', '${item.subNumber || '0'}')" class="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg transition" title="Hapus log ini">
                        <i class="fa-solid fa-trash-can text-xs"></i>
                    </button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    }

    safeSetText('historyTableCountSummary', `Menampilkan ${filtered.length} dari total ${historyLogs.length} riwayat log pemindaian`);
}

function exportHistoryToExcel() {
    try {
        const searchVal = safeGetValue('historySearchInput').toLowerCase().trim();
        const methodVal = safeGetValue('historyMethodFilter', 'ALL');
        const branchVal = safeGetValue('branchSelector', 'ALL');

        // Filter data sesuai apa yang sedang tampil di tabel riwayat saat ini
        const filtered = historyLogs.filter(item => {
            const searchTarget = `${item.assetId} ${item.subNumber} ${item.deskripsi} ${item.lokasiSap} ${item.lokasiOpname} ${item.keterangan || ''}`.toLowerCase();
            const matchSearch = searchTarget.includes(searchVal);
            const matchMethod = methodVal === 'ALL' || item.metodeOpname === methodVal;
            const matchBranch = branchVal === 'ALL' || item.cabang.startsWith(branchVal) || branchVal.startsWith(item.cabang);

            return matchSearch && matchMethod && matchBranch;
        });

        if (filtered.length === 0) {
            showToast('Tidak Ada Data', 'Tidak ada data riwayat yang sesuai dengan filter saat ini untuk diexport.', 'warning');
            return;
        }

        const exportData = filtered.map((h, i) => ({
            "NO": i + 1,
            "Tanggal Scan": formatDisplayDate(h.tanggalScan),
            "ID Asset": h.assetId,
            "Sub-Number": h.subNumber || '0',
            "Nomor Aset + Sub": `${h.assetId} ${h.subNumber || '0'}`,
            "Business Area": h.cabang,
            "Asset Description": h.deskripsi,
            "Lokasi (SAP)": h.lokasiSap,
            "Lokasi (Opname)": h.lokasiOpname,
            "Waktu Scan": h.waktuScan,
            "Status Aset": h.statusAset,
            "Status Label": h.statusLabel,
            "Metode Opname": h.metodeOpname,
            "Aset Temuan": h.asetTemuan ? "Ada Foto Temuan Terlampir" : "-",
            "Keterangan": h.keterangan || "-"
        }));

        const worksheet = XLSX.utils.json_to_sheet(exportData);
        
        // Penambahan border rapi
        const range = XLSX.utils.decode_range(worksheet['!ref']);
        const thinBorder = {
            top: { style: "thin", color: { rgb: "CCCCCC" } },
            bottom: { style: "thin", color: { rgb: "CCCCCC" } },
            left: { style: "thin", color: { rgb: "CCCCCC" } },
            right: { style: "thin", color: { rgb: "CCCCCC" } }
        };

        for (let R = range.s.r; R <= range.e.r; ++R) {
            for (let C = range.s.c; C <= range.e.c; ++C) {
                const cellAddress = XLSX.utils.encode_cell({ r: R, c: C });
                if (!worksheet[cellAddress]) continue;
                
                if (R === 0) {
                    worksheet[cellAddress].s = {
                        font: { bold: true, color: { rgb: "FFFFFF" } },
                        fill: { fgColor: { rgb: "1E293B" } },
                        border: thinBorder,
                        alignment: { horizontal: "center", vertical: "center" }
                    };
                } else {
                    worksheet[cellAddress].s = {
                        border: thinBorder,
                        alignment: { vertical: "center" }
                    };
                }
            }
        }

        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Riwayat_Opname_Filtered");

        const filename = `Riwayat_Scan_${branchVal !== 'ALL' ? branchVal : 'Semua_Cabang'}_${new Date().toISOString().slice(0,10)}.xlsx`;
        XLSX.writeFile(workbook, filename);

        showToast('Export Berhasil', `File log (${filename}) berhasil diunduh sesuai filter aktif.`, 'success');
    } catch (err) {
        console.error(err);
        showToast('Export Gagal', 'Gagal memproses file Excel.', 'warning');
    }
}

function deleteSingleLog(assetId, subNumber) {
    if (!requireAuthSession()) return;
    askConfirm(
        'Hapus Log Riwayat',
        `Apakah Anda yakin ingin menghapus log untuk Aset ID ${assetId}? Data akan dihapus permanen dari Google Spreadsheet.`,
        () => {
            showToast('Menghapus...', 'Menghapus data dari database...', 'info');

            fetch(PROXY_API_URL, {
                method: 'POST',
                headers: getAuthHeaders(true),
                body: JSON.stringify({
                    action: "deleteLog",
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
                    historyLogs = historyLogs.filter(h => !(String(h.assetId) === String(assetId) && String(h.subNumber || '0') === String(subNumber || '0')));
                    renderHistoryTable();
                    renderKPIs();
                    renderRecapView();
                    
                    // NOTIFIKASI SUKSES DATA DIHAPUS
                    showToast('Berhasil Dihapus!', `Log aset ${assetId} telah berhasil dihapus dari database Google Spreadsheet.`, 'success');
                } else {
                    showToast('Gagal Hapus', res.message || 'Server gagal menghapus data.', 'warning');
                }
            })
            .catch(err => {
                console.error("Delete Error:", err);
                showToast('Koneksi Gagal', 'Tidak dapat terhubung ke server untuk menghapus data.', 'warning');
            });
        }
    );
}

function requestClearAllHistory() {
    if (!requireAuthSession()) return;
    askConfirm(
        'Hapus Semua Riwayat Stock Opname',
        'Apakah Anda yakin ingin membersihkan seluruh log riwayat? Data di Google Spreadsheet akan ikut terhapus permanen.',
        () => {
            showToast('Membersihkan...', 'Mengosongkan seluruh data dari database...', 'info');

            fetch(PROXY_API_URL, {
                method: 'POST',
                headers: getAuthHeaders(true),
                body: JSON.stringify({ action: "clearAllLogs" })
            })
            .then(res => {
                if (handleUnauthorizedResponse(res.status)) return null;
                return res.json();
            })
            .then(res => {
                if (!res) return;
                if (res.status === "success") {
                    historyLogs = [];
                    renderHistoryTable();
                    renderKPIs();
                    renderRecapView();
                    
                    // NOTIFIKASI SUKSES SEMUA DATA DIHAPUS
                    showToast('Database Bersih!', 'Seluruh riwayat pemindaian telah berhasil dikosongkan dari Google Spreadsheet.', 'success');
                } else {
                    showToast('Gagal', res.message || 'Gagal membersihkan log.', 'warning');
                }
            })
            .catch(err => {
                console.error("Clear All Error:", err);
                showToast('Koneksi Gagal', 'Gagal terhubung ke server.', 'warning');
            });
        }
    );
}
