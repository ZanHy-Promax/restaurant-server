let tables = [];

async function loadTablesData() {
    if (!token) return;

    try {
        const response = await fetch(`${API_URL}/tables`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Không thể lấy danh sách bàn');
        }

        tables = await response.json();
        console.log('Danh sách bàn:', tables);

        // Hiển thị danh sách bàn
        displayTables(tables);

        // Thêm sự kiện cho nút thêm bàn mới
        document.getElementById('add-table-btn').addEventListener('click', addTable);

        // Thêm sự kiện cho ô tìm kiếm với debounce
        const debouncedFilter = utils.debounce(filterTables, 300);
        document.getElementById('table-search').addEventListener('input', debouncedFilter);
        document.getElementById('table-search-btn').addEventListener('click', filterTables);

        // Thêm sự kiện cho bộ lọc trạng thái và vị trí
        document.getElementById('table-status-filter').addEventListener('change', filterTables);
        document.getElementById('table-location-filter').addEventListener('change', filterTables);

    } catch (error) {
        console.error('Lỗi khi tải dữ liệu bàn:', error);
        alert('Lỗi khi tải dữ liệu bàn: ' + error.message);
    }
}

// Thêm bàn mới
function addTable() {
    // Reset form
    document.getElementById('table-form').reset();
    document.getElementById('table-id').value = '';
    document.getElementById('table-modal-title').textContent = 'Thêm bàn mới';

    // Hiển thị modal
    const modal = document.getElementById('table-modal');
    modal.style.display = 'flex';

    // Thêm sự kiện cho nút đóng
    const closeBtn = modal.querySelector('.close-btn');
    closeBtn.onclick = () => {
        modal.style.display = 'none';
    };

    // Thêm sự kiện cho nút hủy
    const cancelBtn = document.getElementById('cancel-table-btn');
    cancelBtn.onclick = () => {
        modal.style.display = 'none';
    };

    // Thêm sự kiện submit form
    const form = document.getElementById('table-form');
    form.onsubmit = async (e) => {
        e.preventDefault();

        // Lấy dữ liệu từ form
        const tableData = {
            name: document.getElementById('table-name').value,
            capacity: parseInt(document.getElementById('table-capacity').value),
            status: document.getElementById('table-status').value,
            location: document.getElementById('table-location').value,
            note: document.getElementById('table-note').value
        };

        try {
            // Gọi API để thêm bàn mới
            const response = await fetch(`${API_URL}/tables`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(tableData)
            });

            if (!response.ok) {
                throw new Error('Không thể thêm bàn mới');
            }

            // Đóng modal
            modal.style.display = 'none';

            // Tải lại danh sách bàn
            await loadTablesData();

            // Hiển thị thông báo thành công
            notificationManager.success('Thêm bàn mới thành công');

        } catch (error) {
            console.error('Lỗi khi thêm bàn mới:', error);
            notificationManager.error('Lỗi khi thêm bàn mới: ' + error.message);
        }
    };
}

// Hiển thị danh sách bàn
function displayTables(tablesToDisplay) {
    const tablesContainer = document.getElementById('tables-container');
    tablesContainer.innerHTML = '';

    if (!tablesToDisplay || tablesToDisplay.length === 0) {
        tablesContainer.innerHTML = `
            <div class="empty-message">
                <i class="fas fa-table"></i>
                <h3>Không có bàn nào</h3>
                <p>Hãy thêm bàn mới để hiển thị tại đây</p>
                <button class="btn primary" id="add-empty-table-btn">
                    <i class="fas fa-plus"></i> Thêm bàn mới
                </button>
            </div>
        `;

        // Thêm sự kiện cho nút thêm bàn khi không có bàn nào
        document.getElementById('add-empty-table-btn').addEventListener('click', addTable);
        return;
    }

    // Hiển thị từng bàn
    tablesToDisplay.forEach((table) => {
        const tableCard = document.createElement('div');
        tableCard.className = `table-card ${table.status === 'Trống' ? 'empty' : 'occupied'}`;
        tableCard.dataset.id = table.id;

        // Thêm thông tin bàn
        const capacity = table.capacity || 4;
        const location = table.location || 'Tầng 1';

        tableCard.innerHTML = `
            <div class="table-number">${table.name}</div>
            <div class="table-capacity"><i class="fas fa-users"></i> ${capacity} người</div>
            <div class="table-location"><i class="fas fa-map-marker-alt"></i> ${location}</div>
            <div class="table-status ${table.status === 'Trống' ? 'empty' : 'occupied'}">${table.status}</div>
            <div class="table-actions">
                ${table.status === 'Trống' ?
                    `<button class="btn primary generate-qr-btn" data-id="${table.id}"><i class="fas fa-qrcode"></i> Tạo QR</button>` :
                    ''
                }
                <button class="btn secondary view-table-btn" data-id="${table.id}"><i class="fas fa-info-circle"></i></button>
            </div>
        `;

        tablesContainer.appendChild(tableCard);

        // Thêm sự kiện click cho card bàn
        tableCard.addEventListener('click', (e) => {
            // Chỉ xử lý click vào card, không xử lý click vào nút
            if (!e.target.closest('button')) {
                viewTableDetail(table.id);
            }
        });

        // Thêm sự kiện cho các nút
        const generateQrBtn = tableCard.querySelector('.generate-qr-btn');
        if (generateQrBtn) {
            generateQrBtn.addEventListener('click', (e) => {
                e.stopPropagation(); // Ngăn sự kiện click lan ra card
                const tableId = generateQrBtn.getAttribute('data-id');
                generateQRCode(tableId);
            });
        }

        const viewTableBtn = tableCard.querySelector('.view-table-btn');
        if (viewTableBtn) {
            viewTableBtn.addEventListener('click', (e) => {
                e.stopPropagation(); // Ngăn sự kiện click lan ra card
                const tableId = viewTableBtn.getAttribute('data-id');
                viewTableDetail(tableId);
            });
        }
    });
}

// Lọc danh sách bàn
function filterTables() {
    const searchText = document.getElementById('table-search').value.toLowerCase();
    const statusFilter = document.getElementById('table-status-filter').value;
    const locationFilter = document.getElementById('table-location-filter').value;

    console.log('Lọc bàn:', { searchText, statusFilter, locationFilter });

    // Lọc bàn theo các điều kiện
    const filteredTables = tables.filter(table => {
        // Lọc theo tên bàn
        const nameMatch = table.name.toLowerCase().includes(searchText);

        // Lọc theo trạng thái
        const statusMatch = statusFilter === 'all' || table.status === statusFilter;

        // Lọc theo vị trí
        const locationMatch = locationFilter === 'all' || table.location === locationFilter;

        return nameMatch && statusMatch && locationMatch;
    });

    // Hiển thị danh sách bàn đã lọc
    displayTables(filteredTables);
}

// Tạo QR code cho bàn với kiểm tra trạng thái key (hàm cũ - sẽ được thay thế)
async function generateQRCodeOld(tableId) {
    try {
        const response = await fetch(`${API_URL}/tables/${tableId}/qrcode`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Không thể tạo QR code');
        }

        const data = await response.json();

        // Hiển thị QR code trong modal
        alert(`QR code đã được tạo thành công! URL: ${data.url}`);

        // Tải lại dữ liệu bàn
        loadTablesData();
    } catch (error) {
        console.error('Lỗi khi tạo QR code:', error);
        alert('Lỗi khi tạo QR code: ' + error.message);
    }
}

function editTable(tableId) {
    // Tìm thông tin bàn
    const table = tables.find(t => t.id == tableId);
    if (!table) {
        alert('Không tìm thấy thông tin bàn');
        return;
    }

    // Cập nhật tiêu đề modal
    document.getElementById('table-modal-title').textContent = `Chỉnh sửa bàn ${table.name}`;

    // Điền thông tin vào form
    document.getElementById('table-id').value = table.id;
    document.getElementById('table-name').value = table.name;
    document.getElementById('table-capacity').value = table.capacity || 4;
    document.getElementById('table-status').value = table.status || 'Trống';
    document.getElementById('table-location').value = table.location || 'Tầng 1';
    document.getElementById('table-note').value = table.note || '';

    // Hiển thị modal
    const modal = document.getElementById('table-modal');
    modal.style.display = 'flex';

    // Thêm sự kiện cho nút đóng
    const closeBtn = modal.querySelector('.close-btn');
    closeBtn.onclick = () => {
        modal.style.display = 'none';
    };

    // Thêm sự kiện cho nút hủy
    const cancelBtn = document.getElementById('cancel-table-btn');
    cancelBtn.onclick = () => {
        modal.style.display = 'none';
    };

    // Thêm sự kiện submit form
    const form = document.getElementById('table-form');
    form.onsubmit = async (e) => {
        e.preventDefault();

        // Lấy dữ liệu từ form
        const tableData = {
            name: document.getElementById('table-name').value,
            capacity: parseInt(document.getElementById('table-capacity').value),
            status: document.getElementById('table-status').value,
            location: document.getElementById('table-location').value,
            note: document.getElementById('table-note').value
        };

        try {
            // Gọi API để cập nhật thông tin bàn
            const response = await fetch(`${API_URL}/tables/${tableId}`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(tableData)
            });

            if (!response.ok) {
                throw new Error('Không thể cập nhật thông tin bàn');
            }

            // Nếu admin chuyển trạng thái về "Trống", vô hiệu hóa keys
            if (tableData.status === 'Trống') {
                try {
                    console.log(`Vô hiệu hóa keys cho bàn ${tableId} vì admin chuyển về trạng thái Trống`);
                    const invalidateResponse = await fetch(`${API_URL}/tables/${tableId}/invalidate-keys`, {
                        method: 'POST',
                        headers: {
                            'Authorization': `Bearer ${token}`,
                            'Content-Type': 'application/json'
                        }
                    });

                    if (invalidateResponse.ok) {
                        console.log(`✅ Đã vô hiệu hóa keys cho bàn ${tableId}`);
                        notificationManager.success('Đã vô hiệu hóa QR code và chuyển bàn về trạng thái trống');
                    } else {
                        console.warn('Không thể vô hiệu hóa keys, nhưng bàn đã được cập nhật');
                    }
                } catch (keyError) {
                    console.error('Lỗi khi vô hiệu hóa keys:', keyError);
                    // Không throw error vì bàn đã được cập nhật thành công
                }
            }

            // Đóng modal
            modal.style.display = 'none';

            // Tải lại danh sách bàn
            await loadTablesData();

            // Hiển thị thông báo thành công
            notificationManager.success('Cập nhật thông tin bàn thành công');

        } catch (error) {
            console.error('Lỗi khi cập nhật thông tin bàn:', error);
            notificationManager.error('Lỗi khi cập nhật thông tin bàn: ' + error.message);
        }
    };
}

// Xem chi tiết bàn
async function viewTableDetail(tableId) {
    try {
        // Tìm thông tin bàn
        const table = tables.find(t => t.id == tableId);
        if (!table) {
            alert('Không tìm thấy thông tin bàn');
            return;
        }

        console.log('Xem chi tiết bàn:', table);

        // Điền thông tin vào modal
        document.getElementById('table-detail-name').textContent = table.name;
        document.getElementById('table-detail-capacity').textContent = `${table.capacity || 4} người`;
        document.getElementById('table-detail-status').textContent = table.status || 'Trống';
        document.getElementById('table-detail-status').className = table.status === 'Trống' ? 'status empty' : 'status occupied';
        document.getElementById('table-detail-location').textContent = table.location || 'Tầng 1';
        document.getElementById('table-detail-note').textContent = table.note || 'Không có ghi chú';

        // Ẩn thông tin đơn hàng
        const tableCurrentOrder = document.getElementById('table-current-order');
        if (tableCurrentOrder) {
            tableCurrentOrder.style.display = 'none';
        }
        const viewOrderBtn = document.getElementById('view-table-order-btn');
        if (viewOrderBtn) {
            viewOrderBtn.style.display = 'none';
        }

        // Thêm sự kiện cho nút tạo QR Code
        document.getElementById('generate-qr-btn').onclick = () => {
            generateQRCode(tableId);
        };

        // Thêm sự kiện cho nút chỉnh sửa
        document.getElementById('edit-table-btn').onclick = () => {
            // Đóng modal chi tiết bàn
            document.getElementById('table-detail-modal').style.display = 'none';

            // Mở modal chỉnh sửa bàn
            editTable(tableId);
        };

        // Thêm sự kiện cho nút xóa bàn
        document.getElementById('delete-table-btn').onclick = () => {
            // Đóng modal chi tiết bàn
            document.getElementById('table-detail-modal').style.display = 'none';

            // Mở modal xác nhận xóa bàn
            deleteTable(tableId);
        };

        // Thêm sự kiện cho nút đóng
        document.getElementById('close-table-detail-btn').onclick = () => {
            document.getElementById('table-detail-modal').style.display = 'none';
        };

        // Thêm sự kiện cho nút đóng (X)
        document.querySelector('#table-detail-modal .close-btn').onclick = () => {
            document.getElementById('table-detail-modal').style.display = 'none';
        };

        // Hiển thị modal
        document.getElementById('table-detail-modal').style.display = 'flex';

    } catch (error) {
        console.error('Lỗi khi xem chi tiết bàn:', error);
        alert('Lỗi khi xem chi tiết bàn: ' + error.message);
    }
}

// Xóa bàn
function deleteTable(tableId) {
    console.log('Xóa bàn có ID:', tableId);

    // Tìm thông tin bàn
    const table = tables.find(t => t.id == tableId);
    if (!table) {
        alert('Không tìm thấy thông tin bàn');
        return;
    }

    // Hiển thị modal xác nhận xóa
    const confirmModal = document.getElementById('confirm-modal');
    const confirmMessage = document.getElementById('confirm-message');
    confirmMessage.textContent = `Bạn có chắc chắn muốn xóa bàn ${table.name}?`;

    // Hiển thị modal
    confirmModal.style.display = 'flex';

    // Xử lý sự kiện nút xác nhận
    const confirmBtn = document.getElementById('confirm-btn');
    confirmBtn.onclick = async () => {
        try {
            // Gọi API xóa bàn
            const response = await fetch(`${API_URL}/tables/${tableId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'Không thể xóa bàn');
            }

            // Đóng modal
            confirmModal.style.display = 'none';

            // Tải lại danh sách bàn
            await loadTablesData();

            alert('Xóa bàn thành công');

        } catch (error) {
            console.error('Lỗi khi xóa bàn:', error);
            alert('Lỗi khi xóa bàn: ' + error.message);

            // Đóng modal
            confirmModal.style.display = 'none';
        }
    };

    // Xử lý sự kiện nút hủy
    const cancelBtn = document.getElementById('cancel-confirm-btn');
    cancelBtn.onclick = () => {
        confirmModal.style.display = 'none';
    };
}


// Tạo QR code tĩnh cho web đặt món với kiểm tra trạng thái key
async function generateQRCode(tableId) {
    try {
        console.log('Kiểm tra trạng thái key cho bàn:', tableId);

        // Kiểm tra trạng thái key trước khi tạo QR
        const keyStatusResponse = await fetch(`${API_URL}/tables/${tableId}/key-status`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!keyStatusResponse.ok) {
            throw new Error('Không thể kiểm tra trạng thái bàn');
        }

        const keyStatus = await keyStatusResponse.json();
        console.log('Key status:', keyStatus);

        // Nếu bàn đã có key hợp lệ, không cho phép tạo QR mới
        if (!keyStatus.can_generate_qr) {
            const keyInfo = keyStatus.key_info;
            const expiresAt = new Date(keyInfo.expires_at).toLocaleString('vi-VN');

            const confirmMessage = `Bàn ${keyStatus.table_name} đã có QR code đang hoạt động!\n\n` +
                                 `🔑 Key hiện tại: ${keyInfo.key_value.substring(0, 8)}...\n` +
                                 `⏰ Hết hạn lúc: ${expiresAt}\n\n` +
                                 `Bạn có muốn vô hiệu hóa key cũ và tạo QR code mới không?`;

            if (!confirm(confirmMessage)) {
                return; // Người dùng không muốn tạo QR mới
            }

            // Vô hiệu hóa key cũ trước khi tạo mới
            console.log('Vô hiệu hóa key cũ...');
            const invalidateResponse = await fetch(`${API_URL}/tables/${tableId}/invalidate-keys`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (!invalidateResponse.ok) {
                throw new Error('Không thể vô hiệu hóa key cũ');
            }

            console.log('Đã vô hiệu hóa key cũ thành công');
        }

        console.log('Tạo QR code cho bàn:', tableId);

        // Gọi API tạo QR code tĩnh
        const response = await fetch(`${API_URL}/tables/${tableId}/static-qrcode`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Không thể tạo QR code');
        }

        const qrData = await response.json();
        console.log('QR code data:', qrData);

        // Hiển thị QR code trong modal
        showQRCodeModal(qrData);

        // Tải lại dữ liệu bàn để cập nhật trạng thái
        loadTablesData();

    } catch (error) {
        console.error('Lỗi khi tạo QR code:', error);
        alert('Lỗi khi tạo QR code: ' + error.message);
    }
}

// Hiển thị modal QR code
function showQRCodeModal(qrData) {
    // Tạo modal QR code nếu chưa có
    let modal = document.getElementById('qr-modal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'qr-modal';
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content">
                <span class="close-btn">&times;</span>
                <h2>QR Code cho bàn ${qrData.table_name}</h2>
                <div class="qr-container">
                    <img id="qr-image" src="${qrData.qr_code}" alt="QR Code" style="max-width: 300px; max-height: 300px;">
                </div>
                <div class="qr-info">
                    <p><strong>Loại:</strong> QR Code tĩnh (dành cho in ấn)</p>
                    <p><strong>Link:</strong> <a href="${qrData.url}" target="_blank">${qrData.url}</a></p>
                    <p><em>Khách hàng có thể quét QR code này để truy cập web đặt món trực tiếp.</em></p>
                </div>
                <div class="form-actions">
                    <button type="button" class="btn secondary" id="close-qr-btn">Đóng</button>
                    <button type="button" class="btn primary" id="download-qr-btn">Tải xuống</button>
                    <button type="button" class="btn primary" id="print-qr-btn">In QR Code</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
    } else {
        // Cập nhật nội dung modal
        modal.querySelector('h2').textContent = `QR Code cho bàn ${qrData.table_name}`;
        modal.querySelector('#qr-image').src = qrData.qr_code;
        modal.querySelector('.qr-info a').href = qrData.url;
        modal.querySelector('.qr-info a').textContent = qrData.url;
    }

    // Thêm sự kiện cho các nút
    modal.querySelector('.close-btn').onclick = () => {
        modal.style.display = 'none';
    };

    modal.querySelector('#close-qr-btn').onclick = () => {
        modal.style.display = 'none';
    };

    modal.querySelector('#download-qr-btn').onclick = () => {
        downloadQRCode(qrData.qr_code, `QR_Ban_${qrData.table_name}.png`);
    };

    modal.querySelector('#print-qr-btn').onclick = () => {
        printQRCode(qrData);
    };

    // Hiển thị modal
    modal.style.display = 'flex';
}

// Tải xuống QR code
function downloadQRCode(qrCodeDataUrl, filename) {
    const link = document.createElement('a');
    link.href = qrCodeDataUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// In QR code
function printQRCode(qrData) {
    const printWindow = window.open('', '_blank');

    printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>QR Code - Bàn ${qrData.table_name}</title>
            <style>
                body {
                    font-family: Arial, sans-serif;
                    text-align: center;
                    margin: 20px;
                    padding: 20px;
                }
                .qr-container {
                    margin: 20px 0;
                }
                .qr-image {
                    max-width: 300px;
                    max-height: 300px;
                    border: 2px solid #333;
                    padding: 10px;
                }
                .table-info {
                    font-size: 24px;
                    font-weight: bold;
                    margin: 20px 0;
                    color: #333;
                }
                .instructions {
                    font-size: 16px;
                    color: #666;
                    margin: 20px 0;
                    max-width: 400px;
                    margin-left: auto;
                    margin-right: auto;
                }
                .qr-info {
                    background: linear-gradient(135deg, #e8f5e8, #f0f8f0);
                    padding: 15px;
                    border-radius: 10px;
                    margin: 15px 0;
                    border-left: 4px solid #28a745;
                    box-shadow: 0 2px 10px rgba(40, 167, 69, 0.1);
                }
                .qr-info p {
                    margin: 8px 0;
                    color: #155724;
                    font-size: 14px;
                }
                .restaurant-info {
                    margin-top: 30px;
                    font-size: 14px;
                    color: #888;
                }
                @media print {
                    body { margin: 0; }
                    .no-print { display: none; }
                }
            </style>
        </head>
        <body>
            <h1>Aurora Restaurant</h1>
            <div class="table-info">BÀN ${qrData.table_name}</div>
            <div class="qr-container">
                <img src="${qrData.qr_code}" alt="QR Code" class="qr-image">
            </div>
            <div class="instructions">
                <p><strong>Hướng dẫn sử dụng:</strong></p>
                <p>1. Mở camera hoặc ứng dụng quét QR code trên điện thoại</p>
                <p>2. Quét mã QR code này</p>
                <p>3. Hệ thống sẽ tự động tạo key mới và chuyển đến trang đặt món</p>
                <p>4. Chọn món yêu thích và gửi đơn hàng</p>
                <p>5. Key sẽ tự động vô hiệu hóa khi thanh toán xong</p>
            </div>
            <div class="qr-info">
                <p><strong>🔒 Bảo mật:</strong> Mỗi lần quét QR sẽ tạo key mới có thời hạn 2 giờ</p>
                <p><strong>🔄 Tự động:</strong> Key cũ sẽ bị vô hiệu hóa khi đơn hàng hoàn thành</p>
            </div>
            <div class="restaurant-info">
                <p>Cảm ơn quý khách đã sử dụng dịch vụ!</p>
                <p>Địa chỉ: 123 Đường ABC, Quận XYZ, TP. HCM</p>
                <p>Điện thoại: 0123 456 789</p>
            </div>
        </body>
        </html>
    `);

    printWindow.document.close();
    printWindow.focus();

    // Tự động in sau khi tải xong
    printWindow.onload = function() {
        printWindow.print();
        printWindow.close();
    };
}

window.TablesModule = {
    loadTablesData,
    addTable,
    displayTables,
    filterTables,
    generateQRCodeOld,
    editTable,
    viewTableDetail,
    deleteTable,
    generateQRCode,
    showQRCodeModal,
    downloadQRCode,
    printQRCode
};

window.loadTablesData = loadTablesData;
window.addTable = addTable;
window.editTable = editTable;
window.viewTableDetail = viewTableDetail;
window.deleteTable = deleteTable;
window.generateQRCode = generateQRCode;
window.showQRCodeModal = showQRCodeModal;
window.downloadQRCode = downloadQRCode;
window.printQRCode = printQRCode;
window.filterTables = filterTables;
