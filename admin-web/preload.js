const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
    getVersion: () => ipcRenderer.invoke('get-app-version'),
    getPlatform: () => ipcRenderer.invoke('get-platform'),
    
    // API in PDF
    printToPDF: (htmlContent, options) => {
        return ipcRenderer.invoke('print-to-pdf', htmlContent, options);
    },
    
    // Có thể thêm các API khác nếu cần
    on: (channel, callback) => {
        const validChannels = ['app-version', 'platform'];
        if (validChannels.includes(channel)) {
            ipcRenderer.on(channel, callback);
        }
    },
    
    removeListener: (channel, callback) => {
        ipcRenderer.removeListener(channel, callback);
    }
});

// Log để debug
console.log('Preload script loaded');

