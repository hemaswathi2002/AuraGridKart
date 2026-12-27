// Verifies image storage (MinIO or R2) the way the browser uses it: npm run check:storage
// Uploads one tiny image and deletes it again. Creates no users or orders.
// Set ADMIN_EMAIL / ADMIN_PASSWORD when the demo admin does not exist.
import { readFileSync } from 'node:fs';

const env = Object.fromEntries(
  readFileSync('.env', 'utf8').split(/\r?\n/).filter((l) => /^\w+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]),
);
const API = `http://localhost:${env.GATEWAY_PORT || 8080}/api/v1`;
const origin = env.CORS_ORIGIN.split(',')[0];
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');

const stop = (message) => {
  console.error(`FAIL  ${message}`);
  process.exit(1);
};
async function api(path, method, body, token) {
  const res = await fetch(API + path, {
    method,
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  if (!res.ok) stop(`${method} ${path}: ${json.error?.message}`);
  return json.data;
}

const { access_token: token } = await api('/auth/login', 'POST', {
  email: process.env.ADMIN_EMAIL ?? 'admin@auragrid.local',
  password: process.env.ADMIN_PASSWORD ?? 'Admin@123',
});
const signed = await api('/media/presign', 'POST', { file_name: 'check.png', file_type: 'image/png', file_size: png.length, folder: 'products' }, token);
console.log(`ok    presigned for ${new URL(signed.upload_url).host}`);

const preflight = await fetch(signed.upload_url, {
  method: 'OPTIONS',
  headers: { origin, 'access-control-request-method': 'PUT', 'access-control-request-headers': 'content-type' },
});
if (!preflight.ok || !preflight.headers.get('access-control-allow-origin')) {
  stop(`CORS does not allow uploads from ${origin} (HTTP ${preflight.status}). Add it to the bucket's AllowedOrigins.`);
}
console.log(`ok    CORS allows ${origin}`);

const put = await fetch(signed.upload_url, { method: 'PUT', headers: { 'content-type': 'image/png', origin }, body: png });
if (!put.ok) stop(`upload failed (HTTP ${put.status}), check the keys and bucket name: ${(await put.text()).slice(0, 300)}`);
console.log('ok    uploaded');

const read = await fetch(signed.public_url);
const readOk = read.ok && Buffer.from(await read.arrayBuffer()).equals(png);
await api('/media', 'DELETE', { key: signed.key }, token);
if (!readOk) stop(`cannot read ${signed.public_url} (HTTP ${read.status}). Enable public access and check S3_PUBLIC_URL.`);
console.log('ok    public read\nok    deleted\n\nStorage is working');
