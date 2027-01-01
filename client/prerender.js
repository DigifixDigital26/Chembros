import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'vite';

// Render the real route components without a browser, API credentials or a second route manifest.
const vite = await createServer({
  mode: 'production',
  ssr: { noExternal: ['react-router-dom', 'react-router'], resolve: { conditions: ['module', 'import'] } },
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true }
});
try {
  const { paths, render, origin } = await vite.ssrLoadModule('/src/prerender.jsx');
  const shell = await readFile('dist/index.html', 'utf8');
  await writeFile('dist/spa.html', shell);
  const robots = await readFile('public/robots.txt', 'utf8');
  await writeFile('dist/robots.txt', robots.replace(/^Sitemap:.+$/m, 'Sitemap: ' + origin + '/sitemap.xml'));
  for (const path of paths) {
    const { head, body } = await render(path);
    const folder = 'dist' + path;
    await mkdir(folder, { recursive: true });
    const html = shell.replace(/<title data-seo[^>]*>.*?<\/title>/, () => head)
      .replace('<div id="root"></div>', () => '<div id="root">' + body + '</div>');
    if (!html.includes('rel="canonical"') || (html.match(/<h1\b/g) || []).length !== 1) {
      throw new Error('Invalid heading or canonical for ' + path);
    }
    await writeFile(folder + '/index.html', html);
  }
  console.log('Prerendered ' + paths.length + ' public routes for ' + origin);
} finally {
  await vite.close();
}
