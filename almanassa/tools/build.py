#!/usr/bin/env python3
"""يبني صفحات موقع المنصّة من episodes.json.

الصفحات: الرئيسية، كل الحلقات، صفحة لكل حلقة (e/<رقم>/)، صوت الجمهور، عن البرنامج، 404.
التشغيل:  python3 tools/build.py   (من مجلد الموقع)
"""
import html
import json
import os
import re
import shutil

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = 'https://ai-digital-team.github.io/almanassa/site/'
OUT = os.path.join(BASE, 'site')  # الموقع منفصل عن الصفحة الأصلية
SHOW = 'المنصّة مع تركي العجمة'
DESC = 'كل حلقات برنامج المنصّة مع تركي العجمة في موقع واحد، تُشاهد من القناة الرسمية على يوتيوب.'
ABOUT = 'برنامج رياضي سعودي يقدّمه تركي العجمة: نقاش مباشر وصريح في أحداث كرة القدم، وضيوف من قلب الملعب والإدارة والإعلام.'
V = '5'  # رقم نسخة الملفات (لتحديث الكاش)

def short(t):
    t = t or ''
    t = re.sub(r'\s*[|｜\-–—:]\s*(برنامج\s*)?(ال)?منص[ةه]\s*', ' ', t)
    t = re.sub(r'(برنامج\s*)?(ال)?منص[ةه]\s*[|｜\-–—:]\s*', '', t)
    t = re.sub(r'\s*[|｜\-–—]?\s*مع\s+تركي\s+العجم[ةه]\s*', ' ', t)
    return re.sub(r'\s{2,}', ' ', t).strip() or t


esc = lambda s: html.escape(str(s or ''), quote=True)

ICON = {
    'home': '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h5v-6h4v6h5V10"/>',
    'eps': '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9l5 3-5 3z"/>',
    'fans': '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/><path d="M8.5 12h.01M12 12h.01M15.5 12h.01"/>',
    'about': '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>',
}
svg = lambda k, s=20: f'<svg width="{s}" height="{s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{ICON[k]}</svg>'
YT_SVG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8zM9.8 15.1V8.9l5.7 3.1z"/></svg>'
PLAY = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4l13 8-13 8z"/></svg>'
NAV = [('home', '', 'الرئيسية', 'الرئيسية'), ('eps', 'episodes/', 'كل الحلقات', 'الحلقات'),
       ('fans', 'fans/', 'صوت الجمهور', 'الجمهور'), ('about', 'about/', 'عن البرنامج', 'البرنامج')]


def page(*, root, page, active, title, desc, url, image, body, extra_head='', body_attr='', yt=False):
    links = ''.join(f'<a href="{root}{h}"{" aria-current=page" if k == active else ""}>{n}</a>' for k, h, n, _ in NAV)
    tabs = ''.join(f'<a href="{root}{h}"{" aria-current=page" if k == active else ""}>{svg(k, 22)}{s}</a>' for k, h, _, s in NAV)
    foot = ''.join(f'<li><a href="{root}{h}">{n}</a></li>' for k, h, n, _ in NAV)
    return f'''<!DOCTYPE html>
<html lang="ar" dir="rtl" data-root="{root}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{url}">
<meta property="og:type" content="{'video.episode' if page == 'episode' else 'website'}">
<meta property="og:site_name" content="{SHOW}">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:image" content="{image}">
<meta property="og:url" content="{url}">
<meta property="og:locale" content="ar_SA">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#070a08">
<link rel="icon" href="{root}assets/icon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://i.ytimg.com">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Alexandria:wght@500;700;800;900&family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="{root}assets/site.css?v={V}">
{'<link rel="preconnect" href="https://www.youtube.com"><script async src="https://www.youtube.com/iframe_api"></script>' if yt else ''}{extra_head}
</head>
<body data-page="{page}"{body_attr}>
<a class="skip" href="#main">انتقل إلى المحتوى</a>
<header class="nav solid" id="nav">
  <div class="wrap">
    <a class="logo" href="{root}" aria-label="{SHOW}: الرئيسية"><img src="{root}assets/logo.png" alt="{SHOW}" width="640" height="253"></a>
    <nav class="links" aria-label="أقسام الموقع">{links}</nav>
    <button class="snd" id="snd" type="button" aria-pressed="true" aria-label="أصوات الموقع" title="أصوات الموقع"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5L6 9H2v6h4l5 4z"/><path class="w" d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/><path class="x" d="M22 9l-6 6M16 9l6 6"/></svg></button>
    <a class="btn red sm sub" href="https://www.youtube.com/@thmanyahsports?sub_confirmation=1" target="_blank" rel="noopener">{YT_SVG}اشترك</a>
  </div>
</header>
<main id="main">
{body}
</main>
<footer class="site"><div class="wrap">
  <div class="fgrid">
    <div><img src="{root}assets/logo.png" alt="{SHOW}" width="640" height="253" loading="lazy"><p>{ABOUT}</p></div>
    <div><h4>الموقع</h4><ul>{foot}</ul></div>
    <div><h4>على يوتيوب</h4><ul><li><a class="sub" href="https://www.youtube.com/@thmanyahsports?sub_confirmation=1" target="_blank" rel="noopener">اشترك في القناة ↗</a></li><li><a class="plLink" href="#" target="_blank" rel="noopener">قائمة التشغيل ↗</a></li></ul></div>
  </div>
  <div class="fbot"><span>كل الحلقات معروضة من القناة الرسمية على يوتيوب</span><span class="upd"></span></div>
</div></footer>
<nav class="tabbar" aria-label="التنقل">{tabs}</nav>
<div class="toast" id="toast" role="status"></div>
<script src="{root}assets/app.js?v={V}" defer></script>
</body>
</html>
'''


def head(root, crumbs, title, sub='', small=''):
    c = ''.join(f'<a href="{root}{h}">{n}</a><i>‹</i>' for h, n in crumbs)
    return f'''<section class="phead"><div class="wrap">
  <div class="crumbs">{c}<span>{esc(small or title)}</span></div>
  <h1>{esc(title)}</h1>{f'<p>{esc(sub)}</p>' if sub else ''}
</div></section>'''


SCORE = '''<div class="score" aria-label="أرقام البرنامج">
      <div><b data-count="eps">0</b><span>حلقة</span></div>
      <div><b data-count="views">0</b><span>مشاهدة على يوتيوب</span></div>
      <div><b data-count="hours">0</b><span>ساعة محتوى</span></div>
      <div><b id="lastDate">—</b><span>آخر حلقة</span></div>
    </div>'''

FANS = '''<div class="fans">
      <article class="fcard poll rv" aria-labelledby="pollQ">
        <div class="ftag"><span class="dot"></span>تصويت الحلقة</div>
        <h3 id="pollQ">—</h3>
        <div class="opts" id="pollOpts" role="group" aria-labelledby="pollQ"></div>
        <p class="fnote" id="pollNote"></p>
      </article>
      <article class="fcard ask rv" aria-labelledby="askH">
        <div class="ftag"><span class="dot"></span>اسأل تركي</div>
        <h3 id="askH">لديك سؤال أو رأي للحلقة القادمة؟</h3>
        <form id="askF" novalidate>
          <label class="fld"><span>اسمك</span><input id="askN" maxlength="40" autocomplete="name" placeholder="مثلًا: أبو فهد"></label>
          <label class="fld"><span>سؤالك</span><textarea id="askT" maxlength="280" rows="4" required placeholder="اكتب سؤالك لتركي العجمة…"></textarea><i class="cnt" id="askC">0 / 280</i></label>
          <button class="btn gold" id="askB" type="submit"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/></svg>أرسل السؤال</button>
        </form>
        <div class="sent" id="askOk" hidden><span class="ok"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#1b1407" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg></span><b>وصل سؤالك</b><p>قد تُطرح أفضل الأسئلة في الحلقة القادمة.</p><button class="chip" id="askAgain" type="button">أرسل سؤالًا آخر</button></div>
      </article>
    </div>'''


def home(root=''):
    body = f'''<section class="hero" aria-label="{SHOW}">
    <div class="bg"><img src="assets/poster.jpg" alt="بوستر برنامج {SHOW}" width="1731" height="909" fetchpriority="high"><div class="lights" aria-hidden="true"><span class="beam"></span><i></i><i></i></div></div>
    <div class="wrap hcopy">
      <h1 class="sr">{SHOW}: الموقع الرسمي للحلقات</h1>
      <div class="cta">
        <a class="btn gold" id="playLatest" href="episodes/">{PLAY}شاهد أحدث حلقة</a>
        <a class="btn ghost" href="episodes/">تصفّح كل الحلقات</a>
        <span class="kicker"><span class="live"></span><span id="kick">أحدث حلقة متاحة الآن</span></span>
      </div>
    </div>
  </section>

  <div class="wrap board rv">{SCORE}</div>

  <section class="block wrap" id="new">
    <div class="sh rv"><div class="t"><small>على المنصّة الآن</small><h2>أحدث حلقة</h2></div></div>
    <article class="feat rv" id="feat" hidden>
      <a class="md" href="episodes/"><img alt="" width="1280" height="720"><span class="pbtn"><svg width="30" height="30" viewBox="0 0 24 24" fill="#1b1407" aria-hidden="true"><path d="M8 4.5l12 7.5-12 7.5z"/></svg></span></a>
      <div class="tx">
        <div class="meta"></div>
        <h3>—</h3>
        <div class="cta"><a class="btn gold go" href="episodes/">{PLAY}شاهد الحلقة</a></div>
      </div>
    </article>
  </section>

  <section class="block wrap">
    <div class="sh rv"><div class="t"><small>الحلقات السابقة</small><h2>شاهد أيضًا</h2></div><a class="seeall" href="episodes/">كل الحلقات ←</a></div>
    <div class="row rv" id="latest"></div>
  </section>

  <section class="block wrap" id="top5" hidden>
    <div class="sh rv"><div class="t"><small>التشكيلة الأساسية</small><h2>الأكثر مشاهدة</h2></div><a class="seeall" href="episodes/?sort=views">الترتيب الكامل ←</a></div>
    <div class="top5 rv" id="t5"></div>
  </section>

  <section class="block wrap" id="fans">
    <div class="sh rv"><div class="t"><small>صوت الجمهور</small><h2>شارك في المنصّة</h2></div><a class="seeall" href="fans/">صفحة الجمهور ←</a></div>
    {FANS}
  </section>

  <section class="block wrap">
    <div class="cards3">
      <a class="ncard rv" href="episodes/"><span class="ic">{svg('eps', 24)}</span><b>الأرشيف الكامل</b><span>كل حلقات البرنامج مع البحث باسم الضيف أو الموضوع، والترتيب حسب الأحدث أو الأكثر مشاهدة.</span><em>تصفّح <span id="epCount"></span> حلقة ←</em></a>
      <a class="ncard rv" href="fans/"><span class="ic">{svg('fans', 24)}</span><b>صوت الجمهور</b><span>صوّت في سؤال الحلقة، وأرسل سؤالك لتركي العجمة ليُطرح في الحلقات القادمة.</span><em>شارك الآن ←</em></a>
      <a class="ncard rv" href="about/"><span class="ic">{svg('about', 24)}</span><b>عن البرنامج</b><span>تعرّف على المنصّة وأرقامها، واشترك في القناة الرسمية لتصلك الحلقات أولًا بأول.</span><em>اعرف أكثر ←</em></a>
    </div>
  </section>'''
    return page(root=root, page='home', active='home', title=f'{SHOW}: كل الحلقات', desc=DESC, url=SITE,
                image=SITE + 'assets/og.jpg', body=body)


def episodes_page():
    r = '../'
    body = head(r, [('', 'الرئيسية')], 'كل الحلقات', 'أرشيف حلقات المنصّة كاملًا. ابحث باسم ضيف أو موضوع، أو اكتب رقم الحلقة.') + '''
  <section class="wrap" style="padding-top:26px">
    <div class="sh">
      <div class="t"><small id="found">—</small></div>
      <div class="tools">
        <label class="find"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input id="q" type="search" placeholder="ابحث باسم ضيف أو موضوع أو رقم" aria-label="بحث في الحلقات"></label>
        <div class="tools" role="group" aria-label="ترتيب">
          <button class="chip on" type="button" data-sort="new" aria-pressed="true">الأحدث</button>
          <button class="chip" type="button" data-sort="old" aria-pressed="false">الأقدم</button>
          <button class="chip" type="button" data-sort="views" aria-pressed="false">الأكثر مشاهدة</button>
        </div>
      </div>
    </div>
    <div class="grid" id="grid"></div>
    <div class="more"><button class="btn ghost" id="moreBtn" type="button" hidden>عرض المزيد من الحلقات</button></div>
  </section>'''
    return page(root=r, page='episodes', active='eps', title=f'كل الحلقات | {SHOW}', desc=DESC,
                url=SITE + 'episodes/', image=SITE + 'assets/og.jpg', body=body)


def episode_page(e, n_total):
    r = '../../'
    no, full = e['pos'], e['title']
    title = short(full)
    vid = e['id']
    desc = f'الحلقة {no} من برنامج {SHOW}. شاهدها كاملة من القناة الرسمية على يوتيوب.'
    img = f'https://i.ytimg.com/vi/{vid}/maxresdefault.jpg'
    ld = {'@context': 'https://schema.org', '@type': 'VideoObject', 'name': title, 'description': desc,
          'thumbnailUrl': [img, f'https://i.ytimg.com/vi/{vid}/hqdefault.jpg'],
          'embedUrl': f'https://www.youtube.com/embed/{vid}', 'url': f'https://www.youtube.com/watch?v={vid}'}
    if e.get('date'):
        ld['uploadDate'] = e['date']
    if e.get('seconds'):
        s = int(e['seconds']); ld['duration'] = f'PT{s // 3600}H{s % 3600 // 60}M{s % 60}S'
    chev = lambda d: f'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="{d}"/></svg>'
    body = f'''<section class="phead epage"><div class="wrap">
    <div class="crumbs"><a href="{r}">الرئيسية</a><i>‹</i><a href="{r}episodes/">كل الحلقات</a><i>‹</i><span>الحلقة {no}</span></div>
  </div></section>
  <section class="wrap epage">
    <div class="watchbox">
      <div>
        <div class="screen"><div class="player" id="pbox">
          <div class="ph" id="ph"><span class="pbtn"><svg width="30" height="30" viewBox="0 0 24 24" fill="#1b1407" aria-hidden="true"><path d="M8 4.5l12 7.5-12 7.5z"/></svg></span><span class="note" id="phNote"></span></div>
          <div id="yt"></div>
          <div class="endc" id="endc" hidden><div><small></small><b></b><div class="cta"><a class="btn gold go" href="#">{PLAY}شاهد الآن</a><button class="btn ghost" id="endStop" type="button">إلغاء</button></div></div></div>
        </div></div>
        <div class="now">
          <div class="meta" id="nMeta"><span>الحلقة <b>{no}</b></span></div>
          <h1>{esc(title)}</h1>
          <div class="acts">
            <a class="chip" id="prev">{chev('M9 6l6 6-6 6')}الحلقة الأحدث</a>
            <a class="chip" id="next">الحلقة الأقدم{chev('M15 6l-6 6 6 6')}</a>
            <button class="chip" id="share" type="button">{chev('M15 5l6 6-6 6M21 11H9a6 6 0 0 0-6 6v2')}مشاركة</button>
            <button class="chip" id="auto" type="button" aria-pressed="true">{chev('M17 2l4 4-4 4M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4M21 13v1a4 4 0 0 1-4 4H3')}تشغيل تلقائي</button>
            <a class="chip" id="ytl" href="https://www.youtube.com/watch?v={vid}" target="_blank" rel="noopener">افتح في يوتيوب ↗</a>
          </div>
          <div class="shareto"><span>شارك الحلقة:</span>
            <a class="chip" id="shWa" href="#" target="_blank" rel="noopener">واتساب</a>
            <a class="chip" id="shX" href="#" target="_blank" rel="noopener">إكس</a>
            <button class="chip" id="shCp" type="button">نسخ الرابط</button>
          </div>
        </div>
      </div>
      <aside class="queue" aria-label="قائمة الحلقات">
        <div class="qh"><b>قائمة الحلقات</b><div class="m" id="qM"></div><div class="prog"><i id="qP"></i></div></div>
        <div class="ql" id="ql"></div>
      </aside>
    </div>
  </section>

  <section class="block wrap">
    <div class="sh rv"><div class="t"><small>من المنصّة</small><h2>حلقات أخرى</h2></div><a class="seeall" href="{r}episodes/">كل الحلقات ←</a></div>
    <div class="row rv" id="more"></div>
  </section>

  <section class="block wrap">
    <div class="cards3 two">
      <a class="ncard rv" href="{r}fans/"><span class="ic">{svg('fans', 24)}</span><b>صوّت في سؤال الحلقة</b><span>شارك برأيك وشاهد نتيجة تصويت الجمهور.</span><em>صوت الجمهور ←</em></a>
      <a class="ncard rv" href="{r}fans/#askF"><span class="ic">{svg('fans', 24)}</span><b>اسأل تركي</b><span>أرسل سؤالك ليُطرح في الحلقات القادمة.</span><em>أرسل سؤالك ←</em></a>
    </div>
  </section>'''
    extra = f'\n<link rel="preload" as="image" href="{img}">\n<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>'
    return page(root=r, page='episode', active='eps', title=f'{title} | المنصّة {no}', desc=desc,
                url=f'{SITE}e/{no}/', image=img, body=body, extra_head=extra, body_attr=f' data-no="{no}"', yt=True)


def fans_page():
    r = '../'
    body = head(r, [('', 'الرئيسية')], 'صوت الجمهور', 'المنصّة برنامجك أيضًا: صوّت في سؤال الحلقة، وأرسل سؤالك لتركي العجمة.') + f'''
  <section class="wrap" style="padding-top:30px">{FANS}</section>'''
    return page(root=r, page='fans', active='fans', title=f'صوت الجمهور | {SHOW}', desc='صوّت في سؤال الحلقة وأرسل سؤالك لتركي العجمة.',
                url=SITE + 'fans/', image=SITE + 'assets/og.jpg', body=body)


def about_page():
    r = '../'
    body = head(r, [('', 'الرئيسية')], 'عن البرنامج') + f'''
  <section class="wrap" style="padding-top:30px">
    <div class="about rv">
      <img class="pic" src="{r}assets/poster.jpg" alt="بوستر {SHOW}" width="1731" height="909" loading="lazy">
      <div class="tx">
        <h2>المنصّة</h2>
        <p>{ABOUT}</p>
        <ul><li>حلقات جديدة أولًا بأول من القناة الرسمية</li></ul>
        <div class="cta">
          <a class="btn red sub" href="https://www.youtube.com/@thmanyahsports?sub_confirmation=1" target="_blank" rel="noopener">{YT_SVG}اشترك في القناة</a>
          <a class="btn ghost plLink" href="#" target="_blank" rel="noopener">قائمة التشغيل على يوتيوب ↗</a>
        </div>
      </div>
    </div>
  </section>
  <section class="block wrap">
    <div class="sh rv"><div class="t"><small>بالأرقام</small><h2>المنصّة حتى الآن</h2></div></div>
    <div class="board rv" style="margin-top:0">{SCORE}</div>
  </section>'''
    return page(root=r, page='about', active='about', title=f'عن البرنامج | {SHOW}', desc=ABOUT,
                url=SITE + 'about/', image=SITE + 'assets/og.jpg', body=body)


def notfound_page():
    r = '/almanassa/site/'
    body = f'''<section class="wrap nf"><div><b>٤٠٤</b><h1 style="font:800 26px var(--disp);color:var(--ivory);margin:14px 0 8px">الصفحة غير موجودة</h1>
    <p style="color:var(--mut);margin:0 0 22px">ربما نُقلت الحلقة أو كُتب الرابط بشكل غير صحيح.</p>
    <div class="cta" style="justify-content:center"><a class="btn gold" href="{r}">الرئيسية</a><a class="btn ghost" href="{r}episodes/">كل الحلقات</a></div></div></section>'''
    return page(root=r, page='404', active='', title=f'الصفحة غير موجودة | {SHOW}', desc=DESC, url=SITE,
                image=SITE + 'assets/og.jpg', body=body)


def write(rel, text):
    p = os.path.join(OUT, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'w', encoding='utf-8') as f:
        f.write(text)


def main():
    with open(os.path.join(BASE, 'episodes.json'), encoding='utf-8') as f:
        data = json.load(f)
    eps = [e for e in data.get('episodes', []) if e.get('id') and e.get('pos')]
    write('index.html', home())
    write('episodes/index.html', episodes_page())
    write('fans/index.html', fans_page())
    write('about/index.html', about_page())
    # نسخ البيانات والصور داخل مجلد الموقع
    for f in ('episodes.json', 'fans.json'):
        shutil.copy(os.path.join(BASE, f), os.path.join(OUT, f))
    for f in ('poster.jpg', 'logo.png', 'icon.svg', 'og.jpg'):
        shutil.copy(os.path.join(BASE, 'assets', f), os.path.join(OUT, 'assets', f))
    edir = os.path.join(OUT, 'e')
    if os.path.isdir(edir):
        shutil.rmtree(edir)
    for e in eps:
        write(f'e/{e["pos"]}/index.html', episode_page(e, len(eps)))
    # خريطة الموقع
    urls = [SITE, SITE + 'episodes/', SITE + 'fans/', SITE + 'about/'] + [f'{SITE}e/{e["pos"]}/' for e in eps]
    write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
          + ''.join(f'  <url><loc>{u}</loc></url>\n' for u in urls) + '</urlset>\n')
    print(f'built {len(eps)} episode pages + 5 pages')


if __name__ == '__main__':
    main()
