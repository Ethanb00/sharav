import zhug from './zhug';
import hummus from './hummus';
import babaGanoush from './baba-ganoush';
import muhammara from './muhammara';
import roastedZaatarCarrot from './roasted-zaatar-carrot';
import pita from './pita';
import type { MenuItem } from './types';

export type { MenuItem };

/**
 * Every dish file. To add a dish: copy one of the dish files, edit it, then import it and add it
 * to this list. To pull a dish temporarily, set `hidden: true` in its file instead.
 */
const ALL_ITEMS: MenuItem[] = [zhug, hummus, babaGanoush, muhammara, roastedZaatarCarrot, pita];

/** The dishes currently on the menu, in display order. */
export const MENU_ITEMS: MenuItem[] = ALL_ITEMS.filter((item) => !item.hidden).sort((a, b) => a.order - b.order);
