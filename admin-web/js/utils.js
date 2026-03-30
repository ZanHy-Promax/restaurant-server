// Utility functions for enhanced UX

// Debounce function for search inputs
function debounce(func, wait, immediate) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            timeout = null;
            if (!immediate) func(...args);
        };
        const callNow = immediate && !timeout;
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
        if (callNow) func(...args);
    };
}

// Throttle function for scroll events
function throttle(func, limit) {
    let inThrottle;
    return function() {
        const args = arguments;
        const context = this;
        if (!inThrottle) {
            func.apply(context, args);
            inThrottle = true;
            setTimeout(() => inThrottle = false, limit);
        }
    }
}

const BROKEN_VIETNAMESE_SOURCE = '(?:Ã.|Ä.|Å.|Æ.|á[º»¼½¾]|Â[£¥]|ø|¼|½|¾|�)';
const BROKEN_VIETNAMESE_PATTERN = new RegExp(BROKEN_VIETNAMESE_SOURCE);
const BROKEN_VIETNAMESE_PATTERN_GLOBAL = new RegExp(BROKEN_VIETNAMESE_SOURCE, 'g');
const VIETNAMESE_CHAR_PATTERN = /[À-ỹ]/g;
const REPLACEMENT_CHAR_PATTERN = /\uFFFD/;

function decodeUtf8String(str) {
    if (!str) return null;
    try {
        if (typeof TextDecoder !== 'undefined') {
            const decoder = new TextDecoder('utf-8', { fatal: false });
            const bytes = new Uint8Array(str.length);
            for (let i = 0; i < str.length; i++) {
                bytes[i] = str.charCodeAt(i) & 0xff;
            }
            return decoder.decode(bytes);
        }
    } catch (primaryError) {
        // Fallback handled below
    }

    try {
        return decodeURIComponent(escape(str));
    } catch (fallbackError) {
        return null;
    }
}

function countBrokenSequences(str = '') {
    if (!str) return 0;
    let count = 0;
    BROKEN_VIETNAMESE_PATTERN_GLOBAL.lastIndex = 0;
    while (BROKEN_VIETNAMESE_PATTERN_GLOBAL.exec(str)) {
        count++;
    }
    return count;
}

function countVietnameseChars(str = '') {
    if (!str) return 0;
    let count = 0;
    VIETNAMESE_CHAR_PATTERN.lastIndex = 0;
    while (VIETNAMESE_CHAR_PATTERN.exec(str)) {
        count++;
    }
    return count;
}

function fixVietnameseEncoding(str = '') {
    if (!str || typeof str !== 'string') return str;
    if (!BROKEN_VIETNAMESE_PATTERN.test(str) && !REPLACEMENT_CHAR_PATTERN.test(str)) return str;

    const decoded = decodeUtf8String(str);
    if (!decoded || decoded === str) return str;
    if (REPLACEMENT_CHAR_PATTERN.test(decoded)) return str;

    const originalBroken = countBrokenSequences(str);
    const decodedBroken = countBrokenSequences(decoded);
    const originalVietnamese = countVietnameseChars(str);
    const decodedVietnamese = countVietnameseChars(decoded);

    if (decodedBroken < originalBroken || decodedVietnamese > originalVietnamese) {
        return decoded;
    }

    return str;
}

function sanitizeVietnameseText(value) {
    if (typeof value === 'string') {
        return fixVietnameseEncoding(value);
    }

    if (Array.isArray(value)) {
        return value.map(item => sanitizeVietnameseText(item));
    }

    if (value && typeof value === 'object') {
        const sanitized = {};
        Object.keys(value).forEach(key => {
            sanitized[key] = sanitizeVietnameseText(value[key]);
        });
        return sanitized;
    }

    return value;
}

// Format currency with Vietnamese locale
function formatCurrency(amount) {
    if (amount === null || amount === undefined) return '0 ₫';
    return new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(amount);
}

// Format date with Vietnamese locale
function formatDate(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleString('vi-VN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Format relative time (e.g., "2 phút trước")
function formatRelativeTime(dateString) {
    if (!dateString) return '';
    
    const now = new Date();
    const date = new Date(dateString);
    const diffInSeconds = Math.floor((now - date) / 1000);
    
    if (diffInSeconds < 60) {
        return 'Vừa xong';
    } else if (diffInSeconds < 3600) {
        const minutes = Math.floor(diffInSeconds / 60);
        return `${minutes} phút trước`;
    } else if (diffInSeconds < 86400) {
        const hours = Math.floor(diffInSeconds / 3600);
        return `${hours} giờ trước`;
    } else {
        const days = Math.floor(diffInSeconds / 86400);
        return `${days} ngày trước`;
    }
}

// Validate email
function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

// Validate phone number (Vietnamese format)
function isValidPhone(phone) {
    const phoneRegex = /^(\+84|84|0)(3|5|7|8|9)[0-9]{8}$/;
    return phoneRegex.test(phone.replace(/\s/g, ''));
}

// Generate random ID
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// Copy to clipboard
async function copyToClipboard(text) {
    try {
        await navigator.clipboard.writeText(text);
        notificationManager.success('Đã sao chép vào clipboard');
        return true;
    } catch (err) {
        console.error('Failed to copy: ', err);
        notificationManager.error('Không thể sao chép');
        return false;
    }
}

// Download file
function downloadFile(data, filename, type = 'text/plain') {
    const blob = new Blob([data], { type });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
}

// Local storage helpers
const storage = {
    set(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch (e) {
            console.error('Storage set error:', e);
            return false;
        }
    },
    
    get(key, defaultValue = null) {
        try {
            const item = localStorage.getItem(key);
            return item ? JSON.parse(item) : defaultValue;
        } catch (e) {
            console.error('Storage get error:', e);
            return defaultValue;
        }
    },
    
    remove(key) {
        try {
            localStorage.removeItem(key);
            return true;
        } catch (e) {
            console.error('Storage remove error:', e);
            return false;
        }
    },
    
    clear() {
        try {
            localStorage.clear();
            return true;
        } catch (e) {
            console.error('Storage clear error:', e);
            return false;
        }
    }
};

// Enhanced API request with retry logic
async function apiRequestWithRetry(url, options = {}, maxRetries = 3) {
    let lastError;
    
    for (let i = 0; i <= maxRetries; i++) {
        try {
            const response = await fetch(url, options);
            
            if (response.status === 401) {
                // Token expired, redirect to login
                storage.remove('token');
                window.location.href = 'login.html';
                return;
            }
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            
            const data = await response.json();
            return sanitizeVietnameseText(data);
        } catch (error) {
            lastError = error;
            
            if (i < maxRetries) {
                // Wait before retry (exponential backoff)
                const delay = Math.pow(2, i) * 1000;
                await new Promise(resolve => setTimeout(resolve, delay));
                console.log(`Retrying request (${i + 1}/${maxRetries})...`);
            }
        }
    }
    
    throw lastError;
}

// Image compression utility
function compressImage(file, maxWidth = 800, quality = 0.8) {
    return new Promise((resolve) => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        const img = new Image();
        
        img.onload = () => {
            // Calculate new dimensions
            let { width, height } = img;
            
            if (width > maxWidth) {
                height = (height * maxWidth) / width;
                width = maxWidth;
            }
            
            canvas.width = width;
            canvas.height = height;
            
            // Draw and compress
            ctx.drawImage(img, 0, 0, width, height);
            canvas.toBlob(resolve, 'image/jpeg', quality);
        };
        
        img.src = URL.createObjectURL(file);
    });
}

// Keyboard shortcuts manager
class KeyboardShortcuts {
    constructor() {
        this.shortcuts = new Map();
        this.init();
    }
    
    init() {
        document.addEventListener('keydown', (e) => {
            const key = this.getKeyString(e);
            const handler = this.shortcuts.get(key);
            
            if (handler) {
                e.preventDefault();
                handler(e);
            }
        });
    }
    
    getKeyString(e) {
        const parts = [];
        if (e.ctrlKey) parts.push('ctrl');
        if (e.altKey) parts.push('alt');
        if (e.shiftKey) parts.push('shift');
        // Chống lỗi nếu e.key null/undefined
        if (!e.key) return parts.join('+');
        parts.push(e.key.toLowerCase());
        return parts.join('+');
    }
    
    add(keyString, handler) {
        this.shortcuts.set(keyString, handler);
    }
    
    remove(keyString) {
        this.shortcuts.delete(keyString);
    }
}

// Initialize keyboard shortcuts
const keyboardShortcuts = new KeyboardShortcuts();

// Add common shortcuts
keyboardShortcuts.add('ctrl+/', () => {
    notificationManager.info('Phím tắt: Ctrl+S (Lưu), Ctrl+N (Thêm mới), Esc (Đóng modal)');
});

keyboardShortcuts.add('escape', () => {
    // Close any open modals
    document.querySelectorAll('.modal').forEach(modal => {
        if (modal.style.display === 'flex') {
            modal.style.display = 'none';
        }
    });
});

// Export utilities for global use
window.utils = {
    debounce,
    throttle,
    formatCurrency,
    formatDate,
    formatRelativeTime,
    isValidEmail,
    isValidPhone,
    generateId,
    copyToClipboard,
    downloadFile,
    storage,
    apiRequestWithRetry,
    compressImage,
    keyboardShortcuts,
    fixVietnameseEncoding,
    sanitizeVietnameseText
};
