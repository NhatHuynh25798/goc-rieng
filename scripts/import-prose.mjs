import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

const source = process.argv[2] || 'tuyen-tap-tho.md';
const outputDir = 'src/content/prose';
const sourceText = fs.readFileSync(source, 'utf8').replace(/\r\n/g, '\n');
const marker = sourceText.indexOf('## Văn xuôi');
if (marker < 0) throw new Error('Không tìm thấy mục Văn xuôi trong file nguồn.');

const entries = [];
let current = null;
function finish() {
  if (!current) return;
  // Source prose paragraphs occupy one physical line each. Keep consecutive
  // Markdown blockquote lines together so lyric excerpts render as compact stanzas.
  const lines = current.body.join('\n').split('\n');
  let formatted = '';
  let previousWasQuote = false;
  for (const line of lines) {
    if (!line.trim()) {
      if (formatted && !formatted.endsWith('\n\n')) formatted += '\n\n';
      previousWasQuote = false;
      continue;
    }
    const isQuote = /^\s*>/.test(line);
    if (!formatted) formatted = line;
    else if (isQuote && previousWasQuote) formatted += `\n${line}`;
    else if (formatted.endsWith('\n\n')) formatted += line;
    else formatted += `\n\n${line}`;
    previousWasQuote = isQuote;
  }
  current.body = formatted.trim();
  if (!current.body) throw new Error(`Bài văn xuôi không có nội dung: ${current.title}`);
  entries.push(current);
  current = null;
}
for (const line of sourceText.slice(marker).split('\n').slice(1)) {
  if (/^##\s+/.test(line)) break;
  const heading = line.match(/^###\s+(.+?)\s*$/);
  if (heading) {
    finish();
    current = { title: heading[1].trim(), body: [] };
  } else if (current) current.body.push(line);
}
finish();

const slugify = (value) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
fs.mkdirSync(outputDir, { recursive: true });
const seen = new Set();
const expectedFiles = new Set();
for (const [index, entry] of entries.entries()) {
  const slug = slugify(entry.title);
  if (seen.has(slug)) throw new Error(`Trùng slug văn xuôi: ${slug}`);
  seen.add(slug);
  const file = path.join(outputDir, `${slug}.md`);
  expectedFiles.add(file);
  const digest = createHash('sha256').update(entry.body).digest('hex');
  if (fs.existsSync(file)) {
    const old = fs.readFileSync(file, 'utf8');
    const oldDigest = old.match(/^sourceHash: ([a-f0-9]+)$/m)?.[1];
    const oldBody = old.split('\n---\n\n').slice(1).join('\n---\n\n').trimEnd();
    if (!oldDigest || oldDigest !== createHash('sha256').update(oldBody).digest('hex')) {
      throw new Error(`Từ chối ghi đè chỉnh sửa thủ công: ${file}`);
    }
  }
  const excerpt = entry.body.split('\n').find((line) => line.trim() && !/^#{1,6}\s/.test(line.trim()))?.trim() || '';
  const content = `---\ntitle: ${JSON.stringify(entry.title)}\nproseSlug: ${slug}\nauthor: Huỳnh Trọng Nhật\ncollection: van-xuoi\norder: ${index + 1}\nexcerpt: ${JSON.stringify(excerpt.slice(0, 180))}\nsourceHash: ${digest}\n---\n\n${entry.body}\n`;
  fs.writeFileSync(file, content);
}
for (const name of fs.readdirSync(outputDir).filter((entry) => entry.endsWith('.md'))) {
  const file = path.join(outputDir, name);
  if (expectedFiles.has(file)) continue;
  const old = fs.readFileSync(file, 'utf8');
  const oldDigest = old.match(/^sourceHash: ([a-f0-9]+)$/m)?.[1];
  const oldBody = old.split('\n---\n\n').slice(1).join('\n---\n\n').trimEnd();
  if (!oldDigest || oldDigest !== createHash('sha256').update(oldBody).digest('hex')) {
    throw new Error(`Không xóa bài đã chỉnh sửa thủ công: ${file}`);
  }
  fs.unlinkSync(file);
}
console.log(`Import thành công ${entries.length} bài văn xuôi: ${entries.map((entry) => entry.title).join(', ')}.`);
