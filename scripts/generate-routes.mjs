import fs from 'node:fs';
import path from 'node:path';
const collections = fs.readdirSync('src/content/collections').filter(x=>x.endsWith('.json')).map(x=>JSON.parse(fs.readFileSync(path.join('src/content/collections',x),'utf8')));

const poemsDir = 'src/content/poems';
const routeDir = 'src/pages/bai-tho';
fs.mkdirSync(routeDir, { recursive: true });
const expectedPoemRoutes = new Set();
for (const name of fs.readdirSync(poemsDir).filter((x) => x.endsWith('.md'))) {
  const slug = name.slice(0, -3);
  const route = path.join(routeDir, `${slug}.astro`);
  expectedPoemRoutes.add(route);
  const source = `---
import Base from '../../layouts/Base.astro';
import { getCollection, getEntry, render } from 'astro:content';
import { collections } from '../../site.config';
const poem = (await getEntry('poems', ${JSON.stringify(slug)}))!;
const all = (await getCollection('poems')).sort((a,b)=>(a.data.order||0)-(b.data.order||0));
const idx = all.findIndex(p=>p.id===${JSON.stringify(slug)}), col=collections.find(c=>c.id===poem.data.collection)!;
const prev=all[idx-1], next=all[idx+1], base=import.meta.env.BASE_URL; const {Content}=await render(poem);
---
<Base title={\`${'${poem.data.title}'} — Một vài câu thơ\`} description={poem.data.excerpt}>
<Fragment slot="head"><meta property="og:title" content={poem.data.title}/><meta property="og:description" content={poem.data.excerpt}/><meta property="og:type" content="article"/><script type="application/ld+json" is:inline set:html={JSON.stringify({'@context':'https://schema.org','@type':'CreativeWork','name':poem.data.title,'author':{'@type':'Person','name':poem.data.author},'inLanguage':'vi',...(poem.data.date?{dateCreated:poem.data.date.toISOString()}:{}),'text':poem.body})}/></Fragment>
<article class="poem-page"><div class="breadcrumb"><a href={base}>Trang chủ</a>　/　<a href={\`${'${base}tap-tho/${col.id}/'}\`}>{col.title}</a></div><span class="poem-kicker">{col.title}</span><h1>{poem.data.title}</h1>{poem.data.date&&<div class="poem-date">{poem.data.date.toLocaleDateString('vi-VN',{day:'numeric',month:'long',year:'numeric'})}</div>}
<div class="poem-tools"><button id="copy-poem">Sao chép</button><button id="share-poem">Chia sẻ</button><button id="smaller">A−</button><button id="larger">A+</button><button id="focus">Tập trung</button></div><div class="poem-content" id="poem-text"><Content/></div><div class="signature">Huỳnh Trọng Nhật</div>{poem.data.variants?.length>0&&<section class="variants"><h2>Dị bản</h2>{poem.data.variants.map(v=><div><p class="muted">{v.label}</p><div class="poem-content">{v.text}</div></div>)}</section>}
<nav class="neighbors">{prev?<a href={\`${'${base}bai-tho/${prev.data.poemSlug}/'}\`}>← {prev.data.title}</a>:<span/>}{next&&<a href={\`${'${base}bai-tho/${next.data.poemSlug}/'}\`}>{next.data.title} →</a>}</nav>
<section class="related"><h2>Cùng tập thơ</h2><div class="poem-list">{all.filter(p=>p.data.collection===poem.data.collection&&p.id!==poem.id).slice(0,4).map(p=><a class="poem-row" href={\`${'${base}bai-tho/${p.data.poemSlug}/'}\`}><h3>{p.data.title}</h3><span>↗</span></a>)}</div></section></article>
<script is:inline define:vars={{title:poem.data.title,author:poem.data.author}}>
const body=document.querySelector('#poem-text');document.querySelector('#copy-poem').onclick=async()=>{await navigator.clipboard.writeText(title+'\\n\\n'+body.innerText+'\\n\\n— '+author+'\\n'+location.href);document.querySelector('#copy-poem').textContent='Đã chép'};document.querySelector('#share-poem').onclick=()=>navigator.share?navigator.share({title,url:location.href}):navigator.clipboard.writeText(location.href);const savedSize=localStorage.getItem('poetry-font-size');if(savedSize)body.style.fontSize=savedSize+'px';const resize=delta=>{const n=Math.max(14,Math.min(30,parseFloat(getComputedStyle(body).fontSize)+delta));body.style.fontSize=n+'px';localStorage.setItem('poetry-font-size',n)};document.querySelector('#larger').onclick=()=>resize(1);document.querySelector('#smaller').onclick=()=>resize(-1);document.querySelector('#focus').onclick=()=>document.body.classList.toggle('reading-focus');document.addEventListener('keydown',e=>{if(e.key==='Escape')document.body.classList.remove('reading-focus')});
</script></Base>`;
  fs.writeFileSync(route, source);
}
for (const name of fs.readdirSync(routeDir).filter((x) => x.endsWith('.astro'))) {
  const route = path.join(routeDir, name);
  if (name !== '[slug].astro' && !expectedPoemRoutes.has(route)) fs.unlinkSync(route);
}
const dynamic = path.join(routeDir, '[slug].astro');
if (fs.existsSync(dynamic)) fs.unlinkSync(dynamic);
const collectionRouteDir = 'src/pages/tap-tho';
const expectedCollectionRoutes = new Set();
for (const c of collections) {
  const route = path.join(collectionRouteDir, `${c.id}.astro`);
  expectedCollectionRoutes.add(route);
  const source = `---
import Base from '../../layouts/Base.astro';import {getCollection} from 'astro:content';
const col=${JSON.stringify({ ...c, story: c.story || [] })};const poems=(await getCollection('poems')).filter(p=>p.data.collection===col.id).sort((a,b)=>(a.data.order||0)-(b.data.order||0));const base=import.meta.env.BASE_URL;
---
<Base title={\`${'${col.title}'} — Một vài câu thơ\`}><section class="wrap page-intro"><a class="text-link" href={\`${'${base}tap-tho/'}\`}>← Tất cả tập thơ</a><div class="collection-intro"><div class="collection-large" style={\`${'--cover:${col.color}'}\`}>{col.title}</div><div><span class="eyebrow">Tập thơ · {poems.length} bài</span><h1>{col.title}</h1><p>{col.description}</p></div></div></section><section class="wrap chapter">{col.story?.length?<div class="story-chapters">{col.story.map((chapter: {title: string; introduction: string; poemSlugs: string[]})=><section class="story-chapter"><span class="eyebrow">{chapter.title}</span><p class="story-introduction">{chapter.introduction}</p><div class="poem-list">{poems.filter(p=>chapter.poemSlugs.includes(p.data.poemSlug)).map(p=><a class="poem-row" href={base+'bai-tho/'+p.data.poemSlug+'/'}><div><h3>{p.data.title}</h3><small>{p.data.date?.toLocaleDateString('vi-VN')||'Chưa ghi ngày'}</small></div><span class="muted">↗</span><p class="excerpt">{p.data.excerpt}</p></a>)}</div></section>)}</div>:<div class="poem-list">{poems.map(p=><a class="poem-row" href={base+'bai-tho/'+p.data.poemSlug+'/'}><div><h3>{p.data.title}</h3><small>{p.data.date?.toLocaleDateString('vi-VN')||'Chưa ghi ngày'}</small></div><span class="muted">↗</span><p class="excerpt">{p.data.excerpt}</p></a>)}</div>}</section></Base>`;
  fs.writeFileSync(route, source);
}
for (const name of fs.readdirSync(collectionRouteDir).filter((x) => x.endsWith('.astro') && x !== 'index.astro')) {
  const route = path.join(collectionRouteDir, name);
  if (!expectedCollectionRoutes.has(route)) fs.unlinkSync(route);
}
const dynamicCollection = path.join(collectionRouteDir, '[slug].astro');
if (fs.existsSync(dynamicCollection)) fs.unlinkSync(dynamicCollection);
const proseDir = 'src/content/prose';
const proseRouteDir = 'src/pages/van-xuoi';
fs.mkdirSync(proseRouteDir, { recursive: true });
const expectedProseRoutes = new Set();
for (const name of fs.readdirSync(proseDir).filter((x) => x.endsWith('.md'))) {
  const slug = name.slice(0, -3);
  const route = path.join(proseRouteDir, `${slug}.astro`);
  expectedProseRoutes.add(route);
  const source = `---
import Base from '../../layouts/Base.astro';
import { getCollection, getEntry, render } from 'astro:content';
const article=(await getEntry('prose',${JSON.stringify(slug)}))!;
const all=(await getCollection('prose')).sort((a,b)=>a.data.order-b.data.order);
const idx=all.findIndex(p=>p.id===${JSON.stringify(slug)}),prev=all[idx-1],next=all[idx+1],base=import.meta.env.BASE_URL;
const {Content}=await render(article);
---
<Base title={\`${'${article.data.title}'} — Văn xuôi\`} description={article.data.excerpt}>
<Fragment slot="head"><meta property="og:title" content={article.data.title}/><meta property="og:description" content={article.data.excerpt}/><meta property="og:type" content="article"/><script type="application/ld+json" is:inline set:html={JSON.stringify({'@context':'https://schema.org','@type':'Article','headline':article.data.title,'author':{'@type':'Person','name':article.data.author},'inLanguage':'vi','articleBody':article.body})}/></Fragment>
<article class="poem-page prose-page"><div class="breadcrumb"><a href={base}>Trang chủ</a>　/　<a href={\`${'${base}van-xuoi/'}\`}>Văn xuôi</a></div><span class="poem-kicker">Văn xuôi</span><h1>{article.data.title}</h1>${fs.existsSync('public/images/'+slug+'.jpg') ? '<figure class="article-illustration"><img src={base+"images/'+slug+'.jpg"} alt={article.data.title} /></figure>' : ''}<div class="poem-tools"><button id="copy-prose">Sao chép</button><button id="share-prose">Chia sẻ</button><button id="smaller">A−</button><button id="larger">A+</button><button id="focus">Tập trung</button></div><div class="prose-content" id="prose-text"><Content/></div><div class="signature">Huỳnh Trọng Nhật</div>
<nav class="neighbors">{prev?<a href={\`${'${base}van-xuoi/${prev.data.proseSlug}/'}\`}>← {prev.data.title}</a>:<span/>}{next&&<a href={\`${'${base}van-xuoi/${next.data.proseSlug}/'}\`}>{next.data.title} →</a>}</nav></article>
<script is:inline define:vars={{title:article.data.title,author:article.data.author}}>
const body=document.querySelector('#prose-text');document.querySelector('#copy-prose').onclick=async()=>{await navigator.clipboard.writeText(title+'\\n\\n'+body.innerText+'\\n\\n— '+author+'\\n'+location.href);document.querySelector('#copy-prose').textContent='Đã chép'};document.querySelector('#share-prose').onclick=()=>navigator.share?navigator.share({title,url:location.href}):navigator.clipboard.writeText(location.href);const savedSize=localStorage.getItem('poetry-font-size');if(savedSize)body.style.fontSize=savedSize+'px';const resize=delta=>{const n=Math.max(14,Math.min(30,parseFloat(getComputedStyle(body).fontSize)+delta));body.style.fontSize=n+'px';localStorage.setItem('poetry-font-size',n)};document.querySelector('#larger').onclick=()=>resize(1);document.querySelector('#smaller').onclick=()=>resize(-1);document.querySelector('#focus').onclick=()=>document.body.classList.toggle('reading-focus');document.addEventListener('keydown',e=>{if(e.key==='Escape')document.body.classList.remove('reading-focus')});
</script></Base>`;
  fs.writeFileSync(route, source);
}
for (const name of fs.readdirSync(proseRouteDir).filter((x) => x.endsWith('.astro') && x !== 'index.astro')) {
  const route = path.join(proseRouteDir, name);
  if (!expectedProseRoutes.has(route)) fs.unlinkSync(route);
}
const proseIndex = `${proseRouteDir}/index.astro`;
fs.writeFileSync(proseIndex, `---
import Base from '../../layouts/Base.astro';import {getCollection} from 'astro:content';
const articles=(await getCollection('prose')).sort((a,b)=>a.data.order-b.data.order);const base=import.meta.env.BASE_URL;
---
<Base title="Văn xuôi — Một vài câu thơ"><section class="wrap page-intro"><span class="eyebrow">Tản mạn và ghi chép</span><h1>Văn xuôi</h1><p>{articles.length} bài viết từ tuyển tập của Huỳnh Trọng Nhật.</p></section><section class="wrap chapter"><div class="poem-list">${'{articles.map(p=><a class="poem-row" href={`${base}van-xuoi/${p.data.proseSlug}/`}><div><h3>{p.data.title}</h3><small>Huỳnh Trọng Nhật</small></div><span>↗</span><p class="excerpt">{p.data.excerpt}</p></a>)}'}</div></section></Base>`);
