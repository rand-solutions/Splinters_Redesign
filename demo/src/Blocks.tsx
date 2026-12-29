import { lazy, Suspense, useState } from 'react';
import { Link } from 'react-router';
import { content } from './content';
import { Card, cover, Html, MediaView, Picture, useCollection } from './parts';
import type { Block, Item, Prompt } from './types';

const ProductionMap = lazy(() => import('./ProductionMap'));

type MediaBlock = Extract<Block, { type: 'media' | 'carousel' }>;

function useAttachments(block: MediaBlock) {
  const { byId } = useCollection();
  return block.attachments.flatMap(({ item: id, media: mediaId, caption }) => {
    const item = byId.get(id);
    const media = item && (item.media.find((m) => m.id === mediaId) ?? cover(item));
    return item && media ? [{ item, media, caption }] : [];
  });
}

function MediaGroup({ block }: { block: MediaBlock }) {
  const attachments = useAttachments(block);
  const many = attachments.length > 1;
  return (
    <div className={`block${block.align ? ` block-layout-alignment-block-${block.align}` : ''}`}>
      <div className={`media-embed${many ? ' multiple-attachments' : ''}`}>
        {attachments.map(({ item, media, caption }) => (
          <div className="item resource" key={item.id}>
            <div className="media-render">
              {block.thumbnails ? <Link to={`/item/${item.id}`}><Picture media={media} alt={item.title} /></Link> : <MediaView media={media} alt={item.title} />}
            </div>
            {block.titles && <h3><Link to={`/item/${item.id}`}>{item.title}</Link></h3>}
            {caption && <Html html={caption} className="caption" />}
          </div>
        ))}
      </div>
    </div>
  );
}

function Carousel({ block }: { block: MediaBlock }) {
  const attachments = useAttachments(block);
  const [index, setIndex] = useState(0);
  if (!attachments.length) return null;
  const { item, media, caption } = attachments[index];
  const move = (step: number) => setIndex((index + step + attachments.length) % attachments.length);
  return (
    <section className="carousel" aria-label="Featured items">
      <Link to={`/item/${item.id}`}><Picture media={media} alt={item.title} eager /></Link>
      <div className="carousel-text" aria-live="polite">
        <h3><Link to={`/item/${item.id}`}>{item.title}</Link></h3>
        {caption && <Html html={caption} />}
        <p>{index + 1} of {attachments.length}</p>
        <div className="pagination-buttons">
          <button type="button" onClick={() => move(-1)}>Previous</button>
          <button type="button" onClick={() => move(1)}>Next</button>
        </div>
      </div>
    </section>
  );
}

function BrowsePreview({ block }: { block: Extract<Block, { type: 'browse' }> }) {
  const { items } = useCollection();
  const shown: Item[] = items.filter((item) => item.sets.includes(125) && cover(item)).slice(0, block.limit);
  return (
    <section>
      <h2>{block.heading}</h2>
      <nav className="set-links" aria-label="Item sets">
        {content.sets.map((set) => <Link key={set.id} to={`/browse?set=${set.id}`}>{set.title}</Link>)}
      </nav>
      <ul className="resource-list">{shown.map((item) => <Card key={item.id} item={item} />)}</ul>
      <p><Link className="button" to="/browse">{block.button}</Link></p>
    </section>
  );
}

function Field({ prompt, id }: { prompt: Prompt; id: string }) {
  const type = prompt.type === 'media' ? 'file' : prompt.type === 'user_email' ? 'email' : 'text';
  return (
    <div className={`field${prompt.required ? ' required' : ''}`}>
      <div className="field-meta"><label htmlFor={id}>{prompt.text}</label></div>
      <div className="inputs">
        {prompt.input === 'textarea' ? <textarea id={id} required={prompt.required} /> : <input id={id} type={type} required={prompt.required} />}
      </div>
    </div>
  );
}

function Forms() {
  const [sent, setSent] = useState<string | null>(null);
  return content.forms.map((form, f) => (
    <form className="collecting-form" key={form.label} onSubmit={(event) => { event.preventDefault(); setSent(form.label); }}>
      <h2>{form.label}</h2>
      {form.prompts.map((prompt, i) => <Field key={i} prompt={prompt} id={`form-${f}-${i}`} />)}
      <button type="submit">Submit</button>
      <p role="status">{sent === form.label && 'This is a demo, so nothing was sent or saved.'}</p>
    </form>
  ));
}

export function BlockView({ block }: { block: Block }) {
  switch (block.type) {
    case 'html': return <Html html={block.html} />;
    case 'media': return <MediaGroup block={block} />;
    case 'carousel': return <Carousel block={block} />;
    case 'browse': return <BrowsePreview block={block} />;
    case 'forms': return <Forms />;
    case 'logo': return <figure className="logo"><img src="/logo.webp" alt="Splinters Inc. Theatre logo" width="590" height="599" /><figcaption>{block.caption}</figcaption></figure>;
    case 'album': return (
      <a className="album" href={block.href}>
        <img src={block.image} alt="" loading="lazy" onError={(event) => { event.currentTarget.hidden = true; }} />
        <span><strong>{block.title}</strong>Flickr album by {block.author}</span>
      </a>
    );
    case 'map': return <Suspense fallback={<p>Loading the map…</p>}><ProductionMap /></Suspense>;
  }
}
