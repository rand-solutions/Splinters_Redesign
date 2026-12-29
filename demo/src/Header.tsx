import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { content, pageUrl, sections, sectionStyle, trail } from './content';
import type { NavLink } from './types';

const WIDE = '(min-width: 1300px)';

function MenuList({ links, current }: { links: NavLink[]; current?: string }) {
  return (
    <ul>
      {links.map((link) => (
        <li key={link.slug}>
          <Link to={pageUrl(link.slug)} aria-current={link.slug === current ? 'page' : undefined}>{link.label}</Link>
          {link.children.length > 0 && <MenuList links={link.children} current={current} />}
        </li>
      ))}
    </ul>
  );
}

export function Header() {
  const location = useLocation();
  const navigate = useNavigate();
  const header = useRef<HTMLElement>(null);
  const searchField = useRef<HTMLInputElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [panel, setPanel] = useState<string | null>(null); // a section's slug, or "search"
  const [wide, setWide] = useState(() => window.matchMedia(WIDE).matches);

  const slug = location.pathname.match(/^\/page\/([^/]+)/)?.[1];
  const active = slug ? trail(slug)[0]?.slug : undefined;
  const toggle = (name: string) => setPanel((open) => (open === name ? null : name));
  const closeAll = () => { setPanel(null); setMenuOpen(false); };

  useEffect(closeAll, [location]);
  useEffect(() => {
    const query = window.matchMedia(WIDE);
    const change = () => { setWide(query.matches); closeAll(); };
    query.addEventListener('change', change);
    return () => query.removeEventListener('change', change);
  }, []);
  useEffect(() => {
    if (panel === 'search') searchField.current?.focus();
  }, [panel]);
  useEffect(() => {
    document.documentElement.classList.toggle('menu-open', menuOpen && !wide);
  }, [menuOpen, wide]);
  useEffect(() => {
    if (!panel && !menuOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      const button = header.current?.querySelector<HTMLElement>('.section-toggle[aria-expanded="true"], .search-toggle[aria-expanded="true"]')
        ?? header.current?.querySelector<HTMLElement>('.menu-toggle');
      if (panel) setPanel(null);
      else setMenuOpen(false);
      button?.focus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [panel, menuOpen]);

  const search = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = String(new FormData(event.currentTarget).get('q')).trim();
    navigate(`/search?q=${encodeURIComponent(text)}`);
  };

  return (
    <header
      className="site-header" id="site-header" ref={header}
      onBlur={(event) => { if (wide && event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setPanel(null); }}
    >
      <div className="site-header-bar">
        <Link to="/" className="site-title">{content.title}</Link>
        <button type="button" className="menu-toggle" aria-expanded={menuOpen} aria-controls="site-menu" onClick={() => { setPanel(null); setMenuOpen(!menuOpen); }}>
          <span className="menu-toggle-icon" aria-hidden="true" />Menu
        </button>
        <nav className="site-menu" id="site-menu" aria-label="Main">
          <ul className="sections">
            {sections.map((section) => (
              <li key={section.slug} className={`section${section.slug === active ? ' is-active' : ''}`} style={sectionStyle(section)}>
                {section.children.length === 0 ? (
                  <Link to={pageUrl(section.slug)} className="section-link" aria-current={section.slug === slug ? 'page' : undefined}>{section.label}</Link>
                ) : (
                  <>
                    <button type="button" className="section-toggle" aria-expanded={panel === section.slug} aria-controls={`panel-${section.slug}`} onClick={() => toggle(section.slug)}>
                      <span>{section.label}</span>
                      <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path d="M5 9l7 7 7-7" /></svg>
                    </button>
                    <div className="section-panel" id={`panel-${section.slug}`}>
                      <div className="section-panel-inner">
                        <Link className="section-panel-title" to={pageUrl(section.slug)}>
                          <strong>{section.label}</strong>
                          <span>Go to this page</span>
                        </Link>
                        <MenuList links={section.children} current={slug} />
                        {section.picture && <img src={section.picture} alt="" loading="lazy" />}
                      </div>
                    </div>
                  </>
                )}
              </li>
            ))}
          </ul>
          <button type="button" className="search-toggle" aria-expanded={panel === 'search'} aria-controls="site-search" aria-label="Search" onClick={() => toggle('search')}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5 21 21" /></svg>
          </button>
          <div className="site-search" id="site-search">
            <form role="search" onSubmit={search}>
              <input ref={searchField} type="text" name="q" aria-label="Search the archive" placeholder="Search the archive" />
              <button type="submit">Search</button>
            </form>
          </div>
        </nav>
      </div>
      <div className="menu-scrim" hidden={!(wide && panel)} onClick={() => setPanel(null)} />
    </header>
  );
}
