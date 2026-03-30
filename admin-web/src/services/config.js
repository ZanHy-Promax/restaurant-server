let config = {
  API_URL: 'http://localhost:3000/api',
  PAYMENT_URL: 'http://localhost:3008',
  SOCKET_URL: 'http://localhost:3000'
};

let configLoaded = false;

export const loadConfig = async () => {
  if (configLoaded) return config;
  try {
    // Đọc config.json từ thư mục gốc (trong compile nó sẽ được phục vụ static)
    const response = await fetch('/config.json');
    if (response.ok) {
      const data = await response.json();
      config = { ...config, ...data };
    }
  } catch (error) {
    console.log('Using default runtime config:', error);
  }
  
  // Hỗ trợ override từ query URL parameters
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get('api')) config.API_URL = urlParams.get('api');
  if (urlParams.get('payment')) config.PAYMENT_URL = urlParams.get('payment');
  if (urlParams.get('socket')) config.SOCKET_URL = urlParams.get('socket');

  configLoaded = true;
  return config;
};

export const getConfig = () => config;
