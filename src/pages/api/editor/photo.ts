import type { APIRoute } from 'astro';
import { auth } from '@wix/essentials';
import { files } from '@wix/media';
import { isLocal } from '../../../lib/content/store';
import { editorEmail, json, signInAgain } from '../../../lib/editor-auth';

export const prerender = false;

const TYPES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const MAX_BYTES = 10 * 1024 * 1024;

/** Adds a photo to the Wix Media Manager and returns the id string the content stores. */
export const POST: APIRoute = async (context) => {
	if (!(await editorEmail(context))) return signInAgain();
	const type = context.request.headers.get('content-type') ?? '';
	if (!TYPES[type]) return json(415, { error: 'Use a JPG, PNG, or WebP photo.' });
	const photo = await context.request.arrayBuffer();
	if (!photo.byteLength || photo.byteLength > MAX_BYTES) return json(413, { error: 'That photo is too big.' });
	if (isLocal) return json(200, { image: '/images/photo-ethan.jpg' });

	try {
		const fileName = `sharav-${Date.now()}.${TYPES[type]}`;
		const { uploadUrl } = await auth.elevate(files.generateFileUploadUrl)(type, { fileName });
		const response = await fetch(uploadUrl!, { method: 'PUT', headers: { 'Content-Type': type }, body: photo });
		if (!response.ok) throw new Error(`Wix Media answered ${response.status}`);
		const { file } = await response.json();
		const { width, height } = file.media.image.image;
		await untilReady(file.url);
		return json(200, { image: `wix:image://v1/${file.id}/${fileName}#originWidth=${width}&originHeight=${height}` });
	} catch (err) {
		console.error('Photo upload failed', err);
		return json(500, { error: "Couldn't upload that photo. Try again." });
	}
};

/** Wix needs a moment to process an upload before the photo can be shown. */
async function untilReady(url: string) {
	for (let attempt = 0; attempt < 8; attempt++) {
		if ((await fetch(url, { method: 'HEAD' })).ok) return;
		await new Promise((resolve) => setTimeout(resolve, 700));
	}
}
