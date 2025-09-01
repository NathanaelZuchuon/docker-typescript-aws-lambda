import type { Context } from 'aws-lambda';
import { getPool } from '../../shared/src/db';
import type { InputPayload, User } from '../../shared/src/types';

type AnyEvent = any;

function normalizeInput(event: AnyEvent): InputPayload {
  if (event && typeof event.body === 'string') {
    return JSON.parse(event.body);
  }
  return event as InputPayload;
}

export const handler = async (event: AnyEvent, _ctx: Context) => {
  try {
    const input = normalizeInput(event);
    const pool = getPool();
        const u = input.user as User;
    const q = `UPDATE users SET name=$2, email=$3 WHERE id=$1 RETURNING id, name, email`;
    const result = await pool.query(q, [u.id, u.name, u.email]);
    if (result.rowCount === 0) {
      return { statusCode: 404, body: JSON.stringify({ message: 'User not found' }) };
    }
    return { statusCode: 200, body: JSON.stringify({ user: result.rows[0] }) };

  } catch (err: any) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: err.message || 'Internal error' }),
    };
  }
};
