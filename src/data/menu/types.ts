/**
 * One dish on the menu. Each dish lives in its own file in this folder (hummus.ts, zhug.ts, ...)
 * and is listed in index.ts. Everything the menu shows comes from here: there is no separate
 * price list in Wix to keep in sync.
 */
export interface MenuItem {
	/** Name shown on the dish card. */
	name: string;
	/** Short id for the dish. Only used for styling (e.g. zhug's "hot" label color). */
	sku: string;
	/** Position on the menu, lowest first. */
	order: number;
	/** Price in dollars, e.g. 10. */
	price: number;
	/** Portion shown after the price, e.g. '8 oz' renders as "$10 · 8 oz". Optional. */
	size?: string;
	description: string;
	/** Small label above the description, e.g. 'The one with a kick'. Optional. */
	eyebrow?: string;
	/** Show the dish as a compact dark card in the side stack instead of a photo card. */
	dark?: 'espresso' | 'olive';
	/** Photo shown on the dish card. Either a Wix Media asset — copy the
	 * `wix:image://...` id from the file's "Copy Media ID" option in the Wix Media
	 * Manager — or a path to a file in `public/images/` (e.g. `/images/dishes/hummus.jpg`).
	 * Leave unset to show the "Photo coming soon" placeholder. */
	image?: string;
	/** Set to `true` to take a dish off the menu for now without deleting its file. */
	hidden?: boolean;
}
