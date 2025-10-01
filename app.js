// =======================================================
//   SmartReportDrive - Versi Simulasi Lokal (No-Backend)
// =======================================================

document.addEventListener('DOMContentLoaded', () => {

     const isLoggedIn = sessionStorage.getItem('isLoggedIn');
    if (isLoggedIn !== 'true') {
        // Jika status login tidak ada, paksa kembali ke halaman login
        window.location.href = 'login.html';
        return; // Hentikan eksekusi sisa kode
    }
    
    // --- ELEMENT REFERENCES ---
    const toggleButton = document.getElementById('toggle-report-list');
    const reportContent = document.getElementById('report-content');
    const fileInput = document.getElementById('file-input');
    const uploadBtn = document.getElementById('upload-btn');
    const dropArea = document.getElementById('drop-area');
    const fileListContainer = document.getElementById('file-list');
    const emptyState = document.getElementById('empty-state');
    const loadingOverlay = document.getElementById('loading-overlay');
    const userIdDisplay = document.getElementById('user-id-display');
    const uploadInstruction = document.getElementById('upload-instr');
    const logoutBtn = document.getElementById('logout-btn');
     // === LOGIKA BARU: Logout ===
    logoutBtn.addEventListener('click', () => {
        // Hapus status login dari session storage
        sessionStorage.removeItem('isLoggedIn');
        
        // Arahkan pengguna kembali ke halaman login
        window.location.href = 'login.html';
    });
    
    // Modal Elements
    const customModal = document.getElementById('custom-modal');
    const modalTitle = document.getElementById('modal-title');
    const modalMessage = document.getElementById('modal-message');
    const modalInputContainer = document.getElementById('modal-input-container');
    const modalInputField = document.getElementById('modal-input-field');
    const modalCancelBtn = document.getElementById('modal-cancel-btn');
    const modalConfirmBtn = document.getElementById('modal-confirm-btn');

    // --- STATE & DATA LOKAL ---
    let localFiles = [];
    const FAKE_USER_ID = 'user-lokal-123';
    const LOCAL_STORAGE_KEY = 'smartdrive_files';
    let selectedFile = null;

    // === LOGIKA BARU: Accordion/Collapsible ===
    toggleButton.addEventListener('click', () => {
        toggleButton.classList.toggle('open');
        reportContent.classList.toggle('open');
    });
    // === AKHIR LOGIKA BARU ===
    
    // --- HELPER FUNCTIONS ---
    const showLoading = (message = 'Memproses...') => {
        loadingOverlay.querySelector('span').textContent = message;
        loadingOverlay.style.display = 'flex';
    };
    const hideLoading = () => {
        loadingOverlay.style.display = 'none';
    };
    const formatFileSize = (bytes) => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
    };
    const getFileExtension = (filename) => filename.slice((filename.lastIndexOf(".") - 1 >>> 0) + 2).toLowerCase();
    
    // --- MODAL LOGIC (UI) ---
    function showCustomModal({ title, message, inputPlaceholder = false, confirmText = 'OK', cancelText = 'Batal' }) {
        return new Promise(resolve => {
            modalTitle.textContent = title;
            modalMessage.textContent = message;
            modalConfirmBtn.textContent = confirmText;
            modalCancelBtn.textContent = cancelText;

            modalInputContainer.style.display = inputPlaceholder ? 'block' : 'none';
            if (inputPlaceholder) {
                modalInputField.placeholder = inputPlaceholder;
                modalInputField.value = '';
                modalInputField.focus();
            }
            
            modalConfirmBtn.onclick = () => { customModal.style.display = 'none'; resolve(inputPlaceholder ? modalInputField.value : true); };
            modalCancelBtn.onclick = () => { customModal.style.display = 'none'; resolve(inputPlaceholder ? null : false); };

            customModal.style.display = 'flex';
        });
    }
    const showCustomAlert = (title, message) => showCustomModal({ title, message, confirmText: 'OK' });
    
    // --- DATA & RENDER FUNCTIONS (Logika Utama Lokal) ---
    function saveFilesToLocalStorage() {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(localFiles));
    }

    function loadFilesFromLocalStorage() {
    const storedFiles = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (storedFiles) {
        localFiles = JSON.parse(storedFiles);
    } else {
        // Biarkan kosong agar aplikasi dimulai tanpa data contoh
        localFiles = [];
    }
}
    
    function renderFileList() {
        fileListContainer.innerHTML = ''; 
        
        const hasFiles = localFiles.length > 0;
        emptyState.style.display = hasFiles ? 'none' : 'block';
        
        if (!hasFiles) {
            // Jika tidak ada file, pastikan area laporan tertutup
            toggleButton.classList.remove('open');
            reportContent.classList.remove('open');
        }

        localFiles.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

        localFiles.forEach(file => {
            const ext = getFileExtension(file.name);
            const icon = ext === 'pdf' ? 'fa-solid fa-file-pdf' :
                         ext.match(/doc|docx/) ? 'fa-solid fa-file-word' :
                         ext.match(/xls|xlsx/) ? 'fa-solid fa-file-excel' :
                         ext.match(/ppt|pptx/) ? 'fa-solid fa-file-powerpoint' :
                         'fa-solid fa-file';

            const isOwner = file.uploaderId === FAKE_USER_ID;
            const ownerText = isOwner ? 'Anda' : 'Orang Lain';
            const createdDate = new Date(file.createdAt).toLocaleDateString('id-ID', { year: 'numeric', month: 'short', day: 'numeric' });

            const fileRowHTML = `
                <div class="file-row">
                    <div class="thumb"><i class="${icon}"></i></div>
                    <div class="file-info">
                        <h3 title="${file.name}">${file.name}</h3>
                        <p class="file-meta">${formatFileSize(file.size)} &bull; ${createdDate} &bull; oleh ${ownerText}</p>
                    </div>
                    <div class="actions">
                        <button class="btn" title="Lihat" onclick="window.handleView('${file.id}', '${file.name}')"><i class="fas fa-eye"></i></button>
                        <button class="btn" title="Unduh" onclick="window.handleView('${file.id}', '${file.name}', true)"><i class="fas fa-download"></i></button>
                        ${isOwner ? `<button class="btn btn-delete" title="Hapus" onclick="window.handleDelete('${file.id}', '${file.name}')"><i class="fas fa-trash-alt"></i></button>` : ''}
                    </div>
                </div>
            `;
            fileListContainer.insertAdjacentHTML('beforeend', fileRowHTML);
        });
    }

    // --- CRUD OPERATIONS (Versi Lokal) ---
    function addNewFile(file) {
        showLoading(`Menambahkan ${file.name}...`);
        
        const newFile = {
            id: 'file-' + Date.now(),
            name: file.name, size: file.size, type: file.type,
            uploaderId: FAKE_USER_ID,
            createdAt: new Date().toISOString(),
        };
        
        localFiles.unshift(newFile);
        saveFilesToLocalStorage();

        selectedFile = null;
        fileInput.value = '';
        uploadBtn.disabled = true;
        uploadInstruction.innerHTML = '<i class="fas fa-cloud-upload-alt"></i> Tarik & lepas file di sini, atau <strong>klik untuk memilih</strong>.';

        setTimeout(() => {
            renderFileList();
            hideLoading();
            // Otomatis buka daftar laporan setelah upload berhasil
            if (!reportContent.classList.contains('open')) {
                toggleButton.click();
            }
        }, 500);
    }

    function deleteFile(fileId) {
        localFiles = localFiles.filter(file => file.id !== fileId);
        saveFilesToLocalStorage();
        renderFileList();
    }
    
    // --- GLOBAL ACTION HANDLERS (agar bisa dipanggil dari HTML) ---
    window.handleView = (fileId, fileName, download = false) => {
        const action = download ? 'mengunduh' : 'melihat pratinjau';
        showCustomAlert(`Simulasi Aksi`, `Ini adalah simulasi untuk ${action} file "${fileName}".`);
    };

    window.handleDelete = async (fileId, fileName) => {
        const confirmed = await showCustomModal({
            title: "Konfirmasi Hapus",
            message: `Anda yakin ingin menghapus "${fileName}"?`,
            confirmText: "Ya, Hapus",
            cancelText: "Batal"
        });
        
        if (confirmed) {
            showLoading(`Menghapus ${fileName}...`);
            setTimeout(() => {
                deleteFile(fileId);
                hideLoading();
            }, 500);
        }
    };
    
    // --- UI EVENT LISTENERS (Upload & Drag-Drop) ---
    uploadBtn.addEventListener('click', () => { if (selectedFile) addNewFile(selectedFile); });
    function handleFileSelection(files) {
        if (files.length > 0) {
            selectedFile = files[0];
            uploadBtn.disabled = false;
            uploadInstruction.innerHTML = `<strong>File dipilih:</strong> ${selectedFile.name}`;
        }
    }
    fileInput.addEventListener('change', (e) => handleFileSelection(e.target.files));
    dropArea.addEventListener('click', () => fileInput.click());
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        dropArea.addEventListener(eventName, e => {
            e.preventDefault(); e.stopPropagation();
            if (eventName === 'dragenter' || eventName === 'dragover') dropArea.classList.add('drag');
            else dropArea.classList.remove('drag');
        }, false);
    });
    dropArea.addEventListener('drop', (e) => {
        handleFileSelection(e.dataTransfer.files);
    }, false);

    // --- INITIALIZATION ---
    function initializeApp() {
        loadFilesFromLocalStorage();
        renderFileList();
        userIdDisplay.textContent = FAKE_USER_ID;
    }

    initializeApp();
});