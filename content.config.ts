import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const poems = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/poems' }),
  schema: z.object({
    title: z.string(),
    poemSlug: z.string(),
    author: z.string().default('Huỳnh Trọng Nhật'),
    date: z.coerce.date().optional(),
    collection: z.string(),
    genre: z.string().default('Thơ tự do'),
    tags: z.array(z.string()).default([]),
    featured: z.boolean().default(false),
    draft: z.boolean().default(false),
    excerpt: z.string().optional(),
    order: z.number().optional(),
    variants: z.array(z.object({ label: z.string(), text: z.string() })).default([]),
  }),
});

const collectionsData = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/collections' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    color: z.string().default('#8B493D'),
    order: z.number(),
    story: z.array(z.object({
      title: z.string(),
      introduction: z.string(),
      poemSlugs: z.array(z.string()),
    })).optional(),
  }),
});

const prose = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/prose' }),
  schema: z.object({
    title: z.string(),
    proseSlug: z.string(),
    author: z.string().default('Huỳnh Trọng Nhật'),
    collection: z.string(),
    order: z.number(),
    excerpt: z.string().optional(),
  }),
});

export const collections = { poems, collections: collectionsData, prose };
