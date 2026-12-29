"""Copy the public content of the live Splinters site into this demo.

    python3 scripts/import_content.py [--ca bundle.pem]

Reads the site's public Omeka S API and writes src/data/*.json and
public/media/*.webp. Needs Pillow. The live server sends the wrong intermediate
certificate, so --ca may be needed to point at a bundle that includes the right one.
"""
import argparse
import html
import io
import json
import re
import ssl
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image

LIVE = 'https://splintersarchive.anu.edu.au'
SITE = 1
IMAGE_WIDTH = 760
ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / 'src' / 'data'
MEDIA = ROOT / 'public' / 'media'

args = argparse.ArgumentParser()
args.add_argument('--ca')
CONTEXT = ssl.create_default_context(cafile=args.parse_args().ca)


def fetch(url):
    with urllib.request.urlopen(url, context=CONTEXT, timeout=60) as response:
        return response.read()


def api(path):
    return json.loads(fetch(f'{LIVE}/api/{path}'))


def listing(path):
    rows, page = [], 1
    while True:
        batch = api(f'{path}{"&" if "?" in path else "?"}per_page=100&page={page}')
        rows += batch
        if len(batch) < 100:
            return rows
        page += 1


def ref(value):
    return value['o:id'] if value else None


def clean(markup):
    """Drop scripts, styles and event handlers, and point site links at the demo."""
    markup = re.sub(r'<(script|style)\b.*?</\1>', '', markup, flags=re.S | re.I)
    markup = re.sub(r'\son\w+\s*=\s*("[^"]*"|\'[^\']*\')', '', markup, flags=re.I)
    markup = re.sub(r'(href=["\'])(?:https?://splintersarchive\.anu\.edu\.au)?/s/splinters/(page|item)/', r'\1/\2/', markup)
    return markup


with ThreadPoolExecutor(5) as pool:
    jobs = {name: pool.submit(fn, path) for name, fn, path in [
        ('site', api, f'sites/{SITE}'), ('pages', listing, f'site_pages?site_id={SITE}'),
        ('sets', listing, 'item_sets'), ('items', listing, f'items?site_id={SITE}'),
        ('media', listing, 'media'), ('features', listing, 'mapping_features'),
        ('classes', listing, 'resource_classes'), ('forms', listing, f'collecting_forms?site_id={SITE}')]}
    live = {name: job.result() for name, job in jobs.items()}

pages = {p['o:id']: p for p in live['pages'] if ref(p['o:site']) == SITE and p.get('o:is_public', True)}
item_ids = {i['o:id'] for i in live['items']}
classes = {c['o:id']: c['o:label'] for c in live['classes']}
media_by_id = {m['o:id']: m for m in live['media'] if ref(m['o:item']) in item_ids}

# Pictures
pictures = {}  # media id -> live address
for m in media_by_id.values():
    large = (m.get('thumbnail_display_urls') or {}).get('large') or ''
    if '/files/' in large:
        pictures[m['o:id']] = large
sizes = {}


def save_picture(entry):
    media_id, url = entry
    picture = Image.open(io.BytesIO(fetch(url))).convert('RGB')
    picture.thumbnail((IMAGE_WIDTH, IMAGE_WIDTH * 2))
    picture.save(MEDIA / f'{media_id}.webp', quality=74, method=5)
    sizes[media_id] = picture.size


MEDIA.mkdir(parents=True, exist_ok=True)
with ThreadPoolExecutor(8) as pool:
    list(pool.map(save_picture, pictures.items()))


def media(m):
    data = m.get('data') or {}
    out = {'id': m['o:id'], 'title': m['o:title'] or m['o:source'] or '', 'kind': 'file'}
    if m['o:id'] in sizes:
        out['size'] = sizes[m['o:id']]
    renderer = m['o:renderer']
    if renderer == 'youtube':
        out |= {'kind': 'youtube', 'youtube': data['id']}
    elif renderer == 'oembed':
        out |= {'kind': 'image', 'link': data.get('web_page') or m['o:source']}
        if data.get('type') == 'photo':
            out['remote'] = data['url']
    elif renderer == 'html':
        out |= {'kind': 'html', 'html': clean(data['html'])}
    elif (m.get('o:media_type') or '').startswith('image/'):
        out |= {'kind': 'image', 'link': m['o:original_url']}
    else:
        out['link'] = m['o:original_url']
        out['format'] = (m.get('o:media_type') or 'file').split('/')[-1].upper()
    return out


features = {}
for f in live['features']:
    if f['o-module-mapping:geography-type'] == 'Point':
        lng, lat = f['o-module-mapping:geography-coordinates']
        features.setdefault(ref(f['o:item']), []).append({'label': (f['o:label'] or '').strip(), 'at': [lat, lng]})

items = []
for i in live['items']:
    values = []
    for entries in i.values():
        if not (isinstance(entries, list) and entries and isinstance(entries[0], dict) and 'property_label' in entries[0]):
            continue
        shown = []
        for v in entries:
            if v.get('is_public') is False:
                continue
            if v.get('value_resource_id'):
                target = v['value_resource_id']
                shown.append({'text': v['display_title'], 'item': target} if target in item_ids else {'text': v['display_title']})
            elif v.get('@id'):
                shown.append({'text': v.get('o:label') or v['@id'], 'href': v['@id']})
            else:
                shown.append({'text': html.unescape(str(v.get('@value', '')))})
        if shown:
            values.append({'label': entries[0]['property_label'], 'values': shown})
    values.sort(key=lambda v: {'Title': 0, 'Description': 1}.get(v['label'], 2))
    ids = [ref(m) for m in i['o:media'] if ref(m) in media_by_id]
    primary = ref(i.get('o:primary_media'))
    if primary in ids:
        ids.sort(key=lambda x: x != primary)
    date = next((v['values'][0]['text'] for v in values if v['label'] == 'Date'), None)
    items.append({
        'id': i['o:id'], 'title': i['o:title'] or 'Untitled', 'class': classes.get(ref(i['o:resource_class']), 'Item'),
        'sets': [ref(s) for s in i['o:item_set']], 'date': date, 'values': values,
        'media': [media(media_by_id[x]) for x in ids], 'places': features.get(i['o:id'], []),
    })


def nav(links):
    out = []
    for link in links:
        page = pages.get(link['data'].get('id'))
        if link['type'] != 'page' or not page:
            continue
        out.append({'label': link['data'].get('label') or page['o:title'], 'slug': page['o:slug'], 'children': nav(link['links'])})
    return out


def block(b):
    data, layout = b['o:data'], b['o:layout']
    if layout == 'html':
        return {'type': 'html', 'html': clean(data['html'])}
    if layout in ('media', 'carousel'):
        align = (b['o:layout_data'] or {}).get('alignment_block')
        return {'type': layout, 'thumbnails': data.get('media_display') == 'thumbnail' or layout == 'carousel',
                'titles': data.get('show_title_option') != 'no_title', 'align': align if align in ('left', 'right') else None,
                'attachments': [{'item': ref(a['o:item']), 'media': ref(a.get('o:media')), 'caption': clean(a['o:caption'] or '')}
                                for a in b['o:attachment'] if ref(a.get('o:item')) in item_ids]}
    if layout == 'oembed':
        o = data['oembed']
        return {'type': 'album', 'title': o['title'], 'author': o['author_name'], 'href': o['web_page'], 'image': o['thumbnail_url']}
    if layout == 'asset':
        return {'type': 'logo', 'caption': data[0]['caption']}
    if layout == 'mappingMapQuery':
        return {'type': 'map'}
    if layout == 'facetedBrowsePreview':
        return {'type': 'browse', 'limit': int(data['limit']), 'heading': data['heading'], 'button': data['link_out_text']}
    if layout == 'collecting':
        return {'type': 'forms'}
    return None  # The title is shown by the design itself.


content_pages = [{'slug': p['o:slug'], 'title': p['o:title'], 'blocks': [x for x in map(block, p['o:block']) if x]} for p in pages.values()]
forms = [{'label': f['o-module-collecting:label'], 'prompts': [
    {'text': p['o-module-collecting:text'] or (p.get('o-module-collecting:media_type') or 'Title').title(),
     'type': p['o-module-collecting:type'], 'input': p['o-module-collecting:input_type'],
     'media': p.get('o-module-collecting:media_type'), 'required': p['o-module-collecting:required']}
    for p in f['o-module-collecting:prompt']]} for f in live['forms']]
used_sets = {s for i in items for s in i['sets']}
content = {
    'title': live['site']['o:title'], 'home': pages[ref(live['site']['o:homepage'])]['o:slug'], 'nav': nav(live['site']['o:navigation']),
    'sets': [{'id': s['o:id'], 'title': s['o:title']} for s in live['sets'] if s['o:id'] in used_sets],
    'forms': forms, 'pages': content_pages,
}
DATA.mkdir(parents=True, exist_ok=True)
for name, value in [('content', content), ('items', items)]:
    (DATA / f'{name}.json').write_text(json.dumps(value, ensure_ascii=False, indent=0) + '\n')
print(len(content_pages), 'pages,', len(items), 'items,', len(sizes), 'pictures')
