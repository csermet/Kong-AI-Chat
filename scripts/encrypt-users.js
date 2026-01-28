/**
 * User Encryption Script
 * ======================
 *
 * Bu script kullanıcı bilgilerini şifreleyip config.json'a yazar.
 *
 * KULLANIM:
 * 1. Aşağıdaki 'users' array'ine kullanıcıları ekle
 * 2. Terminal'de çalıştır: npm run encrypt-users
 * 3. config.json otomatik güncellenir
 *
 * NOT: Bu script'i her kullanıcı değişikliğinde çalıştırmalısın!
 */

import CryptoJS from 'crypto-js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const configPath = path.join(__dirname, '../public/config.json');

// ============================================
// KULLANICILARI BURAYA EKLE
// ============================================
const users = [
  { username: 'demo', password: 'kongAI2026!' },
  { username: 'admin', password: 'kongAdmin2026!' },
  // Yeni kullanıcı eklemek için:
  // { username: 'yeni_kullanici', password: 'sifre123' },
];
// ============================================

// Config dosyasını kontrol et
if (!fs.existsSync(configPath)) {
  console.error('ERROR: public/config.json bulunamadı!');
  console.error('       config.example.json dosyasını config.json olarak kopyala.');
  process.exit(1);
}

// Config'i oku
const config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
const secret = config.auth.secret;

// Secret key kontrolü
if (secret.includes('CHANGE') || secret.length < 20) {
  console.error('ERROR: Lütfen config.json\'daki secret key\'i değiştir!');
  console.error('       Minimum 32 karakter önerilir.');
  process.exit(1);
}

// Encrypt users
const encrypted = CryptoJS.AES.encrypt(JSON.stringify(users), secret).toString();

// Config'i güncelle
config.auth.encryptedUsers = encrypted;
fs.writeFileSync(configPath, JSON.stringify(config, null, 2));

console.log('');
console.log('✓ Kullanıcılar başarıyla şifrelendi!');
console.log('');
console.log('Şifrelenmiş değer:', encrypted.substring(0, 40) + '...');
console.log('');
console.log('Kullanıcılar:');
users.forEach((u) => console.log(`  • ${u.username}`));
console.log('');
