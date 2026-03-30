const bcrypt = require('bcrypt');
const targetHash = '$2b$10$pb0Aas7PNW8t34Z1bJPoS.C4yYET466X83tB2bVuUbJYQ2LiBHoau';

console.log('Target hash:', targetHash);

const passwordsToTest = [
    '123456', '12345', '123456789', 'password', '123123', '111111', 
    '12345678', 'admin', 'admin123', 'admin@123', '1', '123', 'test',
    'qwerty', 'sa', '1234', '1234567', 'password123', 'root'
];

let found = false;

for (const pass of passwordsToTest) {
    if (bcrypt.compareSync(pass, targetHash)) {
        console.log(`\n🎉 MATCH FOUND! The password is: ${pass}`);
        found = true;
        break;
    }
}

if (!found) {
    console.log('\n❌ None of the common passwords matched the hash.');
}
