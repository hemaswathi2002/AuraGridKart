// End-to-end check of the v1 acceptance criteria against a running local stack: npm run smoke
// Creates test users and orders, so never point it at production.
import { existsSync, readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const env = existsSync('.env')
  ? Object.fromEntries(readFileSync('.env', 'utf8').split(/\r?\n/).filter((l) => /^\w+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]))
  : {};
const GATEWAY = `http://localhost:${env.GATEWAY_PORT || 8080}`;
const WEB = `http://localhost:${env.WEB_PORT || 5173}`;
const API = `${GATEWAY}/api/v1`;

let failures = 0;
async function check(name, fn) {
  try {
    await fn();
    console.log(`  ok    ${name}`);
  } catch (e) {
    failures++;
    console.log(`  FAIL  ${name}\n        ${e.message.split('\n').join('\n        ')}`);
  }
}
async function call(path, { token, method = 'GET', body, expect = 200 } = {}) {
  const res = await fetch(API + path, {
    method,
    headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json();
  assert.equal(res.status, expect, `${method} ${path} -> ${res.status} ${JSON.stringify(json.error ?? '')}`);
  return json.data !== undefined && !json.meta ? json.data : json;
}

const stamp = Date.now();
// Smallest valid PNG (1x1).
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
let admin, customer, rival, product, category, image, order, address;

const newAddress = { line1: '12 Test Street', city: 'Chennai', state: 'Tamil Nadu', pincode: '600001', phone: '9876543210' };
const login = async (email, password) => (await call('/auth/login', { method: 'POST', body: { email, password } })).access_token;
const stockOf = async (slug) => (await call(`/products/${slug}`)).stock;
const addAddress = (token) => call('/users/me/addresses', { token, method: 'POST', body: newAddress, expect: 201 });
const addToCart = (token, id, qty, expect = 201) => call('/cart/items', { token, method: 'POST', body: { product_id: id, qty }, expect });

await check('1 gateway health', async () => assert.equal((await (await fetch(`${GATEWAY}/health`)).json()).data.status, 'ok'));
await check('2 register, customer login, admin login', async () => {
  rival = (await call('/auth/register', { method: 'POST', body: { name: 'Smoke Test', email: `smoke${stamp}@example.test`, password: 'Password@123' }, expect: 201 })).access_token;
  customer = await login('customer@auragrid.local', 'Customer@123');
  admin = await login('admin@auragrid.local', 'Admin@123');
  assert.equal((await call('/auth/me', { token: admin })).role, 'admin');
  await call('/auth/register', { method: 'POST', body: { name: 'Again', email: 'customer@auragrid.local', password: 'Password@123' }, expect: 409 });
});
await check('3 seeded categories, products, detail and images', async () => {
  assert.equal((await call('/categories')).meta.total, 8);
  const list = await call('/products?limit=100');
  assert.ok(list.meta.total >= 50, `only ${list.meta.total} products`);
  const first = await call(`/products/${list.data[0].slug}`);
  assert.ok(first.images.length);
  const seeded = list.data.find((p) => p.image_url.startsWith('/placeholders/'));
  const img = await fetch(WEB + seeded.image_url);
  assert.equal(img.headers.get('content-type'), 'image/svg+xml');
});
await check('5 admin uploads an image and adds a product', async () => {
  const signed = await call('/media/presign', { token: admin, method: 'POST', body: { file_name: 'x.png', file_type: 'image/png', file_size: png.length, folder: 'products' } });
  image = signed;
  const put = await fetch(signed.upload_url, { method: 'PUT', headers: { 'content-type': 'image/png', origin: WEB }, body: png });
  assert.equal(put.status, 200, await put.text());
  assert.ok(put.headers.get('access-control-allow-origin'), 'storage did not send CORS headers');
  const got = await fetch(signed.public_url);
  assert.equal(got.status, 200, 'public URL is not readable');
  category = (await call('/categories')).data[0];
  product = await call('/admin/products', { token: admin, method: 'POST', expect: 201, body: { category_id: category.id, name: `Smoke Widget ${stamp}`, brand: 'Smoke', price: 10000, mrp: 20000, stock: 3, image_urls: [signed.public_url] } });
  assert.equal((await call(`/products?search=${stamp}`)).meta.total, 1);
});
await check('5b upload is locked to type and size', async () => {
  await call('/media/presign', { token: admin, method: 'POST', expect: 400, body: { file_name: 'x.gif', file_type: 'image/gif', file_size: 10, folder: 'products' } });
  await call('/media/presign', { token: admin, method: 'POST', expect: 400, body: { file_name: 'x.png', file_type: 'image/png', file_size: 6e6, folder: 'products' } });
  const s = await call('/media/presign', { token: admin, method: 'POST', body: { file_name: 'x.png', file_type: 'image/png', file_size: 10, folder: 'products' } });
  const put = await fetch(s.upload_url, { method: 'PUT', headers: { 'content-type': 'image/png' }, body: Buffer.alloc(500) });
  assert.equal(put.status, 403, 'a larger file than declared was accepted');
});
await check('4 cart -> COD order: stock drops, cart clears', async () => {
  await call('/cart', { token: customer, method: 'DELETE' });
  address = await addAddress(customer);
  await addToCart(customer, product.id, 4, 409);
  await addToCart(customer, product.id, 2);
  assert.equal((await call('/cart', { token: customer })).savings, 20000);
  order = await call('/orders', { token: customer, method: 'POST', body: { address_id: address.id, payment_method: 'COD' }, expect: 201 });
  assert.equal(order.total, 20000);
  assert.equal(await stockOf(product.slug), 1);
  assert.equal((await call('/cart', { token: customer })).items.length, 0);
  await call('/orders', { token: customer, method: 'POST', body: { address_id: address.id, payment_method: 'COD' }, expect: 422 });
});
await check('6 admin changes status, customer sees it', async () => {
  await call(`/admin/orders/${order.id}/status`, { token: admin, method: 'PATCH', body: { status: 'shipped' } });
  const seen = await call(`/orders/${order.id}`, { token: customer });
  assert.equal(seen.status, 'shipped');
  assert.equal(seen.history.length, 2);
  await call(`/orders/${order.id}/cancel`, { token: customer, method: 'POST', expect: 422 });
  await call(`/admin/orders/${order.id}/status`, { token: admin, method: 'PATCH', body: { status: 'placed' }, expect: 422 });
});
await check('access control', async () => {
  await call(`/orders/${order.id}`, { token: rival, expect: 404 });
  await call('/admin/orders', { token: customer, expect: 403 });
  await call('/cart', { expect: 401 });
  await call(`/internal/products/${product.id}`, { expect: 404 });
  await call('/admin/dashboard/stats', { token: admin });
  await call('/admin/users', { token: admin });
});
await check('two buyers, one unit left: exactly one order succeeds', async () => {
  const a = await addAddress(rival);
  await addToCart(customer, product.id, 1);
  await addToCart(rival, product.id, 1);
  const results = await Promise.all([[customer, address], [rival, a]].map(([token, ad]) =>
    fetch(`${API}/orders`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` }, body: JSON.stringify({ address_id: ad.id, payment_method: 'COD' }) })));
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
  assert.equal(await stockOf(product.slug), 0);
});
await check('mock payment: fail, retry, pay; cancel restores stock and refunds', async () => {
  await call('/cart', { token: rival, method: 'DELETE' });
  await call(`/admin/products/${product.id}/stock`, { token: admin, method: 'PATCH', body: { stock: 2 } });
  const a = (await call('/users/me/addresses', { token: rival })).data[0];
  await addToCart(rival, product.id, 2);
  const o = await call('/orders', { token: rival, method: 'POST', body: { address_id: a.id, payment_method: 'MOCK_UPI' }, expect: 201 });
  await call(`/admin/orders/${o.id}/status`, { token: admin, method: 'PATCH', body: { status: 'packed' }, expect: 422 });
  for (const status of ['failed', 'success']) {
    const p = await call('/payments/mock/initiate', { token: rival, method: 'POST', body: { order_id: o.id, method: 'MOCK_UPI' }, expect: 201 });
    await call('/payments/mock/confirm', { token: rival, method: 'POST', body: { payment_id: p.id, status } });
  }
  assert.equal((await call(`/orders/${o.id}`, { token: rival })).payment_status, 'paid');
  const cancelled = await call(`/orders/${o.id}/cancel`, { token: rival, method: 'POST' });
  assert.equal(cancelled.payment_status, 'refunded');
  assert.equal(await stockOf(product.slug), 2);
});
await check('7 deep links do not 404', async () => {
  for (const path of [`/products/${product.slug}`, '/orders', '/admin/products']) {
    const res = await fetch(WEB + path);
    assert.equal(res.status, 200, path);
    assert.match(await res.text(), /<div id="root">/);
  }
});
await check('cleanup: remove test product and image', async () => {
  await call(`/admin/products/${product.id}`, { token: admin, method: 'DELETE' });
  await call(`/products/${product.slug}`, { expect: 404 });
  await call('/media', { token: admin, method: 'DELETE', body: { key: image.key } });
});

console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
process.exit(failures ? 1 : 0);
