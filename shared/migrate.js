require('dotenv').config({ path: '../.env' });
const mongoose = require('mongoose');
const sql = require('mssql');

const User = require('./models/User');
const Table = require('./models/Table');
const TableKey = require('./models/TableKey');
const Category = require('./models/Category');
const Food = require('./models/Food');
const Ingredient = require('./models/Ingredient');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/restaurant';

const serverParts = (process.env.DB_SERVER || 'localhost').split('\\');

const sqlConfig = {
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    server: serverParts[0],
    options: {
        encrypt: false,
        trustServerCertificate: true,
        instanceName: serverParts[1] || undefined
    }
};

async function migrate() {
    try {
        console.log('🔄 Bắt đầu kết nối MongoDB...');
        await mongoose.connect(MONGO_URI);
        console.log('✅ Đã kết nối MongoDB');

        // Clear existing data to avoid duplicates during testing migration
        await Promise.all([
             User.deleteMany(), Table.deleteMany(), Category.deleteMany(),
             Food.deleteMany(), Ingredient.deleteMany(), TableKey.deleteMany()
        ]);
        console.log('✅ Đã xóa dữ liệu cũ trên MongoDB');

        console.log('🔄 Bắt đầu migrate TableDB...');
        let pool = await sql.connect({ ...sqlConfig, database: process.env.TABLE_DB });
        const tablesResult = await pool.request().query('SELECT * FROM tables');
        for (const t of tablesResult.recordset) {
            await Table.create({
                name: t.name,
                status: t.status,
                is_buffet: t.is_buffet || false,
                createdAt: t.created_at,
                updatedAt: t.updated_at
            });
        }

        const keysResult = await pool.request().query('SELECT * FROM table_keys');
        for (const k of keysResult.recordset) {
            const table = tablesResult.recordset.find(tb => tb.id === k.table_id);
            if (table) {
               const mongoTable = await Table.findOne({ name: table.name });
               if (mongoTable) {
                   await TableKey.create({
                       tableId: mongoTable._id,
                       keyValue: k.key_value,
                       expiresAt: k.expires_at,
                       isValid: k.is_valid,
                       createdAt: k.created_at
                   });
               }
            }
        }
        await pool.close();
        console.log('✅ Hoàn tất migrate TableDB');

        console.log('🔄 Bắt đầu migrate InventoryDB...');
        pool = await sql.connect({ ...sqlConfig, database: process.env.INVENTORY_DB });
        const ingResult = await pool.request().query('SELECT * FROM ingredients');
        for (const i of ingResult.recordset) {
            await Ingredient.create({
                name: i.name,
                unit: i.unit,
                quantity: i.quantity,
                createdAt: i.created_at,
                updatedAt: i.updated_at
            });
        }
        await pool.close();
        console.log('✅ Hoàn tất migrate InventoryDB');

        console.log('🔄 Bắt đầu migrate MenuDB...');
        pool = await sql.connect({ ...sqlConfig, database: process.env.MENU_DB });
        const catResult = await pool.request().query('SELECT * FROM categories');
        for (const c of catResult.recordset) {
            await Category.create({ name: c.name });
        }

        const foodResult = await pool.request().query('SELECT * FROM foods');
        
        for (const f of foodResult.recordset) {
            const cat = catResult.recordset.find(c => c.id === f.category_id);
            const mongoCat = cat ? await Category.findOne({ name: cat.name }) : null;

            await Food.create({
                name: f.name,
                price: f.price,
                image_url: f.image_url,
                category_id: mongoCat ? mongoCat._id : null,
                category_name: mongoCat ? mongoCat.name : null,
                ingredients: []
            });
        }
        await pool.close();
        console.log('✅ Hoàn tất migrate MenuDB');

        console.log('🔄 Bắt đầu migrate UserDB...');
        pool = await sql.connect({ ...sqlConfig, database: process.env.USER_DB });
        const userResult = await pool.request().query('SELECT * FROM users');
        const roleResult = await pool.request().query('SELECT * FROM roles');
        for (const u of userResult.recordset) {
             const role = roleResult.recordset.find(r => r.id === u.role_id);
             await User.create({
                 username: u.username,
                 password: u.password,
                 role_id: u.role_id,
                 role_name: role ? role.name : 'guest',
                 full_name: u.full_name,
                 phone_number: u.phone_number,
                 age: u.age,
                 email: u.email,
                 address: u.address
             });
        }
        await pool.close();
        console.log('✅ Hoàn tất migrate UserDB');

        console.log('🎉 MIGRATION HOÀN TẤT!');
        process.exit(0);
    } catch (err) {
        console.error('❌ Lỗi:', err);
        process.exit(1);
    }
}

migrate();
