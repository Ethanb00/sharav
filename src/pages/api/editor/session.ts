import type { APIRoute } from 'astro';
import { endEditorSession, json, startEditorSession } from '../../../lib/editor-auth';

export const prerender = false;

/** Wix login returns here. */
export const GET: APIRoute = async (context) =>
	context.redirect((await startEditorSession(context)) ? '/edit' : '/edit?denied=1');

/** Signs out of the editor. */
export const DELETE: APIRoute = async (context) => {
	endEditorSession(context);
	return json(200, {});
};
