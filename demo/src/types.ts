export interface NavLink { label: string; slug: string; children: NavLink[] }
export interface Attachment { item: number; media: number | null; caption: string }
export interface Prompt { text: string; type: string; input: string | null; media: string | null; required: boolean }

export type Block =
  | { type: 'html'; html: string }
  | { type: 'media' | 'carousel'; thumbnails: boolean; titles: boolean; align: 'left' | 'right' | null; attachments: Attachment[] }
  | { type: 'album'; title: string; author: string; href: string; image: string }
  | { type: 'logo'; caption: string }
  | { type: 'map' }
  | { type: 'browse'; limit: number; heading: string; button: string }
  | { type: 'forms' };

export interface Page { slug: string; title: string; blocks: Block[] }
export interface Content {
  title: string;
  home: string;
  nav: NavLink[];
  sets: { id: number; title: string }[];
  forms: { label: string; prompts: Prompt[] }[];
  pages: Page[];
}

export interface Media {
  id: number;
  title: string;
  kind: 'image' | 'youtube' | 'html' | 'file';
  size?: [number, number];
  link?: string;
  remote?: string;
  youtube?: string;
  html?: string;
  format?: string;
}
export interface Value { text: string; item?: number; href?: string }
export interface Item {
  id: number;
  title: string;
  class: string;
  sets: number[];
  date: string | null;
  values: { label: string; values: Value[] }[];
  media: Media[];
  places: { label: string; at: [number, number] }[];
}
