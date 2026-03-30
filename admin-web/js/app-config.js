(function(window) {
    // Default config - apply ngay lập tức để các module khác có thể sử dụng
    let config = {
        API_URL: 'http://localhost:3000/api',
        PAYMENT_URL: 'http://localhost:3008',
        SOCKET_URL: 'http://localhost:3000'
    };

    // Apply config ngay lập tức (synchronous)
    function applyConfig(customConfig) {
        const finalConfig = customConfig ? { ...config, ...customConfig } : config;
        
        // Allow override from query params
        const urlParams = new URLSearchParams(window.location.search);
        const apiUrl = urlParams.get('api') || finalConfig.API_URL;
        const paymentUrl = urlParams.get('payment') || finalConfig.PAYMENT_URL;
        const socketUrl = urlParams.get('socket') || finalConfig.SOCKET_URL;

        window.API_URL = apiUrl;
        window.PAYMENT_URL = paymentUrl;
        window.SOCKET_URL = socketUrl;

        window.AppConfig = {
            API_URL: window.API_URL,
            PAYMENT_URL: window.PAYMENT_URL,
            SOCKET_URL: window.SOCKET_URL
        };

        console.log('App Config loaded:', window.AppConfig);
    }

    // Apply config với defaults ngay lập tức
    applyConfig();

    // Try to load config from file (for Electron app) - async, nhưng không block
    if (window.electronAPI) {
        // In Electron, try to load config.json
        fetch('./config.json')
            .then(response => {
                if (response.ok) {
                    return response.json();
                }
                throw new Error('Config file not found');
            })
            .then(data => {
                console.log('Loaded config from config.json:', data);
                applyConfig(data);
            })
            .catch((error) => {
                // Use defaults if config file not found
                console.log('Using default config:', error.message);
            });
    }
    
    // Expose config ready event
    window.AppConfigReady = true;
})(window);
