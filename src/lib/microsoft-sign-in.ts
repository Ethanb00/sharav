import type { APIContext } from 'astro';
import { MICROSOFT_CLIENT_ID, MICROSOFT_EDITORS, MICROSOFT_TENANT_ID } from 'astro:env/server';
import { createRemoteJWKSet, jwtVerify } from 'jose';

/**
 * Sign-in with a Sharav Microsoft 365 account, using OpenID Connect. Microsoft posts back a signed
 * ID token, so there is no client secret to store or renew. Setup is described in the README.
 */
const COOKIE = 'sharavMicrosoft';
// Microsoft's answer is a cross-site POST, which only carries SameSite=None cookies.
const COOKIE_OPTIONS = { path: '/api/editor/microsoft', httpOnly: true, secure: true, sameSite: 'none' } as const;

export const microsoftEnabled = Boolean(MICROSOFT_TENANT_ID && MICROSOFT_CLIENT_ID && MICROSOFT_EDITORS);

const authority = `https://login.microsoftonline.com/${MICROSOFT_TENANT_ID}`;
const keys = microsoftEnabled ? createRemoteJWKSet(new URL(`${authority}/discovery/v2.0/keys`)) : null;

/** Behind Wix's proxy the request can look like http, but Microsoft needs the exact public address. */
function returnAddress(url: URL): string {
	const address = new URL('/api/editor/microsoft', url);
	if (address.hostname !== 'localhost') address.protocol = 'https:';
	return address.href;
}

/** Remembers a one-time state and nonce in this browser, and returns Microsoft's sign-in address. */
export function microsoftSignInUrl({ cookies, url }: Pick<APIContext, 'cookies' | 'url'>): string {
	const state = crypto.randomUUID();
	const nonce = crypto.randomUUID();
	cookies.set(COOKIE, `${state}.${nonce}`, { ...COOKIE_OPTIONS, maxAge: 15 * 60 });
	return `${authority}/oauth2/v2.0/authorize?${new URLSearchParams({
		client_id: MICROSOFT_CLIENT_ID!,
		response_type: 'id_token',
		response_mode: 'form_post',
		redirect_uri: returnAddress(url),
		scope: 'openid profile',
		prompt: 'select_account',
		state,
		nonce,
	})}`;
}

/** Checks Microsoft's answer. Returns the editor's email, or null if this account isn't an editor. */
export async function microsoftEmail({ cookies, request }: Pick<APIContext, 'cookies' | 'request'>): Promise<string | null> {
	const [state, nonce] = (cookies.get(COOKIE)?.value ?? '').split('.');
	cookies.delete(COOKIE, COOKIE_OPTIONS);

	const form = await request.formData();
	const token = form.get('id_token');
	if (!keys || !state || !nonce || form.get('state') !== state || typeof token !== 'string') {
		console.error('Microsoft sign-in did not complete', form.get('error') ?? 'state mismatch');
		return null;
	}
	const { payload } = await jwtVerify(token, keys, {
		algorithms: ['RS256'],
		audience: MICROSOFT_CLIENT_ID,
		issuer: `${authority}/v2.0`,
		requiredClaims: ['exp', 'oid'],
	});
	if (payload.nonce !== nonce || payload.tid !== MICROSOFT_TENANT_ID) return null;

	// Matched on the account's permanent id. Microsoft warns that usernames and emails can change.
	const editors = MICROSOFT_EDITORS!.split(',').map((entry) => entry.trim().split('='));
	return editors.find(([id]) => id === payload.oid)?.[1] ?? null;
}
