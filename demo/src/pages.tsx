import { lazy, Suspense, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { BlockView } from './Blocks';
import { content, HERO, pageOrder, pageUrl, picture, sections, sectionOf, sectionStyle, trail } from './content';
import { Band, Card, cover, Html, MediaView, Picture, useCollection, useTitle } from './parts';
import type { Item, Page } from './types';

const LeafletMap = lazy(() => import('./LeafletMap'));

function Pagination({ slug }: { slug: string }) {
  const at = pageOrder.findIndex((link) => link.slug === slug);
  const previous = pageOrder[at - 1];
  const next = at < 0 ? undefined : pageOrder[at + 1];
  if (!previous && !next) return null;
  return (
    <nav className="site-page-pagination" aria-label="Previous and next pages">
      <div className="wrap">
        {previous && <Link className="previous" rel="prev" to={pageUrl(previous.slug)}><span>Prev</span> {previous.label}</Link>}
        {next && <Link className="next" rel="next" to={pageUrl(next.slug)}><span>Next</span> {next.label}</Link>}
      </div>
    </nav>
  );
}

export function Home() {
  useTitle();
  const page = content.pages.find((p) => p.slug === content.home)!;
  // Tiles with a picture come first, so that each row of tiles has one height.
  const rows = [sections.filter((s) => s.picture), sections.filter((s) => !s.picture)];
  return (
    <>
      <div className="hero">
        <div className="wrap">
          <div className="hero-text">
            <h1>{content.title}</h1>
            {page.blocks.map((block, i) => block.type === 'html' && (
              // This sentence describes the old menu.
              <Html key={i} html={block.html.replace(/ ?The three lines icon[^.]*\./, '')} />
            ))}
          </div>
          <div className="hero-posters">
            {HERO.map((poster) => <Link key={poster.item} to={`/item/${poster.item}`}><img src={picture(poster.picture)} alt={poster.title} /></Link>)}
          </div>
        </div>
      </div>
      {rows.map((row, i) => (
        <div className="wrap tiles" key={i}>
          {row.map((section) => (
            <section key={section.slug} className={`tile${section.picture ? ' has-picture' : ''}`} style={sectionStyle(section)}>
              {section.picture && <img src={section.picture} alt="" />}
              <div className="tile-text">
                <h2><Link to={pageUrl(section.slug)}>{section.label}<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 12h16M13 5l7 7-7 7" /></svg></Link></h2>
                {section.children.length > 0 && (
                  <ul>{section.children.map((child) => <li key={child.slug}><Link to={pageUrl(child.slug)}>{child.label}</Link></li>)}</ul>
                )}
              </div>
            </section>
          ))}
        </div>
      ))}
      <div className="home-rest"><div className="wrap">{page.blocks.map((block, i) => block.type !== 'html' && <BlockView key={i} block={block} />)}</div></div>
      <Pagination slug={content.home} />
    </>
  );
}

export function ContentPage() {
  const { slug = '' } = useParams();
  const page = content.pages.find((p) => p.slug === slug);
  return page ? <PageBody key={slug} page={page} /> : <NotFound />;
}

/** Remove a page's own title heading, since the band shows the title above. */
const withoutTitle = (html: string, title: string) =>
  html.replace(/<h[12]\b[^>]*>(.*?)<\/h[12]>/is, (heading, text: string) => (text.replace(/<[^>]+>/g, '').trim().toLowerCase() === title.toLowerCase() ? '' : heading));

function PageBody({ page }: { page: Page }) {
  useTitle(page.title);
  const path = trail(page.slug);
  const here = path.at(-1);
  // Pages below this one or, when it has none, the pages beside it.
  const tabs = here?.children.length ? here.children : (path.at(-2)?.children ?? []);
  return (
    <div style={sectionStyle(sectionOf(page.slug))}>
      <Band
        title={page.title}
        above={path.length > 0 && (
          <nav className="breadcrumbs" aria-label="Breadcrumbs">
            <Link to="/">Home</Link>{path.map((link) => <span key={link.slug}> <span aria-hidden="true">/</span> {link === here ? link.label : <Link to={pageUrl(link.slug)}>{link.label}</Link>}</span>)}
          </nav>
        )}
        tabs={tabs.length > 0 && (
          <nav className="tabs" aria-label="In this section">
            {tabs.map((tab) => <Link key={tab.slug} to={pageUrl(tab.slug)} aria-current={tab === here ? 'page' : undefined}>{tab.label}</Link>)}
          </nav>
        )}
      />
      <div className="wrap page-body page-layout-normal">
        <div className="blocks">
          {page.blocks.map((block, i) => (
            // Text shows at once, while pictures wait for the collection to load.
            <Suspense key={i} fallback={<p role="status">Loading…</p>}>
              <BlockView block={block.type === 'html' ? { ...block, html: withoutTitle(block.html, page.title) } : block} />
            </Suspense>
          ))}
        </div>
      </div>
      <Pagination slug={page.slug} />
    </div>
  );
}

export function ItemPage() {
  const { id } = useParams();
  const { byId } = useCollection();
  const item = byId.get(Number(id));
  return item ? <ItemBody key={item.id} item={item} /> : <NotFound />;
}

function ItemBody({ item }: { item: Item }) {
  useTitle(item.title);
  const { byId, linkedTo } = useCollection();
  const [shown, setShown] = useState(0);
  const linked = [...new Map((linkedTo.get(item.id) ?? []).map((l) => [l.item.id, l.item])).values()];
  const places = useMemo(() => item.places.map((place, i) => ({ key: String(i), at: place.at, label: place.label || item.title })), [item]);
  const media = item.media[shown];
  return (
    <div style={sectionStyle()}>
      <Band title={item.title} above={<p className="eyebrow">{item.class}</p>} />
      <div className="wrap page-body">
        <div className="resource-columns has-sidebar">
          <div className="with-sidebar">
            {media && <div className="viewer media-render"><MediaView key={media.id} media={media} alt={media.title || item.title} /></div>}
            {item.media.length > 1 && (
              <div className="thumbs">
                {item.media.map((m, i) => (
                  <button key={m.id} type="button" aria-pressed={i === shown} aria-label={`Show ${m.title || `file ${i + 1}`}`} onClick={() => setShown(i)}>
                    {m.size ? <img src={picture(m.id)} alt="" loading="lazy" /> : i + 1}
                  </button>
                ))}
              </div>
            )}
            {linked.length > 0 && (
              <section id="linked-resources">
                <h3>Linked resources</h3>
                <table>
                  <thead><tr><th>Title</th><th>Class</th></tr></thead>
                  <tbody>{linked.map((other) => <tr key={other.id}><td><ItemLink item={other} /></td><td>{other.class}</td></tr>)}</tbody>
                </table>
              </section>
            )}
            {places.length > 0 && <section id="mapping-section"><h3>Map</h3><Suspense fallback={null}><LeafletMap places={places} /></Suspense></section>}
          </div>
          <div className="sidebar right">
            <dl>
              {item.values.map(({ label, values }) => (
                <div className="property" key={label}>
                  <dt>{label}</dt>
                  {values.map((value, i) => {
                    const target = value.item ? byId.get(value.item) : undefined;
                    return <dd key={i}>{target ? <ItemLink item={target} /> : value.href ? <a href={value.href}>{value.text}</a> : <span className="value-text">{value.text}</span>}</dd>;
                  })}
                </div>
              ))}
              {item.sets.length > 0 && (
                <div className="property">
                  <dt>Item sets</dt>
                  {content.sets.filter((set) => item.sets.includes(set.id)).map((set) => <dd key={set.id}><Link to={`/browse?set=${set.id}`}>{set.title}</Link></dd>)}
                </div>
              )}
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}

function ItemLink({ item }: { item: Item }) {
  const media = cover(item);
  return <Link className="resource-link" to={`/item/${item.id}`}>{media?.size && <Picture media={{ ...media, remote: undefined }} alt="" />}<span className="resource-name">{item.title}</span></Link>;
}

const PER_PAGE = 24;

function Results({ items }: { items: Item[] }) {
  const [count, setCount] = useState(PER_PAGE);
  return (
    <>
      <ul className="resource-list grid">{items.slice(0, count).map((item) => <Card key={item.id} item={item} />)}</ul>
      {items.length > count && <button type="button" onClick={() => setCount(count + PER_PAGE)}>Show more</button>}
    </>
  );
}

export function Browse() {
  useTitle('Browse the archive');
  const { items } = useCollection();
  const [params, setParams] = useSearchParams();
  const set = Number(params.get('set')) || 0;
  const kind = params.get('class') ?? '';
  const inSet = items.filter((item) => !set || item.sets.includes(set));
  const kinds = [...new Set(inSet.map((item) => item.class))].sort();
  const found = inSet.filter((item) => !kind || item.class === kind).sort((a, b) => a.title.localeCompare(b.title));
  const choose = (next: { set: number; kind: string }) => {
    const query = new URLSearchParams();
    if (next.set) query.set('set', String(next.set));
    if (next.kind) query.set('class', next.kind);
    setParams(query, { preventScrollReset: true });
  };
  return (
    <div style={sectionStyle()}>
      <Band title={content.sets.find((s) => s.id === set)?.title ?? 'Browse the archive'} above={<p className="breadcrumbs"><Link to="/">Home</Link> / <Link to={pageUrl('archive')}>Explore the Archive</Link></p>} />
      <div className="wrap page-body faceted-browse-page">
        <div id="container">
          <form id="section-sidebar" onSubmit={(event) => event.preventDefault()}>
            <fieldset className="facet">
              <legend>Item set</legend>
              {[{ id: 0, title: 'All items' }, ...content.sets].map((s) => (
                <label key={s.id}><input type="radio" name="set" checked={s.id === set} onChange={() => choose({ set: s.id, kind: '' })} /> {s.title}</label>
              ))}
            </fieldset>
            <fieldset className="facet">
              <legend><label htmlFor="class">Type of item</label></legend>
              <select id="class" value={kind} onChange={(event) => choose({ set, kind: event.target.value })}>
                <option value="">All types</option>
                {kinds.map((k) => <option key={k}>{k}</option>)}
              </select>
            </fieldset>
          </form>
          <div id="section-content">
            <p role="status">{found.length} {found.length === 1 ? 'item' : 'items'}</p>
            <Results key={`${set}/${kind}`} items={found} />
          </div>
        </div>
      </div>
    </div>
  );
}

export function Search() {
  const [params] = useSearchParams();
  const text = (params.get('q') ?? '').trim();
  useTitle(text ? `Search: ${text}` : 'Search');
  const { items } = useCollection();
  const words = text.toLowerCase().split(/\s+/).filter(Boolean).map((word) => (word.length > 3 ? word.replace(/s$/, '') : word));
  const matches = (haystack: string) => words.length > 0 && words.every((word) => haystack.toLowerCase().includes(word));
  const pages = pageOrder.filter((link) => {
    const page = content.pages.find((p) => p.slug === link.slug);
    return page && matches(`${page.title} ${page.blocks.map((b) => (b.type === 'html' ? b.html.replace(/<[^>]+>/g, ' ') : '')).join(' ')}`);
  });
  const found = items
    .filter((item) => matches(`${item.title} ${item.values.flatMap((v) => v.values.map((x) => x.text)).join(' ')}`))
    .sort((a, b) => Number(matches(b.title)) - Number(matches(a.title)) || Number(!!cover(b)) - Number(!!cover(a)));
  return (
    <div style={sectionStyle()}>
      <Band title={text ? `Results for “${text}”` : 'Search'} />
      <div className="wrap page-body">
        {!pages.length && !found.length && <p>{text ? 'Nothing in the archive matches that. Try fewer or different words.' : 'Type a word or a name in the search box above.'}</p>}
        {pages.length > 0 && (
          <section className="results site_pages">
            <h2>Pages</h2>
            <ul>{pages.map((page) => <li key={page.slug}><Link to={pageUrl(page.slug)}>{page.label}</Link></li>)}</ul>
          </section>
        )}
        {found.length > 0 && <section><h2>Items ({found.length})</h2><Results key={text} items={found} /></section>}
      </div>
    </div>
  );
}

export function NotFound() {
  useTitle('Page not found');
  return (
    <div style={sectionStyle()}>
      <Band title="Page not found" />
      <div className="wrap page-body"><p>There is nothing at this address. <Link to="/">Go to the home page</Link>.</p></div>
    </div>
  );
}
