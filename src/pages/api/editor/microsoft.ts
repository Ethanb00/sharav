import type { APIRoute } from 'astro';
import { grantEditorSession } from '../../../lib/editor-auth';
import { microsoftEmail, microsoftEnabled, microsoftSignInUrl } from '../../../lib/microsoft-sign-in';

export const prerender = false;

/** Sends the browser to Microsoft. */
export const GET: APIRoute = (context) => context.redirect(microsoftEnabled ? microsoftSignInUrl(context) : '/edit');

/** Microsoft posts the answer back here. */
export const POST: APIRoute = async (context) => {
	let allowed = false;
	try {
		const email = await microsoftEmail(context);
		allowed = email !== null && (await grantEditorSession(context, email));
	} catch (err) {
		console.error('Microsoft sign-in failed', err);
	}
	return context.redirect(allowed ? '/edit' : '/edit?denied=microsoft', 303);
};
