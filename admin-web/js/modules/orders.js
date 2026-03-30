const sanitizeResponse = window.utils?.sanitizeVietnameseText || ((value) => value);
const fixEncodingText = window.utils?.fixVietnameseEncoding || ((value = '') => value);
const stripControlChars = (str = '') => (str || '').replace(/[\x00-\x1F\x7F]/g, '').trim();

// Hàm xem chi tiết đơn hàng
async function viewOrder(orderId) {
    console.log('Xem chi tiết đơn hàng có ID:', orderId);

    try {
        // Lấy thông tin chi tiết đơn hàng
        const response = await fetch(`${API_URL}/orders/${orderId}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Không thể lấy thông tin đơn hàng');
        }

        // Đảm bảo response được parse đúng encoding
        const responseText = await response.text();
        let orderData;
        try {
            orderData = JSON.parse(responseText);
        } catch (parseError) {
            console.error('Lỗi parse JSON:', parseError);
            // Thử parse lại với encoding fix
            const fixedText = fixEncodingText(responseText);
            orderData = JSON.parse(fixedText);
        }
        
        const order = sanitizeResponse(orderData);
        console.log('Chi tiết đơn hàng (raw):', orderData);
        console.log('Chi tiết đơn hàng (sanitized):', order);

        // Sanitize các trường riêng lẻ để đảm bảo encoding đúng
        const safeTableName = fixEncodingText(order.table_name || 'N/A');
        const safeStatus = fixEncodingText(order.status || 'Chưa xác định');

        // Hiển thị thông tin đơn hàng trong modal - Kiểm tra element tồn tại trước khi set
        const orderDetailId = document.getElementById('order-detail-id');
        const orderDetailTable = document.getElementById('order-detail-table');
        const orderDetailTime = document.getElementById('order-detail-time');
        const orderDetailStatus = document.getElementById('order-detail-status');
        const orderDetailTotal = document.getElementById('order-detail-total');
        const orderItemsTable = document.getElementById('order-detail-items');

        if (orderDetailId) {
            orderDetailId.textContent = `#${order.id}`;
        }
        if (orderDetailTable) {
            orderDetailTable.textContent = safeTableName;
        }
        if (orderDetailTime) {
            orderDetailTime.textContent = order.order_time ? new Date(order.order_time).toLocaleString('vi-VN') : 'N/A';
        }
        if (orderDetailStatus) {
            orderDetailStatus.textContent = safeStatus;
            orderDetailStatus.className = safeStatus === 'Đã thanh toán' ? 'status completed' : 'status pending';
        }
        if (orderDetailTotal) {
            orderDetailTotal.textContent = formatCurrency(order.total);
        }

        // Hiển thị danh sách món ăn
        if (!orderItemsTable) {
            console.warn('Không tìm thấy element order-detail-items');
            return;
        }
        orderItemsTable.innerHTML = '';

        // API trả về 'details', frontend dùng 'items' => đồng bộ
        const items = order.items || order.details || [];

        if (items.length === 0) {
            const row = document.createElement('tr');
            const cell = document.createElement('td');
            cell.setAttribute('colspan', '5');
            cell.className = 'text-center';
            cell.textContent = 'Không có món ăn nào';
            row.appendChild(cell);
            orderItemsTable.appendChild(row);
        } else {
            items.forEach((item, index) => {
                // Sanitize food_name trước khi hiển thị
                const safeFoodName = fixEncodingText(item.food_name || 'N/A');
                
                const row = document.createElement('tr');
                
                // STT
                const sttCell = document.createElement('td');
                sttCell.textContent = index + 1;
                row.appendChild(sttCell);
                
                // Tên món
                const nameCell = document.createElement('td');
                nameCell.textContent = safeFoodName;
                row.appendChild(nameCell);
                
                // Số lượng
                const qtyCell = document.createElement('td');
                qtyCell.textContent = item.quantity || 0;
                row.appendChild(qtyCell);
                
                // Đơn giá
                const priceCell = document.createElement('td');
                priceCell.textContent = formatCurrency(item.price);
                row.appendChild(priceCell);
                
                // Thành tiền
                const totalCell = document.createElement('td');
                totalCell.textContent = formatCurrency(item.price * item.quantity);
                row.appendChild(totalCell);
                
                orderItemsTable.appendChild(row);
            });
        }

        // Thêm sự kiện cho nút in đơn hàng
        document.getElementById('print-order-detail-btn').onclick = () => {
            printOrder(orderId);
        };

        // Thêm sự kiện cho nút đóng
        document.getElementById('close-order-detail-btn').onclick = () => {
            document.getElementById('order-detail-modal').style.display = 'none';
        };

        // Thêm sự kiện cho nút đóng (X)
        document.querySelector('#order-detail-modal .close-btn').onclick = () => {
            document.getElementById('order-detail-modal').style.display = 'none';
        };

        // Hiển thị modal
        document.getElementById('order-detail-modal').style.display = 'flex';

    } catch (error) {
        console.error('Lỗi khi lấy thông tin đơn hàng:', error);
        alert('Lỗi khi lấy thông tin đơn hàng: ' + error.message);
    }
}

// Hàm mới để xem chi tiết đơn hàng với session (tổng hợp nhiều orders)
async function viewOrderSession(orderId) {
    console.log('Xem chi tiết đơn hàng session có ID:', orderId);

    if (!token) {
        alert('Phiên đăng nhập hết hạn, vui lòng đăng nhập lại');
        return;
    }

    try {
        // Lấy order đầu tiên để có thông tin cơ bản
        const firstOrderResponse = await fetch(`${API_URL}/orders/${orderId}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!firstOrderResponse.ok) {
            throw new Error('Không thể lấy thông tin đơn hàng');
        }

        const firstOrder = await firstOrderResponse.json();
        const actualTableId = firstOrder.table_id;
        const actualTableKey = firstOrder.table_key;

        // Lấy tất cả orders trong session
        const allOrders = [];
        let sessionTotal = 0;
        const allItems = [];

        // Lấy tất cả orders từ API nếu có table_key
        if (actualTableId && actualTableKey) {
            const allOrdersResponse = await fetch(`${API_URL}/orders`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (allOrdersResponse.ok) {
                const allOrdersFromAPI = await allOrdersResponse.json();
                
                // Lọc orders theo table_id và table_key
                const filteredOrders = allOrdersFromAPI.filter(o => {
                    if (Number(o.table_id) !== Number(actualTableId)) {
                        return false;
                    }
                    
                    const orderTableKey = String(o.table_key || '').trim();
                    const sessionTableKey = String(actualTableKey || '').trim();
                    
                    if (!orderTableKey && !sessionTableKey) {
                        return true;
                    }
                    
                    if (orderTableKey !== sessionTableKey) {
                        return false;
                    }
                    
                    return true;
                });
                
                // Sắp xếp theo order_time
                const sortedOrders = filteredOrders.sort((a, b) => {
                    const timeA = new Date(a.order_time || 0).getTime();
                    const timeB = new Date(b.order_time || 0).getTime();
                    return timeA - timeB;
                });
                
                // Lấy chi tiết từng order
                for (const order of sortedOrders) {
                    try {
                        const orderDetailResponse = await fetch(`${API_URL}/orders/${order.id}`, {
                            headers: {
                                'Authorization': `Bearer ${token}`
                            }
                        });
                        
                        if (orderDetailResponse.ok) {
                            const orderDetail = await orderDetailResponse.json();
                            allOrders.push(orderDetail);
                            
                            const items = orderDetail.items || orderDetail.details || [];
                            if (items.length > 0) {
                                allItems.push(...items.map(item => ({
                                    ...item,
                                    order_id: orderDetail.id,
                                    order_time: orderDetail.order_time
                                })));
                            }
                            
                            sessionTotal += parseFloat(orderDetail.total || 0);
                        }
                    } catch (err) {
                        console.error(`Lỗi lấy chi tiết order ${order.id}:`, err);
                    }
                }
            }
        }

        // Nếu không lấy được orders từ filter, dùng order đầu tiên
        if (allOrders.length === 0) {
            allOrders.push(firstOrder);
            const items = firstOrder.items || firstOrder.details || [];
            if (items.length > 0) {
                allItems.push(...items);
            }
            sessionTotal = parseFloat(firstOrder.total || 0);
        }

        const orderCount = allOrders.length;
        const finalTotal = sessionTotal;

        // Hiển thị thông tin trong modal
        const orderDetailId = document.getElementById('order-detail-id');
        const orderDetailTable = document.getElementById('order-detail-table');
        const orderDetailTime = document.getElementById('order-detail-time');
        const orderDetailStatus = document.getElementById('order-detail-status');
        const orderDetailTotal = document.getElementById('order-detail-total');
        const orderItemsTable = document.getElementById('order-detail-items');

        if (orderDetailId) {
            orderDetailId.textContent = orderCount > 1 ? `#${orderId} (Session: ${orderCount} đơn)` : `#${orderId}`;
        }
        if (orderDetailTable) {
            orderDetailTable.textContent = firstOrder.table_name || `Bàn ${actualTableId}`;
        }
        if (orderDetailTime) {
            orderDetailTime.textContent = firstOrder.order_time ? new Date(firstOrder.order_time).toLocaleString('vi-VN') : 'N/A';
        }
        if (orderDetailStatus) {
            const statusText = firstOrder.status || 'Chưa xác định';
            orderDetailStatus.textContent = statusText;
            orderDetailStatus.className = statusText === 'Đã thanh toán' ? 'status completed' : 'status pending';
        }
        if (orderDetailTotal) {
            orderDetailTotal.textContent = formatCurrency(finalTotal);
        }

        // Hiển thị danh sách món ăn
        if (!orderItemsTable) {
            console.warn('Không tìm thấy element order-detail-items');
            return;
        }
        orderItemsTable.innerHTML = '';

        if (allItems.length === 0) {
            const row = document.createElement('tr');
            const cell = document.createElement('td');
            cell.setAttribute('colspan', '5');
            cell.className = 'text-center';
            cell.textContent = 'Không có món ăn nào';
            row.appendChild(cell);
            orderItemsTable.appendChild(row);
        } else {
            allItems.forEach((item, index) => {
                const safeFoodName = fixEncodingText(item.food_name || item.name || 'N/A');
                
                const row = document.createElement('tr');
                
                // STT
                const sttCell = document.createElement('td');
                sttCell.textContent = index + 1;
                row.appendChild(sttCell);
                
                // Tên món
                const nameCell = document.createElement('td');
                nameCell.textContent = safeFoodName;
                row.appendChild(nameCell);
                
                // Số lượng
                const qtyCell = document.createElement('td');
                qtyCell.textContent = item.quantity || 0;
                row.appendChild(qtyCell);
                
                // Đơn giá
                const priceCell = document.createElement('td');
                priceCell.textContent = formatCurrency(item.price || 0);
                row.appendChild(priceCell);
                
                // Thành tiền
                const totalCell = document.createElement('td');
                totalCell.textContent = formatCurrency((item.price || 0) * (item.quantity || 1));
                row.appendChild(totalCell);
                
                orderItemsTable.appendChild(row);
            });
        }

        // Thêm sự kiện cho nút in đơn hàng - in như phiếu xác nhận
        const printBtn = document.getElementById('print-order-detail-btn');
        if (printBtn) {
            printBtn.onclick = () => {
                // Tạo session data để in
                const sessionData = {
                    order_id: orderId,
                    table_id: actualTableId,
                    table_key: actualTableKey,
                    order_count: orderCount,
                    total: finalTotal
                };
                const encodedSessionData = encodeURIComponent(JSON.stringify(sessionData));
                
                // Gọi hàm in từ cashier module
                if (typeof printCashierBillSession === 'function') {
                    printCashierBillSession(encodedSessionData, 'confirmation');
                } else {
                    // Fallback: in order đơn lẻ
                    printOrder(orderId);
                }
            };
        }

        // Thêm sự kiện cho nút đóng
        const closeBtn = document.getElementById('close-order-detail-btn');
        if (closeBtn) {
            closeBtn.onclick = () => {
                document.getElementById('order-detail-modal').style.display = 'none';
            };
        }

        // Thêm sự kiện cho nút đóng (X)
        const closeXBtn = document.querySelector('#order-detail-modal .close-btn');
        if (closeXBtn) {
            closeXBtn.onclick = () => {
                document.getElementById('order-detail-modal').style.display = 'none';
            };
        }

        // Hiển thị modal
        const modal = document.getElementById('order-detail-modal');
        if (modal) {
            modal.style.display = 'flex';
        }

    } catch (error) {
        console.error('Lỗi khi lấy thông tin đơn hàng session:', error);
        alert('Lỗi khi lấy thông tin đơn hàng: ' + error.message);
    }
}

// Hàm in đơn hàng
async function printOrder(orderId) {
    console.log('In đơn hàng có ID:', orderId);

    try {
        // Lấy thông tin chi tiết đơn hàng
        const response = await fetch(`${API_URL}/orders/${orderId}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Không thể lấy thông tin đơn hàng');
        }

        // Đảm bảo response được parse đúng encoding
        const responseText = await response.text();
        let orderData;
        try {
            orderData = JSON.parse(responseText);
        } catch (parseError) {
            console.error('Lỗi parse JSON:', parseError);
            // Thử parse lại với encoding fix
            const fixedText = fixEncodingText(responseText);
            orderData = JSON.parse(fixedText);
        }
        
        const order = sanitizeResponse(orderData);
        console.log('Chi tiết đơn hàng để in:', order);

        // Sanitize các trường để đảm bảo encoding đúng
        const safeTableName = fixEncodingText(order.table_name || 'N/A');
        const safeOrderTime = order.order_time ? new Date(order.order_time).toLocaleString('vi-VN') : 'N/A';

        // Tạo nội dung xem trước khi in
        const printContent = document.getElementById('print-preview-content');

        // Lấy ngày giờ hiện tại
        const now = new Date();
        const printDate = now.toLocaleDateString('vi-VN');
        const printTime = now.toLocaleTimeString('vi-VN');

        // Tạo HTML cho nội dung in với dữ liệu đã được sanitize
        const itemsHtml = order.items && order.items.length > 0 ?
            order.items.map((item, index) => {
                const safeFoodName = fixEncodingText(item.food_name || 'N/A');
                return `
                    <tr>
                        <td>${index + 1}</td>
                        <td>${safeFoodName}</td>
                        <td>${item.quantity}</td>
                        <td>${formatCurrency(item.price)}</td>
                        <td>${formatCurrency(item.price * item.quantity)}</td>
                    </tr>
                `;
            }).join('') :
            '<tr><td colspan="5" style="text-align: center;">Không có món ăn nào</td></tr>';

        printContent.innerHTML = `
            <div class="print-header">
                <h1>HÓA ĐƠN THANH TOÁN</h1>
                <p>Nhà hàng XYZ</p>
                <p>Địa chỉ: 123 Đường ABC, Quận XYZ, TP. HCM</p>
                <p>Điện thoại: 0123 456 789</p>
            </div>
            <div class="print-info">
                <div class="print-info-row">
                    <div class="print-info-label">Mã hóa đơn:</div>
                    <div class="print-info-value">#${order.id}</div>
                </div>
                <div class="print-info-row">
                    <div class="print-info-label">Bàn:</div>
                    <div class="print-info-value">${safeTableName}</div>
                </div>
                <div class="print-info-row">
                    <div class="print-info-label">Thời gian:</div>
                    <div class="print-info-value">${safeOrderTime}</div>
                </div>
                <div class="print-info-row">
                    <div class="print-info-label">Ngày in:</div>
                    <div class="print-info-value">${printDate} ${printTime}</div>
                </div>
            </div>
            <table class="print-table">
                <thead>
                    <tr>
                        <th>STT</th>
                        <th>Tên món</th>
                        <th>Số lượng</th>
                        <th>Đơn giá</th>
                        <th>Thành tiền</th>
                    </tr>
                </thead>
                <tbody>
                    ${itemsHtml}
                </tbody>
            </table>
            <div class="print-total">
                Tổng cộng: ${formatCurrency(order.total)}
            </div>
            <div class="print-footer">
                <p>Cảm ơn quý khách đã sử dụng dịch vụ!</p>
                <p>Hẹn gặp lại quý khách!</p>
            </div>
        `;

        // Thêm sự kiện cho nút đóng
        document.getElementById('close-print-preview-btn').onclick = () => {
            document.getElementById('print-preview-modal').style.display = 'none';
        };

        // Thêm sự kiện cho nút đóng (X)
        document.querySelector('#print-preview-modal .close-btn').onclick = () => {
            document.getElementById('print-preview-modal').style.display = 'none';
        };

        // Thêm sự kiện cho nút in
        document.getElementById('confirm-print-btn').onclick = () => {
            // Ẩn modal
            document.getElementById('print-preview-modal').style.display = 'none';

            // Tạo một cửa sổ in mới
            const printWindow = window.open('', '_blank');

            // Tạo nội dung HTML cho cửa sổ in
            printWindow.document.write(`
                <!DOCTYPE html>
                <html>
                <head>
                    <title>Hóa đơn #${order.id}</title>
                    <style>
                        body {
                            font-family: Arial, sans-serif;
                            margin: 0;
                            padding: 20px;
                        }
                        .print-header {
                            text-align: center;
                            margin-bottom: 20px;
                            padding-bottom: 20px;
                            border-bottom: 1px solid #ddd;
                        }
                        .print-header h1 {
                            font-size: 24px;
                            margin-bottom: 5px;
                        }
                        .print-header p {
                            color: #666;
                            margin: 5px 0;
                        }
                        .print-info {
                            margin-bottom: 20px;
                        }
                        .print-info-row {
                            display: flex;
                            margin-bottom: 5px;
                        }
                        .print-info-label {
                            font-weight: bold;
                            width: 120px;
                        }
                        .print-table {
                            width: 100%;
                            border-collapse: collapse;
                            margin-bottom: 20px;
                        }
                        .print-table th, .print-table td {
                            padding: 8px;
                            text-align: left;
                            border-bottom: 1px solid #ddd;
                        }
                        .print-table th {
                            background-color: #f4f4f4;
                        }
                        .print-total {
                            text-align: right;
                            font-weight: bold;
                            font-size: 18px;
                            margin-top: 20px;
                            padding-top: 10px;
                            border-top: 1px solid #ddd;
                        }
                        .print-footer {
                            text-align: center;
                            margin-top: 30px;
                            padding-top: 20px;
                            border-top: 1px solid #ddd;
                            color: #666;
                        }
                    </style>
                </head>
                <body>
                    ${printContent.innerHTML}
                </body>
                </html>
            `);

            // Đóng document để hoàn tất việc viết
            printWindow.document.close();

            // Chờ tải trang xong và in
            printWindow.onload = function() {
                printWindow.print();
                // printWindow.close(); // Tùy chọn: đóng cửa sổ sau khi in
            };
        };

        // Hiển thị modal xem trước khi in
        document.getElementById('print-preview-modal').style.display = 'flex';

    } catch (error) {
        console.error('Lỗi khi in đơn hàng:', error);
        alert('Lỗi khi in đơn hàng: ' + error.message);
    }
}

// Hàm chỉnh sửa nguyên liệu

async function loadOrdersData() {
    if (!token) return;

    try {
        console.log('Đang tải dữ liệu đơn hàng...');

        // Lấy ngày hiện tại
        const today = new Date().toISOString().split('T')[0];
        const fromDateEl = document.getElementById('from-date');
        const toDateEl = document.getElementById('to-date');
        
        // Kiểm tra element tồn tại trước khi set value
        if (fromDateEl) {
            fromDateEl.value = today;
        }
        if (toDateEl) {
            toDateEl.value = today;
        }

        // Lấy tất cả đơn hàng (không lọc theo ngày)
        const response = await fetch(`${API_URL}/orders`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Không thể lấy danh sách đơn hàng');
        }

        const orders = sanitizeResponse(await response.json());
        console.log('Danh sách đơn hàng:', orders);

        // Hiển thị danh sách đơn hàng
        displayOrders(orders);

        // Thêm sự kiện cho bộ lọc trạng thái - Kiểm tra element tồn tại trước
        const orderStatusFilter = document.getElementById('order-status-filter');
        if (orderStatusFilter) {
            // Remove existing listener nếu có để tránh duplicate
            const newStatusFilter = orderStatusFilter.cloneNode(true);
            orderStatusFilter.parentNode.replaceChild(newStatusFilter, orderStatusFilter);
            
            newStatusFilter.addEventListener('change', function() {
                const statusFilter = this.value;
                const fromDateEl = document.getElementById('from-date');
                const toDateEl = document.getElementById('to-date');
                const fromDate = fromDateEl ? fromDateEl.value : '';
                const toDate = toDateEl ? toDateEl.value : '';

                filterOrders(statusFilter, fromDate, toDate);
            });
        }

        // Thêm sự kiện cho nút áp dụng bộ lọc ngày - Kiểm tra element tồn tại trước
        const applyDateFilterBtn = document.getElementById('apply-date-filter');
        if (applyDateFilterBtn) {
            // Remove existing listener nếu có để tránh duplicate
            const newApplyBtn = applyDateFilterBtn.cloneNode(true);
            applyDateFilterBtn.parentNode.replaceChild(newApplyBtn, applyDateFilterBtn);
            
            newApplyBtn.addEventListener('click', () => {
                const statusFilterEl = document.getElementById('order-status-filter');
                const fromDateEl = document.getElementById('from-date');
                const toDateEl = document.getElementById('to-date');
                
                const statusFilter = statusFilterEl ? statusFilterEl.value : '';
                const fromDate = fromDateEl ? fromDateEl.value : '';
                const toDate = toDateEl ? toDateEl.value : '';

                if (!fromDate || !toDate) {
                    alert('Vui lòng chọn ngày bắt đầu và ngày kết thúc');
                    return;
                }

                filterOrders(statusFilter, fromDate, toDate);
            });
        }

    } catch (error) {
        console.error('Lỗi khi tải dữ liệu đơn hàng:', error);
        alert('Lỗi khi tải dữ liệu đơn hàng: ' + error.message);
    }
}

// Hiển thị danh sách đơn hàng
function displayOrders(orders) {
    const ordersTable = document.getElementById('orders-table');
    
    // Kiểm tra element tồn tại trước khi sử dụng
    if (!ordersTable) {
        console.warn('Không tìm thấy element orders-table');
        return;
    }
    
    ordersTable.innerHTML = '';

    if (!orders || orders.length === 0) {
        const row = document.createElement('tr');
        row.innerHTML = '<td colspan="6" class="text-center">Không có đơn hàng nào</td>';
        ordersTable.appendChild(row);

        // Log để debug
        console.log('Không có đơn hàng nào để hiển thị');
        return;
    }

    // Log để debug
    console.log(`Hiển thị ${orders.length} đơn hàng`);
    console.log('Dữ liệu đơn hàng:', orders);

    orders.forEach(order => {
        // Log thông tin chi tiết của từng đơn hàng
        console.log('Đơn hàng:', order);

        const tableName = getSafeTableName(order);
        const statusText = getDisplayStatus(order);
        const paymentStatus = order.payment_status || 'unpaid';
        const statusClass = statusText === 'Đã thanh toán' ? 'completed' : 'pending';
        const canConfirmPayment = statusText === 'Yêu cầu thanh toán' || paymentStatus === 'pending';
        const statusKey = removeVietnameseAccents(statusText).toLowerCase().trim();
        const canSendKitchen = statusKey === 'cho xac nhan';
        const safeTableKey = order.table_key ? encodeURIComponent(order.table_key) : '';

        const actionButtons = [
            `<button class="btn small view-order-btn" data-id="${order.id}"><i class="fas fa-eye"></i></button>`,
            `<button class="btn small primary print-order-btn" data-id="${order.id}"><i class="fas fa-print"></i></button>`
        ];

        if (canSendKitchen) {
            actionButtons.push(`<button class="btn small primary send-kitchen-btn" title="Gửi bếp" data-id="${order.id}"><i class="fas fa-paper-plane"></i></button>`);
        }

        if (canConfirmPayment) {
            actionButtons.push(`
                <button 
                    class="btn small success complete-order-btn" 
                    title="Xác nhận thanh toán bàn"
                    data-id="${order.id}"
                    data-table-id="${order.table_id}"
                    data-table-key="${safeTableKey}">
                    <i class="fas fa-money-check-alt"></i>
                </button>
            `);
        }

        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${order.id || 'N/A'}</td>
            <td>${tableName}</td>
            <td>${order.order_time ? new Date(order.order_time).toLocaleString() : 'N/A'}</td>
            <td>${order.total ? formatCurrency(order.total) : 'N/A'}</td>
            <td><span class="status ${statusClass}">${statusText}</span></td>
            <td>
                ${actionButtons.join('')}
            </td>
        `;
        ordersTable.appendChild(row);
    });

    // Thêm sự kiện cho các nút
    document.querySelectorAll('.view-order-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const orderId = btn.getAttribute('data-id');
            viewOrder(orderId);
        });
    });

    document.querySelectorAll('.print-order-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const orderId = btn.getAttribute('data-id');
            printOrder(orderId);
        });
    });

    document.querySelectorAll('.complete-order-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const orderId = Number(btn.getAttribute('data-id'));
            const tableId = Number(btn.getAttribute('data-table-id'));
            const encodedKey = btn.getAttribute('data-table-key') || '';
            const tableKey = encodedKey ? decodeURIComponent(encodedKey) : '';
            completeOrder(orderId, tableId, tableKey);
        });
    });

    document.querySelectorAll('.send-kitchen-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const orderId = btn.getAttribute('data-id');
            confirmSendToKitchen(orderId);
        });
    });
}

// Lọc đơn hàng theo trạng thái và ngày
async function filterOrders(status, fromDate, toDate) {
    try {
        console.log('Lọc đơn hàng:', { status, fromDate, toDate });

        // Xây dựng URL với các tham số lọc
        let url = `${API_URL}/orders?`;

        // Thêm tham số lọc theo ngày nếu có
        if (fromDate && toDate) {
            url += `from_date=${fromDate}&to_date=${toDate}`;
        }

        // Thêm tham số lọc theo trạng thái nếu không phải "all"
        if (status && status !== 'all') {
            url += `&status=${status}`;
        }

        console.log('URL lọc đơn hàng:', url);

        const response = await fetch(url, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Không thể lấy danh sách đơn hàng');
        }

        const orders = sanitizeResponse(await response.json());
        console.log('Kết quả lọc đơn hàng:', orders);

        displayOrders(orders);
    } catch (error) {
        console.error('Lỗi khi lọc đơn hàng:', error);
        alert('Lỗi khi lọc đơn hàng: ' + error.message);
    }
}

// Hàm xác nhận hoàn thành đơn hàng
async function completeOrder(orderId, tableId, tableKey) {
    try {
        if (!token) {
            if (window.notificationManager?.error) {
                window.notificationManager.error('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại');
            } else {
                alert('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại');
            }
            return;
        }

        const normalizedKey = (tableKey || '').trim();

        if (!tableId || !normalizedKey) {
            if (window.notificationManager?.error) {
                window.notificationManager.error('Không tìm thấy thông tin bàn để hoàn tất thanh toán.');
            } else {
                alert('Không tìm thấy thông tin bàn để hoàn tất thanh toán.');
            }
            return;
        }

        // Hiển thị xác nhận
        const confirmed = confirm(`Xác nhận khách đã thanh toán toàn bộ phiên của bàn ${tableId}? Thao tác sẽ tự động khóa QR và đặt bàn về trạng thái trống.`);

        if (!confirmed) {
            return;
        }

        console.log(`Xác nhận hoàn thành các đơn thuộc bàn ${tableId}. Order đại diện: ${orderId}`);

        const payload = {
            table_id: tableId,
            table_key: normalizedKey
        };

        if (orderId) {
            payload.order_ids = [orderId];
        }

        const response = await fetch(`${API_URL}/orders/payments/complete`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok || data.success === false) {
            throw new Error(data.message || 'Không thể hoàn tất thanh toán');
        }

        const orderCount = data.order_ids ? data.order_ids.length : 1;
        const successMessage = `Đã xác nhận thanh toán cho bàn ${tableId}. Đã đóng ${orderCount} đơn.`;
        if (window.notificationManager?.success) {
            window.notificationManager.success(successMessage);
        } else {
            alert(successMessage);
        }

        // Tải lại dữ liệu đơn hàng
        await loadOrdersData();

    } catch (error) {
        console.error('Lỗi khi xác nhận hoàn thành đơn hàng:', error);
        if (window.notificationManager?.error) {
            window.notificationManager.error('Lỗi khi xác nhận thanh toán: ' + error.message);
        } else {
            alert('Lỗi khi xác nhận thanh toán: ' + error.message);
        }
    }
}

// Xác nhận gửi bếp
async function confirmSendToKitchen(orderId) {
    try {
        const confirmed = confirm('Gửi đơn hàng này xuống bếp chế biến?');
        if (!confirmed) return;

        const response = await fetch(`${API_URL}/orders/${orderId}/confirm`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            const err = await response.json();
            throw new Error(err.message || 'Không thể gửi bếp');
        }

        if (window.notificationManager?.success) {
            window.notificationManager.success('Đã gửi đơn xuống bếp');
        } else {
            alert('Đã gửi đơn xuống bếp');
        }
        await loadOrdersData();
        await loadKitchenData();   

    } catch (error) {
        console.error('Lỗi khi gửi bếp:', error);
        if (window.notificationManager?.error) {
            window.notificationManager.error('Lỗi khi gửi bếp: ' + error.message);
        } else {
            alert('Lỗi khi gửi bếp: ' + error.message);
        }
    }
}

window.OrdersModule = {
    loadOrdersData,
    viewOrder,
    viewOrderSession,
    printOrder,
    filterOrders,
    completeOrder,
    confirmSendToKitchen
};

window.loadOrdersData = loadOrdersData;
window.viewOrder = viewOrder;
window.viewOrderSession = viewOrderSession;
window.printOrder = printOrder;
window.filterOrders = filterOrders;
window.completeOrder = completeOrder;
window.confirmSendToKitchen = confirmSendToKitchen;
function removeVietnameseAccents(str = '') {
    if (!str) return '';
    return str
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/Đ/g, 'D')
        .trim();
}

function normalizeStatus(status = '') {
    const decoded = stripControlChars(fixEncodingText(status || 'Chờ xác định'));
    const key = removeVietnameseAccents(decoded).toLowerCase();
    const map = {
        'cho xac nhan': 'Chờ xác nhận',
        'dang phuc vu': 'Đang phục vụ',
        'dang che bien': 'Đang chế biến',
        'dang thanh toan': 'Đang thanh toán',
        'hoan thanh': 'Hoàn thành',
        'yeu cau thanh toan': 'Yêu cầu thanh toán',
        'da thanh toan': 'Đã thanh toán'
    };
    return map[key] || decoded;
}

function hasBrokenGlyph(str = '') {
    return /[\uFFFD\?]/.test(str || '');
}

function getSafeTableName(order = {}) {
    const raw = stripControlChars(fixEncodingText(order.table_name || '')) || '';
    if (!raw || hasBrokenGlyph(raw)) {
        if (order.table_id) {
            return `Bàn ${order.table_id}`;
        }
        return 'N/A';
    }
    return raw;
}

function getDisplayStatus(order = {}) {
    let status = stripControlChars(normalizeStatus(order.status || ''));
    if (!status || hasBrokenGlyph(status)) {
        if (order.payment_status === 'waiting') {
            return 'Đang thanh toán';
        }
        if (order.payment_status === 'paid') {
            return 'Đã thanh toán';
        }
        return 'Chờ xác nhận';
    }
    return status;
}
