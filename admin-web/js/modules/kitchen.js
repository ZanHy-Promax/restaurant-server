async function loadKitchenData() {
    if (!token) return;

    try {
        console.log('Đang tải dữ liệu nhà bếp...');

        // Lấy thống kê nhà bếp
        const statsResponse = await fetch(`${API_URL}/kitchen/stats`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!statsResponse.ok) {
            throw new Error('Không thể lấy thống kê nhà bếp');
        }

        const stats = await statsResponse.json();
        console.log('Thống kê nhà bếp:', stats);

        // Cập nhật số liệu - Kiểm tra element tồn tại trước khi set
        const waitingCountEl = document.getElementById('waiting-count');
        const cookingCountEl = document.getElementById('cooking-count');
        const completedCountEl = document.getElementById('completed-count');
        
        if (waitingCountEl) {
            waitingCountEl.textContent = stats.pending_count;
        }
        if (cookingCountEl) {
            cookingCountEl.textContent = stats.cooking_count;
        }
        if (completedCountEl) {
            completedCountEl.textContent = stats.completed_count;
        }

        // Lấy danh sách hàng đợi nhà bếp
        const queueResponse = await fetch(`${API_URL}/kitchen/queue`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!queueResponse.ok) {
            throw new Error('Không thể lấy danh sách hàng đợi nhà bếp');
        }

        const queueItems = await queueResponse.json();
        console.log('Danh sách hàng đợi nhà bếp:', queueItems);

        // Phân loại các món ăn theo trạng thái (handle encoding issues)
        console.log('All kitchen items:', queueItems);

        const waitingItems = queueItems.filter(item => {
            const isWaiting = item.status === 'Chờ chế biến' ||
                             item.status === 'Ch? ch? bi?n' ||
                             item.status.includes('Ch') ||
                             item.status.includes('ch?');
            console.log(`Item ${item.id} status: "${item.status}" -> waiting: ${isWaiting}`);
            return isWaiting;
        });

        const cookingItems = queueItems.filter(item => {
            const isCooking = item.status === 'Đang chế biến' ||
                             item.status === '?ang ch? bi?n' ||
                             item.status.includes('ang') ||
                             item.status.includes('?ang');
            return isCooking;
        });

        const completedItems = queueItems.filter(item => {
            const isCompleted = item.status === 'Hoàn thành' ||
                               item.status.includes('Hoàn') ||
                               item.status.includes('thành');
            return isCompleted;
        });

        console.log('Filtered items:', { waitingItems, cookingItems, completedItems });

        // Hiển thị danh sách món ăn đang chờ chế biến
        const waitingItemsContainer = document.getElementById('waiting-items');
        if (waitingItemsContainer) {
            waitingItemsContainer.innerHTML = '';

            if (waitingItems.length === 0) {
                waitingItemsContainer.innerHTML = '<div class="empty-message">Không có món ăn nào đang chờ chế biến</div>';
            } else {
                waitingItems.forEach(item => {
                    waitingItemsContainer.appendChild(createQueueItemElement(item, 'waiting'));
                });
            }
        }

        // Hiển thị danh sách món ăn đang chế biến
        const cookingItemsContainer = document.getElementById('cooking-items-list');
        if (cookingItemsContainer) {
            cookingItemsContainer.innerHTML = '';

            if (cookingItems.length === 0) {
                cookingItemsContainer.innerHTML = '<div class="empty-message">Không có món ăn nào đang chế biến</div>';
            } else {
                cookingItems.forEach(item => {
                    cookingItemsContainer.appendChild(createQueueItemElement(item, 'cooking'));
                });
            }
        }

        // Hiển thị danh sách món ăn đã hoàn thành
        const completedItemsContainer = document.getElementById('completed-items');
        if (completedItemsContainer) {
            completedItemsContainer.innerHTML = '';

            if (completedItems.length === 0) {
                completedItemsContainer.innerHTML = '<div class="empty-message">Không có món ăn nào đã hoàn thành</div>';
            } else {
                completedItems.forEach(item => {
                    completedItemsContainer.appendChild(createQueueItemElement(item, 'completed'));
                });
            }
        }

        // Thêm sự kiện cho các nút hành động
        // Bắt đầu chế biến
        document.querySelectorAll('.start-cooking-btn').forEach(btn => {
            btn.addEventListener('click', async () => {
                const itemId = btn.getAttribute('data-id');
                await updateQueueItemStatus(itemId, 'Đang chế biến');
            });
        });

        // Hoàn thành chế biến
        document.querySelectorAll('.complete-cooking-btn').forEach(btn => {
            btn.addEventListener('click', async () => {
                const itemId = btn.getAttribute('data-id');
                await updateQueueItemStatus(itemId, 'Hoàn thành');
            });
        });

        // Đã xóa nút "Quay lại" cho đơn hàng đã hoàn thành
        // Không cần event listener cho .revert-cooking-btn nữa

        // Thêm sự kiện cho nút làm mới
        const refreshBtn = document.getElementById('refresh-kitchen-btn');
        if (refreshBtn) {
            refreshBtn.removeEventListener('click', loadKitchenData); // Remove existing listener
            refreshBtn.addEventListener('click', loadKitchenData);
        }

        // Thêm sự kiện cho nút xóa món đã hoàn thành
        const clearCompletedBtn = document.getElementById('clear-completed-btn');
        if (clearCompletedBtn) {
            clearCompletedBtn.removeEventListener('click', clearCompletedItems); // Remove existing listener
            clearCompletedBtn.addEventListener('click', clearCompletedItems);
        }

    } catch (error) {
        console.error('Lỗi khi tải dữ liệu nhà bếp:', error);
        notificationManager.error('Lỗi khi tải dữ liệu nhà bếp: ' + error.message);
    }
}

// Hàm tạo phần tử hiển thị món ăn trong hàng đợi
function createQueueItemElement(item, type) {
    const queueItem = document.createElement('div');
    queueItem.className = 'queue-item';
    queueItem.dataset.id = item.id;

    // Tính thời gian đã trôi qua
    const updatedAt = new Date(item.updated_at);
    const now = new Date();
    const timeDiff = Math.floor((now - updatedAt) / 60000); // Số phút
    const timeText = timeDiff <= 0 ? 'Vừa xong' : `${timeDiff} phút trước`;

    // Tạo nội dung HTML cho phần tử
    queueItem.innerHTML = `
        <div class="queue-item-header">
            <div class="queue-item-table">${item.table_name}</div>
            <div class="queue-item-time">${timeText}</div>
        </div>
        <div class="queue-item-food">${item.food_name}</div>
        <div class="queue-item-quantity">Số lượng: ${item.quantity}</div>
        <div class="queue-item-actions">
            ${getActionButtonsForType(type, item.id)}
        </div>
    `;

    return queueItem;
}

// Hàm tạo các nút hành động dựa trên trạng thái
function getActionButtonsForType(type, itemId) {
    switch (type) {
        case 'waiting':
            return `<button class="btn secondary start-cooking-btn" data-id="${itemId}">Bắt đầu chế biến</button>`;
        case 'cooking':
            return `<button class="btn primary complete-cooking-btn" data-id="${itemId}">Hoàn thành</button>`;
        case 'completed':
            // Không hiển thị nút quay lại cho đơn hàng đã hoàn thành
            return '';
        default:
            return '';
    }
}

// Hàm cập nhật trạng thái món ăn
// Hàm cập nhật trạng thái món ăn
async function updateQueueItemStatus(itemId, newStatus) {
    try {
        console.log(`Cập nhật trạng thái món ăn ${itemId} thành ${newStatus}`);

        const response = await fetch(`${API_URL}/kitchen/queue/${itemId}/status`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ status: newStatus })
        });

        if (!response.ok) {
            throw new Error('Không thể cập nhật trạng thái món ăn');
        }

        // Sau khi bếp cập nhật → reload bếp + reload đơn hàng
        await loadKitchenData();
        await loadOrdersData();   // ← THÊM DÒNG NÀY

    } catch (error) {
        console.error('Lỗi khi cập nhật trạng thái món ăn:', error);
        notificationManager.error('Lỗi khi cập nhật trạng thái món ăn: ' + error.message);
    }
}


// Hàm xóa tất cả món ăn đã hoàn thành
async function clearCompletedItems() {
    try {
        // Hiển thị modal xác nhận
        const confirmModal = document.getElementById('confirm-modal');
        const confirmMessage = document.getElementById('confirm-message');
        confirmMessage.textContent = 'Bạn có chắc chắn muốn xóa tất cả món ăn đã hoàn thành?';

        // Hiển thị modal
        confirmModal.style.display = 'flex';

        // Xử lý sự kiện nút xác nhận
        const confirmBtn = document.getElementById('confirm-btn');
        confirmBtn.onclick = async () => {
            try {
                console.log('Đang xóa tất cả món ăn đã hoàn thành...');

                const response = await fetch(`${API_URL}/kitchen/queue/completed`, {
                    method: 'DELETE',
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
                });

                if (!response.ok) {
                    throw new Error('Không thể xóa món ăn đã hoàn thành');
                }

                const result = await response.json();
                console.log('Kết quả xóa:', result);

                // Đóng modal
                confirmModal.style.display = 'none';

                // Hiển thị thông báo thành công
                notificationManager.success(result.message);

                // Tải lại dữ liệu nhà bếp
                await loadKitchenData();

            } catch (error) {
                console.error('Lỗi khi xóa món ăn đã hoàn thành:', error);
                notificationManager.error('Lỗi khi xóa món ăn đã hoàn thành: ' + error.message);

                // Đóng modal
                confirmModal.style.display = 'none';
            }
        };

        // Xử lý sự kiện nút hủy
        const cancelBtn = document.getElementById('cancel-confirm-btn');
        cancelBtn.onclick = () => {
            confirmModal.style.display = 'none';
        };

    } catch (error) {
        console.error('Lỗi khi xóa món ăn đã hoàn thành:', error);
        notificationManager.error('Lỗi khi xóa món ăn đã hoàn thành: ' + error.message);
    }
}

window.KitchenModule = {
    loadKitchenData,
    updateQueueItemStatus,
    clearCompletedItems
};

window.loadKitchenData = loadKitchenData;
window.updateQueueItemStatus = updateQueueItemStatus;
window.clearCompletedItems = clearCompletedItems;
