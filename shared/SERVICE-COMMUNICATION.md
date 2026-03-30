# Service-to-Service Communication

## Tổng quan

Hệ thống đã được cấu hình để các service giao tiếp trực tiếp với nhau, **không qua API Gateway**. Điều này giúp:

- **Giảm tải cho API Gateway**: Tránh DDoS làm sập API Gateway ảnh hưởng đến toàn bộ hệ thống
- **Tăng hiệu suất**: Giao tiếp trực tiếp nhanh hơn, ít overhead hơn
- **Tăng độ tin cậy**: Nếu API Gateway bị sập, các service vẫn có thể giao tiếp với nhau

## Kiến trúc

```
┌─────────────┐
│ Admin Web   │──┐
│ (Client)    │  │
└─────────────┘  │
                 ├──► API Gateway (Port 3000) ──► Chỉ cho client
┌─────────────┐  │
│ Table Web   │──┘
│ (Client)    │
└─────────────┘

┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│ Order       │◄────┤ Payment     │◄────┤ Table       │
│ Service     │     │ Service     │     │ Service     │
│ (3003)      │     │ (3008)      │     │ (3011)      │
└─────────────┘     └─────────────┘     └─────────────┘
      ▲                    ▲                    │
      │                    │                    │
      └────────────────────┴────────────────────┘
              Direct Service Communication
              (Không qua API Gateway)
```

## Cách sử dụng

### 1. Import Service Client

```javascript
const { serviceClient } = require('../../shared');
```

### 2. Gọi service khác

#### Ví dụ: Order Service gọi Payment Service

```javascript
// ❌ CŨ (qua API Gateway)
await axios.post("http://localhost:3008/api/payments/request", data);

// ✅ MỚI (trực tiếp)
await serviceClient.serviceHelpers.payment.request(data);
```

#### Ví dụ: Payment Service gọi Order Service

```javascript
// ❌ CŨ
await axios.post(`${ORDER_SERVICE_URL}/api/orders/payments/complete`, data);

// ✅ MỚI
await serviceClient.serviceHelpers.order.completePayment(data, token);
```

#### Ví dụ: Table Service gọi Menu Service

```javascript
// ❌ CŨ
await axios.get(`http://localhost:${process.env.MENU_SERVICE_PORT}/api/buffet-packages`);

// ✅ MỚI
await serviceClient.serviceHelpers.menu.getBuffetPackages();
```

## Service Helpers Available

### Payment Service
- `payment.request(data)` - Gửi yêu cầu thanh toán
- `payment.cash(data, token)` - Xác nhận thanh toán tiền mặt
- `payment.getWaiting()` - Lấy danh sách đang chờ thanh toán
- `payment.getHistory()` - Lấy lịch sử thanh toán

### Order Service
- `order.getOrder(orderId)` - Lấy thông tin đơn hàng
- `order.getOrders(params)` - Lấy danh sách đơn hàng
- `order.createOrder(data)` - Tạo đơn hàng mới
- `order.createBuffetOrder(data)` - Tạo đơn buffet
- `order.addBuffetFood(data)` - Thêm món vào buffet
- `order.updateStatus(orderId, status)` - Cập nhật trạng thái đơn
- `order.completePayment(data, token)` - Hoàn tất thanh toán
- `order.requestPayment(orderId, data)` - Yêu cầu thanh toán

### Menu Service
- `menu.getFood(foodId)` - Lấy thông tin món ăn
- `menu.getFoods()` - Lấy danh sách món ăn
- `menu.getCategory(categoryId)` - Lấy thông tin danh mục
- `menu.getCategories()` - Lấy danh sách danh mục
- `menu.getBuffetPackages()` - Lấy danh sách gói buffet
- `menu.getBuffetPackage(packageId)` - Lấy thông tin gói buffet

### Table Service
- `table.getTable(tableId)` - Lấy thông tin bàn
- `table.getTables()` - Lấy danh sách bàn
- `table.validateKey(tableId, tableKey)` - Xác thực key

### Kitchen Service
- `kitchen.getQueue()` - Lấy hàng đợi
- `kitchen.updateStatus(orderId, status)` - Cập nhật trạng thái

### User Service
- `user.login(username, password)` - Đăng nhập
- `user.getMe(token)` - Lấy thông tin user hiện tại
- `user.getUsers(token)` - Lấy danh sách user

### Inventory Service
- `inventory.getIngredients()` - Lấy danh sách nguyên liệu
- `inventory.getIngredient(ingredientId)` - Lấy thông tin nguyên liệu
- `inventory.getLowStock()` - Lấy danh sách nguyên liệu sắp hết

### Image Service
- `image.upload(file, type, token)` - Upload ảnh

## Service Registry

Các địa chỉ service được quản lý trong `shared/service-registry.js`:

```javascript
const { SERVICE_URLS, SERVICE_ENDPOINTS } = require('../../shared/service-registry');

// Lấy URL của service
const paymentUrl = SERVICE_URLS.PAYMENT; // http://localhost:3008

// Lấy endpoint cụ thể
const paymentRequestEndpoint = SERVICE_ENDPOINTS.PAYMENT.request;
```

## Cấu hình

Các port của service có thể được cấu hình qua environment variables:

```env
TABLE_SERVICE_PORT=3011
MENU_SERVICE_PORT=3002
ORDER_SERVICE_PORT=3003
KITCHEN_SERVICE_PORT=3004
USER_SERVICE_PORT=3005
INVENTORY_SERVICE_PORT=3006
IMAGE_SERVICE_PORT=3007
PAYMENT_SERVICE_PORT=3008
SERVICE_HOST=localhost
SERVICE_PROTOCOL=http
```

## Lưu ý

1. **Client (Admin Web, Table Web) vẫn gọi qua API Gateway** - Đây là điểm vào duy nhất từ bên ngoài
2. **Service-to-Service communication không qua API Gateway** - Giảm tải và tăng độ tin cậy
3. **Tất cả service-to-service calls đều sử dụng serviceClient** - Đảm bảo tính nhất quán
4. **Service registry quản lý tất cả địa chỉ service** - Dễ dàng thay đổi cấu hình

## Migration Checklist

Khi thêm service mới hoặc cập nhật service hiện có:

- [ ] Thêm service vào `shared/service-registry.js`
- [ ] Thêm helper methods vào `shared/service-client.js` nếu cần
- [ ] Cập nhật tất cả các service đang gọi service này để dùng `serviceClient`
- [ ] Xóa các hardcoded URLs và axios calls trực tiếp
- [ ] Test để đảm bảo service-to-service communication hoạt động

