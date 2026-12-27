import type { APIRoute } from 'astro';
import { cleanContent } from '../../../lib/content/schema';
import { store, versionForEditor } from '../../../lib/content/store';
import { editorEmail, json, signInAgain } from '../../../lib/editor-auth';

export const prerender = false;

/** Without `id`: the list of past versions. With `id`: that version's content. */
export const GET: APIRoute = async (context) => {
	if (!(await editorEmail(context))) return signInAgain();
	const id = context.url.searchParams.get('id');
	try {
		if (!id) return json(200, { versions: await store.list(50) });
		const content = await versionForEditor(id);
		return content ? json(200, { content }) : json(404, { error: 'That version is gone.' });
	} catch (err) {
		console.error('Loading versions failed', err);
		return json(500, { error: "Couldn't load past versions. Try again in a minute." });
	}
};

/** Publishes. `basedOn` is the version the edits started from, so two devices can't silently clash. */
export const POST: APIRoute = async (context) => {
	const email = await editorEmail(context);
	if (!email) return signInAgain();
	if (!context.request.headers.get('content-type')?.startsWith('application/json')) {
		return json(415, { error: 'Expected JSON.' });
	}

	const body = await context.request.json().catch(() => null);
	if (!body?.content) return json(400, { error: 'Nothing to publish.' });
	const { content, problems } = cleanContent(body.content);
	if (problems.length) return json(422, { error: problems[0], problems });

	try {
		const latest = await store.latest();
		if ((latest?.id ?? null) !== (body.basedOn ?? null) && !body.replace) {
			return json(409, { error: 'The site was changed from another device since you opened this.' });
		}
		return json(200, { id: (await store.add(content, email)).id, content });
	} catch (err) {
		console.error('Publishing failed', err);
		return json(500, { error: "Couldn't publish. Your edits are still here, so try again in a minute." });
	}
};
