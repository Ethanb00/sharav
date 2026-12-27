import type { APIContext } from 'astro';
import { WIX_CLIENT_SECRET, EDITOR_EMAILS } from 'astro:env/server';
import { members } from '@wix/members';
import { isLocal } from './content/store';

/**
 * Who can use the editor. Sign-in itself is Microsoft (see microsoft-sign-in.ts) or Wix's member
 * login; after it, the person's verified email is checked against EDITOR_EMAILS and the editor sets its own signed cookie, which lasts
 * long enough that the phone app isn't asking for a password every time it opens.
 */
const COOKIE = 'sharavEditor';
const DAYS = 60;

const allowed = () => EDITOR_EMAILS.split(',').map((email) => email.trim().toLowerCase());

const encode = (bytes: Uint8Array) =>
	btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const decode = (text: string) =>
	Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (char) => char.charCodeAt(0));

const utf8 = new TextEncoder();

function signingKey() {
	// The prefix keeps this key separate from any other use of the client secret.
	const secret = utf8.encode(`sharav-editor-session:${WIX_CLIENT_SECRET}`);
	return crypto.subtle.importKey('raw', secret, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

/** The signed-in editor's email, or null. */
export async function editorEmail({ cookies }: Pick<APIContext, 'cookies'>): Promise<string | null> {
	if (isLocal) return 'local@example.com';
	const [payload, signature] = (cookies.get(COOKIE)?.value ?? '').split('.');
	if (!payload || !signature) return null;
	try {
		const valid = await crypto.subtle.verify('HMAC', await signingKey(), decode(signature), utf8.encode(payload));
		if (!valid) return null;
		const { email, expires } = JSON.parse(new TextDecoder().decode(decode(payload)));
		return expires > Date.now() && allowed().includes(email) ? email : null;
	} catch {
		return null;
	}
}

/** Turns a finished Wix login into an editor session. Returns false if this person isn't allowed. */
export async function startEditorSession({ cookies }: Pick<APIContext, 'cookies'>): Promise<boolean> {
	let email = '';
	try {
		const { member } = await members.getCurrentMember({ fieldsets: ['FULL'] });
		// Anyone can sign up on the site with any address, so an unverified one proves nothing.
		if (member?.loginEmailVerified && member.status === 'APPROVED') email = (member.loginEmail ?? '').toLowerCase();
	} catch {
		return false; // not logged in
	}
	return grantEditorSession({ cookies }, email);
}

/** Sets the editor cookie for an email that sign-in has already proven. */
export async function grantEditorSession({ cookies }: Pick<APIContext, 'cookies'>, provenEmail: string): Promise<boolean> {
	const email = provenEmail.toLowerCase();
	if (!email || !allowed().includes(email)) return false;

	const maxAge = DAYS * 24 * 60 * 60;
	const payload = encode(utf8.encode(JSON.stringify({ email, expires: Date.now() + maxAge * 1000 })));
	const signature = await crypto.subtle.sign('HMAC', await signingKey(), utf8.encode(payload));
	cookies.set(COOKIE, `${payload}.${encode(new Uint8Array(signature))}`, {
		path: '/',
		httpOnly: true,
		secure: true,
		sameSite: 'lax',
		maxAge,
	});
	return true;
}

export function endEditorSession({ cookies }: Pick<APIContext, 'cookies'>) {
	cookies.delete(COOKIE, { path: '/', httpOnly: true, secure: true, sameSite: 'lax' });
}

export const json = (status: number, body: unknown) =>
	new Response(JSON.stringify(body), {
		status,
		headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
	});

export const signInAgain = () => json(401, { error: 'You were signed out. Sign in again to keep going.' });
