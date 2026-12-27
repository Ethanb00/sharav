import { getEntry } from 'astro:content';
import { items } from '@wix/data';
import { MENU_ITEMS_ALL } from '../../data/menu';
import type { Market, SiteContent } from './schema';

const HERO_IMAGE =
	'wix:image://v1/9647c1_3bfc5b48f34c4941a07d3c5410f598bc~mv2.jpg/photo-hummus.jpg#originWidth=2475&originHeight=3094';

/** "September 6, 2026" (how the repo files write dates) to "2026-09-06". */
function isoDate(text: string): string {
	return new Date(`${text} UTC`).toISOString().slice(0, 10);
}

async function doc(id: string) {
	const entry = await getEntry('docs', id);
	if (!entry) throw new Error(`Missing src/data/content/${id}.md`);
	return { data: entry.data as Record<string, any>, body: (entry.body ?? '').trim() };
}

/** Schedule rows from the original Wix collection, used until the first publish from the editor. */
async function originalMarkets(): Promise<Market[]> {
	const { items: rows } = await items.query('market-schedule').ascending('order').find();
	return rows.map((row) => ({
		market: row.market ?? '',
		day: row.day ?? '',
		time: row.time ?? '',
		show_dates: /olney/i.test(row.market ?? ''),
	}));
}

/**
 * The content that lives in the repo (src/data). It is what the site shows until the first
 * publish from the editor, and the fallback if the saved content can't be loaded.
 */
export async function defaultContent(): Promise<SiteContent> {
	const [site, hero, food, find, catering, faq, newsletter, whereToBuy, story, chef] = await Promise.all(
		['site', 'hero', 'food', 'find', 'catering', 'faq', 'newsletter', 'where-to-buy', 'our-story', 'chef'].map(doc),
	);

	let markets: Market[] = [];
	try {
		markets = await originalMarkets();
	} catch (err) {
		console.error('Failed to load market schedule', err);
	}
	if (markets.length === 0) {
		markets = [{ market: find.data.market_name, day: '', time: '', show_dates: true }];
	}

	return {
		notice: { text: site.data.notice ?? '' },
		menu: {
			dishes: MENU_ITEMS_ALL.map((dish) => ({
				sku: dish.sku,
				name: dish.name,
				price: dish.price,
				size: dish.size ?? '',
				description: dish.description,
				eyebrow: dish.eyebrow ?? '',
				image: dish.image ?? '',
				dark: dish.dark ?? '',
				hidden: dish.hidden ?? false,
			})),
		},
		find: {
			eyebrow: find.data.eyebrow,
			heading: find.data.heading,
			intro: find.data.intro,
			contact_label: find.data.contact_label,
			schedule_label: find.data.schedule_label,
			schedule_confirm_pill: find.data.schedule_confirm_pill,
			market_dates: (find.data.market_dates ?? []).map(isoDate).sort(),
			schedule_time: find.data.schedule_time,
			schedule_empty: find.data.schedule_empty,
			market_link: find.data.market_link,
			markets,
		},
		hero: {
			heading_prefix: hero.data.heading_prefix,
			places: hero.data.places,
			sub: hero.data.sub,
			cta_primary: hero.data.cta_primary,
			cta_secondary: hero.data.cta_secondary,
			image: HERO_IMAGE,
			image_alt: 'Hummus with olive oil, sumac, and pine nuts',
		},
		food: {
			eyebrow: food.data.eyebrow,
			heading: food.data.heading,
			intro: food.data.intro,
			find_link: food.data.find_link,
		},
		story: {
			eyebrow: story.data.eyebrow,
			heading: story.data.heading,
			body: story.body,
			image: '/images/photo-ethan.jpg',
			caption: story.data.caption,
			why_label: story.data.why_label,
			why_text: story.data.why_text,
		},
		chef: {
			eyebrow: chef.data.eyebrow,
			heading: chef.data.heading,
			body: chef.body,
			image: '/images/photo-family.jpg',
			family_caption: chef.data.family_caption,
			epilogue: chef.data.epilogue,
			byline: story.data.byline,
			pull_quote: chef.data.pull_quote,
			quote_attribution: chef.data.quote_attribution,
		},
		catering: {
			eyebrow: catering.data.eyebrow,
			heading: catering.data.heading,
			intro: catering.data.intro,
			pills: catering.data.pills,
			quote_label: catering.data.quote_label,
		},
		faq: { eyebrow: faq.data.eyebrow, heading: faq.data.heading, items: faq.data.items },
		newsletter: {
			main_label: newsletter.data.main_label,
			main_text: newsletter.data.main_text,
			main_cta: newsletter.data.main_cta,
			footer_label: newsletter.data.footer_label,
			footer_text: newsletter.data.footer_text,
			footer_cta: newsletter.data.footer_cta,
		},
		where_to_buy: { eyebrow: whereToBuy.data.eyebrow, text: whereToBuy.data.text.trim() },
		site: {
			phone: site.data.phone,
			email: site.data.email,
			instagram_handle: site.data.instagram_handle,
			instagram_url: site.data.instagram_url,
			location_tag: site.data.location_tag,
		},
	};
}
