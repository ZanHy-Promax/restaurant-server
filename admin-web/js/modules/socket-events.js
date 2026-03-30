/**
 * Socket connection and cross-page events.
 * Responsible for syncing UI when other services emit updates.
 */
(function(window) {
    if (!window.io) {
        console.warn('Socket.IO client is not available. Skipping socket initialization.');
        return;
    }

    const socket = io(window.SOCKET_URL, {
        path: '/socket.io/',
        transports: ['websocket', 'polling']
    });

    socket.on('connect', () => {
        console.log('? �? k?t n?i Socket.IO v?i Gateway:', socket.id);
        socket.emit('join_kitchen');
        socket.emit('join_cashier');
    });

    socket.on('disconnect', () => {
        console.log('? �? ng?t k?t n?i Socket.IO');
    });

    socket.on('connect_error', (error) => {
        console.error('? L?i k?t n?i Socket.IO:', error);
    });

    // Kitchen events keep kitchen screen fresh
    socket.on('queue_status_updated', (data) => {
        console.log('?? Kitchen queue status updated:', data);
        if (window.getCurrentPage?.() === 'kitchen') {
            window.loadKitchenData?.();
        }
    });

    socket.on('new_order_items', (data) => {
        console.log('??? New order items:', data);
        if (window.getCurrentPage?.() === 'kitchen') {
            window.loadKitchenData?.();
        }
    });

    socket.on('completed_items_cleared', (data) => {
        console.log('?? Completed items cleared:', data);
        if (window.getCurrentPage?.() === 'kitchen') {
            window.loadKitchenData?.();
        }
    });

    socket.on('queue_item_delivered', (data) => {
        console.log('? Queue item delivered:', data);
        if (window.getCurrentPage?.() === 'kitchen') {
            window.loadKitchenData?.();
        }
    });

    // Cashier notifications
    socket.on('payment_request', (data) => {
        console.log('?? New payment request:', data);
        const currentPage = window.getCurrentPage?.();
        const filter = document.getElementById('cashier-filter')?.value;
        if (currentPage === 'cashier' && filter === 'waiting') {
            window.addCashierRow?.({
                order_id: data.order_id,
                table_id: data.table_id ?? data.table ?? '?',
                total: data.total ?? data.amount,
                request_time: data.request_time,
                paid: false
            });
        }
    });

    socket.on('payment_completed', (data) => {
        console.log('? Payment completed:', data);
        if (window.getCurrentPage?.() === 'cashier') {
            window.loadCashierData?.();
        }
    });

    // Orders + dashboard refresh
    socket.on('order_status_updated', (data) => {
        console.log('?? Order status updated:', data);
        if (window.getCurrentPage?.() === 'orders') {
            window.loadOrdersData?.();
        }
        if (window.getCurrentPage?.() === 'dashboard') {
            window.loadDashboardData?.();
        }
    });

    socket.on('new_order', (data) => {
        console.log('?? New order:', data);
        const currentPage = window.getCurrentPage?.();
        if (currentPage === 'orders') {
            window.loadOrdersData?.();
        }
        if (currentPage === 'dashboard') {
            window.loadDashboardData?.();
        }
        if (currentPage === 'kitchen') {
            window.loadKitchenData?.();
        }
    });

    window.socket = socket;
})(window);
