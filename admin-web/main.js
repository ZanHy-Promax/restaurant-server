const { app, BrowserWindow, Menu, shell, ipcMain } = require('electron');
const path = require('path');
const isDev = process.argv.includes('--dev');

let mainWindow;

function createWindow() {
    // Tạo cửa sổ trình duyệt
    const iconPath = path.join(__dirname, 'build', 'icon.png');
    const fs = require('fs');
    const hasIcon = fs.existsSync(iconPath);
    
    // Kiểm tra các file HTML có tồn tại không
    const htmlFiles = [
        'login.html',
        'dashboard.html',
        'tables.html',
        'menu.html',
        'orders.html',
        'kitchen.html',
        'inventory.html',
        'users.html',
        'cashier.html'
    ];
    
    console.log('Checking HTML files...');
    htmlFiles.forEach(file => {
        const filePath = path.join(__dirname, file);
        const exists = fs.existsSync(filePath);
        console.log(`${file}: ${exists ? '✓' : '✗'}`);
    });
    
    mainWindow = new BrowserWindow({
        width: 1400,
        height: 900,
        minWidth: 1200,
        minHeight: 700,
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            preload: path.join(__dirname, 'preload.js'),
            webSecurity: true,
            plugins: true // Cho phép plugins (cần cho PDF)
        },
        ...(hasIcon && { icon: iconPath }),
        show: false, // Ẩn cửa sổ cho đến khi sẵn sàng
        titleBarStyle: 'default',
        autoHideMenuBar: true // Ẩn menu bar
    });

    // Load file HTML
    if (isDev) {
        console.log('Loading Vite dev server...');
        mainWindow.loadURL('http://localhost:5173');
    } else {
        const indexPath = path.join(__dirname, 'dist', 'index.html');
        console.log('Loading index.html from:', indexPath);
        mainWindow.loadFile(indexPath);
    }

    // Hiển thị cửa sổ khi đã sẵn sàng
    mainWindow.once('ready-to-show', () => {
        mainWindow.show();
        
        // Mở DevTools trong chế độ dev
        if (isDev) {
            mainWindow.webContents.openDevTools();
        }
    });

    // Xử lý khi cửa sổ đóng
    mainWindow.on('closed', () => {
        mainWindow = null;
    });

    // Xử lý navigation
    mainWindow.webContents.on('will-navigate', (event, navigationUrl) => {
        const parsedUrl = new URL(navigationUrl);
        
        // Cho phép navigation trong app
        if (parsedUrl.protocol === 'file:' || parsedUrl.hostname === 'localhost') {
            return;
        }
        
        // Mở external links trong browser mặc định
        event.preventDefault();
        shell.openExternal(navigationUrl);
    });

    // Xử lý new window (cho external links và cửa sổ in)
    mainWindow.webContents.setWindowOpenHandler(({ url }) => {
        // Cho phép mở cửa sổ trống (cho in ấn) hoặc cửa sổ file://
        if (!url || url === 'about:blank' || url.startsWith('file://')) {
            return { action: 'allow' };
        }
        
        // Cho phép localhost (cho development)
        try {
            const parsedUrl = new URL(url);
            if (parsedUrl.hostname === 'localhost' || parsedUrl.hostname === '127.0.0.1') {
                return { action: 'allow' };
            }
        } catch (e) {
            // Nếu không parse được URL, có thể là cửa sổ in
            return { action: 'allow' };
        }
        
        // Mở external links trong browser mặc định
        shell.openExternal(url);
        return { action: 'deny' };
    });

    // Loại bỏ hoàn toàn menu bar
    Menu.setApplicationMenu(null);
}


// Xử lý IPC từ renderer process
ipcMain.handle('get-app-version', () => {
    return app.getVersion();
});

ipcMain.handle('get-platform', () => {
    return process.platform;
});

// Xử lý in PDF
ipcMain.handle('print-to-pdf', async (event, htmlContent, options = {}) => {
    try {
        const { BrowserWindow } = require('electron');
        const printWindow = new BrowserWindow({
            show: false,
            webPreferences: {
                nodeIntegration: false,
                contextIsolation: true
            }
        });
        
        await printWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(htmlContent)}`);
        
        const pdfOptions = {
            marginsType: options.marginsType || 0,
            pageSize: options.pageSize || 'A4',
            printBackground: options.printBackground !== false,
            printSelectionOnly: false,
            landscape: options.landscape || false
        };
        
        const pdfData = await printWindow.webContents.printToPDF(pdfOptions);
        printWindow.close();
        
        return pdfData;
    } catch (error) {
        console.error('Lỗi khi in PDF:', error);
        throw error;
    }
});

// App event handlers
app.whenReady().then(() => {
    createWindow();

    app.on('activate', () => {
        // Trên macOS, tạo lại cửa sổ khi click vào dock icon
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});

app.on('window-all-closed', () => {
    // Trên macOS, app thường chạy ngay cả khi tất cả cửa sổ đóng
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

// Xử lý certificate errors (cho development)
app.on('certificate-error', (event, webContents, url, error, certificate, callback) => {
    if (isDev) {
        // Trong dev mode, bỏ qua certificate errors
        event.preventDefault();
        callback(true);
    } else {
        // Trong production, sử dụng default behavior
        callback(false);
    }
});

