// Enhanced functions for better UX

// Get current page
function getCurrentPage() {
    const activePage = document.querySelector('.page[style*="block"]');
    return activePage ? activePage.id : 'dashboard';
}

// Setup auto-refresh for different pages
function setupAutoRefresh() {
    // Dashboard - refresh every 30 seconds
    autoRefreshManager.add('dashboard', () => {
        if (getCurrentPage() === 'dashboard') {
            loadDashboardData();
        }
    }, 30000);

    // Tables - refresh every 15 seconds
    autoRefreshManager.add('tables', () => {
        if (getCurrentPage() === 'tables' && typeof loadTablesData === 'function') {
            loadTablesData();
        }
    }, 15000);

    // Kitchen - refresh every 10 seconds
    autoRefreshManager.add('kitchen', () => {
        if (getCurrentPage() === 'kitchen') {
            loadKitchenData();
        }
    }, 10000);

    // Orders - refresh every 20 seconds
    autoRefreshManager.add('orders', () => {
        if (getCurrentPage() === 'orders') {
            loadOrdersData();
        }
    }, 20000);
}

// Setup keyboard shortcuts
function setupKeyboardShortcuts() {
    // Kiểm tra xem utils.keyboardShortcuts có tồn tại không
    if (!utils || !utils.keyboardShortcuts) {
        console.warn('utils.keyboardShortcuts không khả dụng, bỏ qua keyboard shortcuts');
        return;
    }
    
    // Ctrl+S to save (prevent default browser save)
    utils.keyboardShortcuts.add('ctrl+s', (e) => {
        e.preventDefault();
        notificationManager.info('Dữ liệu được tự động lưu');
    });

    // Ctrl+N to add new item
    utils.keyboardShortcuts.add('ctrl+n', (e) => {
        e.preventDefault();
        const currentPage = getCurrentPage();
        switch (currentPage) {
            case 'tables':
                addTable();
                break;
            case 'menu':
                addFood();
                break;
            case 'users':
                // Add user function if exists
                break;
        }
    });

    // F5 to refresh current page data
    utils.keyboardShortcuts.add('f5', (e) => {
        e.preventDefault();
        autoRefreshManager.refreshCurrentPage();
        notificationManager.success('Dữ liệu đã được làm mới');
    });
}

// Auto-refresh manager class
class AutoRefreshManager {
    constructor() {
        this.intervals = new Map();
        this.isVisible = true;
        this.init();
    }

    init() {
        // Listen for visibility changes
        document.addEventListener('visibilitychange', () => {
            this.isVisible = !document.hidden;
            if (this.isVisible) {
                console.log('Page visible - resuming auto-refresh');
                this.refreshCurrentPage();
            } else {
                console.log('Page hidden - auto-refresh continues in background');
            }
        });
    }

    add(name, callback, interval) {
        this.remove(name); // Remove existing if any

        const intervalId = setInterval(() => {
            if (this.isVisible) {
                callback();
            }
        }, interval);

        this.intervals.set(name, intervalId);
    }

    remove(name) {
        const intervalId = this.intervals.get(name);
        if (intervalId) {
            clearInterval(intervalId);
            this.intervals.delete(name);
        }
    }

    refreshCurrentPage() {
        const currentPage = getCurrentPage();
        switch (currentPage) {
            case 'dashboard':
                if (typeof loadDashboardData === 'function') {
                    loadDashboardData();
                }
                break;
            case 'tables':
                if (typeof loadTablesData === 'function') {
                    loadTablesData();
                }
                break;
            case 'menu':
                if (typeof loadMenuData === 'function') {
                    loadMenuData();
                }
                break;
            case 'orders':
                loadOrdersData();
                break;
            case 'kitchen':
                loadKitchenData();
                break;
            case 'inventory':
                loadInventoryData();
                break;
            case 'users':
                loadUsersData();
                break;
        }
    }
}

// Initialize auto-refresh manager
const autoRefreshManager = new AutoRefreshManager();

window.AutoRefreshModule = {
    getCurrentPage,
    setupAutoRefresh,
    setupKeyboardShortcuts,
    autoRefreshManager
};

window.getCurrentPage = getCurrentPage;
window.setupAutoRefresh = setupAutoRefresh;
window.setupKeyboardShortcuts = setupKeyboardShortcuts;
window.autoRefreshManager = autoRefreshManager;
