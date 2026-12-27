/**
 * The shape of everything Ethan can edit from the content editor (/edit).
 *
 * SECTIONS drives three things at once: the forms the editor shows, the checks the server runs
 * before saving, and (through the types below) what the page can render. To make something new
 * editable, add a field here, add it to `SiteContent`, give it a starting value in defaults.ts,
 * and use it in SitePage.astro.
 */

export interface Dish {
	/** Short id, only used for styling. */
	sku: string;
	name: string;
	price: number;
	size: string;
	description: string;
	eyebrow: string;
	image: string;
	/** '' is a photo card; the others are the compact colored cards. */
	dark: '' | 'espresso' | 'olive';
	hidden: boolean;
}

export interface Market {
	market: string;
	day: string;
	time: string;
	/** Show the list of upcoming dates under this market instead of `day` and `time`. */
	show_dates: boolean;
}

export interface SiteContent {
	notice: { text: string };
	menu: { dishes: Dish[] };
	find: {
		eyebrow: string;
		heading: string;
		intro: string;
		contact_label: string;
		schedule_label: string;
		schedule_confirm_pill: string;
		market_dates: string[];
		schedule_time: string;
		schedule_empty: string;
		market_link: string;
		markets: Market[];
	};
	hero: {
		heading_prefix: string;
		places: string[];
		sub: string;
		cta_primary: string;
		cta_secondary: string;
		image: string;
		image_alt: string;
	};
	food: { eyebrow: string; heading: string; intro: string; find_link: string };
	story: {
		eyebrow: string;
		heading: string;
		body: string;
		image: string;
		caption: string;
		why_label: string;
		why_text: string;
	};
	chef: {
		eyebrow: string;
		heading: string;
		body: string;
		image: string;
		family_caption: string;
		epilogue: string;
		byline: string;
		pull_quote: string;
		quote_attribution: string;
	};
	catering: { eyebrow: string; heading: string; intro: string; pills: string[]; quote_label: string };
	faq: { eyebrow: string; heading: string; items: { q: string; a: string }[] };
	newsletter: {
		main_label: string;
		main_text: string;
		main_cta: string;
		footer_label: string;
		footer_text: string;
		footer_cta: string;
	};
	where_to_buy: { eyebrow: string; text: string };
	site: {
		phone: string;
		email: string;
		instagram_handle: string;
		instagram_url: string;
		location_tag: string;
	};
}

export type SectionKey = keyof SiteContent;

export interface Field {
	key: string;
	label: string;
	type: 'text' | 'long' | 'price' | 'photo' | 'switch' | 'choice' | 'link' | 'lines' | 'dates' | 'list' | 'id';
	help?: string;
	required?: boolean;
	/** For `choice`. */
	options?: { value: string; label: string }[];
	/** For `list`: the fields of each entry, which one names it, and what one entry is called. */
	fields?: Field[];
	titleKey?: string;
	noun?: string;
	/** For `long`: how tall the box starts. */
	rows?: number;
}

export interface Section {
	key: SectionKey;
	title: string;
	summary: string;
	group: 'Everyday' | 'Page text';
	/** Where on the page this shows, so the preview can scroll to it. */
	anchor: string;
	fields: Field[];
}

const FORMATTING = 'Leave a blank line between paragraphs. **Bold**, *italic*, and [link text](https://...) work.';
const EYEBROW = 'Small label above the heading';

export const SECTIONS: Section[] = [
	{
		key: 'menu',
		title: 'Menu',
		summary: 'Dishes, prices, photos',
		group: 'Everyday',
		anchor: 'food',
		fields: [
			{
				key: 'dishes',
				label: 'Dishes',
				type: 'list',
				noun: 'dish',
				titleKey: 'name',
				fields: [
					{ key: 'sku', label: '', type: 'id' },
					{ key: 'name', label: 'Name', type: 'text', required: true },
					{ key: 'price', label: 'Price', type: 'price', required: true },
					{ key: 'size', label: 'Size', type: 'text', help: 'Shown after the price, like "8 oz".' },
					{ key: 'description', label: 'Description', type: 'long' },
					{ key: 'image', label: 'Photo', type: 'photo' },
					{ key: 'eyebrow', label: 'Small label', type: 'text', help: 'Optional, like "Our signature dish".' },
					{
						key: 'dark',
						label: 'Card style',
						type: 'choice',
						options: [
							{ value: '', label: 'Photo card' },
							{ value: 'espresso', label: 'Brown card' },
							{ value: 'olive', label: 'Olive card' },
						],
					},
					{ key: 'hidden', label: 'Hide from the menu for now', type: 'switch' },
				],
			},
		],
	},
	{
		key: 'find',
		title: 'Markets and dates',
		summary: 'Where to find you, and when',
		group: 'Everyday',
		anchor: 'find',
		fields: [
			{ key: 'market_dates', label: 'Market dates', type: 'dates', help: 'Past dates drop off the site on their own.' },
			{ key: 'schedule_time', label: 'Day and time for those dates', type: 'text' },
			{ key: 'schedule_confirm_pill', label: 'Season label', type: 'text' },
			{
				key: 'markets',
				label: 'Places on the schedule',
				type: 'list',
				noun: 'place',
				titleKey: 'market',
				fields: [
					{ key: 'market', label: 'Name', type: 'text', required: true },
					{
						key: 'show_dates',
						label: 'Show the market dates here',
						type: 'switch',
						help: 'When there are no upcoming dates, the day and time below show instead.',
					},
					{ key: 'day', label: 'Day', type: 'text' },
					{ key: 'time', label: 'Time', type: 'text' },
				],
			},
			{ key: 'market_link', label: 'Market website', type: 'link' },
			{ key: 'eyebrow', label: EYEBROW, type: 'text' },
			{ key: 'heading', label: 'Heading', type: 'text', required: true },
			{ key: 'intro', label: 'Intro', type: 'long' },
			{ key: 'contact_label', label: 'Label above phone and email', type: 'text' },
			{ key: 'schedule_label', label: 'Label above the schedule', type: 'text' },
			{ key: 'schedule_empty', label: 'Message when there is nothing scheduled', type: 'text' },
		],
	},
	{
		key: 'notice',
		title: 'Announcement',
		summary: 'Banner across the top of the site',
		group: 'Everyday',
		anchor: 'top',
		fields: [
			{ key: 'text', label: 'Banner text', type: 'long', rows: 3, help: 'Leave this empty for no banner.' },
		],
	},
	{
		key: 'hero',
		title: 'Top of the page',
		summary: 'Headline, towns, main photo',
		group: 'Page text',
		anchor: 'top',
		fields: [
			{ key: 'heading_prefix', label: 'Headline', type: 'long', rows: 2, required: true, help: 'The town name is added at the end.' },
			{ key: 'places', label: 'Towns that rotate', type: 'lines', required: true, help: 'One per line.' },
			{ key: 'sub', label: 'Line under the headline', type: 'long', rows: 2 },
			{ key: 'image', label: 'Main photo', type: 'photo' },
			{ key: 'image_alt', label: 'Photo description', type: 'text', help: 'For people using screen readers.' },
			{ key: 'cta_primary', label: 'First button', type: 'text', required: true },
			{ key: 'cta_secondary', label: 'Second button', type: 'text', required: true },
		],
	},
	{
		key: 'food',
		title: 'Menu intro',
		summary: 'Heading and text above the menu',
		group: 'Page text',
		anchor: 'food',
		fields: [
			{ key: 'eyebrow', label: EYEBROW, type: 'text' },
			{ key: 'heading', label: 'Heading', type: 'text', required: true },
			{ key: 'intro', label: 'Intro', type: 'long' },
			{ key: 'find_link', label: 'Link to the schedule', type: 'text' },
		],
	},
	{
		key: 'story',
		title: 'Our story',
		summary: 'Why you cook this food',
		group: 'Page text',
		anchor: 'story',
		fields: [
			{ key: 'eyebrow', label: EYEBROW, type: 'text' },
			{ key: 'heading', label: 'Heading', type: 'text', required: true },
			{ key: 'body', label: 'Story', type: 'long', rows: 14, help: FORMATTING },
			{ key: 'image', label: 'Photo', type: 'photo' },
			{ key: 'caption', label: 'Photo caption', type: 'text' },
			{ key: 'why_label', label: 'Colored box heading', type: 'text' },
			{ key: 'why_text', label: 'Colored box text', type: 'long' },
		],
	},
	{
		key: 'chef',
		title: 'Meet the chef',
		summary: 'Your bio, photo, and quote',
		group: 'Page text',
		anchor: 'story',
		fields: [
			{ key: 'eyebrow', label: EYEBROW, type: 'text' },
			{ key: 'heading', label: 'Heading', type: 'text', required: true },
			{ key: 'body', label: 'Bio', type: 'long', rows: 14, help: FORMATTING },
			{ key: 'image', label: 'Photo', type: 'photo' },
			{ key: 'family_caption', label: 'Photo caption', type: 'text' },
			{ key: 'epilogue', label: 'Closing line', type: 'long', rows: 2 },
			{ key: 'byline', label: 'Signature', type: 'text' },
			{ key: 'pull_quote', label: 'Big quote', type: 'long', rows: 2, help: 'Quotation marks are added for you.' },
			{ key: 'quote_attribution', label: 'Who said it', type: 'text' },
		],
	},
	{
		key: 'catering',
		title: 'Catering',
		summary: 'Text next to the quote form',
		group: 'Page text',
		anchor: 'catering',
		fields: [
			{ key: 'eyebrow', label: EYEBROW, type: 'text' },
			{ key: 'heading', label: 'Heading', type: 'text', required: true },
			{ key: 'intro', label: 'Intro', type: 'long' },
			{ key: 'pills', label: 'Occasions', type: 'lines', help: 'One per line.' },
			{ key: 'quote_label', label: 'Form heading', type: 'text' },
		],
	},
	{
		key: 'faq',
		title: 'Questions',
		summary: 'The things people ask',
		group: 'Page text',
		anchor: 'newsletter',
		fields: [
			{ key: 'eyebrow', label: EYEBROW, type: 'text' },
			{ key: 'heading', label: 'Heading', type: 'text', required: true },
			{
				key: 'items',
				label: 'Questions',
				type: 'list',
				noun: 'question',
				titleKey: 'q',
				fields: [
					{ key: 'q', label: 'Question', type: 'text', required: true },
					{ key: 'a', label: 'Answer', type: 'long', required: true },
				],
			},
		],
	},
	{
		key: 'newsletter',
		title: 'Newsletter',
		summary: 'Sign-up form text',
		group: 'Page text',
		anchor: 'newsletter',
		fields: [
			{ key: 'main_label', label: 'Heading', type: 'text' },
			{ key: 'main_text', label: 'Text', type: 'long' },
			{ key: 'main_cta', label: 'Button', type: 'text', required: true },
			{ key: 'footer_label', label: 'Footer heading', type: 'text' },
			{ key: 'footer_text', label: 'Footer text', type: 'long' },
			{ key: 'footer_cta', label: 'Footer button', type: 'text', required: true },
		],
	},
	{
		key: 'where_to_buy',
		title: 'Where to buy',
		summary: 'Note for customers and shops',
		group: 'Page text',
		anchor: 'newsletter',
		fields: [
			{ key: 'eyebrow', label: 'Heading', type: 'text' },
			{ key: 'text', label: 'Text', type: 'long', help: 'Links look like [write to us](mailto:hello@eatsharav.com).' },
		],
	},
	{
		key: 'site',
		title: 'Contact info',
		summary: 'Phone, email, Instagram',
		group: 'Page text',
		anchor: 'find',
		fields: [
			{ key: 'phone', label: 'Phone', type: 'text', required: true },
			{ key: 'email', label: 'Email', type: 'text', required: true },
			{ key: 'instagram_handle', label: 'Instagram name', type: 'text' },
			{ key: 'instagram_url', label: 'Instagram link', type: 'link' },
			{ key: 'location_tag', label: 'Area you serve', type: 'text' },
		],
	},
];

const MAX_TEXT = 20_000;
const MAX_ENTRIES = 100;

export function isSafeLink(value: string): boolean {
	return /^(https?:\/\/|mailto:|tel:)[^\s"'<>]+$/i.test(value);
}

function isRealDate(value: unknown): value is string {
	if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
	const date = new Date(`${value}T00:00:00Z`);
	return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

function isPhoto(value: string): boolean {
	return /^wix:image:\/\/v1\/[^\s"'<>]+$/.test(value) || /^\/images\/[\w./-]+$/.test(value);
}

function cleanField(field: Field, raw: unknown, where: string, problems: string[]): unknown {
	const text = typeof raw === 'string' ? raw.replace(/\r\n/g, '\n').trim().slice(0, MAX_TEXT) : '';
	const need = (value: string) => {
		if (field.required && !value) problems.push(`${where}: "${field.label}" can't be empty.`);
		return value;
	};
	switch (field.type) {
		case 'text':
		case 'long':
			return need(text);
		case 'id':
			return /^[a-z0-9-]{1,60}$/.test(text) ? text : '';
		case 'price': {
			const price = typeof raw === 'number' ? raw : text === '' ? NaN : Number(text.replace(/^\$/, ''));
			if (!Number.isFinite(price) || price < 0 || price > 10_000) {
				problems.push(`${where}: enter a price, like 10 or 7.50.`);
				return 0;
			}
			return Math.round(price * 100) / 100;
		}
		case 'switch':
			return raw === true;
		case 'choice':
			return field.options!.some((option) => option.value === text) ? text : field.options![0].value;
		case 'link':
			if (text && !isSafeLink(text)) problems.push(`${where}: "${field.label}" should start with https://`);
			return need(text);
		case 'photo':
			if (text && !isPhoto(text)) problems.push(`${where}: that photo can't be used. Try adding it again.`);
			return text;
		case 'lines': {
			const lines = (Array.isArray(raw) ? raw : [])
				.filter((line): line is string => typeof line === 'string')
				.map((line) => line.trim().slice(0, 200))
				.filter(Boolean)
				.slice(0, MAX_ENTRIES);
			if (field.required && lines.length === 0) problems.push(`${where}: "${field.label}" needs at least one line.`);
			return lines;
		}
		case 'dates':
			return [...new Set((Array.isArray(raw) ? raw : []).filter(isRealDate))].sort().slice(0, 200);
		case 'list':
			return (Array.isArray(raw) ? raw : []).slice(0, MAX_ENTRIES).map((entry, i) => {
				const source = (entry ?? {}) as Record<string, unknown>;
				const name = source[field.titleKey!];
				const label = typeof name === 'string' && name.trim() ? name.trim() : `${field.noun} ${i + 1}`;
				return cleanFields(field.fields!, source, `${where}, ${label}`, problems);
			});
	}
}

function cleanFields(fields: Field[], source: Record<string, unknown>, where: string, problems: string[]) {
	return Object.fromEntries(fields.map((field) => [field.key, cleanField(field, source[field.key], where, problems)]));
}

/** Keeps only known fields, tidies them, and lists anything that must be fixed before publishing. */
export function cleanContent(raw: unknown): { content: SiteContent; problems: string[] } {
	const source = (raw && typeof raw === 'object' ? raw : {}) as Record<string, Record<string, unknown>>;
	const problems: string[] = [];
	const content = Object.fromEntries(
		SECTIONS.map((section) => [
			section.key,
			cleanFields(section.fields, source[section.key] ?? {}, section.title, problems),
		]),
	);
	return { content: content as unknown as SiteContent, problems };
}
