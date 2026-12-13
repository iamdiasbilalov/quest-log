/**
 * Служебные команды. Назначить администратора:
 *   npm run admin -w server -- user@example.com
 */
import { config } from './config.js';
import { openDb } from './db.js';
import { findUserByEmail, setBlocked, setRole } from './service.js';

const [cmd, email] = process.argv.slice(2);
if (cmd !== 'admin' || !email) {
  console.log('Использование: node dist/cli.js admin <email>');
  process.exit(1);
}
const db = openDb(config.dbPath);
const u = findUserByEmail(db, email.trim().toLowerCase());
if (!u) { console.log(`Пользователь ${email} не найден`); process.exit(1); }
setRole(db, u.id, 'admin');
setBlocked(db, u.id, false);
console.log(`${u.email} теперь администратор`);
db.close();
