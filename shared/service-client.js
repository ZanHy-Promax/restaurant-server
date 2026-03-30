/**
 * Service Client - Utility để các service gọi nhau trực tiếp
 * Tránh phải đi qua API Gateway để giảm tải và tránh DDoS
 */

const axios = require('axios');
const { SERVICE_ENDPOINTS } = require('./service-registry');

/**
 * Tạo HTTP client với cấu hình mặc định
 */
function createServiceClient(baseURL, defaultHeaders = {}) {
  const client = axios.create({
    baseURL,
    timeout: 30000, // 30 seconds
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...defaultHeaders
    }
  });

  // Request interceptor
  client.interceptors.request.use(
    (config) => {
      // Log request trong development
      if (process.env.NODE_ENV === 'development') {
        console.log(`[Service Client] ${config.method.toUpperCase()} ${config.url}`);
      }
      return config;
    },
    (error) => {
      return Promise.reject(error);
    }
  );

  // Response interceptor
  client.interceptors.response.use(
    (response) => {
      return response;
    },
    (error) => {
      // Log error
      console.error(`[Service Client Error] ${error.config?.method?.toUpperCase()} ${error.config?.url}:`, error.message);
      return Promise.reject(error);
    }
  );

  return client;
}

/**
 * Service Clients - Các client đã được cấu hình sẵn cho từng service
 */
const serviceClients = {
  table: createServiceClient(SERVICE_ENDPOINTS.TABLE.base),
  menu: createServiceClient(SERVICE_ENDPOINTS.MENU.base),
  order: createServiceClient(SERVICE_ENDPOINTS.ORDER.base),
  kitchen: createServiceClient(SERVICE_ENDPOINTS.KITCHEN.base),
  user: createServiceClient(SERVICE_ENDPOINTS.USER.base),
  inventory: createServiceClient(SERVICE_ENDPOINTS.INVENTORY.base),
  image: createServiceClient(SERVICE_ENDPOINTS.IMAGE.base),
  payment: createServiceClient(SERVICE_ENDPOINTS.PAYMENT.base)
};

/**
 * Helper functions để gọi các service phổ biến
 */
const serviceHelpers = {
  /**
   * Gọi Payment Service
   */
  payment: {
    request: async (data) => {
      return serviceClients.payment.post('/api/payments/request', data);
    },
    cash: async (data, token) => {
      return serviceClients.payment.post('/api/payments/cash', data, {
        headers: { Authorization: `Bearer ${token}` }
      });
    },
    getWaiting: async () => {
      return serviceClients.payment.get('/api/payments/waiting');
    },
    getHistory: async () => {
      return serviceClients.payment.get('/api/payments/history');
    }
  },

  /**
   * Gọi Menu Service
   */
  menu: {
    getFood: async (foodId) => {
      return serviceClients.menu.get(`/api/foods/${foodId}`);
    },
    getFoods: async () => {
      return serviceClients.menu.get('/api/foods');
    },
    getCategory: async (categoryId) => {
      return serviceClients.menu.get(`/api/categories/${categoryId}`);
    },
    getCategories: async () => {
      return serviceClients.menu.get('/api/categories');
    },
    getBuffetPackages: async () => {
      return serviceClients.menu.get('/api/buffet-packages');
    },
    getBuffetPackage: async (packageId) => {
      return serviceClients.menu.get(`/api/buffet-packages/${packageId}`);
    }
  },

  /**
   * Gọi Table Service
   */
  table: {
    getTable: async (tableId) => {
      return serviceClients.table.get(`/api/tables/${tableId}`);
    },
    getTables: async () => {
      return serviceClients.table.get('/api/tables');
    },
    validateKey: async (tableId, tableKey) => {
      return serviceClients.table.get(`/api/keys/validate`, {
        params: { table_id: tableId, key: tableKey }
      });
    }
  },

  /**
   * Gọi Order Service
   */
  order: {
    getOrder: async (orderId) => {
      return serviceClients.order.get(`/api/orders/${orderId}`);
    },
    getOrders: async (params) => {
      return serviceClients.order.get('/api/orders', { params });
    },
    createOrder: async (data) => {
      return serviceClients.order.post('/api/orders', data);
    },
    createBuffetOrder: async (data) => {
      return serviceClients.order.post('/api/buffet-orders', data);
    },
    addBuffetFood: async (data) => {
      return serviceClients.order.post('/api/buffet-add-food', data);
    },
    updateStatus: async (orderId, status) => {
      return serviceClients.order.put(`/api/orders/${orderId}/status`, { status });
    },
    completePayment: async (data, authHeader) => {
      // authHeader có thể là "Bearer <token>" hoặc chỉ là token
      const headers = {};
      if (authHeader) {
        headers.Authorization = authHeader.startsWith('Bearer ') ? authHeader : `Bearer ${authHeader}`;
      }
      return serviceClients.order.post('/api/orders/payments/complete', data, {
        headers
      });
    },
    requestPayment: async (orderId, data) => {
      return serviceClients.order.post(`/api/orders/${orderId}/request-payment`, data);
    }
  },

  /**
   * Gọi Kitchen Service
   */
  kitchen: {
    getQueue: async () => {
      return serviceClients.kitchen.get('/api/queue');
    },
    updateStatus: async (orderId, status) => {
      return serviceClients.kitchen.put(`/api/queue/${orderId}`, { status });
    }
  },

  /**
   * Gọi User Service
   */
  user: {
    login: async (username, password) => {
      return serviceClients.user.post('/api/login', { username, password });
    },
    getMe: async (token) => {
      return serviceClients.user.get('/api/me', {
        headers: { Authorization: `Bearer ${token}` }
      });
    },
    getUsers: async (token) => {
      return serviceClients.user.get('/api/users', {
        headers: { Authorization: `Bearer ${token}` }
      });
    }
  },

  /**
   * Gọi Inventory Service
   */
  inventory: {
    getIngredients: async () => {
      return serviceClients.inventory.get('/api/ingredients');
    },
    getIngredient: async (ingredientId) => {
      return serviceClients.inventory.get(`/api/ingredients/${ingredientId}`);
    },
    getLowStock: async () => {
      return serviceClients.inventory.get('/api/ingredients/low-stock/list');
    }
  },

  /**
   * Gọi Image Service
   */
  image: {
    upload: async (file, type, token) => {
      // FormData sẽ được axios tự động xử lý nếu truyền vào
      // Trong Node.js, cần sử dụng form-data package hoặc truyền trực tiếp
      const FormData = require('form-data');
      const formData = new FormData();
      formData.append('file', file);
      formData.append('type', type);
      
      return serviceClients.image.post('/api/upload', formData, {
        headers: {
          ...formData.getHeaders(),
          Authorization: `Bearer ${token}`
        }
      });
    }
  }
};

module.exports = {
  serviceClients,
  serviceHelpers,
  createServiceClient
};

