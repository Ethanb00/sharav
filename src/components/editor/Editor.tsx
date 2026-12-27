import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { cleanContent, SECTIONS, type Field, type Section, type SiteContent } from '../../lib/content/schema';
import { FieldInput, type ListTarget } from './fields';
import { Icon } from './icons';
import './editor.css';

const DRAFT_KEY = 'sharav-editor-draft';
const GROUPS = ['Everyday', 'Page text'] as const;

type Entry = Record<string, unknown>;
type Status = { kind: 'info' | 'error'; text: string; action?: { label: string; run: () => void } } | null;

interface Props {
	content: SiteContent;
	id: string | null;
	email: string;
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** The screen being shown, kept in the address so the phone's back button works. */
function useRoute() {
	const [hash, setHash] = useState(() => window.location.hash.slice(1));
	useEffect(() => {
		const update = () => {
			setHash(window.location.hash.slice(1));
			window.scrollTo(0, 0);
		};
		window.addEventListener('hashchange', update);
		return () => window.removeEventListener('hashchange', update);
	}, []);
	const [screen = '', listKey, index] = hash.split('/');
	return { screen, listKey, index: index === undefined ? undefined : Number(index) };
}

const go = (hash: string) => {
	window.location.hash = hash;
};

function readDraft(): { content: SiteContent; basedOn: string | null } | null {
	try {
		return JSON.parse(localStorage.getItem(DRAFT_KEY) ?? 'null');
	} catch {
		return null;
	}
}

async function api(url: string, options?: RequestInit) {
	let response: Response;
	try {
		response = await fetch(url, options);
	} catch {
		throw Object.assign(new Error("You're offline. Your edits are saved on this device."), { status: 0 });
	}
	const data = await response.json().catch(() => ({}));
	if (!response.ok) {
		throw Object.assign(new Error(data.error ?? 'Something went wrong. Try again.'), { status: response.status });
	}
	return data;
}

export default function Editor(props: Props) {
	const draft = useMemo(readDraft, []);
	const [published, setPublished] = useState(props.content);
	const [basedOn, setBasedOn] = useState(draft ? draft.basedOn : props.id);
	const [content, setContent] = useState<SiteContent>(draft?.content ?? props.content);
	const [status, setStatus] = useState<Status>(
		draft && !same(draft.content, props.content) ? { kind: 'info', text: 'Picked up your unpublished edits.' } : null,
	);
	const [publishing, setPublishing] = useState(false);
	const [conflict, setConflict] = useState(false);
	const route = useRoute();

	const dirty = !same(content, published);
	const section = SECTIONS.find(({ key }) => key === route.screen);

	useEffect(() => {
		try {
			if (dirty) localStorage.setItem(DRAFT_KEY, JSON.stringify({ content, basedOn }));
			else localStorage.removeItem(DRAFT_KEY);
		} catch {
			// Private browsing: edits just won't survive closing the tab.
		}
	}, [content, basedOn, dirty]);

	// Good news fades; problems stay until dealt with.
	useEffect(() => {
		if (status?.kind !== 'info') return;
		const timer = setTimeout(() => setStatus(null), 6000);
		return () => clearTimeout(timer);
	}, [status]);

	const fail = useCallback((err: unknown) => {
		const { message, status: code } = err as Error & { status?: number };
		setStatus({
			kind: 'error',
			text: message,
			action:
				code === 401 ? { label: 'Sign in', run: () => window.location.assign(window.location.pathname) } : undefined,
		});
	}, []);

	const publish = async (replace = false) => {
		const { problems } = cleanContent(content);
		if (problems.length) {
			setStatus({ kind: 'error', text: problems[0] });
			return;
		}
		setPublishing(true);
		setStatus(null);
		try {
			const saved = await api('/api/editor/content', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ content, basedOn, replace }),
			});
			setPublished(saved.content);
			setBasedOn(saved.id);
			setContent((current) => (same(current, content) ? saved.content : current));
			setStatus({ kind: 'info', text: 'Published. The site is up to date.' });
		} catch (err) {
			if ((err as { status?: number }).status === 409) setConflict(true);
			else fail(err);
		} finally {
			setPublishing(false);
		}
	};

	const discard = () => {
		const before = content;
		setContent(published);
		setStatus({ kind: 'info', text: 'Edits discarded.', action: { label: 'Undo', run: () => setContent(before) } });
	};

	const startOver = () => {
		localStorage.removeItem(DRAFT_KEY);
		window.location.assign(window.location.pathname);
	};

	const setField = (target: Section, key: string, value: unknown) =>
		setContent((current) => ({ ...current, [target.key]: { ...current[target.key], [key]: value } }));

	/** Everything a list needs to add, remove, reorder, and open its entries. */
	const listActions = (target: Section, field: Field): ListTarget => {
		const read = (from: SiteContent) => (from[target.key] as unknown as Record<string, Entry[]>)[field.key];
		const entries = read(content);
		return {
			open: (index) => go(`${target.key}/${field.key}/${index}`),
			add: () => {
				setField(target, field.key, [...entries, blankEntry(field)]);
				go(`${target.key}/${field.key}/${entries.length}`);
			},
			move: (index, by) => {
				const next = [...entries];
				next.splice(index + by, 0, ...next.splice(index, 1));
				setField(target, field.key, next);
			},
			remove: (index) => {
				setField(target, field.key, entries.filter((_, i) => i !== index));
				setStatus({
					kind: 'info',
					text: `Removed ${String(entries[index][field.titleKey!] || field.noun)}.`,
					action: { label: 'Undo', run: () => setField(target, field.key, entries) },
				});
			},
		};
	};

	const form = () => {
		if (route.screen === 'history') {
			return (
				<History
					onError={fail}
					onLoad={(older) => {
						setContent(older);
						setStatus({ kind: 'info', text: 'Loaded. Check it over, then publish to bring it back.' });
						go('');
					}}
				/>
			);
		}
		if (!section) {
			return (
				<div className="blank">
					<p>Pick something to edit.</p>
				</div>
			);
		}

		const values = content[section.key] as unknown as Entry;
		const listField = section.fields.find((field) => field.key === route.listKey && field.type === 'list');
		const entry = listField && (values[listField.key] as Entry[])[route.index!];

		if (listField && entry) {
			const actions = listActions(section, listField);
			return (
				<Screen title={String(entry[listField.titleKey!] || `New ${listField.noun}`)} back={section.key} backLabel={section.title}>
					{listField.fields!.map((field) => (
						<FieldInput
							key={`${route.index}-${field.key}`}
							field={field}
							value={entry[field.key]}
							onError={fail}
							onChange={(value) =>
								setContent((current) => {
									const group = current[section.key] as unknown as Record<string, Entry[]>;
									const next = group[listField.key].map((item, i) =>
										i === route.index ? { ...item, [field.key]: value } : item,
									);
									return { ...current, [section.key]: { ...group, [listField.key]: next } };
								})
							}
						/>
					))}
					<button
						type="button"
						className="button quiet danger"
						onClick={() => {
							actions.remove(route.index!);
							go(section.key);
						}}
					>
						<Icon name="trash" /> Remove this {listField.noun}
					</button>
				</Screen>
			);
		}

		return (
			<Screen title={section.title} back="" backLabel="All content">
				{section.fields.map((field) => (
					<FieldInput
						key={`${section.key}-${field.key}`}
						field={field}
						value={values[field.key]}
						onError={fail}
						onChange={(value) => setField(section, field.key, value)}
						list={field.type === 'list' ? listActions(section, field) : undefined}
					/>
				))}
			</Screen>
		);
	};

	const atHome = route.screen === '';
	return (
		<div className={`editor ${atHome ? 'at-home' : ''} ${route.screen === 'preview' ? 'at-preview' : ''}`}>
			<nav className="menu" aria-label="Content">
				<header className="brand">
					<img src="/images/brand/logo-h-terracotta.svg" alt="Sharav" />
					<a href="/" target="_blank" rel="noopener">
						View site
					</a>
				</header>
				{GROUPS.map((group) => (
					<section key={group}>
						<h2>{group}</h2>
						<ul>
							{SECTIONS.filter((item) => item.group === group).map((item) => (
								<li key={item.key}>
									<a href={`#${item.key}`} aria-current={section?.key === item.key ? 'page' : undefined}>
										<span>
											<strong>{item.title}</strong>
											<small>{item.summary}</small>
										</span>
										{!same(content[item.key], published[item.key]) && <em>Edited</em>}
										<Icon name="forward" />
									</a>
								</li>
							))}
						</ul>
					</section>
				))}
				<footer>
					<a href="#history">Past versions</a>
					<button
						type="button"
						onClick={() => api('/api/editor/session', { method: 'DELETE' }).then(startOver, fail)}
					>
						Sign out
					</button>
					<small>{props.email}</small>
				</footer>
			</nav>

			<main>{form()}</main>

			<Preview content={content} section={section?.key} visible={route.screen === 'preview'} />

			<div className="dock">
				{status && (
					<div className={`status ${status.kind}`} role={status.kind === 'error' ? 'alert' : 'status'}>
						<span>{status.text}</span>
						{status.action && (
							<button
								type="button"
								onClick={() => {
									setStatus(null);
									status.action!.run();
								}}
							>
								{status.action.label}
							</button>
						)}
						{!status.action && status.kind === 'error' && (
							<button type="button" onClick={() => setStatus(null)}>
								OK
							</button>
						)}
					</div>
				)}
				{dirty && (
					<div className="actions">
						<button type="button" className="button quiet" onClick={discard} disabled={publishing}>
							Discard
						</button>
						<button type="button" className="button outline phone-only" onClick={() => (route.screen === 'preview' ? history.back() : go('preview'))}>
							{route.screen === 'preview' ? 'Keep editing' : 'Preview'}
						</button>
						<button type="button" className="button" onClick={() => publish()} disabled={publishing}>
							{publishing ? 'Publishing…' : 'Publish'}
						</button>
					</div>
				)}
			</div>

			{conflict && (
				<Dialog onClose={() => setConflict(false)}>
					<h2>The site changed since you started</h2>
					<p>
						Someone published from another device. You can publish your version over theirs, or drop your edits and
						start from what's live. Their version stays in Past versions either way.
					</p>
					<button
						type="button"
						className="button"
						onClick={() => {
							setConflict(false);
							publish(true);
						}}
					>
						Publish mine
					</button>
					<button type="button" className="button outline" onClick={startOver}>
						Start from what's live
					</button>
				</Dialog>
			)}
		</div>
	);
}

function blankEntry(field: Field): Entry {
	const blank = Object.fromEntries(
		field.fields!.map(({ key, type }) => [key, type === 'switch' ? false : '']),
	) as Entry;
	if (field.fields!.some(({ type }) => type === 'id')) blank.sku = `dish-${Date.now().toString(36)}`;
	return blank;
}

function Screen(props: { title: string; back: string; backLabel: string; children: React.ReactNode }) {
	return (
		<div className="screen">
			<a className={`back ${props.back ? '' : 'phone-only'}`} href={`#${props.back}`}>
				<Icon name="back" /> {props.backLabel}
			</a>
			<h1>{props.title}</h1>
			{props.children}
		</div>
	);
}

function Dialog({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
	const ref = useRef<HTMLDialogElement>(null);
	useEffect(() => ref.current?.showModal(), []);
	return (
		<dialog ref={ref} onClose={onClose}>
			{children}
			<button type="button" className="button quiet" onClick={() => ref.current?.close()}>
				Cancel
			</button>
		</dialog>
	);
}

/** Posts the draft into a frame, so the preview is the real page drawn with the unpublished edits. */
function Preview({ content, section, visible }: { content: SiteContent; section?: string; visible: boolean }) {
	const form = useRef<HTMLFormElement>(null);
	const lastSection = useRef(section);
	if (section) lastSection.current = section;
	const [wide, setWide] = useState(() => window.matchMedia('(min-width: 1100px)').matches);

	useEffect(() => {
		const query = window.matchMedia('(min-width: 1100px)');
		const update = () => setWide(query.matches);
		query.addEventListener('change', update);
		return () => query.removeEventListener('change', update);
	}, []);

	const showing = wide || visible;
	useEffect(() => {
		if (!showing) return;
		const timer = setTimeout(() => form.current?.submit(), visible ? 0 : 700);
		return () => clearTimeout(timer);
	}, [showing, visible, content, section]);

	return (
		<aside className="preview" aria-label="Preview">
			<form ref={form} method="post" action="/edit/preview" target="preview-frame" hidden>
				<input name="content" value={JSON.stringify(content)} readOnly />
				<input name="section" value={lastSection.current ?? ''} readOnly />
			</form>
			{showing && <iframe name="preview-frame" title="Preview of the site" />}
		</aside>
	);
}

function History({ onLoad, onError }: { onLoad: (content: SiteContent) => void; onError: (err: unknown) => void }) {
	const [versions, setVersions] = useState<{ id: string; savedAt: string }[] | null>(null);
	useEffect(() => {
		api('/api/editor/content').then(({ versions }) => setVersions(versions), onError);
	}, [onError]);

	const when = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' });
	return (
		<Screen title="Past versions" back="" backLabel="All content">
			<p className="hint">Every publish is kept. Opening an older one replaces your current edits, and nothing goes live until you publish.</p>
			{!versions && <p>Loading…</p>}
			{versions?.length === 0 && <p>Nothing here yet. Your first publish will show up on this list.</p>}
			<ul className="versions">
				{versions?.map((version, i) => (
					<li key={version.id}>
						<span>{when.format(new Date(version.savedAt))}</span>
						{i === 0 ? (
							<small>Live now</small>
						) : (
							<button
								type="button"
								className="button outline small"
								onClick={() =>
									api(`/api/editor/content?id=${encodeURIComponent(version.id)}`).then(
										({ content }) => onLoad(content),
										onError,
									)
								}
							>
								Open
							</button>
						)}
					</li>
				))}
			</ul>
		</Screen>
	);
}
