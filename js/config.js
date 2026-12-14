// ============================================================
// CONFIG & GLOBAL STATE — Konfigurasi & State Global Aplikasi
// ============================================================

// --- DATA STATE & CONFIGURATION ---
const branchNames = {
    "D660": "LAMPUNG A. YANI",
    "D661": "LAMPUNG S. HATTA",
    "D662": "BANDAR JAYA",
    "D663": "LAMPUNG UTARA",
    "D664": "LAMPUNG TIMUR"
};

let assets = [];

let historyLogs = [];

let activeOpnameAsset = null;

let activeOpnameMethod = 'Scan';

let activeEvidencePhoto = null;

let toastTimeout = null;

let pendingConfirmCallback = null;

let currentPage = 1;

let html5QrCodeScanner = null;

let isAutoSaveMode = false;

let googleSheetsWebhookUrl = localStorage.getItem('app_sheets_url') || '';

let currentMasterStatusFilter = 'ALL';

let activeDashboardFilterType = 'SCANNED';

let activeConditionFilter = null; // 'Baik', 'Rusak Ringan', 'Rusak Berat', 'Hilang', dll

let activeStatusType = 'aset'; // 'aset' (untuk status fisik aset) atau 'label' (untuk status label barcode)

const itemsPerPage = 15;

// API Backend Proxy URL
const PROXY_API_URL = "/api/proxy";
