// Các hàm bổ sung cho các chức năng

// Biến lưu trữ danh sách danh mục
let categories = [];
// Biến lưu trữ danh sách món ăn
let foods = [];

// Hàm chỉnh sửa món ăn
async function editFood(foodId) {
    console.log('Chỉnh sửa món ăn có ID:', foodId);

    try {
        // Lấy thông tin món ăn
        const response = await fetch(`${API_URL}/menu/foods/${foodId}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Không thể lấy thông tin món ăn');
        }

        const food = await response.json();
        console.log('Thông tin món ăn:', food);

        // Hiển thị modal chỉnh sửa món ăn
        document.getElementById('food-modal-title').textContent = 'Chỉnh sửa món ăn';
        document.getElementById('food-id').value = food.id;
        document.getElementById('food-name').value = food.name;
        document.getElementById('food-category').value = food.category_id;
        document.getElementById('food-price').value = food.price;
        document.getElementById('food-description').value = food.description || '';
        document.getElementById('food-image').value = food.image_url || '';

        // Hiển thị hình ảnh nếu có
        const previewImg = document.getElementById('food-image-preview-img');
        if (food.image_url) {
            previewImg.src = food.image_url;
        } else {
            previewImg.src = 'img/default-food.jpg';
        }

        // Hiển thị modal
        const modal = document.getElementById('food-modal');
        modal.style.display = 'flex';

    } catch (error) {
        console.error('Lỗi khi lấy thông tin món ăn:', error);
        alert('Lỗi khi lấy thông tin món ăn: ' + error.message);
    }
}

// Hàm xóa món ăn
function deleteFood(foodId, forceDelete = false) {
    console.log('Xóa món ăn có ID:', foodId, 'Force delete:', forceDelete);

    // Tìm món ăn trong danh sách
    const food = foods.find(f => f.id == foodId);
    if (!food) {
        alert('Không tìm thấy thông tin món ăn');
        return;
    }

    // Hiển thị modal xác nhận xóa
    const confirmModal = document.getElementById('confirm-modal');
    const confirmMessage = document.getElementById('confirm-message');

    if (forceDelete) {
        confirmMessage.textContent = 'Món ăn này đã có trong đơn hàng. Bạn có chắc chắn muốn xóa?';
    } else {
        confirmMessage.textContent = 'Bạn có chắc chắn muốn xóa món ăn này?';
    }

    // Hiển thị modal
    confirmModal.style.display = 'flex';

    // Xử lý sự kiện nút xác nhận
    const confirmBtn = document.getElementById('confirm-btn');
    confirmBtn.onclick = async () => {
        try {
            // Gọi API xóa món ăn
            const url = forceDelete
                ? `${API_URL}/menu/foods/${foodId}?force=true`
                : `${API_URL}/menu/foods/${foodId}`;

            const response = await fetch(url, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (!response.ok) {
                const errorData = await response.json();

                // Kiểm tra nếu món ăn có trong đơn hàng và có thể xóa bằng force
                if (errorData.canForceDelete) {
                    // Đóng modal hiện tại
                    confirmModal.style.display = 'none';

                    // Gọi lại hàm xóa với tham số force=true
                    deleteFood(foodId, true);
                    return;
                }

                throw new Error(errorData.message || 'Không thể xóa món ăn');
            }

            // Nếu món ăn có hình ảnh, xóa hình ảnh
            if (food.image_url && food.image_url.startsWith('/api/images/foods/')) {
                // Lấy tên file từ URL
                const filename = food.image_url.split('/').pop();

                try {
                    // Gọi API xóa hình ảnh
                    await fetch(`${API_URL}/images/foods/${filename}`, {
                        method: 'DELETE',
                        headers: {
                            'Authorization': `Bearer ${token}`
                        }
                    });

                    console.log('Đã xóa hình ảnh:', filename);
                } catch (imageError) {
                    console.error('Lỗi khi xóa hình ảnh:', imageError);
                    // Không dừng quá trình nếu xóa hình ảnh thất bại
                }
            }

            // Đóng modal
            confirmModal.style.display = 'none';

            // Tải lại dữ liệu menu
            await loadMenuData();

            alert('Xóa món ăn thành công');

        } catch (error) {
            console.error('Lỗi khi xóa món ăn:', error);
            alert('Lỗi khi xóa món ăn: ' + error.message);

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

// Hàm thêm món ăn mới
function addFood() {
    console.log('Thêm món ăn mới');

    // Hiển thị modal thêm món ăn
    document.getElementById('food-modal-title').textContent = 'Thêm món ăn mới';
    document.getElementById('food-id').value = '';
    document.getElementById('food-name').value = '';
    document.getElementById('food-price').value = '';
    document.getElementById('food-description').value = '';
    document.getElementById('food-image').value = '';

    // Reset hình ảnh xem trước
    document.getElementById('food-image-preview-img').src = 'img/default-food.jpg';

    // Hiển thị modal
    const modal = document.getElementById('food-modal');
    modal.style.display = 'flex';
}

// Hàm quản lý danh mục
async function manageCategories() {
    console.log('Quản lý danh mục');

    try {
        // Lấy danh sách danh mục
        const response = await fetch(`${API_URL}/menu/categories`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Không thể lấy danh sách danh mục');
        }

        categories = await response.json();
        console.log('Danh sách danh mục:', categories);

        // Hiển thị danh sách danh mục
        const categoriesList = document.getElementById('categories-list');
        categoriesList.innerHTML = '';

        categories.forEach(category => {
            const categoryItem = document.createElement('div');
            categoryItem.className = 'category-item';
            categoryItem.innerHTML = `
                <div class="category-name">${category.name}</div>
                <div class="category-actions">
                    <button class="btn small edit-category-btn" data-id="${category.id}"><i class="fas fa-edit"></i></button>
                    <button class="btn small danger delete-category-btn" data-id="${category.id}"><i class="fas fa-trash"></i></button>
                </div>
            `;
            categoriesList.appendChild(categoryItem);
        });

        // Thêm sự kiện cho các nút
        document.querySelectorAll('.edit-category-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const categoryId = btn.getAttribute('data-id');
                editCategory(categoryId);
            });
        });

        document.querySelectorAll('.delete-category-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const categoryId = btn.getAttribute('data-id');
                deleteCategory(categoryId);
            });
        });

        // Reset form thêm danh mục
        document.getElementById('category-id').value = '';
        document.getElementById('category-name').value = '';
        document.getElementById('save-category-btn').textContent = 'Thêm danh mục';

        // Hiển thị modal
        const modal = document.getElementById('categories-modal');
        modal.style.display = 'flex';

    } catch (error) {
        console.error('Lỗi khi lấy danh sách danh mục:', error);
        alert('Lỗi khi lấy danh sách danh mục: ' + error.message);
    }
}

// Hàm chỉnh sửa danh mục
function editCategory(categoryId) {
    console.log('Chỉnh sửa danh mục có ID:', categoryId);

    // Tìm danh mục trong danh sách
    const category = categories.find(c => c.id == categoryId);

    if (category) {
        // Điền thông tin danh mục vào form
        document.getElementById('category-id').value = category.id;
        document.getElementById('category-name').value = category.name;
        document.getElementById('save-category-btn').textContent = 'Cập nhật danh mục';
    }
}

// Hàm xóa danh mục
function deleteCategory(categoryId) {
    console.log('Xóa danh mục có ID:', categoryId);

    // Hiển thị modal xác nhận xóa
    const confirmModal = document.getElementById('confirm-modal');
    const confirmMessage = document.getElementById('confirm-message');
    confirmMessage.textContent = 'Bạn có chắc chắn muốn xóa danh mục này?';

    // Hiển thị modal
    confirmModal.style.display = 'flex';

    // Xử lý sự kiện nút xác nhận
    const confirmBtn = document.getElementById('confirm-btn');
    confirmBtn.onclick = async () => {
        try {
            // Gọi API xóa danh mục
            const response = await fetch(`${API_URL}/menu/categories/${categoryId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (!response.ok) {
                throw new Error('Không thể xóa danh mục');
            }

            // Đóng modal
            confirmModal.style.display = 'none';

            // Tải lại danh sách danh mục
            await manageCategories();

            // Tải lại dữ liệu menu
            await loadMenuData();

            alert('Xóa danh mục thành công');

        } catch (error) {
            console.error('Lỗi khi xóa danh mục:', error);
            alert('Lỗi khi xóa danh mục: ' + error.message);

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

// Hàm lọc món ăn theo danh mục
function filterFoodsByCategory(categoryId) {
    console.log('Lọc món ăn theo danh mục:', categoryId);

    const menuContainer = document.getElementById('menu-container');
    menuContainer.innerHTML = '';

    let filteredFoods = foods;

    // Nếu chọn danh mục cụ thể (không phải "Tất cả danh mục")
    if (categoryId !== 'all') {
        filteredFoods = foods.filter(food => food.category_id === parseInt(categoryId));
    }

    if (filteredFoods.length === 0) {
        menuContainer.innerHTML = `
            <div class="empty-menu">
                <i class="fas fa-filter"></i>
                <h3>Không có món ăn nào trong danh mục này</h3>
                <p>Hãy thêm món ăn mới hoặc chọn danh mục khác</p>
                <button class="btn primary" id="add-empty-food-btn">
                    <i class="fas fa-plus"></i> Thêm món ăn
                </button>
            </div>
        `;

        // Thêm sự kiện cho nút thêm món ăn khi không có món ăn nào
        document.getElementById('add-empty-food-btn').addEventListener('click', () => {
            addFood();
        });

        return;
    }

    filteredFoods.forEach(food => {
        const foodCard = document.createElement('div');
        foodCard.className = 'food-card';

        // Tìm tên danh mục
        const category = categories.find(c => c.id === food.category_id);
        const categoryName = category ? category.name : 'Không có danh mục';

        // Xử lý URL hình ảnh
        let imageUrl = 'img/default-food.jpg';
        if (food.image_url) {
            // Kiểm tra xem image_url có phải là URL đầy đủ không
            if (food.image_url.startsWith('http')) {
                imageUrl = food.image_url;
            }
            // Kiểm tra xem image_url có phải là đường dẫn API không
            else if (food.image_url.startsWith('/api/images')) {
                imageUrl = 'http://localhost:3000' + food.image_url;
            }
            // Kiểm tra xem image_url có phải là đường dẫn uploads không
            else if (food.image_url.includes('/uploads/') || food.image_url.includes('/foods/')) {
                imageUrl = 'http://localhost:3000/api/images/foods/' + food.image_url.split('/').pop();
            }

            console.log('Food ID:', food.id, 'Original URL:', food.image_url, 'Processed URL:', imageUrl);
        }

        foodCard.innerHTML = `
            <div class="food-select">
                <input type="checkbox" class="food-checkbox" data-id="${food.id}">
            </div>
            <div class="food-category-badge">${categoryName}</div>
            <div class="food-image" style="background-image: url('${imageUrl}')"></div>
            <div class="food-info">
                <div class="food-name">${food.name}</div>
                <div class="food-category"><i class="fas fa-tag"></i> ${categoryName}</div>
                <div class="food-price">${formatCurrency(food.price)}</div>
                <div class="food-actions">
                    <button class="btn edit-btn edit-food-btn" data-id="${food.id}">
                        <i class="fas fa-edit"></i> Sửa
                    </button>
                    <button class="btn delete-btn delete-food-btn" data-id="${food.id}">
                        <i class="fas fa-trash"></i> Xóa
                    </button>
                </div>
            </div>
        `;

        menuContainer.appendChild(foodCard);
    });

    // Thêm lại sự kiện cho các nút
    document.querySelectorAll('.edit-food-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const foodId = btn.getAttribute('data-id');
            editFood(foodId);
        });
    });

    document.querySelectorAll('.delete-food-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const foodId = btn.getAttribute('data-id');
            deleteFood(foodId);
        });
    });
}

// Hàm xem nguyên liệu sắp hết
async function viewLowStock() {
    console.log('Xem nguyên liệu sắp hết');

    try {
        // Lấy danh sách nguyên liệu sắp hết
        const response = await fetch(`${API_URL}/inventory/low-stock/list`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Không thể lấy danh sách nguyên liệu sắp hết');
        }

        const lowStockIngredients = await response.json();
        console.log('Danh sách nguyên liệu sắp hết:', lowStockIngredients);

        // Hiển thị danh sách nguyên liệu sắp hết
        const ingredientsTable = document.getElementById('ingredients-table');
        ingredientsTable.innerHTML = '';

        if (lowStockIngredients.length === 0) {
            alert('Không có nguyên liệu nào sắp hết!');
            // Tải lại dữ liệu kho hàng
            await loadInventoryData();
            return;
        }

        lowStockIngredients.forEach(ingredient => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${ingredient.id}</td>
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
    } catch (error) {
        console.error('Lỗi khi lấy danh sách nguyên liệu sắp hết:', error);
        alert('Lỗi khi lấy danh sách nguyên liệu sắp hết: ' + error.message);
    }
}
async function loadMenuData() {
    if (!token) return;

    try {
        console.log('Đang tải dữ liệu menu...');

        // Lấy danh sách danh mục
        const categoriesResponse = await fetch(`${API_URL}/menu/categories`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!categoriesResponse.ok) {
            throw new Error('Không thể lấy danh sách danh mục');
        }

        categories = await categoriesResponse.json();
        console.log('Danh sách danh mục:', categories);

        // Cập nhật dropdown danh mục
        const categoryFilter = document.getElementById('category-filter');
        // Xóa tất cả các option trừ option đầu tiên
        while (categoryFilter.options.length > 1) {
            categoryFilter.remove(1);
        }

        // Thêm các danh mục vào dropdown
        categories.forEach(category => {
            const option = document.createElement('option');
            option.value = category.id;
            option.textContent = category.name;
            categoryFilter.appendChild(option);
        });

        // Cập nhật dropdown danh mục trong modal thêm/sửa món ăn
        const foodCategory = document.getElementById('food-category');
        foodCategory.innerHTML = '';

        // Thêm option mặc định
        const defaultOption = document.createElement('option');
        defaultOption.value = '';
        defaultOption.textContent = '-- Chọn danh mục --';
        foodCategory.appendChild(defaultOption);

        // Thêm các danh mục vào dropdown
        categories.forEach(category => {
            const option = document.createElement('option');
            option.value = category.id;
            option.textContent = category.name;
            foodCategory.appendChild(option);
        });

        // Lấy danh sách món ăn
        const foodsResponse = await fetch(`${API_URL}/menu/foods`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!foodsResponse.ok) {
            throw new Error('Không thể lấy danh sách món ăn');
        }

        foods = await foodsResponse.json();
        console.log('Danh sách món ăn:', foods);

        // Hiển thị danh sách món ăn
        const menuContainer = document.getElementById('menu-container');
        menuContainer.innerHTML = '';

        if (foods.length === 0) {
            menuContainer.innerHTML = `
                <div class="empty-menu">
                    <i class="fas fa-utensils"></i>
                    <h3>Không có món ăn nào</h3>
                    <p>Hãy thêm món ăn mới để hiển thị tại đây</p>
                    <button class="btn primary" id="add-empty-food-btn">
                        <i class="fas fa-plus"></i> Thêm món ăn
                    </button>
                </div>
            `;

            // Thêm sự kiện cho nút thêm món ăn khi không có món ăn nào
            document.getElementById('add-empty-food-btn').addEventListener('click', () => {
                addFood();
            });

            return;
        }

        foods.forEach(food => {
            const foodCard = document.createElement('div');
            foodCard.className = 'food-card';

            // Tìm tên danh mục
            const category = categories.find(c => c.id === food.category_id);
            const categoryName = category ? category.name : 'Không có danh mục';

            // Xử lý URL hình ảnh
            let imageUrl = 'img/default-food.jpg';
            if (food.image_url) {
                // Kiểm tra xem image_url có phải là URL đầy đủ không
                if (food.image_url.startsWith('http')) {
                    imageUrl = food.image_url;
                }
                // Kiểm tra xem image_url có phải là đường dẫn API không
                else if (food.image_url.startsWith('/api/images')) {
                    imageUrl = 'http://localhost:3000' + food.image_url;
                }
                // Kiểm tra xem image_url có phải là đường dẫn uploads không
                else if (food.image_url.includes('/uploads/') || food.image_url.includes('/foods/')) {
                    imageUrl = 'http://localhost:3000/api/images/foods/' + food.image_url.split('/').pop();
                }

                console.log('Food ID:', food.id, 'Original URL:', food.image_url, 'Processed URL:', imageUrl);
            }

            foodCard.innerHTML = `
                <div class="food-select">
                    <input type="checkbox" class="food-checkbox" data-id="${food.id}">
                </div>
                <div class="food-category-badge">${categoryName}</div>
                <div class="food-image" style="background-image: url('${imageUrl}')"></div>
                <div class="food-info">
                    <div class="food-name">${food.name}</div>
                    <div class="food-category"><i class="fas fa-tag"></i> ${categoryName}</div>
                    <div class="food-price">${formatCurrency(food.price)}</div>
                    <div class="food-actions">
                        <button class="btn edit-btn edit-food-btn" data-id="${food.id}">
                            <i class="fas fa-edit"></i> Sửa
                        </button>
                        <button class="btn delete-btn delete-food-btn" data-id="${food.id}">
                            <i class="fas fa-trash"></i> Xóa
                        </button>
                    </div>
                </div>
            `;

            menuContainer.appendChild(foodCard);
        });

        // Thêm sự kiện cho các nút
        document.querySelectorAll('.edit-food-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const foodId = btn.getAttribute('data-id');
                editFood(foodId);
            });
        });

        document.querySelectorAll('.delete-food-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const foodId = btn.getAttribute('data-id');
                deleteFood(foodId);
            });
        });

        // Thêm sự kiện cho nút thêm món ăn
        document.getElementById('add-food-btn').addEventListener('click', () => {
            addFood();
        });

        // Thêm sự kiện cho nút quản lý danh mục
        document.getElementById('manage-categories-btn').addEventListener('click', () => {
            manageCategories();
        });

        // Thêm sự kiện cho dropdown lọc danh mục
        document.getElementById('category-filter').addEventListener('change', function() {
            const selectedCategoryId = this.value;
            filterFoodsByCategory(selectedCategoryId);
        });

        // Thêm sự kiện cho nút đóng modal
        document.querySelectorAll('.close-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                // Tìm modal cha
                const modal = btn.closest('.modal');
                modal.style.display = 'none';
            });
        });

        // Thêm sự kiện cho nút hủy trong modal thêm/sửa món ăn
        document.getElementById('cancel-food-btn').addEventListener('click', () => {
            document.getElementById('food-modal').style.display = 'none';
        });

        // Thêm sự kiện cho nút hủy trong modal quản lý danh mục
        document.getElementById('cancel-category-btn').addEventListener('click', () => {
            document.getElementById('categories-modal').style.display = 'none';
        });

        // Thêm sự kiện cho input file để xem trước hình ảnh
        document.getElementById('food-image-upload').addEventListener('change', function(e) {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = function(event) {
                    document.getElementById('food-image-preview-img').src = event.target.result;
                };
                reader.readAsDataURL(file);
            }
        });

        // Thêm sự kiện cho form thêm/sửa món ăn (chỉ thêm một lần)
        const foodForm = document.getElementById('food-form');

        // Xóa event listener cũ nếu có
        const newFoodForm = foodForm.cloneNode(true);
        foodForm.parentNode.replaceChild(newFoodForm, foodForm);

        document.getElementById('food-form').addEventListener('submit', async (e) => {
            e.preventDefault();

            // Ngăn chặn submit nhiều lần
            const submitButton = e.target.querySelector('button[type="submit"]');
            if (submitButton) {
                if (submitButton.disabled) return; // Đã đang xử lý
                submitButton.disabled = true;
                submitButton.textContent = 'Đang xử lý...';
            }

            const foodId = document.getElementById('food-id').value;
            const foodName = document.getElementById('food-name').value;
            const foodCategory = document.getElementById('food-category').value;
            const foodPrice = document.getElementById('food-price').value;
            const foodDescription = document.getElementById('food-description').value;
            const foodImageInput = document.getElementById('food-image-upload');
            const existingImageUrl = document.getElementById('food-image').value;

            try {
                // Sử dụng URL hình ảnh hiện tại nếu không có file mới
                let imageUrl = existingImageUrl;

                // Xử lý hình ảnh
                if (foodImageInput.files.length > 0) {
                    try {
                        // Tạo FormData để tải lên hình ảnh
                        const formData = new FormData();
                        formData.append('image', foodImageInput.files[0]);

                        // Hiển thị thông báo
                        console.log('Đang tải lên hình ảnh...');

                        // Gửi request tải lên hình ảnh
                        const imageResponse = await fetch(`${API_URL}/images/foods`, {
                            method: 'POST',
                            headers: {
                                'Authorization': `Bearer ${token}`
                            },
                            body: formData
                        });

                        if (!imageResponse.ok) {
                            throw new Error('Không thể tải lên hình ảnh');
                        }

                        // Lấy URL hình ảnh từ response
                        const imageData = await imageResponse.json();
                        imageUrl = imageData.url;

                        console.log('Tải lên hình ảnh thành công:', imageUrl);

                        // Hiển thị hình ảnh xem trước
                        document.getElementById('food-image-preview-img').src = imageUrl;
                    } catch (imageError) {
                        console.error('Lỗi khi tải lên hình ảnh:', imageError);
                        // Sử dụng URL mặc định nếu có lỗi
                        imageUrl = '/img/default-food.jpg';
                    }
                }

                // Chuẩn bị dữ liệu món ăn
                const foodData = {
                    name: foodName,
                    category_id: foodCategory,
                    price: parseInt(foodPrice),
                    description: foodDescription,
                    image_url: imageUrl
                };

                console.log('Dữ liệu món ăn sẽ gửi đi:', {
                    name: foodData.name,
                    category_id: foodData.category_id,
                    price: foodData.price,
                    description: foodData.description,
                    image_url_length: foodData.image_url ? foodData.image_url.length : 0
                });

                let response;

                try {
                    if (foodId) {
                        // Cập nhật món ăn
                        console.log(`Đang gửi request PUT đến ${API_URL}/menu/foods/${foodId}`);
                        response = await fetch(`${API_URL}/menu/foods/${foodId}`, {
                            method: 'PUT',
                            headers: {
                                'Content-Type': 'application/json',
                                'Authorization': `Bearer ${token}`
                            },
                            body: JSON.stringify(foodData)
                        });
                    } else {
                        // Thêm món ăn mới
                        console.log(`Đang gửi request POST đến ${API_URL}/menu/foods`);
                        console.log('Dữ liệu gửi đi:', foodData);

                        // Tạo một bản sao của foodData để tránh tham chiếu
                        const foodDataCopy = JSON.parse(JSON.stringify(foodData));

                        response = await fetch(`${API_URL}/menu/foods`, {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json',
                                'Authorization': `Bearer ${token}`
                            },
                            body: JSON.stringify(foodDataCopy)
                        });
                    }

                    console.log('Phản hồi từ server:', response.status);

                    if (!response.ok) {
                        const errorText = await response.text();
                        console.error('Nội dung lỗi:', errorText);
                        throw new Error(errorText || 'Không thể lưu món ăn');
                    }
                } catch (fetchError) {
                    console.error('Lỗi khi gửi request:', fetchError);
                    throw fetchError;
                }

                // Kiểm tra response.ok đã được thực hiện trong khối try-catch ở trên

                // Đóng modal
                document.getElementById('food-modal').style.display = 'none';

                // Tải lại dữ liệu menu
                await loadMenuData();

                alert(foodId ? 'Cập nhật món ăn thành công' : 'Thêm món ăn mới thành công');

            } catch (error) {
                console.error('Lỗi khi lưu món ăn:', error);
                alert('Lỗi khi lưu món ăn: ' + error.message);
            } finally {
                // Reset button về trạng thái ban đầu
                if (submitButton) {
                    submitButton.disabled = false;
                    submitButton.textContent = foodId ? 'Cập nhật' : 'Thêm món ăn';
                }
            }
        });

        // Thêm sự kiện cho form thêm/sửa danh mục (chỉ thêm một lần)
        const categoryForm = document.getElementById('category-form');

        // Xóa event listener cũ nếu có
        const newCategoryForm = categoryForm.cloneNode(true);
        categoryForm.parentNode.replaceChild(newCategoryForm, categoryForm);

        document.getElementById('category-form').addEventListener('submit', async (e) => {
            e.preventDefault();

            // Ngăn chặn submit nhiều lần
            const submitButton = e.target.querySelector('button[type="submit"]');
            if (submitButton) {
                if (submitButton.disabled) return; // Đã đang xử lý
                submitButton.disabled = true;
                submitButton.textContent = 'Đang xử lý...';
            }

            const categoryId = document.getElementById('category-id').value;
            const categoryName = document.getElementById('category-name').value;

            const categoryData = {
                name: categoryName
            };

            try {
                let response;

                if (categoryId) {
                    // Cập nhật danh mục
                    response = await fetch(`${API_URL}/menu/categories/${categoryId}`, {
                        method: 'PUT',
                        headers: {
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${token}`
                        },
                        body: JSON.stringify(categoryData)
                    });
                } else {
                    // Thêm danh mục mới
                    response = await fetch(`${API_URL}/menu/categories`, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${token}`
                        },
                        body: JSON.stringify(categoryData)
                    });
                }

                if (!response.ok) {
                    throw new Error('Không thể lưu danh mục');
                }

                // Reset form
                document.getElementById('category-id').value = '';
                document.getElementById('category-name').value = '';
                document.getElementById('save-category-btn').textContent = 'Thêm danh mục';

                // Tải lại danh sách danh mục
                await manageCategories();

                // Tải lại dữ liệu menu
                await loadMenuData();

                alert(categoryId ? 'Cập nhật danh mục thành công' : 'Thêm danh mục mới thành công');

            } catch (error) {
                console.error('Lỗi khi lưu danh mục:', error);
                alert('Lỗi khi lưu danh mục: ' + error.message);
            } finally {
                // Reset button về trạng thái ban đầu
                if (submitButton) {
                    submitButton.disabled = false;
                    submitButton.textContent = categoryId ? 'Cập nhật' : 'Thêm danh mục';
                }
            }
        });

    } catch (error) {
        console.error('Lỗi khi tải dữ liệu menu:', error);
        alert('Lỗi khi tải dữ liệu menu: ' + error.message);
    }
}

window.MenuModule = {
    loadMenuData,
    editFood,
    deleteFood,
    addFood,
    manageCategories,
    editCategory,
    deleteCategory,
    filterFoodsByCategory,
    viewLowStock
};

window.loadMenuData = loadMenuData;
window.editFood = editFood;
window.deleteFood = deleteFood;
window.addFood = addFood;
window.manageCategories = manageCategories;
window.filterFoodsByCategory = filterFoodsByCategory;
window.viewLowStock = viewLowStock;
