import { auth } from '@wix/essentials';
import { items } from '@wix/data';
import { defaultContent } from './defaults';
import { cleanContent, SECTIONS, type SiteContent } from './schema';

/**
 * Saved content lives in one Wix Data collection. Every publish adds a row holding the whole
 * site's content, and the newest row is what the site shows. Older rows are the history.
 * The collection is admin-only, so reads and writes are elevated and stay on the server.
 */
export const COLLECTION = 'site-content';

export interface Version {
	id: string;
	savedAt: string;
	savedBy: string;
}
export interface SavedContent extends Version {
	content: SiteContent;
}

interface Store {
	latest(): Promise<SavedContent | null>;
	get(id: string): Promise<SavedContent | null>;
	list(limit: number): Promise<Version[]>;
	add(content: SiteContent, savedBy: string): Promise<Version>;
}

const version = (row: Record<string, any>): Version => ({
	id: row._id,
	savedAt: new Date(row._createdDate).toISOString(),
	savedBy: row.savedBy ?? '',
});

const wixStore: Store = {
	async latest() {
		const { items: rows } = await auth
			.elevate(items.query)(COLLECTION)
			.descending('_createdDate')
			.limit(1)
			.find({ consistentRead: true });
		return rows[0] ? { ...version(rows[0]), content: rows[0].content } : null;
	},
	async get(id) {
		const row = await auth.elevate(items.get)(COLLECTION, id);
		return row ? { ...version(row), content: row.content } : null;
	},
	async list(limit) {
		const { items: rows } = await auth
			.elevate(items.query)(COLLECTION)
			.fields('_id', '_createdDate', 'savedBy')
			.descending('_createdDate')
			.limit(limit)
			.find({ consistentRead: true });
		return rows.map(version);
	},
	async add(content, savedBy) {
		return version(await auth.elevate(items.insert)(COLLECTION, { content, savedBy }));
	},
};

/** In-memory stand-in for local work (EDITOR_LOCAL=1), so testing never touches the live site. */
const localRows: SavedContent[] = [];
const localStore: Store = {
	latest: async () => localRows.at(-1) ?? null,
	get: async (id) => localRows.find((row) => row.id === id) ?? null,
	list: async (limit) =>
		localRows.slice(-limit).reverse().map(({ id, savedAt, savedBy }) => ({ id, savedAt, savedBy })),
	async add(content, savedBy) {
		const row = { id: crypto.randomUUID(), savedAt: new Date().toISOString(), savedBy, content };
		localRows.push(row);
		return { id: row.id, savedAt: row.savedAt, savedBy };
	},
};

/** Never true in a build: `import.meta.env.DEV` is replaced with `false`. */
export const isLocal = import.meta.env.DEV && process.env.EDITOR_LOCAL === '1';
export const store: Store = isLocal ? localStore : wixStore;

/** Fills in anything a saved version predates, so adding a field later can't break the page. */
function complete(saved: SiteContent, defaults: SiteContent): SiteContent {
	const merged = Object.fromEntries(
		SECTIONS.map(({ key }) => [key, { ...defaults[key], ...(saved as Partial<SiteContent>)[key] }]),
	);
	return cleanContent(merged).content;
}

/** What the editor opens with. Throws if saved content can't be read, so it is never overwritten. */
export async function contentForEditor(): Promise<{ content: SiteContent; id: string | null }> {
	const [saved, defaults] = await Promise.all([store.latest(), defaultContent()]);
	return saved ? { content: complete(saved.content, defaults), id: saved.id } : { content: defaults, id: null };
}

let lastGood: SiteContent | null = null;

/** What visitors see. Falls back to the last good copy, then the repo files, if Wix Data is down. */
export async function contentForSite(): Promise<SiteContent> {
	try {
		lastGood = (await contentForEditor()).content;
		return lastGood;
	} catch (err) {
		console.error('Failed to load saved content', err);
		return lastGood ?? (await defaultContent());
	}
}

/** An older version, ready to load into the editor. */
export async function versionForEditor(id: string): Promise<SiteContent | null> {
	const [saved, defaults] = await Promise.all([store.get(id), defaultContent()]);
	return saved && complete(saved.content, defaults);
}
