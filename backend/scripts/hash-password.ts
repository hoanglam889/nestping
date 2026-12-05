/**
 * Hash mật khẩu đang lưu dạng plaintext trong bảng `nestping.users` bằng bcrypt.
 *
 * Chạy: npm run hash-password
 * (mật khẩu đã ở dạng bcrypt hash sẽ được bỏ qua)
 */
import dotenv from 'dotenv';
import { resolve } from 'node:path';
import * as bcrypt from 'bcrypt';
import { createConnection } from 'mysql2/promise';

dotenv.config({ path: resolve(__dirname, '../.env') });
dotenv.config({ path: resolve(__dirname, '../../.env') });

interface UserRow {
  id: string;
  email: string;
  password: string;
}

const BCRYPT_SALT_ROUNDS = 10;
const DB_SCHEMA = 'nestping';

async function main() {
  const connection = await createConnection({
    host: process.env.DB_HOST ?? '127.0.0.1',
    port: Number(process.env.DB_PORT ?? 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  });

  const [rows] = (await connection.query(
    'SELECT id, email, password FROM ??.??',
    [DB_SCHEMA, 'users'],
  )) as [UserRow[], unknown];

  for (const row of rows) {
    if (typeof row.password === 'string' && row.password.startsWith('$2')) {
      console.log(`- ${row.email}: đã là bcrypt hash, bỏ qua.`);
      continue;
    }

    const hash = await bcrypt.hash(row.password, BCRYPT_SALT_ROUNDS);
    await connection.query('UPDATE ??.?? SET password = ? WHERE id = ?', [
      DB_SCHEMA,
      'users',
      hash,
      row.id,
    ]);
    console.log(`- ${row.email}: đã hash mật khẩu.`);
  }

  await connection.end();
  console.log('Hoàn tất.');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
