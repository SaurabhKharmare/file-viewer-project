

class FileViewer {
    constructor() {
        this.selectedFile = '';
        this.isProcessing = false;
        this.init();
    }

    init() {
        this.bindEvents();
        this.loadFiles();
        this.initModals();
    }

    bindEvents() {
        const fileSelect = document.getElementById('fileSelect');
        const viewBtn = document.getElementById('viewBtn');
        const downloadBtn = document.getElementById('downloadBtn');

        if (fileSelect) {
            fileSelect.addEventListener('change', (e) => this.onFileSelect(e));
        }

        if (viewBtn) {
            viewBtn.addEventListener('click', () => this.onViewClick());
        }

        if (downloadBtn) {
            downloadBtn.addEventListener('click', () => this.onDownloadClick());
        }

        // Fix modal close buttons
        const modalCloseButtons = document.querySelectorAll('[data-bs-dismiss="modal"]');
        modalCloseButtons.forEach(button => {
            button.addEventListener('click', () => {
                this.hideAllModals();
                this.resetButtonState();
            });
        });

        // Handle escape key for modals
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.hideAllModals();
                this.resetButtonState();
            }
        });
    }

    initModals() {
        this.fileNotFoundModal = new bootstrap.Modal(document.getElementById('fileNotFoundModal'), {
            backdrop: 'static',
            keyboard: true
        });
        
        this.loadingModal = new bootstrap.Modal(document.getElementById('loadingModal'), {
            backdrop: 'static',
            keyboard: false
        });

        // Add event listeners for modal hide events
        document.getElementById('fileNotFoundModal').addEventListener('hidden.bs.modal', () => {
            this.resetButtonState();
        });

        document.getElementById('loadingModal').addEventListener('hidden.bs.modal', () => {
            this.resetButtonState();
        });
    }

    async loadFiles() {
        try {
            const response = await fetch('/get-files/');
            const data = await response.json();
            
            if (data.files) {
                this.populateFileSelect(data.files);
            }
        } catch (error) {
            console.error('Error loading files:', error);
            this.showAlert('Error loading file list', 'danger');
        }
    }

    populateFileSelect(files) {
        const fileSelect = document.getElementById('fileSelect');
        
        // Clear existing options except the first one
        fileSelect.innerHTML = '<option value="">-- Select a file --</option>';
        
        // Add files to dropdown
        files.forEach(file => {
            const option = document.createElement('option');
            option.value = file;
            option.textContent = file;
            fileSelect.appendChild(option);
        });
    }

    onFileSelect(event) {
        this.selectedFile = event.target.value;
        const viewBtn = document.getElementById('viewBtn');
        
        if (viewBtn) {
            viewBtn.disabled = !this.selectedFile || this.isProcessing;
        }
    }

    async onViewClick() {
        if (!this.selectedFile || this.isProcessing) return;

        this.isProcessing = true;
        this.setButtonLoading(true);

        try {
            this.showLoading('Checking file location...');
            
            const response = await fetch('/check-file/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': this.getCSRFToken()
                },
                body: JSON.stringify({
                    'filename': this.selectedFile
                })
            });

            this.hideLoading();

            if (response.ok) {
                const data = await response.json();
                
                if (data.found_locally) {
                    if (data.opened) {
                        this.showAlert(`✅ ${data.message}`, 'success');
                    } else {
                        this.showAlert(`⚠️ ${data.message}`, 'warning');
                    }
                } else {
                    // Show modal for download
                    this.showFileNotFoundModal(data.message);
                }
            } else {
                const data = await response.json();
                this.showAlert(`❌ ${data.error}`, 'danger');
            }
        } catch (error) {
            this.hideLoading();
            console.error('Error:', error);
            this.showAlert('❌ An error occurred while checking the file.', 'danger');
        } finally {
            this.isProcessing = false;
            this.setButtonLoading(false);
        }
    }

    async onDownloadClick() {
        if (!this.selectedFile || this.isProcessing) return;

        this.isProcessing = true;
        const downloadBtn = document.getElementById('downloadBtn');
        const originalText = downloadBtn.innerHTML;

        try {
            // Show loading state on download button
            downloadBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Downloading...';
            downloadBtn.disabled = true;
            
            const response = await fetch('/download-file/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': this.getCSRFToken()
                },
                body: JSON.stringify({
                    'filename': this.selectedFile
                })
            });

            if (response.ok) {
                // Create download
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.style.display = 'none';
                a.href = url;
                a.download = this.selectedFile;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);
                
                this.hideFileNotFoundModal();
                this.showAlert(`✅ File "${this.selectedFile}" downloaded successfully!`, 'success');
            } else {
                const data = await response.json();
                this.showAlert(`❌ ${data.error}`, 'danger');
            }
        } catch (error) {
            console.error('Error:', error);
            this.showAlert('❌ Failed to download file.', 'danger');
        } finally {
            // Reset download button
            downloadBtn.innerHTML = originalText;
            downloadBtn.disabled = false;
            this.isProcessing = false;
        }
    }

    showFileNotFoundModal(message) {
        const modalMessage = document.getElementById('modalMessage');
        if (modalMessage) {
            modalMessage.textContent = message;
        }
        this.fileNotFoundModal.show();
    }

    hideFileNotFoundModal() {
        this.fileNotFoundModal.hide();
    }

    showLoading(message = 'Processing...') {
        const loadingMessage = document.getElementById('loadingMessage');
        if (loadingMessage) {
            loadingMessage.textContent = message;
        }
        this.loadingModal.show();
    }

    hideLoading() {
        try {
            this.loadingModal.hide();
        } catch (error) {
            console.warn('Error hiding loading modal:', error);
        }
    }

    hideAllModals() {
        try {
            this.hideLoading();
            this.hideFileNotFoundModal();
        } catch (error) {
            console.warn('Error hiding modals:', error);
        }
    }

    setButtonLoading(loading) {
        const viewBtn = document.getElementById('viewBtn');
        
        if (loading) {
            viewBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Checking...';
            viewBtn.disabled = true;
        } else {
            viewBtn.innerHTML = '<i class="bi bi-eye me-2"></i>View File';
            viewBtn.disabled = !this.selectedFile;
        }
    }

    resetButtonState() {
        this.isProcessing = false;
        this.setButtonLoading(false);
        
        const downloadBtn = document.getElementById('downloadBtn');
        if (downloadBtn) {
            downloadBtn.innerHTML = '<i class="bi bi-download me-1"></i>Download from Google Drive';
            downloadBtn.disabled = false;
        }
    }

    showAlert(message, type = 'info', duration = 5000) {
        // Remove existing alerts
        const existingAlerts = document.querySelectorAll('.custom-alert');
        existingAlerts.forEach(alert => alert.remove());

        // Create new alert
        const alertDiv = document.createElement('div');
        alertDiv.className = `alert alert-${type} alert-dismissible fade show custom-alert shadow-sm`;
        alertDiv.style.position = 'fixed';
        alertDiv.style.top = '20px';
        alertDiv.style.right = '20px';
        alertDiv.style.zIndex = '9999';
        alertDiv.style.minWidth = '300px';
        alertDiv.style.maxWidth = '500px';
        
        alertDiv.innerHTML = `
            <div class="d-flex align-items-center">
                <div class="flex-grow-1">${message}</div>
                <button type="button" class="btn-close ms-2" data-bs-dismiss="alert" aria-label="Close"></button>
            </div>
        `;
        
        document.body.appendChild(alertDiv);
        
        // Auto-dismiss after duration
        setTimeout(() => {
            if (alertDiv && alertDiv.parentNode) {
                alertDiv.remove();
            }
        }, duration);
    }

    getCSRFToken() {
        let token = '';
        
        // Method 1: From meta tag
        const metaToken = document.querySelector('meta[name="csrf-token"]');
        if (metaToken) {
            token = metaToken.getAttribute('content');
        }
        
        // Method 2: From hidden input
        if (!token) {
            const inputToken = document.querySelector('[name=csrfmiddlewaretoken]');
            if (inputToken) {
                token = inputToken.value;
            }
        }
        
        // Method 3: From cookie
        if (!token) {
            const cookies = document.cookie.split(';');
            for (let cookie of cookies) {
                const [name, value] = cookie.trim().split('=');
                if (name === 'csrftoken') {
                    token = value;
                    break;
                }
            }
        }
        
        return token;
    }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    new FileViewer();
});

// Add some utility functions
window.FileViewerUtils = {
    // Format file size
    formatFileSize: function(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    },

    // Validate file extension
    isValidTextFile: function(filename) {
        return filename.toLowerCase().endsWith('.txt');
    },

    // Sanitize filename
    sanitizeFilename: function(filename) {
        return filename.replace(/[^a-z0-9.-]/gi, '_');
    }
};