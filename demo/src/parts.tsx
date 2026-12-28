import { use, useEffect, useState, type MouseEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { collection, content, picture } from './content';
import type { Item, Media } from './types';

export function useTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} · ${content.title}` : content.title;
  }, [title]);
}

export function Band({ title, above, tabs }: { title: string; above?: ReactNode; tabs?: ReactNode }) {
  return (
    <div className="band">
      <div className="wrap">
        {above}
        <h1 className={title.length > 40 ? 'is-long' : undefined}>{title}</h1>
        {tabs}
      </div>
    </div>
  );
}

/** Text written in Omeka. The import script has removed its scripts and styles. */
export function Html({ html, className = 'block-html' }: { html: string; className?: string }) {
  const navigate = useNavigate();
  const follow = (event: MouseEvent<HTMLElement>) => {
    const href = (event.target as HTMLElement).closest('a')?.getAttribute('href');
    if (href && /^\/(page|item)\//.test(href) && !event.metaKey && !event.ctrlKey && !event.shiftKey) {
      event.preventDefault();
      navigate(href);
    }
  };
  return <div className={className} onClick={follow} dangerouslySetInnerHTML={{ __html: html }} />;
}

/** A picture from the archive. Flickr pictures fall back to the small copy kept here. */
export function Picture({ media, alt, eager }: { media: Media; alt: string; eager?: boolean }) {
  const [failed, setFailed] = useState(false);
  const local = media.size ? picture(media.id) : undefined;
  const remote = media.remote && !failed ? media.remote : undefined;
  if (!remote && !local) return null;
  return (
    <img
      src={remote ?? local} alt={alt} loading={eager ? undefined : 'lazy'}
      width={remote ? undefined : media.size?.[0]} height={remote ? undefined : media.size?.[1]}
      onError={remote ? () => setFailed(true) : undefined}
    />
  );
}

export function MediaView({ media, alt }: { media: Media; alt: string }) {
  if (media.kind === 'youtube') {
    return <iframe src={`https://www.youtube-nocookie.com/embed/${media.youtube}`} title={alt} loading="lazy" allowFullScreen allow="encrypted-media; picture-in-picture" />;
  }
  if (media.kind === 'html') return <Html html={media.html ?? ''} className="media-html" />;
  const image = <Picture media={media} alt={alt} />;
  return media.link ? <a href={media.link}>{image}{media.format && <span className="file-link">Open the {media.format}</span>}</a> : image;
}

export const cover = (item: Item) => item.media.find((m) => m.size || m.remote);

export function Card({ item }: { item: Item }) {
  const media = cover(item);
  return (
    <li className="resource">
      <Link className="resource-link" to={`/item/${item.id}`}>
        {media ? <Picture media={media} alt="" /> : <span className="no-picture" aria-hidden="true">{item.class}</span>}
        <span className="resource-name">{item.title}</span>
      </Link>
    </li>
  );
}

export const useCollection = () => use(collection());
