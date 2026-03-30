/**
 * Service Registry - Quản lý địa chỉ các service
 * Cho phép các service gọi nhau trực tiếp mà không qua API Gateway
 */

const SERVICE_PORTS = {
  TABLE_SERVICE: process.env.TABLE_SERVICE_PORT || 3011,
  MENU_SERVICE: process.env.MENU_SERVICE_PORT || 3002,
  ORDER_SERVICE: process.env.ORDER_SERVICE_PORT || 3003,
  KITCHEN_SERVICE: process.env.KITCHEN_SERVICE_PORT || 3004,
  USER_SERVICE: process.env.USER_SERVICE_PORT || 3005,
  INVENTORY_SERVICE: process.env.INVENTORY_SERVICE_PORT || 3006,
  IMAGE_SERVICE: process.env.IMAGE_SERVICE_PORT || 3007,
  PAYMENT_SERVICE: process.env.PAYMENT_SERVICE_PORT || 3008
};

const SERVICE_HOST = process.env.SERVICE_HOST || 'localhost';
const SERVICE_PROTOCOL = process.env.SERVICE_PROTOCOL || 'http';

/**
 * Lấy base URL của một service
 */
function getServiceUrl(serviceName) {
  const port = SERVICE_PORTS[serviceName];
  if (!port) {
    throw new Error(`Service ${serviceName} không tồn tại trong registry`);
  }
  return `${SERVICE_PROTOCOL}://${SERVICE_HOST}:${port}`;
}

/**
 * Service URLs - Địa chỉ đầy đủ của các service
 */
const SERVICE_URLS = {
  TABLE: getServiceUrl('TABLE_SERVICE'),
  MENU: getServiceUrl('MENU_SERVICE'),
  ORDER: getServiceUrl('ORDER_SERVICE'),
  KITCHEN: getServiceUrl('KITCHEN_SERVICE'),
  USER: getServiceUrl('USER_SERVICE'),
  INVENTORY: getServiceUrl('INVENTORY_SERVICE'),
  IMAGE: getServiceUrl('IMAGE_SERVICE'),
  PAYMENT: getServiceUrl('PAYMENT_SERVICE')
};

/**
 * Service API endpoints - Mapping các endpoint chính của mỗi service
 */
const SERVICE_ENDPOINTS = {
  TABLE: {
    base: SERVICE_URLS.TABLE,
    tables: `${SERVICE_URLS.TABLE}/api/tables`,
    customer: `${SERVICE_URLS.TABLE}/api/customer`,
    keys: `${SERVICE_URLS.TABLE}/api/keys`
  },
  MENU: {
    base: SERVICE_URLS.MENU,
    foods: `${SERVICE_URLS.MENU}/api/foods`,
    categories: `${SERVICE_URLS.MENU}/api/categories`,
    buffet: `${SERVICE_URLS.MENU}/api/buffet`
  },
  ORDER: {
    base: SERVICE_URLS.ORDER,
    orders: `${SERVICE_URLS.ORDER}/api/orders`,
    buffet: `${SERVICE_URLS.ORDER}/api/buffet`
  },
  KITCHEN: {
    base: SERVICE_URLS.KITCHEN,
    queue: `${SERVICE_URLS.KITCHEN}/api/queue`
  },
  USER: {
    base: SERVICE_URLS.USER,
    login: `${SERVICE_URLS.USER}/api/login`,
    me: `${SERVICE_URLS.USER}/api/me`,
    users: `${SERVICE_URLS.USER}/api/users`
  },
  INVENTORY: {
    base: SERVICE_URLS.INVENTORY,
    ingredients: `${SERVICE_URLS.INVENTORY}/api/ingredients`
  },
  IMAGE: {
    base: SERVICE_URLS.IMAGE,
    upload: `${SERVICE_URLS.IMAGE}/api/upload`,
    foods: `${SERVICE_URLS.IMAGE}/api/foods`,
    users: `${SERVICE_URLS.IMAGE}/api/users`
  },
  PAYMENT: {
    base: SERVICE_URLS.PAYMENT,
    payments: `${SERVICE_URLS.PAYMENT}/api/payments`,
    request: `${SERVICE_URLS.PAYMENT}/api/payments/request`,
    cash: `${SERVICE_URLS.PAYMENT}/api/payments/cash`,
    momo: `${SERVICE_URLS.PAYMENT}/api/momo`
  }
};

module.exports = {
  SERVICE_PORTS,
  SERVICE_URLS,
  SERVICE_ENDPOINTS,
  getServiceUrl
};

