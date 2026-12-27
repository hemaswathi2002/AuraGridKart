import { pool } from '../db/pool';

export interface UserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: 'customer' | 'admin';
  status: 'active' | 'blocked';
  created_at: Date;
}

const PUBLIC = 'id, name, email, role, status, created_at';
export type PublicUser = Omit<UserRow, 'password_hash'>;

export const findByEmail = async (email: string): Promise<UserRow | undefined> =>
  (await pool.query('SELECT * FROM auth.users WHERE email = $1', [email])).rows[0];

export const findById = async (id: string): Promise<PublicUser | undefined> =>
  (await pool.query(`SELECT ${PUBLIC} FROM auth.users WHERE id = $1`, [id])).rows[0];

export const insertUser = async (name: string, email: string, hash: string): Promise<PublicUser> =>
  (
    await pool.query(`INSERT INTO auth.users (name, email, password_hash) VALUES ($1,$2,$3) RETURNING ${PUBLIC}`, [
      name,
      email,
      hash,
    ])
  ).rows[0];

export const updateName = async (id: string, name: string): Promise<PublicUser | undefined> =>
  (await pool.query(`UPDATE auth.users SET name = $2 WHERE id = $1 RETURNING ${PUBLIC}`, [id, name])).rows[0];

export const updateStatus = async (id: string, status: string): Promise<PublicUser | undefined> =>
  (await pool.query(`UPDATE auth.users SET status = $2 WHERE id = $1 RETURNING ${PUBLIC}`, [id, status])).rows[0];

export async function listUsers(search: string | undefined, page: number, limit: number) {
  const like = search ? `%${search.replace(/[\\%_]/g, '\\$&')}%` : null;
  const where = '($1::text IS NULL OR name ILIKE $1 OR email ILIKE $1)';
  const rows = await pool.query(
    `SELECT ${PUBLIC} FROM auth.users WHERE ${where} ORDER BY created_at DESC LIMIT $2 OFFSET $3`,
    [like, limit, (page - 1) * limit],
  );
  const total = await pool.query(`SELECT count(*)::int AS n FROM auth.users WHERE ${where}`, [like]);
  return { rows: rows.rows as PublicUser[], total: total.rows[0].n as number };
}

export const saveRefreshToken = (jti: string, userId: string, expiresAt: Date) =>
  pool.query('INSERT INTO auth.refresh_tokens (jti, user_id, expires_at) VALUES ($1,$2,$3)', [jti, userId, expiresAt]);

export const isRefreshTokenActive = async (jti: string): Promise<boolean> =>
  !!(
    await pool.query(
      'SELECT 1 FROM auth.refresh_tokens WHERE jti = $1 AND revoked_at IS NULL AND expires_at > now()',
      [jti],
    )
  ).rowCount;

export const revokeAllTokens = (userId: string) =>
  pool.query('UPDATE auth.refresh_tokens SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL', [userId]);
