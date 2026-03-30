

// Đảm bảo API_URL đã được định nghĩa
if (typeof window.API_URL === 'undefined') {
    window.API_URL = 'http://localhost:3000/api';
    console.warn('API_URL not defined, using default:', window.API_URL);
}

// Hàm tải lên hình ảnh
async function uploadImage(file, type = 'foods') {
    try {
        console.log(`Đang tải lên hình ảnh ${type}...`, file.name, file.type, file.size);

        // Tạo form data
        const formData = new FormData();
        formData.append('image', file);

        // Tải lên hình ảnh thông qua API Gateway
        const apiUrl = window.API_URL || 'http://localhost:3000/api';
        const response = await fetch(`${apiUrl}/images/${type}`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            },
            body: formData
        });

        console.log('Phản hồi từ server:', response.status);

        if (!response.ok) {
            const errorText = await response.text();
            console.error('Nội dung lỗi:', errorText);
            throw new Error(errorText || 'Không thể tải lên hình ảnh');
        }

        const data = await response.json();
        console.log('Hình ảnh đã được tải lên:', data);
        return data.url;
    } catch (error) {
        console.error(`Lỗi khi tải lên hình ảnh ${type}:`, error);
        throw error;
    }
}

let token = localStorage.getItem('token');
let currentUser = null;

// Kiểm tra đăng nhập khi tải trang
document.addEventListener('DOMContentLoaded', () => {
    // Kiểm tra token
    if (!token) {
        // Chuyển hướng đến trang đăng nhập
        window.location.href = 'login.html';
        return;
    } else {
        // Lấy thông tin người dùng với delay nhỏ để đảm bảo token đã được set
        setTimeout(() => {
            fetchCurrentUser();
        }, 100);
    }

    // Xử lý sự kiện đăng xuất
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', handleLogout);
    }

    // Xử lý sidebar toggle
    initSidebarToggle();

    // Xác định trang hiện tại dựa trên URL hoặc phần tử active
    const currentPage = getCurrentPage();
    
    // Tải dữ liệu cho trang hiện tại
    if (currentPage) {
        loadPageData(currentPage);
    }

    // Setup auto-refresh for different pages
    setupAutoRefresh();

    // Add keyboard shortcuts
    setupKeyboardShortcuts();

    // Initialize chart controls
    initChartControls();

    // Removed welcome notification to reduce distractions
});

// Xác định trang hiện tại
function getCurrentPage() {
    // Kiểm tra xem có phần tử .page nào đang hiển thị không (SPA mode)
    const visiblePage = document.querySelector('.page:not([style*="display: none"])');
    if (visiblePage && visiblePage.id) {
        return visiblePage.id;
    }

    // Kiểm tra nav-item active
    const activeNavItem = document.querySelector('.nav-item.active');
    if (activeNavItem) {
        return activeNavItem.getAttribute('data-page');
    }

    // Xác định từ URL
    const fileName = window.location.pathname.split('/').pop();
    const pageMap = {
        'dashboard.html': 'dashboard',
        'tables.html': 'tables',
        'menu.html': 'menu',
        'orders.html': 'orders',
        'kitchen.html': 'kitchen',
        'inventory.html': 'inventory',
        'users.html': 'users',
        'cashier.html': 'cashier'
    };

    return pageMap[fileName] || 'dashboard';
}

// Tải dữ liệu cho trang cụ thể
function loadPageData(pageId) {
    // Xóa interval làm mới dữ liệu tự động nếu có
    if (autoRefreshInterval) {
        clearInterval(autoRefreshInterval);
        autoRefreshInterval = null;
    }

    // Tải dữ liệu cho trang tương ứng
    switch (pageId) {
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
            if (typeof loadOrdersData === 'function') {
                loadOrdersData();
            }
            break;

        case 'kitchen':
            if (typeof loadKitchenData === 'function') {
                loadKitchenData();
                // Tự động làm mới dữ liệu trang bếp
                autoRefreshInterval = setInterval(() => {
                    if (typeof loadKitchenData === 'function') {
                        loadKitchenData();
                    }
                }, 30000);
            }
            break;

        case 'inventory':
            if (typeof loadInventoryData === 'function') {
                loadInventoryData();
            }
            break;

        case 'users':
            if (typeof loadUsersData === 'function') {
                loadUsersData();
            }
            break;

        case 'cashier':
            if (typeof loadCashierData === 'function') {
                loadCashierData();
            }

            // Gắn listener đổi filter để chuyển giữa "Chờ" và "Đã thanh toán"
            const cashierFilter = document.getElementById('cashier-filter');
            if (cashierFilter && !cashierFilter.dataset.bound) {
                cashierFilter.addEventListener('change', () => {
                    if (typeof loadCashierData === 'function') {
                        loadCashierData();
                    }
                });
                cashierFilter.dataset.bound = 'true';
            }
            break;
    }
}

// Khởi tạo sidebar toggle
function initSidebarToggle() {
    const sidebar = document.getElementById('sidebar');
    const mainContent = document.getElementById('main-content');
    const sidebarToggle = document.getElementById('sidebar-toggle');
    const mobileToggle = document.getElementById('mobile-toggle');
    const sidebarOverlay = document.getElementById('sidebar-overlay');

    // Desktop sidebar toggle
    if (sidebarToggle) {
        sidebarToggle.addEventListener('click', (e) => {
            e.preventDefault();
            sidebar.classList.toggle('collapsed');
            mainContent.classList.toggle('expanded');

            // Lưu trạng thái sidebar
            localStorage.setItem('sidebarCollapsed', sidebar.classList.contains('collapsed'));
        });
    }

    // Mobile sidebar toggle
    if (mobileToggle) {
        mobileToggle.addEventListener('click', (e) => {
            e.preventDefault();
            sidebar.classList.toggle('mobile-open');
            sidebarOverlay.classList.toggle('active');
        });
    }

    // Đóng sidebar khi click overlay
    if (sidebarOverlay) {
        sidebarOverlay.addEventListener('click', () => {
            sidebar.classList.remove('mobile-open');
            sidebarOverlay.classList.remove('active');
        });
    }

    // Khôi phục trạng thái sidebar từ localStorage
    const sidebarCollapsed = localStorage.getItem('sidebarCollapsed') === 'true';
    if (sidebarCollapsed) {
        sidebar.classList.add('collapsed');
        mainContent.classList.add('expanded');
    }

    // Xử lý responsive
    window.addEventListener('resize', () => {
        if (window.innerWidth > 768) {
            sidebar.classList.remove('mobile-open');
            sidebarOverlay.classList.remove('active');
        }
    });
}



// Xử lý đăng xuất
function handleLogout(event) {
    event.preventDefault();

    // Xóa token và thông tin người dùng
    localStorage.removeItem('token');
    localStorage.removeItem('savedUsername');
    localStorage.removeItem('rememberMe');
    token = null;
    currentUser = null;

    // Chuyển hướng đến trang đăng nhập
    window.location.href = 'login.html';
}

// Lấy thông tin người dùng hiện tại
async function fetchCurrentUser() {
    try {
        console.log('Đang lấy thông tin người dùng với token:', token);

        const apiUrl = window.API_URL || 'http://localhost:3000/api';
        const response = await fetch(`${apiUrl}/users/me`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        console.log('Phản hồi từ server:', response.status);

        if (!response.ok) {
            // Chỉ redirect nếu là lỗi 401 (Unauthorized) - token không hợp lệ
            if (response.status === 401) {
                const errorText = await response.text();
                console.error('Token không hợp lệ:', errorText);
                localStorage.removeItem('token');
                token = null;
                window.location.href = 'login.html';
                return;
            }
            
            // Với các lỗi khác (network, server error), không redirect ngay
            // Có thể thử lại sau
            const errorText = await response.text();
            console.error('Lỗi khi lấy thông tin người dùng:', errorText);
            throw new Error('Không thể lấy thông tin người dùng: ' + errorText);
        }

        currentUser = await response.json();
        console.log('Thông tin người dùng:', currentUser);

        const userNameElement = document.querySelector('.user-name');
        if (userNameElement) {
            userNameElement.textContent = currentUser.username;
        }
    } catch (error) {
        console.error('Lỗi khi lấy thông tin người dùng:', error);
        
        // Chỉ redirect nếu là lỗi network và không có token
        // Hoặc nếu là lỗi xác thực rõ ràng
        if (error.message && error.message.includes('401')) {
            localStorage.removeItem('token');
            token = null;
            window.location.href = 'login.html';
        } else {
            // Với lỗi network, thử lại sau 2 giây
            console.log('Thử lại sau 2 giây...');
            setTimeout(() => {
                if (token) {
                    fetchCurrentUser();
                }
            }, 2000);
        }
    }
}

// Biến lưu trữ interval ID cho việc làm mới dữ liệu tự động
let autoRefreshInterval = null;

// Chuyển đổi trang (vẫn hỗ trợ SPA mode nếu cần)
function changePage(pageId) {
    // Ẩn tất cả các trang
    document.querySelectorAll('.page').forEach(page => {
        page.style.display = 'none';
    });

    // Hiển thị trang được chọn
    const targetPage = document.getElementById(pageId);
    if (targetPage) {
        targetPage.style.display = 'block';
    }

    // Cập nhật trạng thái active cho menu
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
    });
    const activeNavItem = document.querySelector(`.nav-item[data-page="${pageId}"]`);
    if (activeNavItem) {
        activeNavItem.classList.add('active');
    }

    // Tải dữ liệu cho trang tương ứng
    loadPageData(pageId);
}





// Định dạng tiền tệ (sử dụng utility)
function formatCurrency(amount) {
    return utils.formatCurrency(amount);
}



















// Utility functions
const utils = {
    formatCurrency: (amount) => {
        return new Intl.NumberFormat('vi-VN', {
            style: 'currency',
            currency: 'VND'
        }).format(amount);
    },

    debounce: (func, wait) => {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    },

    formatDate: (date) => {
        return new Date(date).toLocaleDateString('vi-VN');
    },

    formatDateTime: (date) => {
        return new Date(date).toLocaleString('vi-VN');
    }
};




/* Gọi load khi mở page (legacy function, sử dụng loadPageData thay thế) */
function showPage(pageId) {
    document.querySelectorAll(".page").forEach(p => p.style.display = "none");
    const targetPage = document.getElementById(pageId);
    if (targetPage) {
        targetPage.style.display = "block";
    }

    // Tải dữ liệu cho trang
    loadPageData(pageId);
}


// Initialize scroll to top when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new ScrollToTop();
});
