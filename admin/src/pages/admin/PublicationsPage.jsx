import React, { useEffect, useRef, useState } from 'react';
import { Temporal } from '@js-temporal/polyfill';
import { Plus, Search } from 'lucide-react';
import api, { API_BASE_URL, PUBLIC_SITE_URL } from '../../services/api.js';

const zones = Array.from(new Set(['UTC', 'Asia/Kolkata', ...Intl.supportedValuesOf('timeZone')]));
const localTime = (value, zone) =>
  value
    ? Temporal.Instant.from(value).toZonedDateTimeISO(zone).toPlainDateTime().toString({ smallestUnit: 'minute' })
    : '';
const utcTime = (value, zone) =>
  value
    ? Temporal.PlainDateTime.from(value)
        .toZonedDateTime(zone, { disambiguation: 'reject' })
        .toInstant()
        .toString({ smallestUnit: 'millisecond' })
    : '';
const stateOf = (item) =>
  item.status === 'draft' ? 'Draft' : Date.parse(item.publishAt) > Date.now() ? 'Scheduled' : 'Published';
const message = (err) => err.response?.data?.message || 'Unable to complete the request. Try again.';
const slugify = (text) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

function Editor({ kind, record, base, onClose, onSaved }) {
  const events = kind === 'events';
  const [form, setForm] = useState(() => ({
    ...record,
    timeZone: record.timeZone || 'Asia/Kolkata',
    publishAt: localTime(record.publishAt || new Date().toISOString(), 'UTC'),
    startsAt: localTime(record.startsAt, record.timeZone),
    endsAt: localTime(record.endsAt, record.timeZone)
  }));
  const [file, setFile] = useState(null);
  const [image, setImage] = useState(record.id ? API_BASE_URL + base + '/' + record.id + '/cover' : '');
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const body = useRef(null);
  const dialog = useRef(null);
  useEffect(() => {
    if (!file) {
      setImage(record.id ? API_BASE_URL + base + '/' + record.id + '/cover' : '');
      return;
    }
    const url = URL.createObjectURL(file);
    setImage(url);
    return () => URL.revokeObjectURL(url);
  }, [file, record.id, base]);
  useEffect(() => {
    if (preview) dialog.current.showModal();
  }, [preview]);

  function change(key, value) {
    const patch = { [key]: value };
    if (key === 'title' && !record.id && (!form.slug || form.slug === slugify(form.title || '')))
      patch.slug = slugify(value);
    setForm({ ...form, ...patch });
  }
  function field(key, label, type = 'text', required = true) {
    const props = {
      name: key,
      value: form[key] || '',
      required,
      className: 'input-corporate mt-1',
      onChange: (e) => change(key, e.target.value)
    };
    return (
      <label className={'block min-w-0 text-sm font-semibold ' + (type === 'textarea' ? 'sm:col-span-2' : '')}>
        {label}
        {type === 'textarea' ? <textarea {...props} rows={3} /> : <input type={type} {...props} />}
      </label>
    );
  }
  function format(tag) {
    const { selectionStart: start, selectionEnd: end, value } = body.current;
    const text = value.slice(start, end) || 'Text';
    change('body', value.slice(0, start) + '<' + tag + '>' + text + '</' + tag + '>' + value.slice(end));
    body.current.focus();
  }
  async function submit(e) {
    e.preventDefault();
    const action = e.nativeEvent.submitter?.value || 'preview';
    const data = new FormData();
    const values = { ...form, status: action === 'preview' ? record.status || 'draft' : action };
    try {
      values.publishAt = utcTime(form.publishAt, 'UTC');
      if (events) {
        values.startsAt = utcTime(form.startsAt, form.timeZone);
        values.endsAt = utcTime(form.endsAt, form.timeZone);
      }
    } catch {
      return setError(
        'Check the date and time. Choose an unambiguous local time outside the daylight saving transition.'
      );
    }
    for (const [key, value] of Object.entries(values)) if (value != null) data.append(key, value);
    if (file) data.append('cover', file);
    const url = base + (record.id ? '/' + record.id : '');
    setBusy(true);
    setError('');
    try {
      if (action === 'preview') {
        const response = await api.post(url + '/preview', data);
        setPreview(response.data.item);
      } else {
        const response = await api({ url, method: record.id ? 'put' : 'post', data });
        onSaved(response.data.item);
      }
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} className="card-corporate mx-auto max-w-4xl p-5 sm:p-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-bold">
          {record.id ? 'Edit' : 'New'} {events ? 'event' : 'news story'}
        </h1>
        <button type="button" className="btn-outline" onClick={onClose} disabled={busy}>
          Cancel
        </button>
      </div>
      <fieldset disabled={busy} className="grid min-w-0 gap-5 sm:grid-cols-2">
        {field('title', 'Title')}
        {field('slug', 'Slug')}
        {field('summary', 'Summary', 'textarea')}
        <div className="sm:col-span-2">
          <label htmlFor="body" className="text-sm font-semibold">
            Body
          </label>
          <div className="my-2 flex flex-wrap gap-2">
            {Object.entries({
              p: 'Paragraph',
              strong: 'Bold',
              em: 'Italic',
              h2: 'Heading',
              blockquote: 'Quote'
            }).map(([tag, label]) => (
              <button
                key={tag}
                type="button"
                className="rounded border px-3 py-1 text-sm"
                onClick={() => format(tag)}
              >
                {label}
              </button>
            ))}
          </div>
          <textarea
            className="input-corporate"
            id="body"
            required
            ref={body}
            rows={7}
            value={form.body || ''}
            onChange={(e) => change('body', e.target.value)}
          />
          <p className="text-xs text-slate-600">
            Select text to format it. Preview checks the HTML and removes unsupported markup.
          </p>
        </div>
        <label className="min-w-0 text-sm font-semibold">
          Cover image
          <input
            className="mt-2 block w-full"
            type="file"
            required={!record.id}
            accept="image/jpeg,image/webp,image/png"
            onChange={(e) => setFile(e.target.files[0] || null)}
          />
          <span className="text-xs font-normal">JPEG, PNG or WebP up to 5 MB and 24 MP</span>
          {image && (
            <img
              crossOrigin="use-credentials"
              className="mt-2 h-24 rounded"
              src={image}
              alt={form.coverAlt || ''}
            />
          )}
        </label>
        {field('coverAlt', 'Cover alt text')}
        {field('publishAt', 'Publication date (UTC)', 'datetime-local')}
        {events && (
          <>
            <label className="text-sm font-semibold">
              Event time zone
              <select
                className="input-corporate mt-1"
                value={form.timeZone}
                onChange={(e) => change('timeZone', e.target.value)}
              >
                {zones.map((zone) => (
                  <option key={zone}>{zone}</option>
                ))}
              </select>
            </label>
            {field('startsAt', 'Start (event time)', 'datetime-local')}
            {field('endsAt', 'End (optional)', 'datetime-local', false)}
            {field('venue', 'Venue or provide online link', 'text', false)}
            {field('onlineUrl', 'Online link', 'url', false)}
            {field('registrationUrl', 'Registration URL (optional)', 'url', false)}
          </>
        )}
      </fieldset>
      {error && (
        <p role="alert" className="mt-5 text-red-700">
          {error}
        </p>
      )}
      <div className="mt-6 flex flex-wrap gap-3">
        <button className="btn-outline" disabled={busy} value="preview">
          Preview
        </button>
        <button className="btn-navy" disabled={busy} value="draft">
          {record.status === 'published' ? 'Unpublish' : 'Save draft'}
        </button>
        <button className="btn-primary" disabled={busy} value="published">
          {record.status === 'published' ? 'Save changes' : 'Publish'}
        </button>
      </div>
      <dialog
        ref={dialog}
        className="mx-auto w-[min(650px,94vw)] space-y-4 rounded-lg p-6 backdrop:bg-slate-900/60"
        onClose={() => setPreview(null)}
      >
        {preview && (
          <>
            <button type="button" className="btn-outline float-right" onClick={() => dialog.current.close()}>
              Close
            </button>
            <h2 className="text-2xl font-bold">{preview.title}</h2>
            <strong>{preview.summary}</strong>
            <img
              crossOrigin="use-credentials"
              src={image}
              className="h-52 w-full rounded object-cover"
              alt={preview.coverAlt}
            />
            {events && (
              <p>
                {form.startsAt.replace('T', ' ')} {form.endsAt && ' – ' + form.endsAt.replace('T', ' ')} ·{' '}
                {form.timeZone} · {form.venue} {form.onlineUrl} {form.registrationUrl}
              </p>
            )}
            <div
              className="whitespace-pre-line break-words [&_a]:underline [&_h2]:text-xl [&_p]:mb-3 [&_ul]:list-inside [&_ul]:list-disc"
              dangerouslySetInnerHTML={{ __html: preview.body }}
            />
          </>
        )}
      </dialog>
    </form>
  );
}

export default function PublicationsPage({ kind }) {
  const base = '/admin/publications/' + kind;
  const [items, setItems] = useState(null);
  const [record, setRecord] = useState(null);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('');
  const [notice, setNotice] = useState('');
  const title = kind === 'events' ? 'Events' : 'News';
  function refresh() {
    setError('');
    api
      .get(base)
      .then(({ data }) => setItems(data.items))
      .catch((err) => setError(message(err)));
  }
  useEffect(refresh, [base]);
  async function remove(item) {
    if (!window.confirm('Delete “' + item.title + '” and its cover permanently?')) return;
    try {
      await api.delete(base + '/' + item.id);
      setNotice('Deleted.');
      refresh();
    } catch (err) {
      setError(message(err));
    }
  }
  const matches = items?.filter(
    (item) =>
      (!filter || stateOf(item) === filter) &&
      [item.title, item.slug, item.summary, item.venue]
        .join(' ')
        .toLowerCase()
        .includes(query.trim().toLowerCase())
  );
  if (record)
    return (
      <Editor
        {...{ base, kind, record }}
        onClose={() => setRecord(null)}
        onSaved={(item) => {
          setNotice(item.title + ' · ' + stateOf(item));
          setRecord(null);
          setQuery('');
          setFilter('');
          refresh();
        }}
      />
    );
  return (
    <section className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{title}</h1>
        <button className="btn-primary gap-2" onClick={() => setRecord({})}>
          <Plus size={16} />
          New {kind === 'events' ? 'event' : 'news story'}
        </button>
      </div>
      <div className="card-corporate p-4 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center gap-3">
          <Search size={18} />
          <input
            type="search"
            aria-label="Search"
            placeholder={'Search ' + kind}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="input-corporate max-w-sm"
          />
          <select
            aria-label="Status"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="input-corporate max-w-48"
          >
            <option value="">All statuses</option>
            <option>Draft</option>
            <option>Scheduled</option>
            <option>Published</option>
          </select>
        </div>
        {notice && (
          <p role="status" className="text-emerald-800">
            {notice}
          </p>
        )}
        {error ? (
          <div role="alert">
            {error} <button onClick={refresh}>Retry</button>
          </div>
        ) : !items ? (
          'Loading…'
        ) : !matches.length ? (
          'No matching records.'
        ) : (
          matches.map((item) => (
            <article className="flex flex-wrap items-center justify-between gap-4 border-t py-4" key={item.id}>
              <div className="min-w-0 break-words">
                <h2 className="font-semibold">{item.title}</h2>
                <p className="text-sm text-slate-600">
                  {stateOf(item)} · {new Date(item.publishAt).toUTCString()} · /{kind}/{item.slug}
                </p>
              </div>
              <div className="flex items-center gap-3">
                {stateOf(item) === 'Published' && (
                  <a
                    className="underline"
                    href={PUBLIC_SITE_URL + '/' + kind + '/' + item.slug}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    View
                  </a>
                )}
                <button className="btn-outline" onClick={() => setRecord(item)}>
                  Edit
                </button>
                <button className="text-sm font-semibold text-red-700" onClick={() => remove(item)}>
                  Delete
                </button>
              </div>
            </article>
          ))
        )}
      </div>
    </section>
  );
}
