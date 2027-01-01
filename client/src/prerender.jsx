import React from 'react';
import { Writable } from 'node:stream';
import { renderToPipeableStream, renderToStaticMarkup } from 'react-dom/server';
import { StaticRouter, createRoutesFromElements } from 'react-router-dom';
import { PublicApp, renderPublicChildren } from './App.jsx';
import { SeoContext } from './components/common/SeoHead.jsx';

export const origin = import.meta.env.VITE_PUBLIC_SITE_URL;
export const paths = createRoutesFromElements(renderPublicChildren())
  .map(({ index, path }) => index ? '/' : '/' + path.replace('/:slug?', ''))
  .filter((path) => !path.includes(':') && path !== '/*');

export function render(path) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let head;
    const output = new Writable({
      write(chunk, _encoding, done) { chunks.push(chunk); done(); }
    });
    output.on('finish', () => resolve({ head, body: Buffer.concat(chunks).toString() }));
    output.on('error', reject);
    const stream = renderToPipeableStream(
      <StaticRouter location={path}>
        <SeoContext.Provider value={(tags) => { head = tags; }}>
          <PublicApp />
        </SeoContext.Provider>
      </StaticRouter>,
      {
        onError: reject,
        onAllReady() {
          head = renderToStaticMarkup(head).replace(/<(title|meta|link|script)\b/g, '<$1 data-seo');
          stream.pipe(output);
        }
      }
    );
  });
}
