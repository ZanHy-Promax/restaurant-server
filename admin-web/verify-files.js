// Script để kiểm tra các file cần thiết có tồn tại không
const fs = require('fs');
const path = require('path');

const requiredFiles = [
    // HTML files
    'login.html',
    'dashboard.html',
    'tables.html',
    'menu.html',
    'orders.html',
    'kitchen.html',
    'inventory.html',
    'users.html',
    'cashier.html',
    
    // JS files
    'main.js',
    'preload.js',
    'js/main.js',
    'js/app-config.js',
    'js/login.js',
    
    // CSS files
    'css/style.css',
    'css/login.css',
    'css/menu-style.css',
    
    // Config
    'config.json',
    'package.json'
];

console.log('Checking required files...\n');
let allExists = true;

requiredFiles.forEach(file => {
    const filePath = path.join(__dirname, file);
    const exists = fs.existsSync(filePath);
    const status = exists ? '✓' : '✗';
    console.log(`${status} ${file}`);
    
    if (!exists) {
        allExists = false;
    }
});

console.log('\n' + '='.repeat(50));
if (allExists) {
    console.log('✓ All required files exist!');
} else {
    console.log('✗ Some files are missing!');
    process.exit(1);
}

