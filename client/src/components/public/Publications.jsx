import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowUpRight, ChevronRight, X } from 'lucide-react';
import { useLocalizedPath } from '../../hooks/useLocalizedPath.js';
import api, { API_BASE_URL } from '../../services/api.js';
import { safeHref } from '../../utils/formatters.js';
import SeoHead from '../common/SeoHead.jsx';
import { Crumb } from './Overview.jsx';
import { Solution } from './CompanySections.jsx';

function useFeed(path) {
  const [state, setState] = useState({});
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!path) return;
    let request;
    function refresh() {
      request?.abort();
      request = new AbortController();
      const { signal } = request;
      api
        .get('/publications/' + path, { signal })
        .then(({ data }) => {
          if (!signal.aborted) setState({ ...data, path });
        })
        .catch((err) => {
          if (!signal.aborted) setState({ path, error: err.response?.status || 500 });
        });
    }
    refresh();
    const timer = setInterval(() => {
      if (!document.hidden) refresh();
    }, 60000);
    window.addEventListener('focus', refresh);
    return () => {
      request.abort();
      clearInterval(timer);
      window.removeEventListener('focus', refresh);
    };
  }, [path, retry]);
  const current = state.path === path ? state : {};
  const feedback =
    current.error === 404 ? (
      <p role="alert">This entry is unavailable.</p>
    ) : current.error ? (
      <p role="status">Updates unavailable</p>
    ) : !current.path ? (
      <p role="status">Loading…</p>
    ) : null;
  return { ...current, feedback, retry: () => setRetry((n) => n + 1) };
}
const cover = (item) =>
  API_BASE_URL + '/publications/' + item.kind + '/' + item.slug + '/cover?v=' + encodeURIComponent(item.updatedAt);
function Dates({ item }) {
  const { currentLang } = useLocalizedPath();
  const format = (value) =>
    new Intl.DateTimeFormat(currentLang, {
      dateStyle: 'medium',
      ...(item.timeZone ? { timeZone: item.timeZone, timeStyle: 'short' } : { timeZone: 'UTC' })
    }).format(new Date(value));
  if (item.kind === 'news')
    return (
      <time className="sub" dateTime={item.publishAt}>
        {format(item.publishAt)}
      </time>
    );
  return (
    <div>
      <b>
        {format(item.startsAt)}
        {item.endsAt && ' – ' + format(item.endsAt)} ({item.timeZone})
      </b>
      <p>{item.venue}</p>
    </div>
  );
}
export const useNews = () => useFeed('news');
export const useEvents = () => useFeed('events');

function Feed({ feed, kind = 'news', slug }) {
  const { buildPath } = useLocalizedPath();
  const [selected, setSelected] = useState('');
  if (feed.feedback) return feed.feedback;
  const events = kind === 'events';
  const item = feed.items?.find((n) => n.slug === (slug || selected)) || feed.items?.[0];
  if (!item) return <p>Updates unavailable</p>;
  const past = (n) => Date.parse(n.endsAt || n.startsAt) < Date.now();
  return (
    <div className="news">
      <div>
        {feed.items.map((n, i) => (
          <React.Fragment key={n.id}>
            {events && (!i || past(n) !== past(feed.items[i - 1])) && (
              <h3 className="spaced">{past(n) ? 'Past events' : 'Upcoming and ongoing events'}</h3>
            )}
            <button
              type="button"
              aria-pressed={item.id === n.id}
              className={'listline ' + (item.id === n.id ? 'selected' : '')}
              onClick={() => setSelected(n.slug)}
            >
              {n.title}
              <ChevronRight size={18} />
            </button>
          </React.Fragment>
        ))}
      </div>
      <div className="stack">
        <img className="newsphoto" width="640" height="185" loading="lazy" decoding="async" src={cover(item)} alt={item.coverAlt} />
        <span className="eyebrow">{events ? 'Event' : 'Latest news'}</span>
        <h2>{item.title}</h2>
        <Dates item={item} />
        <p>{item.summary}</p>
        <Link className="btn" to={buildPath('/' + kind + '/' + item.slug)}>
          {events ? 'Event details' : 'Read full story'}
          <ArrowUpRight size={17} />
        </Link>
      </div>
    </div>
  );
}

function Story({ kind, slug }) {
  const dialog = useRef(null);
  const { buildPath } = useLocalizedPath();
  const navigate = useNavigate();
  const { item, feedback, error } = useFeed(kind + '/' + encodeURIComponent(slug));
  const close = () => navigate(buildPath('/' + kind), { replace: true });
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  return (
    <dialog
      className="dialog"
      ref={dialog}
      onCancel={close}
      aria-label={kind === 'news' ? 'News story' : 'Event details'}
    >
      <article className="panel dialog">
        <div className="between">
          <span className="eyebrow">{kind}</span>
          <button type="button" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {error && <SeoHead title="Entry unavailable" noindex />}
        {feedback || (
          <>
            <SeoHead title={item.title} description={item.summary} ogImage={cover(item)} />
            <h2>{item.title}</h2>
            <Dates item={item} />
            <strong>{item.summary}</strong>
            <img src={cover(item)} width="1200" height="675" decoding="async" alt={item.coverAlt} />
            <div className="rich" dangerouslySetInnerHTML={{ __html: item.body }} />
            {item.onlineUrl && (
              <a className="link" href={safeHref(item.onlineUrl, { allowRelative: false })}>
                Join online <ArrowUpRight size={16} />
              </a>
            )}
            {item.registrationUrl && (
              <a href={safeHref(item.registrationUrl, { allowRelative: false })} className="btn">
                Register
              </a>
            )}
          </>
        )}
      </article>
    </dialog>
  );
}

export default function Publications({ kind }) {
  const { slug } = useParams();
  const feed = useFeed(kind);
  const events = kind === 'events';
  return (
    <>
      <div className="design">
        {!slug && <SeoHead
          title={events ? 'Events | Chembros Pharma' : 'Latest News & Updates | Chembros Pharma'}
          description={events ? 'Find upcoming and past Chembros Pharma events, venues and registration details.' : 'Read the latest company news and research updates from Chembros Pharma.'}
        />}
        <Crumb label={events ? 'Events' : 'News'} />
        <section className="wrap section" style={{ paddingTop: '22px', paddingBottom: events ? '42px' : '72px' }}>
          <h1>{events ? 'Events' : 'Latest News & Updates'}</h1>
          <div className="spaced">
            <Feed key={kind} {...{ feed, kind, slug }} />
          </div>
        </section>
        {slug && <Story key={slug} kind={kind} slug={slug} />}
      </div>
      {events && (
        <div className="cb-page">
          <Solution />
        </div>
      )}
    </>
  );
}
