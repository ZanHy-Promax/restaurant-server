/* ================================
    THU NGÂN – SOCKET + LOGIC
================================ */

async function loadCashierData() {
    try {
        const tbody = document.getElementById("cashier-table");
        tbody.innerHTML = "";

        const filter = document.getElementById("cashier-filter").value;

        let url = "http://localhost:3008/api/payments/waiting";

        if (filter === "paid") {
            url = "http://localhost:3008/api/payments/history";
        }

        const res = await fetch(url);
        const list = await res.json();

        list.forEach(session => {
            const isPaid = filter === "paid";

            addCashierRow({
                order_id: session.order_id,
                table_id: session.table_id ?? session.table ?? "?",
                table_key: session.table_key || null,
                order_count: session.order_count || 1,
                total: isPaid ? session.amount : session.total,
                request_time: isPaid ? session.paid_at : session.request_time,
                paid: isPaid
            });
        });

    } catch (err) {
        console.error("Lỗi load thu ngân:", err);
    }
}


function loadCashier() {
    console.log("Loading cashier data...");
    loadCashierData();
}

function addCashierRow(session) {
    const tbody = document.getElementById("cashier-table");
    const tr = document.createElement("tr");

    const timeString = session.request_time
        ? new Date(session.request_time).toLocaleString("vi-VN")
        : "—";
    const hasOrderId = typeof session.order_id !== "undefined" && session.order_id !== null;

    // Hiển thị số bill (số lượng đơn trong session)
    const billCount = session.order_count || 1;
    const billInfo = billCount > 1 
        ? `${billCount} đơn (Session)`
        : `1 đơn`;

    // Lưu session data vào data attributes để có thể lấy lại khi in
    const sessionData = JSON.stringify({
        order_id: session.order_id,
        table_id: session.table_id,
        table_key: session.table_key,
        order_count: session.order_count || 1,
        total: session.total
    });

    const confirmTicketBtn = hasOrderId
        ? `<button class="btn secondary" onclick="printCashierBillSession('${encodeURIComponent(sessionData)}', 'confirmation')">
                <i class="fas fa-receipt"></i> Phiếu xác nhận
           </button>`
        : `<button class="btn secondary" disabled title="Không tìm thấy mã hóa đơn">
                <i class="fas fa-receipt"></i> Phiếu xác nhận
           </button>`;

    const receiptBtn = hasOrderId
        ? `<button class="btn success" ${session.paid ? '' : 'disabled title="Cần xác nhận thanh toán trước"'} onclick="printCashierBillSession('${encodeURIComponent(sessionData)}', 'receipt')">
                <i class="fas fa-file-invoice-dollar"></i> Bill thanh toán
           </button>`
        : `<button class="btn success" disabled title="Không tìm thấy mã hóa đơn">
                <i class="fas fa-file-invoice-dollar"></i> Bill thanh toán
           </button>`;

    const encodedTableKey = session.table_key ? encodeURIComponent(session.table_key) : '';

    const finalAction = session.paid
        ? `<span class="cashier-status paid">
                <i class="fas fa-check-circle"></i> Đã thanh toán
           </span>`
        : `<button class="btn primary" onclick="confirmCash(${session.order_id}, ${session.total}, ${session.table_id}, '${encodedTableKey}')">
                <i class="fas fa-money-check-dollar"></i> Xác nhận thanh toán
           </button>`;

    tr.innerHTML = `
        <td>${billInfo}</td>
        <td>Bàn ${session.table_id}</td>
        <td>${formatCurrency(session.total)}</td>
        <td>${timeString}</td>
        <td>
            <span class="cashier-status ${session.paid ? 'paid' : 'waiting'}">
                <i class="fas ${session.paid ? 'fa-check-circle' : 'fa-hourglass-half'}"></i>
                ${session.paid ? "Đã thanh toán" : "Chờ xử lý"}
            </span>
        </td>
        <td class="cashier-actions">
            ${confirmTicketBtn}
            ${receiptBtn}
            ${finalAction}
        </td>
    `;

    tbody.appendChild(tr);
}

async function confirmCash(orderId, total, tableId, encodedTableKey) {
    let tableKey = encodedTableKey ? decodeURIComponent(encodedTableKey) : '';

    // Nếu không có table_key từ session, lấy từ order
    if (!tableKey && orderId) {
        try {
            const orderResponse = await fetch(`${API_URL}/orders/${orderId}`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            if (orderResponse.ok) {
                const order = await orderResponse.json();
                tableKey = order.table_key || '';
            }
        } catch (err) {
            console.error('Lỗi lấy table_key từ order:', err);
        }
    }

    if (!tableKey) {
        if (window.notificationManager?.error) {
            window.notificationManager.error('Không tìm thấy table_key hợp lệ, vui lòng yêu cầu khách mở lại QR để xác nhận.');
        } else {
            alert('Không tìm thấy table_key hợp lệ, vui lòng yêu cầu khách mở lại QR để xác nhận.');
        }
        return;
    }

    if (!token) {
        if (window.notificationManager?.error) {
            window.notificationManager.error('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.');
        } else {
            alert('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.');
        }
        return;
    }

    if (!confirm(`Xác nhận thanh toán cho bàn ${tableId}?\nTổng tiền: ${formatCurrency(total)}`)) {
        return;
    }

    try {
        const headers = {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
        };

        const res = await fetch("http://localhost:3008/api/payments/cash", {
            method: "POST",
            headers,
            body: JSON.stringify({ 
                order_id: orderId,
                table_id: tableId,
                table_key: tableKey
            })
        });
        
        const data = await res.json().catch(() => ({}));

        if (!res.ok || !data.success) {
            throw new Error(data.message || 'Không thể xác nhận thanh toán');
        }

        const successMessage = `Đã thanh toán thành công!\nSố đơn: ${data.order_count || 1}\nTổng tiền: ${formatCurrency(total)}`;
        if (window.notificationManager?.success) {
            window.notificationManager.success(successMessage);
        } else {
            alert(successMessage);
        }
        await loadCashierData();
    } catch (error) {
        console.error('Lỗi xác nhận thanh toán:', error);
        if (window.notificationManager?.error) {
            window.notificationManager.error('Lỗi xác nhận thanh toán: ' + error.message);
        } else {
            alert('Lỗi xác nhận thanh toán: ' + error.message);
        }
    }
}

// Hàm mới để in bill với session (tổng hợp nhiều orders)
async function printCashierBillSession(encodedSessionData, type = 'confirmation') {
    if (!encodedSessionData) {
        notificationManager.error('Không tìm thấy thông tin session để in');
        return;
    }
    if (!token) {
        notificationManager.error('Phiên đăng nhập hết hạn, vui lòng đăng nhập lại');
        return;
    }

    try {
        const sessionData = JSON.parse(decodeURIComponent(encodedSessionData));
        const { order_id, table_id, table_key, order_count, total } = sessionData;

        // Lấy tất cả orders trong session
        const allOrders = [];
        let sessionTotal = 0;
        const allItems = [];

        // Lấy order đầu tiên để có thông tin cơ bản
        const firstOrderResponse = await fetch(`${API_URL}/orders/${order_id}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!firstOrderResponse.ok) {
            throw new Error('Không thể lấy thông tin đơn hàng');
        }

        const firstOrder = await firstOrderResponse.json();
        const actualTableId = table_id || firstOrder.table_id;
        const actualTableKey = table_key || firstOrder.table_key;

        // LUÔN lấy tất cả orders trong session (dựa trên table_id + table_key)
        // QUAN TRỌNG: Lấy theo session (table_id + table_key), không filter theo trạng thái thanh toán
        // Vì cả confirmation và receipt đều cần hiển thị đầy đủ orders trong session
        if (actualTableId && actualTableKey) {
            // Lấy tất cả orders từ API
            const allOrdersResponse = await fetch(`${API_URL}/orders`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (allOrdersResponse.ok) {
                const allOrdersFromAPI = await allOrdersResponse.json();
                
                // Lọc orders theo table_id và table_key (KHÔNG filter theo trạng thái thanh toán)
                // Vì cả confirmation và receipt đều cần hiển thị đầy đủ orders trong session
                const filteredOrders = allOrdersFromAPI.filter(o => {
                    // So sánh table_id (phải khớp chính xác)
                    if (Number(o.table_id) !== Number(actualTableId)) {
                        return false;
                    }
                    
                    // So sánh table_key (phải khớp chính xác, xử lý null/undefined)
                    const orderTableKey = String(o.table_key || '').trim();
                    const sessionTableKey = String(actualTableKey || '').trim();
                    
                    // Nếu cả hai đều empty/null, coi như khớp (trường hợp không có table_key)
                    if (!orderTableKey && !sessionTableKey) {
                        return true;
                    }
                    
                    // Nếu một trong hai có giá trị, phải khớp chính xác
                    if (orderTableKey !== sessionTableKey) {
                        return false;
                    }
                    
                    // KHÔNG filter theo trạng thái thanh toán - lấy tất cả orders trong session
                    return true;
                });
                
                console.log('Filtered orders for session:', {
                    type,
                    actualTableId,
                    actualTableKey,
                    order_count,
                    totalOrdersFromAPI: allOrdersFromAPI.length,
                    filteredCount: filteredOrders.length,
                    filteredOrderIds: filteredOrders.map(o => o.id),
                    filteredOrdersStatus: filteredOrders.map(o => ({
                        id: o.id,
                        payment_status: o.payment_status,
                        status: o.status
                    }))
                });

                // Lấy chi tiết từng order (bao gồm items)
                // Sắp xếp theo order_time để đảm bảo thứ tự đúng
                const sortedOrders = filteredOrders.sort((a, b) => {
                    const timeA = new Date(a.order_time || 0).getTime();
                    const timeB = new Date(b.order_time || 0).getTime();
                    return timeA - timeB;
                });
                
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
                            
                            // Lấy items từ order detail
                            const items = orderDetail.items || orderDetail.details || [];
                            console.log(`Order ${orderDetail.id}: ${items.length} items found`, items);
                            
                            if (items.length > 0) {
                                allItems.push(...items.map(item => ({
                                    ...item,
                                    order_id: orderDetail.id,
                                    order_time: orderDetail.order_time
                                })));
                            } else {
                                console.warn(`Order ${orderDetail.id} không có items!`);
                            }
                            
                            sessionTotal += parseFloat(orderDetail.total || 0);
                        } else {
                            console.error(`Không thể lấy chi tiết order ${order.id}: ${orderDetailResponse.status}`);
                        }
                    } catch (err) {
                        console.error(`Lỗi lấy chi tiết order ${order.id}:`, err);
                    }
                }
                
                console.log('Tổng hợp items:', {
                    totalOrders: allOrders.length,
                    totalItems: allItems.length,
                    itemsByOrder: allOrders.map(o => ({
                        orderId: o.id,
                        itemsCount: (o.items || o.details || []).length
                    }))
                });
            }
        }

        // Nếu không lấy được orders từ filter, dùng order đầu tiên
        if (allOrders.length === 0) {
            console.log('Falling back to first order only');
            allOrders.push(firstOrder);
            const items = firstOrder.items || firstOrder.details || [];
            if (items.length > 0) {
                allItems.push(...items.map(item => ({
                    ...item,
                    order_id: firstOrder.id,
                    order_time: firstOrder.order_time
                })));
            }
            sessionTotal = parseFloat(firstOrder.total || 0);
        }
        
        // Nếu order_count > 1 nhưng chỉ lấy được ít orders hơn, cảnh báo
        if (order_count > 1 && allOrders.length < order_count) {
            console.warn(`⚠️ Chỉ lấy được ${allOrders.length}/${order_count} orders trong session. Có thể một số orders chưa được tạo hoặc có table_key khác.`);
        }
        
        console.log('Final bill data:', {
            ordersCount: allOrders.length,
            itemsCount: allItems.length,
            sessionTotal,
            totalFromSession: total,
            orderIds: allOrders.map(o => o.id),
            itemsPerOrder: allOrders.map(o => ({
                orderId: o.id,
                itemsCount: (o.items || o.details || []).length
            }))
        });

        // Sử dụng total từ session data (đã được tính chính xác từ backend)
        // Thay vì tính lại từ orders (có thể sai nếu lấy nhầm orders)
        const finalTotal = total || sessionTotal;
        
        // Log để debug
        console.log('Bill Session Data:', {
            order_id,
            table_id: actualTableId,
            table_key: actualTableKey,
            order_count,
            total_from_session: total,
            total_calculated: sessionTotal,
            orders_found: allOrders.length,
            items_found: allItems.length
        });

        // Tạo bill data tổng hợp
        const billData = {
            id: order_count > 1 ? `Session (${order_count} đơn)` : allOrders[0].id,
            table_id: actualTableId,
            table_name: allOrders[0]?.table_name || `Bàn ${actualTableId}`,
            order_time: allOrders[0]?.order_time,
            total: finalTotal, // Sử dụng total từ session data
            items: allItems,
            order_count: order_count,
            orders: allOrders
        };

        const htmlContent = generateBillHTML(billData, type);
        await printBillHTML(htmlContent, type);
    } catch (error) {
        console.error('Lỗi in bill thu ngân:', error);
        notificationManager.error('Không thể in hóa đơn, vui lòng thử lại.');
    }
}

// Hàm cũ (giữ lại để tương thích)
async function printCashierBill(orderId, type = 'confirmation') {
    if (!orderId) {
        notificationManager.error('Không tìm thấy mã hóa đơn để in');
        return;
    }
    if (!token) {
        notificationManager.error('Phiên đăng nhập hết hạn, vui lòng đăng nhập lại');
        return;
    }

    try {
        const response = await fetch(`${API_URL}/orders/${orderId}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Không thể lấy thông tin đơn hàng');
        }

        const order = await response.json();
        const htmlContent = generateBillHTML(order, type);
        await printBillHTML(htmlContent, type);
    } catch (error) {
        console.error('Lỗi in bill thu ngân:', error);
        notificationManager.error('Không thể in hóa đơn, vui lòng thử lại.');
    }
}

// Hàm chung để in HTML
async function printBillHTML(htmlContent, type) {
    const isElectron = typeof window !== 'undefined' && window.electronAPI;
    
    let printWindow;
    try {
        printWindow = window.open('', 'printWindow', 'width=800,height=600');
        if (!printWindow) {
            if (isElectron) {
                await printBillAsPDFFromHTML(htmlContent);
                return;
            } else {
                alert('Vui lòng cho phép cửa sổ bật lên để in hóa đơn');
                return;
            }
        }
    } catch (error) {
        console.error('Lỗi mở cửa sổ in:', error);
        if (isElectron) {
            await printBillAsPDFFromHTML(htmlContent);
            return;
        } else {
            alert('Không thể mở cửa sổ in, vui lòng thử lại');
            return;
        }
    }

    try {
        printWindow.document.write(htmlContent);
        
        printWindow.document.close();
        printWindow.focus();
        
        // Đợi cửa sổ load xong rồi mới in
        setTimeout(() => {
            try {
                printWindow.print();
                // Đóng cửa sổ sau khi in (hoặc sau 1 giây nếu người dùng hủy)
                setTimeout(() => {
                    if (!printWindow.closed) {
                        printWindow.close();
                    }
                }, 1000);
            } catch (printError) {
                console.error('Lỗi khi gọi print():', printError);
                // Nếu print() không hoạt động, thử dùng API PDF của Electron
                if (isElectron && window.electronAPI) {
                    const htmlContent = printWindow.document.documentElement.outerHTML;
                    printWindow.close();
                    printBillAsPDFFromHTML(htmlContent);
                } else {
                    if (!printWindow.closed) {
                        printWindow.close();
                    }
                    notificationManager.error('Không thể in hóa đơn, vui lòng thử lại.');
                }
            }
        }, 500);
    } catch (error) {
        console.error('Lỗi in bill thu ngân:', error);
        if (printWindow && !printWindow.closed) {
            printWindow.close();
        }
        notificationManager.error('Không thể in hóa đơn, vui lòng thử lại.');
    }
}

// Hàm in PDF sử dụng Electron API
async function printBillAsPDF(orderId, type = 'confirmation') {
    if (!window.electronAPI || !window.electronAPI.printToPDF) {
        notificationManager.error('API in PDF không khả dụng');
        return;
    }

    try {
        const response = await fetch(`${API_URL}/orders/${orderId}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Không thể lấy thông tin đơn hàng');
        }

        const order = await response.json();
        const htmlContent = generateBillHTML(order, type);
        
        const pdfData = await window.electronAPI.printToPDF(htmlContent, {
            pageSize: 'A4',
            printBackground: true,
            marginsType: 1 // 1 = minimum margins
        });
        
        // Tạo blob và tải xuống
        const blob = new Blob([pdfData], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `bill-${orderId}-${type}.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        notificationManager.success('Đã tạo file PDF thành công!');
    } catch (error) {
        console.error('Lỗi in PDF:', error);
        notificationManager.error('Không thể tạo file PDF: ' + error.message);
    }
}

// Hàm in PDF từ HTML có sẵn
async function printBillAsPDFFromHTML(htmlContent) {
    if (!window.electronAPI || !window.electronAPI.printToPDF) {
        notificationManager.error('API in PDF không khả dụng');
        return;
    }

    try {
        const pdfData = await window.electronAPI.printToPDF(htmlContent, {
            pageSize: 'A4',
            printBackground: true,
            marginsType: 1
        });
        
        const blob = new Blob([pdfData], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `bill-${Date.now()}.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        notificationManager.success('Đã tạo file PDF thành công!');
    } catch (error) {
        console.error('Lỗi in PDF:', error);
        notificationManager.error('Không thể tạo file PDF: ' + error.message);
    }
}

// Hàm tạo HTML cho bill (dùng chung cho cả window.print và PDF)
function generateBillHTML(order, type = 'confirmation') {
    const items = order.items || order.details || [];
    const now = new Date();
    const isConfirmation = type === 'confirmation';
    const title = isConfirmation ? 'PHIẾU XÁC NHẬN MÓN' : 'HÓA ĐƠN ĐÃ THANH TOÁN';
    const statusText = isConfirmation ? 'Chưa thanh toán' : 'Đã thanh toán';
    const noteText = isConfirmation
        ? 'Phiếu xác nhận để khách kiểm tra món trước khi thanh toán. Phiếu này không có giá trị thanh toán.'
        : 'Hóa đơn đã thanh toán đầy đủ. Quý khách vui lòng giữ lại để đối chiếu khi cần.';

    const paymentTime = order.payment_time || order.completed_at || order.updated_at || order.paid_at || order.order_time;
    const staffName = currentUser && currentUser.username ? currentUser.username : 'Thu ngân';
    const tableLabel = order.table_name || (order.table_id ? `Bàn ${order.table_id}` : 'N/A');
    
    // Hiển thị thông tin session nếu có nhiều đơn
    const orderCount = order.order_count || 1;
    const isSession = orderCount > 1;
    const sessionInfo = isSession ? `<div style="margin-bottom: 10px; padding: 10px; background: #f0f9ff; border-radius: 8px; border-left: 4px solid #3b82f6;">
        <strong>Phiên thanh toán:</strong> ${orderCount} đơn hàng được tổng hợp
    </div>` : '';

    // Tổng hợp items (có thể có items từ nhiều orders)
    const rowsHtml = items.length
        ? items.map((item, index) => `
                <tr>
                    <td>${index + 1}</td>
                    <td>${item.food_name || item.name || '—'}</td>
                    <td>${item.quantity || 1}</td>
                    <td>${formatCurrency(item.price || 0)}</td>
                    <td>${formatCurrency((item.price || 0) * (item.quantity || 1))}</td>
                </tr>
            `).join('')
        : `<tr><td colspan="5" class="no-items">Không có món ăn nào</td></tr>`;

    return `
        <!DOCTYPE html>
        <html lang="vi">
        <head>
            <meta charset="UTF-8">
            <title>${title} - #${order.id}</title>
            <style>
                body {
                    font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                    margin: 0;
                    padding: 30px;
                    background-color: #f7f7f7;
                    color: #111;
                }
                .bill-container {
                    max-width: 720px;
                    margin: auto;
                    background: white;
                    padding: 30px;
                    border-radius: 12px;
                    box-shadow: 0 10px 40px rgba(0,0,0,0.08);
                    border: 1px solid #e5e7eb;
                }
                .print-header {
                    text-align: center;
                    margin-bottom: 20px;
                }
                .print-header h1 {
                    margin-bottom: 6px;
                    letter-spacing: 1px;
                }
                .print-header p {
                    margin: 2px 0;
                    color: #6b7280;
                }
                .print-status {
                    display: inline-flex;
                    align-items: center;
                    gap: 8px;
                    padding: 8px 18px;
                    border-radius: 999px;
                    font-weight: 600;
                    margin-bottom: 20px;
                    border: 1px solid transparent;
                }
                .print-status.warning {
                    color: #b45309;
                    background: rgba(251, 191, 36, 0.15);
                    border-color: rgba(251, 191, 36, 0.3);
                }
                .print-status.success {
                    color: #047857;
                    background: rgba(16, 185, 129, 0.15);
                    border-color: rgba(16, 185, 129, 0.3);
                }
                .print-info {
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
                    gap: 10px 20px;
                    margin-bottom: 20px;
                    padding: 16px;
                    background: #f9fafb;
                    border-radius: 10px;
                }
                .print-info div {
                    font-size: 14px;
                }
                .print-info strong {
                    display: block;
                    color: #374151;
                    margin-bottom: 2px;
                }
                table {
                    width: 100%;
                    border-collapse: collapse;
                    margin-top: 15px;
                }
                th, td {
                    padding: 10px;
                    text-align: left;
                    border-bottom: 1px solid #e5e7eb;
                }
                th {
                    background: #eef2ff;
                    color: #1f2937;
                    font-weight: 600;
                }
                .totals {
                    text-align: right;
                    font-weight: 700;
                    font-size: 18px;
                    margin-top: 20px;
                }
                .note {
                    margin-top: 18px;
                    font-size: 14px;
                    padding: 12px 16px;
                    border-radius: 8px;
                    border: 1px dashed transparent;
                }
                .note.warning {
                    color: #92400e;
                    background: rgba(251, 191, 36, 0.12);
                    border-color: rgba(251, 191, 36, 0.4);
                }
                .note.success {
                    color: #065f46;
                    background: rgba(16, 185, 129, 0.12);
                    border-color: rgba(16, 185, 129, 0.4);
                }
                .print-footer {
                    text-align: center;
                    margin-top: 25px;
                    font-size: 13px;
                    color: #6b7280;
                }
                .no-items {
                    text-align: center;
                    color: #6b7280;
                    font-style: italic;
                }
            </style>
        </head>
        <body>
            <div class="bill-container">
                <div class="print-header">
                    <h1>${title}</h1>
                    <p>Aurora Restaurant</p>
                    <p>Địa chỉ: 123 Đường ABC, Quận XYZ, TP. HCM</p>
                    <p>Hotline: 0123 456 789</p>
                </div>
                <div class="print-status ${isConfirmation ? 'warning' : 'success'}">
                    <span>${statusText}</span>
                </div>
                ${sessionInfo}
                <div class="print-info">
                    <div>
                        <strong>${isSession ? 'Phiên thanh toán' : 'Mã hóa đơn'}</strong>
                        ${isSession ? `${orderCount} đơn hàng` : `#${order.id}`}
                    </div>
                    <div>
                        <strong>Bàn</strong>
                        ${tableLabel}
                    </div>
                    <div>
                        <strong>Thời gian đặt</strong>
                        ${order.order_time ? new Date(order.order_time).toLocaleString('vi-VN') : '—'}
                    </div>
                    <div>
                        <strong>${isConfirmation ? 'Thời gian in' : 'Thời gian thanh toán'}</strong>
                        ${paymentTime ? new Date(paymentTime).toLocaleString('vi-VN') : now.toLocaleString('vi-VN')}
                    </div>
                    <div>
                        <strong>Nhân viên xử lý</strong>
                        ${staffName}
                    </div>
                </div>
                <table>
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
                        ${rowsHtml}
                    </tbody>
                </table>
                <div class="totals">
                    Tổng cộng: ${formatCurrency(order.total || 0)}
                </div>
                <div class="note ${isConfirmation ? 'warning' : 'success'}">
                    ${noteText}
                </div>
                <div class="print-footer">
                    <p>Cảm ơn quý khách đã sử dụng dịch vụ của Aurora Restaurant.</p>
                    <p>Vui lòng liên hệ quầy thu ngân nếu cần hỗ trợ thêm.</p>
                </div>
            </div>
        </body>
        </html>
    `;
}

window.CashierModule = {
    loadCashierData,
    loadCashier,
    addCashierRow,
    confirmCash,
    printCashierBill,
    printCashierBillSession
};

window.loadCashierData = loadCashierData;
window.loadCashier = loadCashier;
window.addCashierRow = addCashierRow;
window.confirmCash = confirmCash;
window.printCashierBill = printCashierBill;
window.printCashierBillSession = printCashierBillSession;
