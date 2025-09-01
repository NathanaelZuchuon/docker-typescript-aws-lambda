import type { Context } from 'aws-lambda';
import { getPool } from '../../shared/src/db';
import type { InputPayload, User } from '../../shared/src/type';

type AnyEvent = any;

function normalizeInput(event: AnyEvent): InputPayload {
  // Step Functions peut passer un objet JSON directement.
  // API Gateway peut passer un body stringifié.
  if (event && typeof event.body === 'string') {
    return JSON.parse(event.body);
  }
  return event as InputPayload;
}

export const handler = async (event: AnyEvent, _ctx: Context) => {
  try {
    const input = normalizeInput(event);
    const u = (input?.user || {}) as User;

    if (!u.id || !u.name || !u.email) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: 'user.id, user.name, user.email requis' }),
      };
    }

    const pool = getPool();
    const q =
      'INSERT INTO users(id, name, email) VALUES($1, $2, $3) RETURNING id, name, email';
    const res = await pool.query(q, [u.id, u.name, u.email]);

    return {
      statusCode: 201,
      body: JSON.stringify({ user: res.rows[0] }),
    };
  } catch (err: any) {
    console.error('create error:', err);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: err?.message || 'Internal error' }),
    };
  }
};

