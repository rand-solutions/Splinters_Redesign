import type { CSSProperties } from 'react';
import contentJson from './data/content.json';
import type { Content, Item, NavLink } from './types';

export const content = contentJson as unknown as Content;

export interface Section extends NavLink { color: string; ink: string; picture: string | null }

// The same colors and pictures as the Omeka S theme's defaults, in menu order.
const COLORS = ['#DB1F37', '#6A2BD9', '#12B886', '#FFD21F', '#FF7A1F', '#2440F0', '#C91F86', '#0BB5C9'];
const INKS = ['#FFFFFF', '#FFFFFF', '#14121F', '#14121F', '#14121F', '#FFFFFF', '#FFFFFF', '#14121F'];
const PICTURES = [1591, 1438, null, 1458, 222, 1367, null, null];

export const HERO = [
  { item: 642, picture: 1584, title: 'Gumboot Full of Blood (Adelaide Pt.1)' },
  { item: 631, picture: 1587, title: 'Howling in the Halls of Night: A Theatrical Fiasco' },
];

export const picture = (mediaId: number) => `/media/${mediaId}.webp`;

// Every other page sits under the home page in the site's navigation.
export const sections: Section[] = content.nav
  .flatMap((link) => (link.slug === content.home ? link.children : [link]))
  .map((link, i) => {
    const media = PICTURES[i % PICTURES.length];
    return { ...link, color: COLORS[i % COLORS.length], ink: INKS[i % INKS.length], picture: media ? picture(media) : null };
  });

export const pageUrl = (slug: string) => (slug === content.home ? '/' : `/page/${slug}`);

/** The links from a menu section down to a page, starting with the section. */
export function trail(slug: string, links: NavLink[] = sections): NavLink[] {
  for (const link of links) {
    if (link.slug === slug) return [link];
    const below = trail(slug, link.children);
    if (below.length) return [link, ...below];
  }
  return [];
}

export const sectionOf = (slug: string) => sections.find((s) => s.slug === trail(slug)[0]?.slug);

export const sectionStyle = (section?: Section) =>
  ({ '--section': section?.color ?? COLORS[5], '--section-ink': section?.ink ?? '#FFFFFF' }) as CSSProperties;

const flatten = (links: NavLink[]): NavLink[] => links.flatMap((l) => [l, ...flatten(l.children)]);
export const pageOrder: NavLink[] = [{ label: 'Home', slug: content.home, children: [] }, ...flatten(sections)];

export interface Collection { items: Item[]; byId: Map<number, Item>; linkedTo: Map<number, { label: string; item: Item }[]> }

async function load(): Promise<Collection> {
  const items = (await import('./data/items.json')).default as unknown as Item[];
  const byId = new Map(items.map((item) => [item.id, item]));
  const linkedTo: Collection['linkedTo'] = new Map();
  for (const item of items) {
    for (const { label, values } of item.values) {
      for (const value of values) {
        if (value.item) linkedTo.set(value.item, [...(linkedTo.get(value.item) ?? []), { label, item }]);
      }
    }
  }
  return { items, byId, linkedTo };
}

let loading: Promise<Collection> | undefined;
/** The archive's items. They are a separate download, so the home page opens fast. */
export const collection = () => (loading ??= load());
