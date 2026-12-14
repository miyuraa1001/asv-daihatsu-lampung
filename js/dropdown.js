// ============================================================
// CUSTOM DROPDOWN ENGINE — Pengganti Dropdown Bawaan OS (Desktop & Mobile)
// ============================================================

(function () {
    let activeDropdownState = null;
    let portalRoot = null;

    function getPortalRoot() {
        if (!portalRoot) {
            portalRoot = document.getElementById('asvDropdownPortal');
            if (!portalRoot) {
                portalRoot = document.createElement('div');
                portalRoot.id = 'asvDropdownPortal';
                portalRoot.className = 'fixed inset-0 z-[1100] hidden';
                document.body.appendChild(portalRoot);
            }
        }
        return portalRoot;
    }

    function getDropdownTitle(selectEl) {
        if (selectEl.dataset.dropdownTitle) return selectEl.dataset.dropdownTitle;
        if (selectEl.id === 'branchSelector') return 'Pilih Cabang';
        if (selectEl.id === 'roomFilter' || selectEl.id === 'recapRoomFilter') return 'Filter Ruangan';
        if (selectEl.id === 'historyMethodFilter') return 'Metode Opname';
        if (selectEl.id === 'opnameInputStatusAset') return 'Status Aset';
        if (selectEl.id === 'opnameInputStatusLabel') return 'Status Label Barcode';
        if (selectEl.id === 'newAssetCabang') return 'Business Area';

        const parent = selectEl.parentElement;
        if (parent) {
            const label = parent.querySelector('label');
            if (label && label.textContent.trim()) {
                return label.textContent.replace('*', '').replace(':', '').trim();
            }
        }
        return 'Pilih Opsi';
    }

    function syncTriggerLabel(selectEl) {
        const trigger = selectEl._asvTrigger;
        if (!trigger) return;
        const labelSpan = trigger.querySelector('.asv-dropdown-label');
        if (!labelSpan) return;

        const selectedOption = selectEl.options[selectEl.selectedIndex] || selectEl.options[0];
        labelSpan.textContent = selectedOption ? selectedOption.textContent.trim() : '-';
        trigger.disabled = !!selectEl.disabled;
    }

    function closeActiveDropdown(restoreFocus = false) {
        if (!activeDropdownState) return;
        const { trigger } = activeDropdownState;
        if (trigger) {
            trigger.setAttribute('aria-expanded', 'false');
        }

        const root = getPortalRoot();
        root.classList.add('hidden');
        root.innerHTML = '';

        activeDropdownState = null;

        if (restoreFocus && trigger) {
            trigger.focus();
        }
    }

    function selectOptionValue(selectEl, value) {
        const prevValue = selectEl.value;
        selectEl.value = value;
        syncTriggerLabel(selectEl);
        closeActiveDropdown(true);

        if (prevValue !== value) {
            selectEl.dispatchEvent(new Event('change', { bubbles: true }));
        }
    }

    function openCustomDropdown(selectEl, trigger) {
        if (selectEl.disabled) return;

        // Toggle jika dropdown yang sama sedang terbuka
        if (activeDropdownState && activeDropdownState.selectEl === selectEl) {
            closeActiveDropdown(true);
            return;
        }

        closeActiveDropdown(false);

        const options = Array.from(selectEl.options).map((opt, idx) => ({
            value: opt.value,
            label: opt.textContent.trim(),
            disabled: opt.disabled,
            selected: opt.value === selectEl.value,
            index: idx
        }));

        const isMobile = window.innerWidth < 640;
        const showSearch = options.length > 6;
        const title = getDropdownTitle(selectEl);

        const root = getPortalRoot();
        root.innerHTML = '';
        root.classList.remove('hidden');

        // Backdrop transparan (desktop) atau blur gelap (mobile)
        const backdrop = document.createElement('div');
        backdrop.className = isMobile
            ? 'fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-3'
            : 'fixed inset-0 bg-transparent';
        backdrop.addEventListener('click', () => closeActiveDropdown(true));

        // Panel Dropdown
        const panel = document.createElement('div');
        panel.setAttribute('role', 'listbox');
        panel.setAttribute('aria-label', title);
        panel.addEventListener('click', (e) => e.stopPropagation());

        if (isMobile) {
            panel.className = 'asv-dropdown-panel-mobile bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[75vh]';
        } else {
            panel.className = 'asv-dropdown-panel-desktop fixed bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col';
        }

        // Header (Mobile Sheet)
        if (isMobile) {
            const header = document.createElement('div');
            header.className = 'px-4 py-3.5 bg-slate-900 text-white flex items-center justify-between shrink-0';
            header.innerHTML = `
                <div class="flex items-center gap-2 min-w-0">
                    <span class="w-2 h-2 rounded-full bg-daihatsu-500 shrink-0"></span>
                    <h4 class="font-bold text-xs tracking-wide truncate"></h4>
                </div>
                <button type="button" class="text-slate-400 hover:text-white p-1 rounded-lg transition" aria-label="Tutup">
                    <i class="fa-solid fa-xmark text-base"></i>
                </button>
            `;
            header.querySelector('h4').textContent = title;
            header.querySelector('button').addEventListener('click', () => closeActiveDropdown(true));
            panel.appendChild(header);
        }

        // Kotak Pencarian (otomatis muncul jika opsi > 6, misal Filter Ruangan)
        let searchInput = null;
        if (showSearch) {
            const searchWrap = document.createElement('div');
            searchWrap.className = 'p-2.5 border-b border-slate-100 bg-slate-50/80 shrink-0';
            searchWrap.innerHTML = `
                <div class="relative">
                    <i class="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[11px]"></i>
                    <input type="text" placeholder="Cari ${title.toLowerCase()}..." class="w-full pl-8 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-daihatsu-500">
                </div>
            `;
            searchInput = searchWrap.querySelector('input');
            panel.appendChild(searchWrap);
        }

        // Daftar Opsi
        const listEl = document.createElement('div');
        listEl.className = 'asv-dropdown-list overflow-y-auto custom-scrollbar p-1.5 space-y-0.5 ' + (isMobile ? 'flex-1' : 'max-h-64');
        panel.appendChild(listEl);

        let focusedIdx = Math.max(0, options.findIndex((o) => o.selected));
        let filteredOptions = options.slice();

        function renderOptions(query = '') {
            const q = query.trim().toLowerCase();
            filteredOptions = q
                ? options.filter((o) => o.label.toLowerCase().includes(q) || o.value.toLowerCase().includes(q))
                : options.slice();

            listEl.innerHTML = '';

            if (filteredOptions.length === 0) {
                const emptyEl = document.createElement('div');
                emptyEl.className = 'py-6 px-3 text-center text-xs text-slate-400 font-medium';
                emptyEl.textContent = 'Opsi tidak ditemukan';
                listEl.appendChild(emptyEl);
                return;
            }

            if (focusedIdx >= filteredOptions.length) focusedIdx = 0;

            filteredOptions.forEach((opt, idx) => {
                const itemBtn = document.createElement('button');
                itemBtn.type = 'button';
                itemBtn.setAttribute('role', 'option');
                itemBtn.setAttribute('aria-selected', opt.selected ? 'true' : 'false');
                itemBtn.disabled = opt.disabled;

                const isSelected = opt.selected;
                itemBtn.className =
                    'w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-xs text-left transition ' +
                    (opt.disabled
                        ? 'text-slate-300 cursor-not-allowed'
                        : isSelected
                            ? 'bg-daihatsu-50 text-daihatsu-700 font-bold'
                            : 'text-slate-700 hover:bg-slate-100 font-medium cursor-pointer');

                const textSpan = document.createElement('span');
                textSpan.className = 'truncate';
                textSpan.textContent = opt.label;
                itemBtn.appendChild(textSpan);

                if (isSelected) {
                    const checkIcon = document.createElement('i');
                    checkIcon.className = 'fa-solid fa-check text-daihatsu-600 text-[11px] shrink-0';
                    itemBtn.appendChild(checkIcon);
                }

                itemBtn.addEventListener('click', () => {
                    if (!opt.disabled) {
                        selectOptionValue(selectEl, opt.value);
                    }
                });

                itemBtn.addEventListener('mouseenter', () => {
                    focusedIdx = idx;
                });

                listEl.appendChild(itemBtn);
            });
        }

        renderOptions();

        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                focusedIdx = 0;
                renderOptions(e.target.value);
            });
        }

        backdrop.appendChild(panel);
        root.appendChild(backdrop);

        // Positioning khusus Desktop (viewport-aware + auto-flip)
        if (!isMobile) {
            const rect = trigger.getBoundingClientRect();
            const viewportW = window.innerWidth;
            const viewportH = window.innerHeight;
            const panelWidth = Math.min(Math.max(rect.width, 210), Math.min(340, viewportW - 24));

            panel.style.width = `${panelWidth}px`;

            let left = rect.left;
            if (left + panelWidth > viewportW - 12) {
                left = Math.max(12, rect.right - panelWidth);
            }
            panel.style.left = `${left}px`;

            // Ukur tinggi panel setelah dipasang ke DOM
            const panelHeight = panel.offsetHeight || 240;
            const spaceBelow = viewportH - rect.bottom - 12;
            const spaceAbove = rect.top - 12;

            if (spaceBelow >= panelHeight || spaceBelow >= spaceAbove) {
                panel.style.top = `${rect.bottom + 6}px`;
                panel.style.maxHeight = `${Math.max(140, spaceBelow)}px`;
            } else {
                const topPos = Math.max(12, rect.top - panelHeight - 6);
                panel.style.top = `${topPos}px`;
                panel.style.maxHeight = `${Math.max(140, spaceAbove)}px`;
            }
        }

        trigger.setAttribute('aria-expanded', 'true');
        activeDropdownState = {
            selectEl,
            trigger,
            panel,
            listEl,
            getFilteredOptions: () => filteredOptions,
            getFocusedIdx: () => focusedIdx,
            setFocusedIdx: (n) => {
                focusedIdx = n;
                const btns = listEl.querySelectorAll('button[role="option"]');
                btns.forEach((b, i) => {
                    if (i === focusedIdx) {
                        b.classList.add('ring-2', 'ring-daihatsu-500/40');
                        b.scrollIntoView({ block: 'nearest' });
                    } else {
                        b.classList.remove('ring-2', 'ring-daihatsu-500/40');
                    }
                });
            }
        };

        // Fokus ke search input hanya di desktop (di mobile jangan auto-focus agar keyboard tidak langsung muncul menutupi layar)
        setTimeout(() => {
            if (searchInput && !isMobile) {
                searchInput.focus();
            } else {
                const selectedBtn = listEl.querySelector('button[aria-selected="true"]');
                if (selectedBtn) selectedBtn.scrollIntoView({ block: 'nearest' });
            }
        }, 30);
    }

    function enhanceSelectElement(selectEl) {
        if (!selectEl || selectEl.dataset.asvEnhanced === 'true') return;
        selectEl.dataset.asvEnhanced = 'true';

        // Buat tombol trigger kustom mewarisi class visual asli dari <select>
        const trigger = document.createElement('button');
        trigger.type = 'button';
        trigger.className = (selectEl.className || '') + ' asv-dropdown-trigger';
        trigger.setAttribute('aria-haspopup', 'listbox');
        trigger.setAttribute('aria-expanded', 'false');
        trigger.setAttribute('aria-label', getDropdownTitle(selectEl));
        if (selectEl.id) {
            trigger.dataset.forSelect = selectEl.id;
        }

        const labelSpan = document.createElement('span');
        labelSpan.className = 'asv-dropdown-label truncate flex-1';
        trigger.appendChild(labelSpan);

        const chevron = document.createElement('i');
        chevron.className = 'fa-solid fa-chevron-down text-[10px] text-slate-400 asv-dropdown-chevron';
        trigger.appendChild(chevron);

        // Sembunyikan <select> native secara aksesibel tanpa menghapus dari DOM
        selectEl.className = 'asv-native-select-hidden';
        selectEl.tabIndex = -1;
        selectEl.setAttribute('aria-hidden', 'true');

        // Sisipkan tombol trigger tepat setelah <select>
        selectEl.parentNode.insertBefore(trigger, selectEl.nextSibling);
        selectEl._asvTrigger = trigger;

        syncTriggerLabel(selectEl);

        // Buka custom picker saat tombol diklik
        trigger.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            openCustomDropdown(selectEl, trigger);
        });

        // Buka custom picker via keyboard (ArrowDown / Enter / Space)
        trigger.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                openCustomDropdown(selectEl, trigger);
            }
        });

        // Sinkron otomatis jika <select> berubah secara programatis atau via event
        selectEl.addEventListener('change', () => syncTriggerLabel(selectEl));

        if (selectEl.form) {
            selectEl.form.addEventListener('reset', () => {
                setTimeout(() => syncTriggerLabel(selectEl), 0);
            });
        }

        // Pantau perubahan opsi dinamis (seperti populateRoomFilterDropdown & renderRecapView)
        const observer = new MutationObserver(() => {
            syncTriggerLabel(selectEl);
        });
        observer.observe(selectEl, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['disabled', 'selected']
        });
    }

    function initCustomDropdowns() {
        const selects = document.querySelectorAll('select');
        selects.forEach((selectEl) => enhanceSelectElement(selectEl));
    }

    function refreshCustomDropdown(selectId) {
        const selectEl = document.getElementById(selectId);
        if (!selectEl) return;
        if (selectEl.dataset.asvEnhanced !== 'true') {
            enhanceSelectElement(selectEl);
        } else {
            syncTriggerLabel(selectEl);
        }
    }

    function refreshAllCustomDropdowns() {
        document.querySelectorAll('select[data-asv-enhanced="true"]').forEach((el) => syncTriggerLabel(el));
    }

    // Navigasi keyboard saat dropdown terbuka
    document.addEventListener('keydown', (e) => {
        if (!activeDropdownState) return;

        if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            closeActiveDropdown(true);
            return;
        }

        const opts = activeDropdownState.getFilteredOptions();
        if (!opts || opts.length === 0) return;

        if (e.key === 'ArrowDown') {
            e.preventDefault();
            const next = (activeDropdownState.getFocusedIdx() + 1) % opts.length;
            activeDropdownState.setFocusedIdx(next);
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            const prev = (activeDropdownState.getFocusedIdx() - 1 + opts.length) % opts.length;
            activeDropdownState.setFocusedIdx(prev);
        } else if (e.key === 'Enter' && document.activeElement?.tagName !== 'BUTTON') {
            e.preventDefault();
            const current = opts[activeDropdownState.getFocusedIdx()];
            if (current && !current.disabled) {
                selectOptionValue(activeDropdownState.selectEl, current.value);
            }
        }
    });

    // Tutup floating dropdown desktop hanya jika lebar layar berubah (abaikan perubahan tinggi akibat keyboard virtual mobile)
    let lastWindowWidth = window.innerWidth;
    window.addEventListener('resize', () => {
        const currentWidth = window.innerWidth;
        const widthChanged = Math.abs(currentWidth - lastWindowWidth) > 20;
        lastWindowWidth = currentWidth;
        if (activeDropdownState && widthChanged && currentWidth >= 640) {
            closeActiveDropdown(false);
        }
    });

    // Expose ke global scope
    window.initCustomDropdowns = initCustomDropdowns;
    window.refreshCustomDropdown = refreshCustomDropdown;
    window.refreshAllCustomDropdowns = refreshAllCustomDropdowns;
    window.closeActiveDropdown = closeActiveDropdown;

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initCustomDropdowns);
    } else {
        initCustomDropdowns();
    }
})();
