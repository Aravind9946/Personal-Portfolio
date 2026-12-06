import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { errorHandler, HttpError, notFound } from './errors';
import { type ValidatedInput, validate } from './validate';

const itemSchema = z.object({ name: z.string().min(1), count: z.number().int().positive() });
const listQuery = z.object({ limit: z.coerce.number().int().max(50).default(20) });
const idParams = z.object({ id: z.uuid() });

/** A small app using the same middleware as the real one. */
function buildApp() {
  const app = express();
  app.use(express.json());
  app.post(
    '/items/:id',
    validate({ body: itemSchema, query: listQuery, params: idParams }),
    (_req, res: express.Response<unknown, ValidatedInput>) => {
      res.json(res.locals.input);
    },
  );
  app.get('/teapot', () => {
    throw new HttpError(418, 'TEAPOT', 'Short and stout.');
  });
  app.get('/boom', () => {
    throw new Error('database password is hunter2');
  });
  app.use(notFound);
  app.use(errorHandler);
  return app;
}

const id = '6f1f3c39-5c52-4b0b-9a43-1f0a8f3c2a11';

describe('validate()', () => {
  it('passes parsed values on and drops unknown keys', async () => {
    const res = await request(buildApp())
      .post(`/items/${id}?limit=5`)
      .send({ name: 'Node.js', count: 1, isAdmin: true });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      body: { name: 'Node.js', count: 1 },
      query: { limit: 5 },
      params: { id },
    });
  });

  it('returns 400 with every bad field listed', async () => {
    const res = await request(buildApp())
      .post('/items/not-a-uuid?limit=500')
      .send({ name: '', count: 1.5 });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_FAILED');
    expect(res.body.error.message).toBe('Some fields are not valid.');
    expect(Object.keys(res.body.error.fields).sort()).toEqual([
      'count',
      'name',
      'params.id',
      'query.limit',
    ]);
  });
});

describe('errorHandler', () => {
  it('uses the status and code of an HttpError', async () => {
    const res = await request(buildApp()).get('/teapot');
    expect(res.status).toBe(418);
    expect(res.body).toEqual({ error: { code: 'TEAPOT', message: 'Short and stout.' } });
  });

  it('hides the details of unexpected errors', async () => {
    const res = await request(buildApp()).get('/boom');
    expect(res.status).toBe(500);
    expect(res.body).toEqual({
      error: { code: 'INTERNAL_ERROR', message: 'Something went wrong. Please try again.' },
    });
    expect(res.text).not.toContain('hunter2');
  });
});
