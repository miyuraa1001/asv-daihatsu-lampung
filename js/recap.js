// ============================================================
// RECAP VIEW — Rekapitulasi Aset per Ruangan & Export Excel
// ============================================================

// --- RECAP VIEW RENDERING ---
function renderRecapView() {
    const container = document.getElementById('recapBranchCards');
    const summaryBar = document.getElementById('recapSummaryBar');
    const roomSelect = document.getElementById('recapRoomFilter');
    if (!container) return;

    const selectedBranch = safeGetValue('branchSelector', 'ALL');
    
    if (roomSelect) {
        const currentRoomVal = roomSelect.value;
        const scopedForRooms = selectedBranch === 'ALL' ? assets : assets.filter(a => a.cabang.startsWith(selectedBranch) || selectedBranch.startsWith(a.cabang));
        const uniqueRooms = [...new Set(scopedForRooms.map(a => String(a.lokasi || "").trim().toUpperCase()))].filter(Boolean);
        uniqueRooms.sort();

        let roomOptionsHtml = '<option value="ALL">Semua Ruangan</option>';
        uniqueRooms.forEach(r => {
            roomOptionsHtml += `<option value="${r}">${r}</option>`;
        });
        roomSelect.innerHTML = roomOptionsHtml;
        if (uniqueRooms.includes(currentRoomVal)) {
            roomSelect.value = currentRoomVal;
        }
    }

    const selectedRoom = safeGetValue('recapRoomFilter', 'ALL');

    const scopedAssets = assets.filter(a => {
        const matchBranch = selectedBranch === 'ALL' || a.cabang.startsWith(selectedBranch) || selectedBranch.startsWith(a.cabang);
        const matchRoom = selectedRoom === 'ALL' || String(a.lokasi || "").trim().toUpperCase() === selectedRoom;
        return matchBranch && matchRoom;
    });

    const scopedLogs = selectedBranch === 'ALL' ? historyLogs : historyLogs.filter(h => h.cabang.startsWith(selectedBranch) || selectedBranch.startsWith(h.cabang));

    const scannedAssetIds = new Set(scopedLogs.map(h => h.assetId));
    const totalAssets = scopedAssets.length;
    const totalScanned = scopedAssets.filter(a => scannedAssetIds.has(a.id)).length;
    const totalPending = Math.max(0, totalAssets - totalScanned);
    const uniqueRoomsCount = [...new Set(scopedAssets.map(a => a.lokasi || 'LAINNYA'))].length;

    if (summaryBar) {
        summaryBar.innerHTML = `
            <div class="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200 shadow-xs">
                <p class="text-[10px] sm:text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Aset (Filter)</p>
                <h4 class="text-xl sm:text-2xl font-black text-slate-900 mt-1">${totalAssets} <span class="text-xs font-normal text-slate-500">Unit</span></h4>
            </div>
            <div class="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200 shadow-xs">
                <p class="text-[10px] sm:text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Ruangan</p>
                <h4 class="text-xl sm:text-2xl font-black text-astra-600 mt-1">${uniqueRoomsCount} <span class="text-xs font-normal text-slate-500">Lokasi</span></h4>
            </div>
            <div class="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200 shadow-xs">
                <p class="text-[10px] sm:text-[11px] font-bold text-slate-400 uppercase tracking-wider">Terscan Opname</p>
                <h4 class="text-xl sm:text-2xl font-black text-emerald-600 mt-1">${totalScanned} <span class="text-xs font-normal text-slate-500">Unit</span></h4>
            </div>
            <div class="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200 shadow-xs">
                <p class="text-[10px] sm:text-[11px] font-bold text-slate-400 uppercase tracking-wider">Belum Scan</p>
                <h4 class="text-xl sm:text-2xl font-black text-daihatsu-600 mt-1">${totalPending} <span class="text-xs font-normal text-slate-500">Unit</span></h4>
            </div>
        `;
    }

    container.innerHTML = '';
    const branches = selectedBranch === 'ALL' ? ["D660", "D661", "D662", "D663", "D664"] : [selectedBranch];

    branches.forEach(b => {
        const branchLabel = branchNames[b] || b;
        const bAssets = scopedAssets.filter(a => a.cabang.startsWith(b) || b.startsWith(a.cabang));
        if (bAssets.length === 0) return;

        const branchTotal = bAssets.length;
        const branchScanned = bAssets.filter(a => scannedAssetIds.has(a.id)).length;
        const branchPending = Math.max(0, branchTotal - branchScanned);
        const pct = branchTotal > 0 ? Math.round((branchScanned / branchTotal) * 100) : 0;

        const roomGroups = {};
        bAssets.forEach(item => {
            const roomKey = item.lokasi || 'LAINNYA';
            if (!roomGroups[roomKey]) roomGroups[roomKey] = [];
            roomGroups[roomKey].push(item);
        });

        const card = document.createElement('div');
        card.className = "bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden";

        let roomsHtml = '';
        Object.keys(roomGroups).forEach(roomName => {
            const roomItems = roomGroups[roomName];
            const rScanned = roomItems.filter(i => scannedAssetIds.has(i.id)).length;
            const rPending = roomItems.length - rScanned;

            let rowsHtml = '';
            roomItems.forEach(item => {
                const isScanned = scannedAssetIds.has(item.id);
                const statusTag = isScanned
                    ? `<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">Terscan</span>`
                    : `<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-daihatsu-100 text-daihatsu-800">Belum</span>`;

                rowsHtml += `
                    <tr class="hover:bg-slate-50 transition border-b border-slate-100 text-xs">
                        <td class="py-2.5 px-3 font-mono font-bold text-slate-900">${item.id}</td>
                        <td class="py-2.5 px-3 font-mono text-slate-600">${item.subNumber || '0'}</td>
                        <td class="py-2.5 px-3 font-semibold text-slate-800">${item.deskripsi}</td>
                        <td class="py-2.5 px-3 text-slate-500 font-mono text-[11px]">${item.capitalizedOn || '-'}</td>
                        <td class="py-2.5 px-3">${statusTag}</td>
                    </tr>
                `;
            });

            roomsHtml += `
                <div class="border border-slate-200 rounded-xl overflow-hidden bg-slate-50/50 space-y-2">
                    <div class="bg-slate-100 px-3 sm:px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200 gap-1.5">
                        <div class="flex items-center space-x-2">
                            <i class="fa-solid fa-door-open text-astra-600 text-sm"></i>
                            <h4 class="font-bold text-slate-800 text-xs sm:text-sm">Ruangan: ${roomName}</h4>
                            <span class="bg-astra-100 text-astra-800 text-[10px] font-bold px-2 py-0.5 rounded-full">${roomItems.length} Unit</span>
                        </div>
                        <div class="flex items-center space-x-2 text-[10px] sm:text-[11px]">
                            <span class="text-emerald-700 font-medium bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">Terscan: ${rScanned}</span>
                            <span class="text-daihatsu-700 font-medium bg-daihatsu-50 px-2 py-0.5 rounded border border-daihatsu-200">Belum: ${rPending}</span>
                        </div>
                    </div>
                    <div class="overflow-x-auto px-2 pb-2 custom-scrollbar">
                        <table class="w-full text-left text-xs bg-white rounded-lg border border-slate-200 overflow-hidden min-w-[500px]">
                            <thead class="bg-slate-100 text-slate-500 font-semibold uppercase text-[10px]">
                                <tr>
                                    <th class="py-2 px-3">Asset ID</th>
                                    <th class="py-2 px-3">Sub</th>
                                    <th class="py-2 px-3">Asset Description</th>
                                    <th class="py-2 px-3">Capitalized On</th>
                                    <th class="py-2 px-3">Status</th>
                                </tr>
                            </thead>
                            <tbody class="divide-y divide-slate-100">
                                ${rowsHtml}
                            </tbody>
                        </table>
                    </div>
                </div>
            `;
        });

        card.innerHTML = `
            <div class="p-4 sm:p-5 bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800">
                <div>
                    <div class="flex items-center space-x-2">
                        <span class="bg-daihatsu-600 text-white text-[10px] font-bold px-2 py-0.5 rounded">${b}</span>
                        <h3 class="font-bold text-sm sm:text-base text-white">${branchLabel}</h3>
                    </div>
                    <p class="text-xs text-slate-400 mt-0.5">Total: ${branchTotal} Asset | Terscan: ${branchScanned} | Belum: ${branchPending}</p>
                </div>
                <div class="flex items-center space-x-3">
                    <div class="w-28 sm:w-32 bg-slate-800 h-2.5 rounded-full overflow-hidden">
                        <div class="bg-gradient-to-r from-astra-500 to-emerald-400 h-full rounded-full transition-all duration-500" style="width: ${pct}%"></div>
                    </div>
                    <span class="text-xs sm:text-sm font-black text-emerald-400 min-w-[35px] text-right">${pct}%</span>
                </div>
            </div>
            <div class="p-3 sm:p-4 space-y-3 sm:space-y-4">
                ${roomsHtml}
            </div>
        `;
        container.appendChild(card);
    });
}

function exportRecapToExcel() {
    try {
        const selectedBranch = safeGetValue('branchSelector', 'ALL');
        const selectedRoom = safeGetValue('recapRoomFilter', 'ALL');

        // Filter aset berdasarkan Cabang dan Ruangan yang sedang aktif dipilih
        const scopedAssets = assets.filter(a => {
            const matchBranch = selectedBranch === 'ALL' || a.cabang.startsWith(selectedBranch) || selectedBranch.startsWith(a.cabang);
            const matchRoom = selectedRoom === 'ALL' || String(a.lokasi || "").trim().toUpperCase() === selectedRoom;
            return matchBranch && matchRoom;
        });

        if (scopedAssets.length === 0) {
            showToast('Tidak Ada Data', 'Tidak ada data aset rekap yang sesuai dengan filter saat ini.', 'warning');
            return;
        }

        const exportRows = [];
        scopedAssets.forEach(a => {
            const isScanned = historyLogs.some(h => h.assetId === a.id);
            exportRows.push({
                "Business Area": a.cabang,
                "Nama Cabang": branchNames[a.cabang] || a.cabang,
                "Room (Lokasi SAP)": a.lokasi,
                "Asset ID": a.id,
                "Sub-Number": a.subNumber || '0',
                "Asset Description": a.deskripsi,
                "Capitalized On": a.capitalizedOn || '-',
                "Status Opname": isScanned ? "Sudah Di-Scan" : "Belum Di-Scan"
            });
        });

        const worksheet = XLSX.utils.json_to_sheet(exportRows);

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
        XLSX.utils.book_append_sheet(workbook, worksheet, "Rekap_Filtered");

        const filename = `Rekap_${selectedBranch !== 'ALL' ? selectedBranch : 'Semua_Cabang'}_${selectedRoom !== 'ALL' ? selectedRoom : 'Semua_Ruangan'}_${new Date().toISOString().slice(0,10)}.xlsx`;
        XLSX.writeFile(workbook, filename);
        showToast('Export Berhasil', `File rekap (${filename}) berhasil diunduh sesuai filter.`, 'success');
    } catch (err) {
        console.error(err);
        showToast('Export Gagal', 'Gagal memproses file Excel rekap.', 'warning');
    }
}
