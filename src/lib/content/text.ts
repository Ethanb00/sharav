import { isSafeLink } from './schema';

const escapeHtml = (text: string) =>
	text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const smartQuotes = (text: string) =>
	text
		.replace(/(^|[\s([{*])"/g, '$1“')
		.replace(/"/g, '”')
		.replace(/(^|[\s([{*“])'/g, '$1‘')
		.replace(/'/g, '’');

/** One run of text: escaped, with **bold**, *italic*, and [links](https://...) turned into HTML. */
export function inlineHtml(text: string): string {
	return text
		.split(/(\[[^\]\n]+\]\([^)\s]+\))/)
		.map((part) => {
			const link = part.match(/^\[([^\]\n]+)\]\(([^)\s]+)\)$/);
			if (link && isSafeLink(link[2])) return `<a href="${escapeHtml(link[2])}">${styled(link[1])}</a>`;
			return styled(part);
		})
		.join('');
}

function styled(text: string): string {
	return escapeHtml(smartQuotes(text))
		.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
		.replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
}

/** Blank lines separate paragraphs; single line breaks inside one are kept as spaces. */
export function paragraphsHtml(text: string): string {
	return text
		.split(/\n\s*\n/)
		.map((paragraph) => paragraph.trim())
		.filter(Boolean)
		.map((paragraph) => `<p>${inlineHtml(paragraph)}</p>`)
		.join('\n');
}

/** Today's date where the markets are, as YYYY-MM-DD. */
export function todayInMaryland(): string {
	return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date());
}

/** '2026-09-06' becomes 'Sep 6'. */
export function shortDate(iso: string): string {
	return new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

export function formatPrice(price: number): string {
	return `$${Number.isInteger(price) ? price : price.toFixed(2)}`;
}
