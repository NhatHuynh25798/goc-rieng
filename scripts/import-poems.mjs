import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

const source = process.argv[2] || 'tuyen-tap-tho.md';
const root = 'src/content/poems';
if (!fs.existsSync(source)) throw new Error(`Không tìm thấy nguồn: ${source}`);

const lines = fs.readFileSync(source, 'utf8').replace(/\r\n/g, '\n').split('\n');
const poems = [];
let section = 0;
let current = null;

function finish() {
  if (!current) return;
  const body = current.body.join('\n').trim();
  if (body) poems.push({ ...current, body });
  current = null;
}

for (const line of lines) {
  if (/^## I\./.test(line)) { finish(); section = 1; continue; }
  if (/^## II\./.test(line)) { finish(); section = 2; continue; }
  if (/^## (?:III\.|Văn xuôi)/.test(line)) { finish(); section = 0; continue; }
  if (section && /^#{3,4}\s/.test(line)) {
    finish();
    const heading = line.replace(/^#{3,4}\s+/, '').trim();
    const numbered = heading.match(/^(\d+)\.\s*(.*)$/);
    current = {
      title: (numbered ? numbered[2] : heading).trim(),
      sourceNumber: numbered?.[1],
      body: [],
      section,
    };
    continue;
  }
  if (current) current.body.push(line);
}
finish();

const slugify = (value) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase()
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const seriousBoatStory = [29, 26, 23, 28, 31, 36, 37, 32, 38];
const seriousBoatPosition = new Map(seriousBoatStory.map((number, index) => [number, index + 1]));
const lightBoatStory = [24, 25, 27, 30, 33, 34, 35, 39];
const lightBoatPosition = new Map(lightBoatStory.map((number, index) => [number, index + 1]));
const collectionFor = (title, boatCollection) => boatCollection
  ? boatCollection
  : /^(Gió đông|Chung tình|Hoa hồng|Hai mươi chín|Ức Tần Nga|Vài lời|Tờ mây 2|Tôi muốn|Bạn cùng trường|Quan tâm|Cháu tôi)/i.test(title) ? 'noi-rieng'
  : /^(Rảnh|Tết)/i.test(title) ? 'mot-chut-thong-dong' : 'chuyen-doi-chuyen-minh';
const genreFor = (body) => {
  const counts = body.split('\n').map((line) => line.trim()).filter(Boolean)
    .map((line) => line.replace(/^[-–—]\s*/, '').replace(/<br\s*\/?>/gi, '').trim().split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word)).length);
  if (counts.length === 4 && counts.every((count) => count === 7)) return 'Thất ngôn tứ tuyệt';
  if (counts.length >= 4 && counts.length % 2 === 0 && counts.every((count, index) => count === (index % 2 === 0 ? 6 : 8))) return 'Lục bát';
  return 'Thơ tự do';
};

fs.mkdirSync(root, { recursive: true });
const seen = new Set();
const expectedFiles = new Set();
let openingOrder = 0;
let closingOrder = 0;
for (const [index, poem] of poems.entries()) {
  const firstLine = poem.body.split('\n').find((line) => line.trim())?.trim() || '';
  const sourceNumber = Number(poem.sourceNumber);
  const seriousPosition = poem.section === 2 ? seriousBoatPosition.get(sourceNumber) : null;
  const lightPosition = poem.section === 2 ? lightBoatPosition.get(sourceNumber) : null;
  const storyNumber = seriousPosition || lightPosition;
  const boatCollection = seriousPosition ? 'chuyen-ben-do' : lightPosition ? 'ben-do-cong-so' : null;
  const title = storyNumber ? String(storyNumber).padStart(2, '0') : poem.title || firstLine.slice(0, 90) || `Bài thơ ${index + 1}`;
  const slug = seriousPosition ? `chuyen-ben-do-${title}` : lightPosition ? `ben-do-${title}` : slugify(title);
  if (seen.has(slug)) throw new Error(`Trùng slug: ${slug}`);
  seen.add(slug);
  const file = path.join(root, `${slug}.md`);
  expectedFiles.add(file);

  if (fs.existsSync(file)) {
    const old = fs.readFileSync(file, 'utf8');
    const marker = old.match(/^sourceHash: ([a-f0-9]+)$/m)?.[1];
    const oldPayload = old.replace(/^sourceHash: [a-f0-9]+\n/m, '');
    const oldHash = createHash('sha256').update(oldPayload).digest('hex');
    if (!marker || marker !== oldHash) throw new Error(`Từ chối ghi đè chỉnh sửa thủ công: ${file}`);
  }

  const collection = collectionFor(title, boatCollection);
  const order = poem.section === 1 ? ++openingOrder
    : seriousPosition ? 22 + seriousPosition
      : !lightPosition ? 31 + ++closingOrder : 38 + lightPosition;
  const excerpt = poem.body.split('\n').filter(Boolean).slice(0, 2).join(' ');
  const payload = `---\ntitle: ${JSON.stringify(title)}\npoemSlug: ${slug}\nauthor: Huỳnh Trọng Nhật\ncollection: ${collection}\ngenre: ${genreFor(poem.body)}\ntags: []\nfeatured: ${order === 1}\ndraft: false\norder: ${order}\nexcerpt: ${JSON.stringify(excerpt)}\nsourceHash: \n---\n\n${poem.body}\n`;
  const sourceHash = createHash('sha256').update(payload.replace('sourceHash: \n', '')).digest('hex');
  fs.writeFileSync(file, payload.replace('sourceHash: \n', `sourceHash: ${sourceHash}\n`));
}

for (const name of fs.readdirSync(root).filter((entry) => entry.endsWith('.md'))) {
  const file = path.join(root, name);
  if (expectedFiles.has(file)) continue;
  const old = fs.readFileSync(file, 'utf8');
  const marker = old.match(/^sourceHash: ([a-f0-9]+)$/m)?.[1];
  const oldPayload = old.replace(/^sourceHash: [a-f0-9]+\n/m, '');
  const oldHash = createHash('sha256').update(oldPayload).digest('hex');
  if (!marker || marker !== oldHash) throw new Error(`Không xóa mục đã chỉnh sửa thủ công: ${file}`);
  fs.unlinkSync(file);
}

const collections = [
  { id: 'noi-rieng', title: 'Nỗi riêng', description: 'Thơ trữ tình, tình cảm và những điều tự vấn.', color: '#9b6958', order: 1 },
  {
    id: 'chuyen-ben-do', title: 'Chuyện bến đò', description: 'Một chuyện tình qua những chuyến đò: từ gặp gỡ, mong đợi đến xa cách.', color: '#687b76', order: 2,
    story: [
      { title: 'I. Gặp', introduction: 'Bên một bến sông nọ, có chàng trai ngày ngày chèo đò đưa khách. Chuyện bắt đầu cũng bình thường như bao chuyến sang sông khác.', poemSlugs: ['chuyen-ben-do-01'] },
      { title: 'II. Mến', introduction: 'Khách qua sông người đến kẻ đi. Chẳng biết tự bao giờ, giữa những người từng bước xuống con đò ấy, có một người khiến chàng trở nên dễ mến trong mắt nàng.', poemSlugs: ['chuyen-ben-do-02'] },
      { title: 'III. Đợi', introduction: 'Rồi những chuyến sang sông không còn chỉ là chuyện sang sông. Có người đến muộn, có người chịu đợi; con đò vì thế đôi lần chưa vội rời bến.', poemSlugs: ['chuyen-ben-do-03', 'chuyen-ben-do-04'] },
      { title: 'IV. Xa', introduction: 'Nhưng đường xa rồi cũng thành xa cách. Người khách chẳng còn thường qua bến cũ; chỉ thỉnh thoảng theo mây gió gửi về một câu hỏi mà năm tháng vẫn chưa làm nàng quên được.', poemSlugs: ['chuyen-ben-do-05', 'chuyen-ben-do-06'] },
      { title: 'V. Lỡ', introduction: 'Chẳng rõ câu hỏi ấy có bao giờ đến được bến sông. Chỉ biết rồi một ngày, người khách năm xưa cũng bước lên một chuyến xe — nhưng không phải để trở về.', poemSlugs: ['chuyen-ben-do-07'] },
      { title: 'VI. Trôi', introduction: 'Người đã theo người, nước vẫn theo dòng. Bến cũ rồi cũng trở về với những ngày bình thường: đò lại sang sông, khách lại đến rồi đi. Chỉ có đôi khi một chuyến đò khua nước cũng đủ khiến chuyện cũ dường như lay động.', poemSlugs: ['chuyen-ben-do-08', 'chuyen-ben-do-09'] },
    ],
  },
  { id: 'ben-do-cong-so', title: 'Bến đò công sở', description: 'Chùm thơ con đò công sở, đặt đơn nhóm trên Grabfood', color: '#7c8e86', order: 3 },
  { id: 'chuyen-doi-chuyen-minh', title: 'Chuyện đời, chuyện mình', description: 'Tự sự, tự trào và những chuyện thường nhật.', color: '#a28457', order: 4 },
  { id: 'mot-chut-thong-dong', title: 'Một chút thong dong', description: 'Thiên nhiên, mùa tiết và những khoảng thảnh thơi.', color: '#79816b', order: 5 },
];
const expectedCollectionFiles = new Set(collections.map((collection) => `${collection.id}.json`));
for (const name of fs.readdirSync('src/content/collections').filter((entry) => entry.endsWith('.json'))) {
  if (!expectedCollectionFiles.has(name)) fs.unlinkSync(path.join('src/content/collections', name));
}
for (const collection of collections) fs.writeFileSync(`src/content/collections/${collection.id}.json`, `${JSON.stringify(collection, null, 2)}\n`);

console.log(`Import thành công ${poems.length} bài thơ từ bản tuyển tập mới.`);
console.log('17 bài con đò được sắp theo mạch truyện và hiển thị bằng số thứ tự.');
