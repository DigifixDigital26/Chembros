import { test } from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { fixture } from './publicationFixture.js';
import { orderEvents, validatePublication, decodeCover } from '../services/publicationService.js';

const data = {
  title: 'Test story',
  slug: 'sample',
  summary: 'Test summary',
  body: '<p>Safe</p><script>bad()</script>',
  coverAlt: 'Lab',
  publishAt: '2025-03-01T00:00:00Z',
  status: 'draft'
};
const event = { ...data, startsAt: '2027-01-01T00:00:00Z', timeZone: 'Asia/Kolkata', venue: 'Delhi' };
test('dates, links, HTML, time zones, event ordering and upload checks', async () => {
  assert.equal(validatePublication('news', data).body, '<p>Safe</p>');
  for (const invalid of [
    { publishAt: '2025-02-30T10:00:00Z' },
    { timeZone: 'Fake/Place' },
    { endsAt: event.startsAt },
    { venue: '' },
    { onlineUrl: 'file:///a' },
    { registrationUrl: 'javascript:alert(1)' },
    { slug: 'Space slug' }
  ]) {
    assert.throws(() => validatePublication('events', { ...event, ...invalid }));
  }
  await assert.rejects(decodeCover({ buffer: Buffer.from('not a photo') }));
  const events = [
    { startsAt: '2024' },
    { startsAt: '2028' },
    { startsAt: '2025' },
    { startsAt: '2026', endsAt: '2028' }
  ];
  assert.deepEqual(
    orderEvents(events, Date.parse('2027')).map((n) => n.startsAt),
    ['2026', '2028', '2025', '2024']
  );
});
test('private API guards, per-kind uniqueness, visibility and private media', async (t) => {
  const fx = await fixture();
  t.after(() => fx.close());
  const base = fx.url + '/api/admin/publications/';
  const headers = (id) => ({
    cookie: 'chembros_admin_jwt=' + fx.token(id) + '; chembros_csrf_token=test',
    'x-csrf-token': 'test'
  });
  for (const method of ['GET', 'POST', 'PUT', 'DELETE']) {
    const url = base + 'news' + (['PUT', 'DELETE'].includes(method) ? '/1' : '');
    assert.equal((await fetch(url, { method })).status, 401);
    assert.equal((await fetch(url, { method, headers: headers(2) })).status, 403);
  }
  assert.equal(
    (await fetch(base + 'news', { method: 'POST', headers: { cookie: headers(1).cookie } })).status,
    403
  );
  const image = await sharp({ create: { width: 8, height: 8, channels: 3, background: 'red' } })
    .png()
    .toBuffer();
  for (const kind of ['news', 'events']) {
    const url = base + kind;
    const publicUrl = fx.url + '/api/publications/' + kind;
    const call = (method, path = '', body) => fetch(url + path, { method, headers: headers(1), body });
    const form = new FormData();
    for (const [key, value] of Object.entries(kind === 'news' ? data : event)) form.set(key, value);
    form.set('cover', new Blob([image], { type: 'image/png' }), 'photo.png');
    const created = await call('POST', '', form);
    assert.equal(created.status, 201);
    let { item } = await created.json();
    const path = '/' + item.id;

    try {
      assert.equal((await call('POST', '', form)).status, 409);
      assert.equal((await call('GET', path + '/cover')).status, 200);
      assert.equal((await fetch(url + path + '/cover')).status, 401);
      const check = async (visible) => {
        assert.equal((await (await fetch(publicUrl)).json()).items.length, Number(visible));
        for (const suffix of ['/sample', '/sample/cover'])
          assert.equal((await fetch(publicUrl + suffix)).status, visible ? 200 : 404);
      };
      await check(false);
      for (const [status, publishAt, visible] of [
        ['published', '2099-01-01T00:00:00Z', false],
        ['published', data.publishAt, true],
        ['draft', data.publishAt, false]
      ]) {
        form.delete('cover');
        form.set('updatedAt', item.updatedAt);
        form.set('status', status);
        form.set('publishAt', publishAt);
        const response = await call('PUT', path, form);
        assert.equal(response.status, 200);
        item = (await response.json()).item;
        await check(visible);
      }
    } finally {
      assert.equal((await call('DELETE', path)).status, 204);
    }
  }
});
