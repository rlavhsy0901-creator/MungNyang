import { createServer } from 'node:http';

const route = '/api/profile-photo';
const apiKey = process.env.OPENAI_API_KEY;
const allowedOrigin = process.env.PROFILE_PHOTO_WEB_ORIGIN;
const maxRequestBytes = 8 * 1024 * 1024;
const maxOutputBytes = 900 * 1024;
const base64Pattern = /^[A-Za-z0-9+/]+={0,2}$/;
const imageFormats = {
  '/9j/': ['image/jpeg', 'photo.jpg'],
  iVBORw0KGgo: ['image/png', 'photo.png'],
  UklGR: ['image/webp', 'photo.webp'],
};
let generating = false;

function reply(response, status, body) {
  response.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  response.end(JSON.stringify(body));
}

createServer(async (request, response) => {
  if (request.url !== route) return reply(response, 404, { error: 'NOT_FOUND' });
  const origin = request.headers.origin;
  if (origin && origin !== allowedOrigin) return reply(response, 403, { error: 'ORIGIN_NOT_ALLOWED' });
  if (origin) response.setHeader('Access-Control-Allow-Origin', origin);
  if (request.method === 'OPTIONS') {
    response.writeHead(204, {
      'Access-Control-Allow-Methods': 'POST',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    return response.end();
  }
  if (request.method !== 'POST') return reply(response, 405, { error: 'METHOD_NOT_ALLOWED' });
  if (!apiKey) return reply(response, 503, { error: 'GENERATION_UNAVAILABLE' });
  if (generating) return reply(response, 429, { error: 'GENERATION_BUSY' });
  if (request.headers['content-type'] !== 'application/json') {
    return reply(response, 415, { error: 'INVALID_IMAGE' });
  }

  generating = true;
  try {
    const chunks = [];
    let length = 0;
    for await (const chunk of request) {
      length += chunk.length;
      if (length > maxRequestBytes) {
        reply(response, 413, { error: 'IMAGE_TOO_LARGE' });
        return;
      }
      chunks.push(chunk);
    }

    let image;
    try {
      ({ image } = JSON.parse(Buffer.concat(chunks).toString('utf8')));
    } catch {
      return reply(response, 400, { error: 'INVALID_IMAGE' });
    }
    const format = typeof image === 'string' &&
      Object.keys(imageFormats).find((signature) => image.startsWith(signature));
    if (!format || image.length % 4 !== 0 || !base64Pattern.test(image)) {
      return reply(response, 400, { error: 'INVALID_IMAGE' });
    }
    const [type, filename] = imageFormats[format];
    const form = new FormData();
    form.set('image', new Blob([Buffer.from(image, 'base64')], { type }), filename);
    form.set('model', 'gpt-image-1');
    form.set('prompt',
      'Edit the supplied photo into a realistic square pet profile portrait. Preserve the same animal, facial proportions, eye color, fur color and distinctive markings. Center the face and shoulders with generous space around the ears for cropping, use soft natural light and a simple warm neutral background. Remove distracting background objects. Do not add text, frames, costumes or accessories.');
    form.set('size', '1024x1024');
    form.set('quality', 'medium');
    form.set('output_format', 'jpeg');
    form.set('output_compression', '75');
    const upstream = await fetch('https://api.openai.com/v1/images/edits', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}` },
      body: form,
      signal: AbortSignal.timeout(150_000),
    });
    if (!upstream.ok) {
      console.error('Profile image edit failed with status', upstream.status);
      return reply(response, 502, { error: 'GENERATION_FAILED' });
    }
    const result = await upstream.json();
    const photo = result?.data?.[0]?.b64_json;
    if (typeof photo !== 'string' || !photo.startsWith('/9j/') ||
        photo.length > maxOutputBytes * 4 / 3 || !base64Pattern.test(photo)) {
      return reply(response, 502, { error: 'GENERATION_FAILED' });
    }
    return reply(response, 200, { photo: `data:image/jpeg;base64,${photo}` });
  } catch {
    if (!response.headersSent) reply(response, 502, { error: 'GENERATION_FAILED' });
  } finally {
    generating = false;
  }
}).listen(Number(process.env.PROFILE_PHOTO_PORT || 3001), process.env.PROFILE_PHOTO_HOST || '127.0.0.1');
