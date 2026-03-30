(function(window) {
// Tải dữ liệu cho trang Dashboard
async function loadDashboardData() {
    if (!token) return;

    // Show loading state
    loadingManager.show('.stats-container');
    loadingManager.show('.detailed-stats');
    loadingManager.show('#recent-orders-table');

    try {
        // Lấy số lượng bàn đang phục vụ
        const tablesResponse = await fetch(`${API_URL}/tables`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        let tables = [];
        if (tablesResponse.ok) {
            tables = await tablesResponse.json();
            console.log('Tables data:', tables);

            // Kiểm tra các trạng thái có thể có
            const activeTables = tables.filter(table =>
                table.status === 'Đang phục vụ' ||
                table.status === 'Occupied' ||
                table.status === 'occupied'
            ).length;

            document.getElementById('active-tables').textContent = activeTables;
        } else {
            console.error('Failed to fetch tables:', tablesResponse.status);
            document.getElementById('active-tables').textContent = 'N/A';
        }

        // Lấy số lượng đơn hàng hôm nay
        const today = new Date().toISOString().split('T')[0];
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        const tomorrowStr = tomorrow.toISOString().split('T')[0];

        const ordersResponse = await fetch(`${API_URL}/orders?from_date=${today}&to_date=${tomorrowStr}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        let todayOrders = [];
        if (ordersResponse.ok) {
            todayOrders = await ordersResponse.json();
            console.log('Today orders data:', todayOrders);
            document.getElementById('today-orders').textContent = todayOrders.length || 0;

            // Hiển thị đơn hàng gần đây
            const recentOrdersTable = document.getElementById('recent-orders-table');
            recentOrdersTable.innerHTML = '';

            todayOrders.slice(0, 5).forEach(order => {
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>${order.id}</td>
                    <td>${order.table_name}</td>
                    <td>${new Date(order.order_time).toLocaleString()}</td>
                    <td>${formatCurrency(order.total)}</td>
                    <td><span class="status ${order.status === 'Đã thanh toán' ? 'completed' : 'pending'}">${order.status}</span></td>
                `;
                recentOrdersTable.appendChild(row);
            });
        } else {
            console.error('Failed to fetch today orders:', ordersResponse.status);
            document.getElementById('today-orders').textContent = 'N/A';
        }

        // Lấy số lượng món ăn đang chế biến
        const kitchenResponse = await fetch(`${API_URL}/kitchen/stats`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (kitchenResponse.ok) {
            const kitchenStats = await kitchenResponse.json();
            document.getElementById('cooking-items').textContent = kitchenStats.cooking_count || 0;
        } else {
            console.error('Failed to fetch kitchen stats:', kitchenResponse.status);
            document.getElementById('cooking-items').textContent = 'N/A';
        }

        // Lấy số lượng nguyên liệu sắp hết
        const inventoryResponse = await fetch(`${API_URL}/inventory/low-stock/list`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (inventoryResponse.ok) {
            const lowStock = await inventoryResponse.json();
            document.getElementById('low-inventory').textContent = lowStock.length || 0;
        } else {
            console.error('Failed to fetch inventory:', inventoryResponse.status);
            document.getElementById('low-inventory').textContent = 'N/A';
        }

        // Lấy tổng số người dùng
        const usersResponse = await fetch(`${API_URL}/users`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (usersResponse.ok) {
            const users = await usersResponse.json();
            document.getElementById('total-users').textContent = users.length || 0;
        } else {
            console.error('Failed to fetch users:', usersResponse.status);
            document.getElementById('total-users').textContent = 'N/A';
        }

        // Lấy tổng số món ăn
        const foodsResponse = await fetch(`${API_URL}/menu/foods`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (foodsResponse.ok) {
            const foods = await foodsResponse.json();
            document.getElementById('total-foods').textContent = foods.length || 0;
        } else {
            console.error('Failed to fetch foods:', foodsResponse.status);
            document.getElementById('total-foods').textContent = 'N/A';
        }

        // Tính số bàn trống (sử dụng dữ liệu tables đã lấy ở trên)
        if (tables.length > 0) {
            console.log('Tables for empty count:', tables.map(t => ({ name: t.name, status: t.status })));

            // Kiểm tra các trạng thái trống có thể có
            const emptyTables = tables.filter(table =>
                table.status === 'Trống' ||
                table.status === 'Available' ||
                table.status === 'Empty' ||
                table.status === 'available' ||
                table.status === 'empty'
            ).length;

            console.log('Empty tables count:', emptyTables);
            document.getElementById('empty-tables').textContent = emptyTables;
        } else {
            document.getElementById('empty-tables').textContent = 'N/A';
        }

        // Tính doanh thu hôm nay từ các đơn hàng đã thanh toán (sử dụng dữ liệu todayOrders đã lấy ở trên)
        if (todayOrders.length > 0) {
            const paidOrders = todayOrders.filter(order => order.status === 'Đã thanh toán');
            const todayRevenue = paidOrders.reduce((total, order) => total + (order.total || 0), 0);
            document.getElementById('today-revenue').textContent = formatCurrency(todayRevenue);
        } else {
            document.getElementById('today-revenue').textContent = formatCurrency(0);
        }

        // Lấy tổng số đơn hàng (tất cả thời gian)
        const allOrdersResponse = await fetch(`${API_URL}/orders`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (allOrdersResponse.ok) {
            const allOrders = await allOrdersResponse.json();
            const allPaidOrders = allOrders.filter(order => order.status === 'Đã thanh toán');

            document.getElementById('total-orders').textContent = allOrders.length || 0;
            document.getElementById('paid-orders').textContent = allPaidOrders.length || 0;
        } else {
            console.error('Failed to fetch all orders:', allOrdersResponse.status);
            document.getElementById('total-orders').textContent = 'N/A';
            document.getElementById('paid-orders').textContent = 'N/A';
        }

        // Cập nhật thống kê chi tiết cho bàn (sử dụng dữ liệu tables đã lấy ở trên)
        if (tables.length > 0) {
            const totalTables = tables.length;
            const activeTables = tables.filter(table =>
                table.status === 'Đang phục vụ' ||
                table.status === 'Occupied' ||
                table.status === 'occupied'
            ).length;
            const usageRate = totalTables > 0 ? Math.round((activeTables / totalTables) * 100) : 0;

            document.getElementById('total-tables').textContent = totalTables;
            document.getElementById('table-usage-rate').textContent = `${usageRate}%`;
        } else {
            document.getElementById('total-tables').textContent = 'N/A';
            document.getElementById('table-usage-rate').textContent = 'N/A';
        }

        // Lấy thống kê storage (chỉ admin mới có quyền)
        try {
            const storageResponse = await fetch(`${API_URL}/images/storage/stats`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (storageResponse.ok) {
                const storageStats = await storageResponse.json();
                console.log('Storage stats:', storageStats);
                document.getElementById('food-images-count').textContent = `${storageStats.foods.total} files`;
                document.getElementById('food-images-size').textContent = `${storageStats.foods.sizeMB} MB`;
                document.getElementById('user-images-count').textContent = `${storageStats.users.total} files`;
                document.getElementById('temp-files-count').textContent = `${storageStats.temp.total} files`;
            } else {
                // Nếu không có quyền truy cập storage stats, hiển thị N/A
                document.getElementById('food-images-count').textContent = 'N/A';
                document.getElementById('food-images-size').textContent = 'N/A';
                document.getElementById('user-images-count').textContent = 'N/A';
                document.getElementById('temp-files-count').textContent = 'N/A';
            }
        } catch (error) {
            console.log('Không thể lấy thống kê storage (có thể do quyền hạn)');
            document.getElementById('food-images-count').textContent = 'N/A';
            document.getElementById('food-images-size').textContent = 'N/A';
            document.getElementById('user-images-count').textContent = 'N/A';
            document.getElementById('temp-files-count').textContent = 'N/A';
        }

        // Load revenue chart
        await loadRevenueChart();

    } catch (error) {
        console.error('Lỗi khi tải dữ liệu Dashboard:', error);
        notificationManager.error('Lỗi khi tải dữ liệu Dashboard');
    } finally {
        // Hide loading state
        loadingManager.hide('.stats-container');
        loadingManager.hide('.detailed-stats');
        loadingManager.hide('#recent-orders-table');
    }
}

// ==================== REVENUE CHART FUNCTIONS ====================

// Biến lưu trữ chart instance
let revenueChart = null;
let currentChartPeriod = 7;
let currentChartType = 'line';

// Load revenue chart
async function loadRevenueChart(period = 7, chartType = 'line') {
    if (!token) return;

    try {
        console.log(`Loading revenue chart for ${period} days, type: ${chartType}`);

        // Lấy dữ liệu doanh thu theo thời gian
        const revenueData = await fetchRevenueData(period);

        // Tạo hoặc cập nhật biểu đồ
        createRevenueChart(revenueData, chartType);

        // Cập nhật summary
        updateRevenueSummary(revenueData, period);

        // Cập nhật trạng thái active cho buttons
        updateChartControls(period, chartType);

        // Lưu trạng thái hiện tại
        currentChartPeriod = period;
        currentChartType = chartType;

    } catch (error) {
        console.error('Error loading revenue chart:', error);
        notificationManager.error('Không thể tải biểu đồ doanh thu');
    }
}

// Lấy dữ liệu doanh thu theo thời gian
async function fetchRevenueData(period) {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(endDate.getDate() - period + 1);

    // Đặt thời gian bắt đầu là 00:00:00
    startDate.setHours(0, 0, 0, 0);
    // Đặt thời gian kết thúc là 23:59:59
    endDate.setHours(23, 59, 59, 999);

    const fromDate = startDate.toISOString().split('T')[0];
    const toDate = endDate.toISOString().split('T')[0];

    console.log(`🔍 Fetching revenue data from ${fromDate} to ${toDate} (${period} days)`);

    const response = await fetch(`${API_URL}/orders?from_date=${fromDate}&to_date=${toDate}`, {
        headers: {
            'Authorization': `Bearer ${token}`
        }
    });

    if (!response.ok) {
        throw new Error('Failed to fetch revenue data');
    }

    const orders = await response.json();
    console.log('📦 Raw orders data for chart:', orders);
    console.log(`📊 Total orders fetched: ${orders.length}`);

    // Debug: Kiểm tra các status có trong dữ liệu
    const statusCounts = {};
    orders.forEach(order => {
        const status = order.status || 'undefined';
        statusCounts[status] = (statusCounts[status] || 0) + 1;
    });
    console.log('📈 Order status distribution:', statusCounts);

    // Lọc đơn hàng đã thanh toán với nhiều điều kiện
    const paidOrders = orders.filter(order => {
        const isPaid = order.status === 'Đã thanh toán' ||
                      order.status === 'Hoàn thành' ||
                      order.status === 'Đã hoàn thành' ||
                      order.payment_status === 'paid';

        const hasValidTotal = order.total && order.total > 0;
        const hasValidDate = order.order_time;

        if (isPaid && hasValidTotal && hasValidDate) {
            console.log(`✅ Valid paid order: ID=${order.id}, Total=${order.total}, Date=${order.order_time}, Status=${order.status}`);
        }

        return isPaid && hasValidTotal && hasValidDate;
    });

    console.log(`💰 Paid orders found: ${paidOrders.length} out of ${orders.length}`);

    // Nhóm doanh thu theo ngày
    const revenueByDate = {};

    // Khởi tạo tất cả ngày trong khoảng thời gian với giá trị 0
    for (let i = 0; i < period; i++) {
        const date = new Date(startDate);
        date.setDate(startDate.getDate() + i);
        const dateStr = date.toISOString().split('T')[0];
        revenueByDate[dateStr] = 0;
    }

    // Tính doanh thu cho từng ngày
    paidOrders.forEach(order => {
        const orderDate = new Date(order.order_time).toISOString().split('T')[0];
        const orderTotal = parseFloat(order.total) || 0;

        if (revenueByDate.hasOwnProperty(orderDate)) {
            revenueByDate[orderDate] += orderTotal;
            console.log(`💵 Added ${orderTotal} to ${orderDate}, new total: ${revenueByDate[orderDate]}`);
        } else {
            console.log(`⚠️ Order date ${orderDate} is outside the period range`);
        }
    });

    // Chuyển đổi thành array cho Chart.js
    const labels = Object.keys(revenueByDate).map(date => {
        return new Date(date).toLocaleDateString('vi-VN', {
            month: 'short',
            day: 'numeric'
        });
    });

    const data = Object.values(revenueByDate);

    console.log('📊 Final processed revenue data:', {
        labels,
        data,
        revenueByDate,
        totalRevenue: data.reduce((sum, val) => sum + val, 0)
    });

    return {
        labels,
        data,
        rawData: revenueByDate
    };
}

// Tạo biểu đồ doanh thu
function createRevenueChart(revenueData, chartType) {
    const ctx = document.getElementById('revenueChart').getContext('2d');

    // Hủy chart cũ nếu có
    if (revenueChart) {
        revenueChart.destroy();
    }

    const config = {
        type: chartType,
        data: {
            labels: revenueData.labels,
            datasets: [{
                label: 'Doanh thu (VNĐ)',
                data: revenueData.data,
                backgroundColor: chartType === 'bar'
                    ? 'rgba(54, 162, 235, 0.6)'
                    : 'rgba(54, 162, 235, 0.1)',
                borderColor: 'rgba(54, 162, 235, 1)',
                borderWidth: 2,
                fill: chartType === 'line',
                tension: chartType === 'line' ? 0.4 : 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: true,
                    text: `Doanh thu ${currentChartPeriod} ngày gần đây`,
                    font: {
                        size: 16,
                        weight: 'bold'
                    }
                },
                legend: {
                    display: false
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return 'Doanh thu: ' + utils.formatCurrency(context.parsed.y);
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return utils.formatCurrency(value);
                        }
                    }
                }
            },
            interaction: {
                intersect: false,
                mode: 'index'
            }
        }
    };

    revenueChart = new Chart(ctx, config);
}

// Cập nhật summary doanh thu
function updateRevenueSummary(revenueData, period) {
    const totalRevenue = revenueData.data.reduce((sum, value) => sum + value, 0);
    const avgRevenue = totalRevenue / period;
    const maxRevenue = Math.max(...revenueData.data);

    document.getElementById('total-revenue-period').textContent = utils.formatCurrency(totalRevenue);
    document.getElementById('avg-revenue-day').textContent = utils.formatCurrency(avgRevenue);
    document.getElementById('highest-revenue-day').textContent = utils.formatCurrency(maxRevenue);
}

// Cập nhật trạng thái active cho controls
function updateChartControls(period, chartType) {
    // Cập nhật time filter buttons
    document.querySelectorAll('.chart-filter-btn').forEach(btn => {
        btn.classList.remove('active');
        if (parseInt(btn.dataset.period) === period) {
            btn.classList.add('active');
        }
    });

    // Cập nhật chart type buttons
    document.querySelectorAll('.chart-type-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.type === chartType) {
            btn.classList.add('active');
        }
    });
}

// Khởi tạo event listeners cho chart controls
function initChartControls() {
    // Time filter buttons
    document.querySelectorAll('.chart-filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const period = parseInt(btn.dataset.period);
            loadRevenueChart(period, currentChartType);
        });
    });

    // Chart type buttons
    document.querySelectorAll('.chart-type-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const chartType = btn.dataset.type;
            loadRevenueChart(currentChartPeriod, chartType);
        });
    });
}

window.DashboardModule = {
    loadDashboardData,
    loadRevenueChart,
    initChartControls
};

window.loadDashboardData = loadDashboardData;
window.loadRevenueChart = loadRevenueChart;
window.initChartControls = initChartControls;
})(window);
