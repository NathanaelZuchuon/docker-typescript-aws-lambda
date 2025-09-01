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
    const q = `DELETE FROM users WHERE id = $1 RETURNING id`;
    const result = await pool.query(q, [u.id]);
    if (result.rowCount === 0) {
      return { statusCode: 404, body: JSON.stringify({ message: 'User not found' }) };
    }
    return { statusCode: 200, body: JSON.stringify({ deleted: result.rows[0].id }) };

  } catch (err: any) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: err.message || 'Internal error' }),
    };
  }
};
