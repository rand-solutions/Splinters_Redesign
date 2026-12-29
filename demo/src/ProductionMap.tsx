import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import LeafletMap from './LeafletMap';
import { cover, Picture, useCollection } from './parts';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const readableDate = (date: string) => {
  const [, year, month] = date.match(/^(\d{4})-(\d{2})/) ?? [];
  return month ? `${MONTHS[Number(month) - 1]} ${year}` : date;
};

/** Productions in date order: a story beside the map, and a timeline below them. */
export default function ProductionMap() {
  const { items } = useCollection();
  const [index, setIndex] = useState(0);
  const strip = useRef<HTMLOListElement>(null);
  const productions = useMemo(() => items
    .filter((item) => item.sets.includes(125) && item.places.length && item.date)
    .sort((a, b) => a.date!.localeCompare(b.date!)), [items]);
  const places = useMemo(() => productions.map((item) => ({ key: String(item.id), at: item.places[0].at, label: item.title })), [productions]);
  const item = productions[index];
  const media = cover(item);

  useEffect(() => {
    const list = strip.current;
    const entry = list?.children[index] as HTMLElement | undefined;
    if (list && entry) list.scrollTo({ left: entry.offsetLeft - (list.clientWidth - entry.clientWidth) / 2, behavior: 'smooth' });
  }, [index]);

  return (
    <>
    <p>Step through the productions in date order, choose one from the timeline, or select a marker on the map.</p>
    <section className="storymap" aria-label="Splinters productions, map and timeline">
      <div className="story" aria-live="polite">
        <p className="eyebrow">{readableDate(item.date!)}</p>
        <h2><Link to={`/item/${item.id}`}>{item.title}</Link></h2>
        <p>{item.places[0].label}</p>
        {media && <Picture media={media} alt="" eager />}
        <div className="pagination-buttons">
          <button type="button" disabled={index === 0} onClick={() => setIndex(index - 1)}>Previous</button>
          <button type="button" disabled={index === productions.length - 1} onClick={() => setIndex(index + 1)}>Next</button>
        </div>
      </div>
      <LeafletMap places={places} active={String(item.id)} onPick={(key) => setIndex(productions.findIndex((p) => String(p.id) === key))} />
      <ol className="timeline" ref={strip}>
        {productions.map((production, i) => (
          <li key={production.id}>
            <button type="button" aria-current={i === index ? 'true' : undefined} onClick={() => setIndex(i)}>
              <span>{readableDate(production.date!)}</span>{production.title}
            </button>
          </li>
        ))}
      </ol>
    </section>
    </>
  );
}
