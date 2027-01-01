import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
const pagesOwner = process.env.GITHUB_REPOSITORY_OWNER;
const siteUrl = process.env.ASTRO_SITE_URL || (pagesOwner ? `https://${pagesOwner}.github.io` : 'https://nhathuynh25798.github.io');
export default defineConfig({ site: siteUrl, base: process.env.GITHUB_PAGES_BASE || '/', integrations: [sitemap()], output: 'static' });
