import { withTransaction } from '@auragrid/shared';
import { pool } from '../db/pool';

export interface AddressInput {
  line1: string;
  line2: string;
  city: string;
  state: string;
  pincode: string;
  phone: string;
  is_default: boolean;
}

const COLS = 'id, line1, line2, city, state, pincode, phone, is_default';

export const getPhone = async (userId: string): Promise<string | null> =>
  (await pool.query('SELECT phone FROM users.profiles WHERE user_id = $1', [userId])).rows[0]?.phone ?? null;

export const setPhone = (userId: string, phone: string | null) =>
  pool.query(
    `INSERT INTO users.profiles (user_id, phone) VALUES ($1,$2)
     ON CONFLICT (user_id) DO UPDATE SET phone = $2, updated_at = now()`,
    [userId, phone],
  );

export async function listAddresses(userId: string, page: number, limit: number) {
  const rows = await pool.query(
    `SELECT ${COLS} FROM users.addresses WHERE user_id = $1 ORDER BY is_default DESC, created_at DESC LIMIT $2 OFFSET $3`,
    [userId, limit, (page - 1) * limit],
  );
  const total = await pool.query('SELECT count(*)::int AS n FROM users.addresses WHERE user_id = $1', [userId]);
  return { rows: rows.rows, total: total.rows[0].n as number };
}

export const findAddress = async (userId: string, id: string) =>
  (await pool.query(`SELECT ${COLS} FROM users.addresses WHERE id = $1 AND user_id = $2`, [id, userId])).rows[0];

/** Creates (id undefined) or updates an address, keeping exactly one default per user. */
export function saveAddress(userId: string, a: AddressInput, id?: string) {
  return withTransaction(pool, async (db) => {
    await db.query('SELECT pg_advisory_xact_lock(hashtext($1))', [userId]);
    const others = await db.query(
      'SELECT count(*)::int AS n FROM users.addresses WHERE user_id = $1 AND is_default AND id IS DISTINCT FROM $2',
      [userId, id ?? null],
    );
    const isDefault = a.is_default || others.rows[0].n === 0;
    if (isDefault) await db.query('UPDATE users.addresses SET is_default = false WHERE user_id = $1', [userId]);
    const values = [userId, a.line1, a.line2, a.city, a.state, a.pincode, a.phone, isDefault];
    const res = id
      ? await db.query(
          `UPDATE users.addresses SET line1=$2, line2=$3, city=$4, state=$5, pincode=$6, phone=$7, is_default=$8
           WHERE user_id=$1 AND id=$9 RETURNING ${COLS}`,
          [...values, id],
        )
      : await db.query(
          `INSERT INTO users.addresses (user_id, line1, line2, city, state, pincode, phone, is_default)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING ${COLS}`,
          values,
        );
    return res.rows[0];
  });
}

export async function deleteAddress(userId: string, id: string): Promise<boolean> {
  return withTransaction(pool, async (db) => {
    await db.query('SELECT pg_advisory_xact_lock(hashtext($1))', [userId]);
    const res = await db.query('DELETE FROM users.addresses WHERE id=$1 AND user_id=$2 RETURNING is_default', [
      id,
      userId,
    ]);
    if (res.rows[0]?.is_default) {
      await db.query(
        `UPDATE users.addresses SET is_default = true WHERE id =
         (SELECT id FROM users.addresses WHERE user_id=$1 ORDER BY created_at DESC LIMIT 1)`,
        [userId],
      );
    }
    return !!res.rowCount;
  });
}
