async function editIngredient(ingredientId) {
    console.log('Chỉnh sửa nguyên liệu có ID:', ingredientId);

    try {
        // Lấy thông tin nguyên liệu
        const response = await fetch(`${API_URL}/inventory/ingredients/${ingredientId}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Không thể lấy thông tin nguyên liệu');
        }

        const ingredient = await response.json();
        console.log('Thông tin nguyên liệu:', ingredient);

        // Hiển thị modal chỉnh sửa nguyên liệu
        document.getElementById('ingredient-modal-title').textContent = 'Chỉnh sửa nguyên liệu';
        document.getElementById('ingredient-id').value = ingredient.id;
        document.getElementById('ingredient-name').value = ingredient.name;
        document.getElementById('ingredient-unit').value = ingredient.unit;
        document.getElementById('ingredient-quantity').value = ingredient.quantity;

        // Thêm sự kiện cho nút hủy và nút đóng modal
        document.getElementById('cancel-ingredient-btn').addEventListener('click', () => {
            document.getElementById('ingredient-modal').style.display = 'none';
        });

        document.querySelector('#ingredient-modal .close-btn').addEventListener('click', () => {
            document.getElementById('ingredient-modal').style.display = 'none';
        });

        // Thêm sự kiện submit form nguyên liệu
        document.getElementById('ingredient-form').addEventListener('submit', handleIngredientFormSubmit);

        // Hiển thị modal
        document.getElementById('ingredient-modal').style.display = 'flex';
    } catch (error) {
        console.error('Lỗi khi lấy thông tin nguyên liệu:', error);
        alert('Lỗi khi lấy thông tin nguyên liệu: ' + error.message);
    }
}

// Hàm xóa nguyên liệu
function deleteIngredient(ingredientId) {
    console.log('Xóa nguyên liệu có ID:', ingredientId);

    // Hiển thị modal xác nhận xóa
    const confirmModal = document.getElementById('confirm-modal');
    const confirmMessage = document.getElementById('confirm-message');
    confirmMessage.textContent = 'Bạn có chắc chắn muốn xóa nguyên liệu này?';

    // Hiển thị modal
    confirmModal.style.display = 'flex';

    // Xử lý sự kiện nút xác nhận
    const confirmBtn = document.getElementById('confirm-btn');
    confirmBtn.onclick = async () => {
        try {
            // Gọi API xóa nguyên liệu
            const response = await fetch(`${API_URL}/inventory/ingredients/${ingredientId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'Không thể xóa nguyên liệu');
            }

            // Đóng modal
            confirmModal.style.display = 'none';

            // Tải lại dữ liệu kho hàng
            await loadInventoryData();

            alert('Xóa nguyên liệu thành công');
        } catch (error) {
            console.error('Lỗi khi xóa nguyên liệu:', error);
            alert('Lỗi khi xóa nguyên liệu: ' + error.message);

            // Đóng modal
            confirmModal.style.display = 'none';
        }
    };
}

// Hàm thêm nguyên liệu mới
function addIngredient() {
    console.log('Thêm nguyên liệu mới');

    // Hiển thị modal thêm nguyên liệu
    document.getElementById('ingredient-modal-title').textContent = 'Thêm nguyên liệu mới';
    document.getElementById('ingredient-id').value = '';
    document.getElementById('ingredient-name').value = '';
    document.getElementById('ingredient-unit').value = '';
    document.getElementById('ingredient-quantity').value = '0';

    // Thêm sự kiện cho nút hủy và nút đóng modal
    document.getElementById('cancel-ingredient-btn').addEventListener('click', () => {
        document.getElementById('ingredient-modal').style.display = 'none';
    });

    document.querySelector('#ingredient-modal .close-btn').addEventListener('click', () => {
        document.getElementById('ingredient-modal').style.display = 'none';
    });

    // Thêm sự kiện submit form nguyên liệu
    document.getElementById('ingredient-form').addEventListener('submit', handleIngredientFormSubmit);

    // Hiển thị modal
    document.getElementById('ingredient-modal').style.display = 'flex';
}

// Hàm xử lý submit form nguyên liệu
async function handleIngredientFormSubmit(event) {
    event.preventDefault();

    const ingredientId = document.getElementById('ingredient-id').value;
    const isNewIngredient = !ingredientId;

    try {
        const ingredientData = {
            name: document.getElementById('ingredient-name').value,
            unit: document.getElementById('ingredient-unit').value,
            quantity: parseFloat(document.getElementById('ingredient-quantity').value)
        };

        let response;
        if (isNewIngredient) {
            // Thêm nguyên liệu mới
            response = await fetch(`${API_URL}/inventory/ingredients`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(ingredientData)
            });
        } else {
            // Cập nhật nguyên liệu
            response = await fetch(`${API_URL}/inventory/ingredients/${ingredientId}`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(ingredientData)
            });
        }

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.message || 'Lỗi khi lưu thông tin nguyên liệu');
        }

        // Đóng modal
        document.getElementById('ingredient-modal').style.display = 'none';

        // Tải lại dữ liệu kho hàng
        await loadInventoryData();

        alert(isNewIngredient ? 'Thêm nguyên liệu thành công' : 'Cập nhật nguyên liệu thành công');
    } catch (error) {
        console.error('Lỗi khi lưu thông tin nguyên liệu:', error);
        alert('Lỗi khi lưu thông tin nguyên liệu: ' + error.message);
    }
}

async function loadInventoryData() {
    if (!token) return;

    try {
        console.log('Đang tải dữ liệu kho hàng...');

        // Lấy danh sách nguyên liệu
        const response = await fetch(`${API_URL}/inventory/ingredients`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Không thể lấy danh sách nguyên liệu');
        }

        const ingredients = await response.json();
        console.log('Danh sách nguyên liệu:', ingredients);

        // Hiển thị danh sách nguyên liệu
        const ingredientsTable = document.getElementById('ingredients-table');
        ingredientsTable.innerHTML = '';

        ingredients.forEach((ingredient, index) => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${index + 1}</td>
                <td>${ingredient.name}</td>
                <td>${ingredient.unit}</td>
                <td>${ingredient.quantity}</td>
                <td>
                    <button class="btn small edit-ingredient-btn" data-id="${ingredient.id}"><i class="fas fa-edit"></i></button>
                    <button class="btn small danger delete-ingredient-btn" data-id="${ingredient.id}"><i class="fas fa-trash"></i></button>
                </td>
            `;
            ingredientsTable.appendChild(row);
        });

        // Thêm sự kiện cho các nút
        document.querySelectorAll('.edit-ingredient-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const ingredientId = btn.getAttribute('data-id');
                editIngredient(ingredientId);
            });
        });

        document.querySelectorAll('.delete-ingredient-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const ingredientId = btn.getAttribute('data-id');
                deleteIngredient(ingredientId);
            });
        });

        // Thêm sự kiện cho nút thêm nguyên liệu
        document.getElementById('add-ingredient-btn').addEventListener('click', () => {
            addIngredient();
        });

        // Thêm sự kiện cho nút xem nguyên liệu sắp hết
        document.getElementById('low-stock-btn').addEventListener('click', () => {
            viewLowStock();
        });

    } catch (error) {
        console.error('Lỗi khi tải dữ liệu kho hàng:', error);
        alert('Lỗi khi tải dữ liệu kho hàng: ' + error.message);
    }
}

window.InventoryModule = {
    loadInventoryData,
    editIngredient,
    deleteIngredient,
    addIngredient,
    handleIngredientFormSubmit
};

window.loadInventoryData = loadInventoryData;
window.editIngredient = editIngredient;
window.deleteIngredient = deleteIngredient;
window.addIngredient = addIngredient;
