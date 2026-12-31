import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import { site } from '../site.config';

export async function GET(context) {
  const base = import.meta.env.BASE_URL;
  const poems = (await getCollection('poems')).filter((p) => p.data.date).sort((a, b) => b.data.date - a.data.date);
  const prose = await getCollection('prose');
  return rss({
    title: site.title,
    description: site.description,
    site: context.site || site.baseUrl,
    items: [
      ...poems.map((p) => ({ title: p.data.title, pubDate: p.data.date, link: `${base}bai-tho/${p.data.poemSlug}/`, description: p.data.excerpt })),
      ...prose.map((p) => ({ title: p.data.title, link: `${base}van-xuoi/${p.data.proseSlug}/`, description: p.data.excerpt })),
    ],
  });
}
