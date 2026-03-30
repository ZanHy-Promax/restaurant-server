async function loadUsersData() {
    if (!token) return;

    try {
        console.log('Đang tải dữ liệu người dùng...');

        const response = await fetch(`${API_URL}/users`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Không thể lấy danh sách người dùng');
        }

        const users = await response.json();
        console.log('Danh sách người dùng:', users);

        const usersTable = document.getElementById('users-table');
        usersTable.innerHTML = '';

        users.forEach((user, index) => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${index + 1}</td>
                <td>${user.username}</td>
                <td>${user.full_name || ''}</td>
                <td>${user.role_name}</td>
                <td>${user.email || ''}</td>
                <td>
                    <button class="btn small edit-user-btn" data-id="${user.id}"><i class="fas fa-edit"></i></button>
                    <button class="btn small danger delete-user-btn" data-id="${user.id}"><i class="fas fa-trash"></i></button>
                </td>
            `;
            usersTable.appendChild(row);
        });

        // Thêm sự kiện cho các nút
        document.querySelectorAll('.edit-user-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const userId = btn.getAttribute('data-id');
                editUser(userId);
            });
        });

        document.querySelectorAll('.delete-user-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const userId = btn.getAttribute('data-id');
                deleteUser(userId);
            });
        });

        // Thêm sự kiện cho nút thêm người dùng
        document.getElementById('add-user-btn').addEventListener('click', addUser);

        // Thêm sự kiện cho nút hủy trong modal người dùng
        document.getElementById('cancel-user-btn').addEventListener('click', () => {
            document.getElementById('user-modal').style.display = 'none';
        });

        // Thêm sự kiện cho nút đóng modal
        document.querySelector('#user-modal .close-btn').addEventListener('click', () => {
            document.getElementById('user-modal').style.display = 'none';
        });

        // Thêm sự kiện submit form người dùng
        document.getElementById('user-form').addEventListener('submit', handleUserFormSubmit);

        // Thêm sự kiện cho nút hủy trong modal xác nhận
        document.getElementById('cancel-confirm-btn').addEventListener('click', () => {
            document.getElementById('confirm-modal').style.display = 'none';
        });
    } catch (error) {
        console.error('Lỗi khi tải dữ liệu người dùng:', error);
        alert('Lỗi khi tải dữ liệu người dùng: ' + error.message);
    }
}

// Hàm thêm người dùng mới
function addUser() {
    console.log('Thêm người dùng mới');

    // Hiển thị modal thêm người dùng
    document.getElementById('user-modal-title').textContent = 'Thêm người dùng mới';
    document.getElementById('user-id').value = '';
    document.getElementById('user-username').value = '';
    document.getElementById('user-password').value = '';
    document.getElementById('user-role').value = '2'; // Mặc định là nhân viên
    document.getElementById('user-fullname').value = '';
    document.getElementById('user-email').value = '';
    document.getElementById('user-phone').value = '';
    document.getElementById('user-age').value = '';
    document.getElementById('user-address').value = '';

    // Hiển thị trường mật khẩu (bắt buộc khi thêm mới)
    document.querySelector('.password-group').style.display = 'block';
    document.getElementById('user-password').required = true;

    // Hiển thị modal
    document.getElementById('user-modal').style.display = 'flex';
}

// Hàm chỉnh sửa người dùng
async function editUser(userId) {
    console.log('Chỉnh sửa người dùng có ID:', userId);

    try {
        // Lấy thông tin người dùng
        const response = await fetch(`${API_URL}/users/${userId}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Không thể lấy thông tin người dùng');
        }

        const user = await response.json();
        console.log('Thông tin người dùng:', user);

        // Hiển thị modal chỉnh sửa người dùng
        document.getElementById('user-modal-title').textContent = 'Chỉnh sửa người dùng';
        document.getElementById('user-id').value = user.id;
        document.getElementById('user-username').value = user.username;
        document.getElementById('user-password').value = '';
        document.getElementById('user-role').value = user.role_id;
        document.getElementById('user-fullname').value = user.full_name || '';
        document.getElementById('user-email').value = user.email || '';
        document.getElementById('user-phone').value = user.phone_number || '';
        document.getElementById('user-age').value = user.age || '';
        document.getElementById('user-address').value = user.address || '';

        // Ẩn trường mật khẩu (không bắt buộc khi cập nhật)
        document.querySelector('.password-group').style.display = 'block';
        document.getElementById('user-password').required = false;

        // Hiển thị modal
        document.getElementById('user-modal').style.display = 'flex';
    } catch (error) {
        console.error('Lỗi khi lấy thông tin người dùng:', error);
        alert('Lỗi khi lấy thông tin người dùng: ' + error.message);
    }
}

// Hàm xử lý submit form người dùng
async function handleUserFormSubmit(event) {
    event.preventDefault();

    const userId = document.getElementById('user-id').value;
    const isNewUser = !userId;

    try {
        const userData = {
            username: document.getElementById('user-username').value,
            role_id: parseInt(document.getElementById('user-role').value),
            full_name: document.getElementById('user-fullname').value,
            email: document.getElementById('user-email').value,
            phone_number: document.getElementById('user-phone').value,
            age: document.getElementById('user-age').value ? parseInt(document.getElementById('user-age').value) : null,
            address: document.getElementById('user-address').value
        };

        // Thêm mật khẩu nếu có
        const password = document.getElementById('user-password').value;
        if (password) {
            userData.password = password;
        }

        let response;
        if (isNewUser) {
            // Thêm người dùng mới
            if (!userData.password) {
                throw new Error('Mật khẩu là bắt buộc khi thêm người dùng mới');
            }

            response = await fetch(`${API_URL}/users`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(userData)
            });
        } else {
            // Cập nhật người dùng
            response = await fetch(`${API_URL}/users/${userId}`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(userData)
            });
        }

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.message || 'Lỗi khi lưu thông tin người dùng');
        }

        // Đóng modal
        document.getElementById('user-modal').style.display = 'none';

        // Tải lại dữ liệu người dùng
        await loadUsersData();

        alert(isNewUser ? 'Thêm người dùng thành công' : 'Cập nhật người dùng thành công');
    } catch (error) {
        console.error('Lỗi khi lưu thông tin người dùng:', error);
        alert('Lỗi khi lưu thông tin người dùng: ' + error.message);
    }
}

// Hàm xóa người dùng
function deleteUser(userId) {
    console.log('Xóa người dùng có ID:', userId);

    // Hiển thị modal xác nhận xóa
    const confirmModal = document.getElementById('confirm-modal');
    const confirmMessage = document.getElementById('confirm-message');
    confirmMessage.textContent = 'Bạn có chắc chắn muốn xóa người dùng này?';

    // Hiển thị modal
    confirmModal.style.display = 'flex';

    // Xử lý sự kiện nút xác nhận
    const confirmBtn = document.getElementById('confirm-btn');
    confirmBtn.onclick = async () => {
        try {
            // Gọi API xóa người dùng
            const response = await fetch(`${API_URL}/users/${userId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'Không thể xóa người dùng');
            }

            // Đóng modal
            confirmModal.style.display = 'none';

            // Tải lại dữ liệu người dùng
            await loadUsersData();

            alert('Xóa người dùng thành công');
        } catch (error) {
            console.error('Lỗi khi xóa người dùng:', error);
            alert('Lỗi khi xóa người dùng: ' + error.message);

            // Đóng modal
            confirmModal.style.display = 'none';
        }
    };
}

window.UsersModule = {
    loadUsersData,
    addUser,
    editUser,
    handleUserFormSubmit,
    deleteUser
};

window.loadUsersData = loadUsersData;
window.addUser = addUser;
window.editUser = editUser;
window.handleUserFormSubmit = handleUserFormSubmit;
window.deleteUser = deleteUser;

// Chỉnh sửa thông tin bàn
