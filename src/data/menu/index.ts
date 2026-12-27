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

/** Every dish, in display order, including hidden ones. */
export const MENU_ITEMS_ALL: MenuItem[] = [...ALL_ITEMS].sort((a, b) => a.order - b.order);
