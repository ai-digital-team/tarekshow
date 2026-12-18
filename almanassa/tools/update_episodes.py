#!/usr/bin/env python3
"""يحدّث episodes.json من بلاي ليست يوتيوب.

بدون مفتاح: بيقرا الـ RSS بتاع البلاي ليست ويدمجه مع الموجود. تنبيه: الـ RSS بيرجّع أول 15 فيديو في ترتيب
البلاي ليست بس، والبلاي ليست دي مترتبة من الأقدم، فالحلقات الجديدة مش هتظهر غير بالمفتاح.
مع YOUTUBE_API_KEY: بيجيب البلاي ليست كلها + المدة + المشاهدات من YouTube Data API.

الاستخدام:  python3 tools/update_episodes.py PLAYLIST_ID
"""
import json, os, re, sys, urllib.request, xml.etree.ElementTree as ET
from datetime import datetime, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'episodes.json')
NS = {'a': 'http://www.w3.org/2005/Atom', 'yt': 'http://www.youtube.com/xml/schemas/2015',
      'media': 'http://search.yahoo.com/mrss/'}


def get(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'episodes-updater/1.0', 'Accept-Language': 'ar'})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read()


def iso_seconds(d):
    m = re.fullmatch(r'P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?', d or '')
    if not m:
        return 0
    dd, h, mi, s = (int(x or 0) for x in m.groups())
    return dd * 86400 + h * 3600 + mi * 60 + s


def from_rss(pl):
    root = ET.fromstring(get(f'https://www.youtube.com/feeds/videos.xml?playlist_id={pl}'))
    ch = {'name': root.findtext('a:author/a:name', '', NS), 'url': root.findtext('a:author/a:uri', '', NS)}
    eps = []
    for e in root.findall('a:entry', NS):
        st = e.find('media:group/media:community/media:statistics', NS)
        eps.append({'id': e.findtext('yt:videoId', '', NS), 'title': e.findtext('a:title', '', NS),
                    'date': e.findtext('a:published', '', NS),
                    'views': int(st.get('views', 0)) if st is not None else 0})
    return ch, eps, False


def from_api(pl, key):
    ids, page, ch = [], '', {}
    while True:
        j = json.loads(get(f'https://www.googleapis.com/youtube/v3/playlistItems?part=snippet,contentDetails&maxResults=50&playlistId={pl}&key={key}' + (f'&pageToken={page}' if page else '')))
        for it in j.get('items', []):
            ids.append(it['contentDetails']['videoId'])
            sn = it['snippet']
            ch = ch or {'name': sn.get('videoOwnerChannelTitle', ''), 'url': f"https://www.youtube.com/channel/{sn.get('videoOwnerChannelId', '')}"}
        page = j.get('nextPageToken')
        if not page:
            break
    found = {}
    for i in range(0, len(ids), 50):
        j = json.loads(get(f'https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails,statistics&id={",".join(ids[i:i+50])}&key={key}'))
        for v in j.get('items', []):
            found[v['id']] = ({'id': v['id'], 'title': v['snippet']['title'], 'date': v['snippet']['publishedAt'],
                        'views': int(v['statistics'].get('viewCount', 0)),
                        'seconds': iso_seconds(v['contentDetails'].get('duration'))})
    return ch, [found[i] for i in ids if i in found], True


def main():
    old = {}
    if os.path.exists(OUT):
        with open(OUT, encoding='utf-8') as f:
            old = json.load(f)
    pl = (sys.argv[1] if len(sys.argv) > 1 else '') or old.get('playlist', '')
    if not pl:
        sys.exit('اكتب كود البلاي ليست: python3 tools/update_episodes.py PL...')
    key = os.environ.get('YOUTUBE_API_KEY', '').strip()
    ch, new, full = from_api(pl, key) if key else from_rss(pl)
    by_id = {e['id']: e for e in old.get('episodes', [])}
    if full:  # القائمة الكاملة: اللي اتشال من البلاي ليست يتشال من هنا كمان
        by_id = {e['id']: {**by_id.get(e['id'], {}), **e} for e in new}
    else:
        for e in new:
            by_id[e['id']] = {**by_id.get(e['id'], {}), **{k: v for k, v in e.items() if v}}
    if full:  # ترتيب البلاي ليست من الـ API (من الأقدم للأحدث)
        order = {e['id']: i for i, e in enumerate(new, 1)}
        for e in by_id.values():
            e['pos'] = order[e['id']]
    else:  # حلقة جديدة من الـ RSS: تاخد الرقم اللي بعد آخر حلقة
        top = max([e.get('pos', 0) for e in by_id.values()] + [0])
        for e in sorted((e for e in by_id.values() if not e.get('pos')), key=lambda e: e.get('date', '')):
            top += 1
            e['pos'] = top
    for e in by_id.values():
        if e.get('date'):
            e.pop('age', None)
        if e.get('seconds') and e['seconds'] < 1800:
            e['kind'] = 'clip'
    eps = sorted(by_id.values(), key=lambda e: e.get('pos', 0), reverse=True)
    data = {'playlist': pl, 'channel': {**old.get('channel', {}), **{k: v for k, v in ch.items() if v}},
            'updated': datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), 'episodes': eps}
    with open(OUT, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
    print(f'{len(eps)} حلقة · {"API" if full else "RSS"}')


if __name__ == '__main__':
    main()
