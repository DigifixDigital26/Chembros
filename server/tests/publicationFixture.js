import express from 'express';
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { once } from 'node:events';
import jwt from 'jsonwebtoken';
import { PGlite } from '@electric-sql/pglite';
import { validateEnv } from '../config/env.js';
import connectDB from '../config/db.js';
import adminRepository from '../repositories/adminRepository.js';
import { JWT_AUDIENCE, JWT_ISSUER } from '../middleware/authMiddleware.js';
import { createApp } from '../app.js';

export async function listen(app) {
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return { url: 'http://127.0.0.1:' + server.address().port, close: () => server.close() };
}

// Minimal PostgREST transport for the Supabase SDK. SQL, constraints and time comparisons run in PostgreSQL.
export async function fixture() {
  const db = new PGlite();
  await db.exec('CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;');
  const sql = readFileSync(new URL('../supabase/migrations/20261231_publications.sql', import.meta.url), 'utf8');
  await db.exec(sql);
  await db.exec(sql);
  const rest = express();
  rest.use(express.json());
  rest.get('/rest/v1/Category', (_req, res) => res.json([]));
  rest.all('/rest/v1/Publication', async (req, res) => {
    const params = [];
    function column(key) {
      if (!/^[a-zA-Z]+$/.test(key)) throw new Error('Unexpected column');
      return '"' + key + '"';
    }
    const bind = (value) => '$' + params.push(value);
    const { select, order, offset, limit, ...filters } = req.query;
    const fields = select === '*' ? '*' : select.split(',').map(column).join(',');
    const where = Object.entries(filters)
      .map(
        ([k, expr]) => column(k) + (expr.startsWith('lte.') ? '<=' : '=') + bind(expr.slice(expr.indexOf('.') + 1))
      )
      .join(' AND ');
    const keys = Object.keys(req.body || {});
    const table = '"Publication"';
    const statement = {
      GET: () => 'select ' + fields + ' from ' + table,
      POST: () =>
        'insert into ' + table + ' (' + keys.map(column) + ') values (' + keys.map((k) => bind(req.body[k])) + ')',
      PATCH: () => 'update ' + table + ' set ' + keys.map((k) => column(k) + '=' + bind(req.body[k])),
      DELETE: () => 'delete from ' + table
    }[req.method]();
    const sort = order
      ? ' order by ' +
        order.split(',').map((item) => column(item.split('.')[0]) + (item.endsWith('.desc') ? ' desc' : ' asc'))
      : '';
    const suffix =
      req.method === 'GET'
        ? sort + (limit ? ' limit ' + Number(limit) + ' offset ' + Number(offset || 0) : '')
        : ' returning *';
    try {
      const { rows } = await db.query(statement + (where ? ' where ' + where : '') + suffix, params);
      res.json(rows);
    } catch (err) {
      res.status(400).json({ code: err.code, message: err.message });
    }
  });
  const transport = await listen(rest);
  const secret = randomBytes(32).toString('hex');
  Object.assign(process.env, {
    NODE_ENV: 'test',
    SUPABASE_URL: transport.url,
    SUPABASE_SECRET_KEY: 'local-only',
    JWT_SECRET: secret,
    CLIENT_URL: 'http://127.0.0.1:5183',
    ADMIN_URL: 'http://127.0.0.1:5184',
    SERVE_CLIENT_DIST: 'false'
  });
  validateEnv({ forceReload: true });
  await connectDB();
  const original = adminRepository.findById;
  adminRepository.findById = async (id) => ({
    id,
    name: 'Test editor',
    email: 'editor@example.test',
    isActive: true,
    role: id === 1 ? 'admin' : 'reader',
    tokenVersion: 1
  });
  const token = (id) =>
    jwt.sign({ id, tokenVersion: 1 }, secret, { issuer: JWT_ISSUER, audience: JWT_AUDIENCE, expiresIn: '15m' });
  const api = await listen(createApp());
  return {
    url: api.url,
    token,
    db,
    async close() {
      adminRepository.findById = original;
      api.close();
      transport.close();
      await db.close();
    }
  };
}
