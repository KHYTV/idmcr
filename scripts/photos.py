"""Turn real photos into web-ready, responsive image sets.

Usage (from the repository folder):
    python scripts/photos.py

1. Put original photos (JPG, PNG, WebP, HEIC is not supported) in the `photos/` folder.
   The folder is not uploaded to GitHub, so large originals do not bloat the repository.
2. Run the command above. For each photo it writes, into assets/img/photos/:
     <name>-<width>.jpg and <name>-<width>.webp   for widths 400 ... 3200 (never larger than the original)
     <name>.jpg                                    a fallback copy, max 1200 px wide
   and updates assets/img/photos/index.json, which the site reads to pick the right size.
3. Use the printed path (e.g. assets/img/photos/seminar-2026.jpg) in data/site.json "heroImage"
   or in a news item's "image".

Phone photos are rotated upright, colour-converted to sRGB, and all metadata (EXIF, GPS location)
is removed. Photos already processed are skipped unless the original changed.
Deleting an original and re-running removes its generated files.
"""
import hashlib, io, json, os, re, sys

try:
    from PIL import Image, ImageCms, ImageOps
except ImportError:
    sys.exit('Pillow is required: python -m pip install Pillow')

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'photos')
OUT = os.path.join(ROOT, 'assets', 'img', 'photos')
WEB = 'assets/img/photos/'
MANIFEST = os.path.join(OUT, 'index.json')
WIDTHS = (400, 640, 800, 960, 1200, 1600, 1920, 2560, 3200)
FALLBACK_MAX = 1200
EXTS = ('.jpg', '.jpeg', '.png', '.webp', '.tif', '.tiff', '.bmp')
JPEG_Q, WEBP_Q = 82, 78


def slug_for(filename):
    stem = os.path.splitext(filename)[0]
    s = re.sub(r'[^a-z0-9]+', '-', stem.lower()).strip('-')
    if not s:  # e.g. a Korean-only file name: keep it stable but URL-safe
        s = 'photo-' + hashlib.sha1(stem.encode('utf-8')).hexdigest()[:8]
    return s


def to_srgb(im):
    icc = im.info.get('icc_profile')
    if icc:
        try:
            src = ImageCms.ImageCmsProfile(io.BytesIO(icc))
            im = ImageCms.profileToProfile(im, src, ImageCms.createProfile('sRGB'), outputMode='RGB')
        except Exception:
            pass
    if im.mode in ('RGBA', 'LA', 'P'):
        im = im.convert('RGBA')
        bg = Image.new('RGB', im.size, (255, 255, 255))
        bg.paste(im, mask=im.split()[-1])
        return bg
    return im.convert('RGB')


def fingerprint(path):
    st = os.stat(path)
    return f'{st.st_size}-{int(st.st_mtime)}'


def outputs_of(slug, widths):
    files = [f'{slug}.jpg']
    for w in widths:
        files += [f'{slug}-{w}.jpg', f'{slug}-{w}.webp']
    return files


def process(path, slug):
    with Image.open(path) as raw:
        im = to_srgb(ImageOps.exif_transpose(raw))
    W, H = im.size
    widths = [w for w in WIDTHS if w <= W]
    if W < WIDTHS[-1] and (not widths or W > widths[-1] * 1.15):
        widths.append(W)  # keep the original's full resolution as the top step
    for w in widths:
        h = round(H * w / W)
        r = im if w == W else im.resize((w, h), Image.LANCZOS)
        r.save(os.path.join(OUT, f'{slug}-{w}.jpg'), 'JPEG', quality=JPEG_Q, optimize=True, progressive=True)
        r.save(os.path.join(OUT, f'{slug}-{w}.webp'), 'WEBP', quality=WEBP_Q, method=6)
    fw = min(W, FALLBACK_MAX)
    im.resize((fw, round(H * fw / W)), Image.LANCZOS).save(
        os.path.join(OUT, f'{slug}.jpg'), 'JPEG', quality=JPEG_Q, optimize=True, progressive=True)
    return {'widths': widths, 'width': W, 'height': H}


def main():
    os.makedirs(SRC, exist_ok=True)
    os.makedirs(OUT, exist_ok=True)
    try:
        with open(MANIFEST, encoding='utf-8') as f:
            old = json.load(f).get('images', {})
    except (FileNotFoundError, ValueError):
        old = {}

    originals = sorted(f for f in os.listdir(SRC) if f.lower().endswith(EXTS) and not f.startswith('.'))
    if not originals:
        print(f'No photos in {SRC}. Put JPG/PNG/WebP files there and run again.')

    images, seen = {}, {}
    for name in originals:
        slug = slug_for(name)
        if slug in seen:
            print(f'SKIP  {name}: same web name as {seen[slug]} ({slug}). Rename one of them.')
            continue
        seen[slug] = name
        key = WEB + slug + '.jpg'
        fp = fingerprint(os.path.join(SRC, name))
        prev = old.get(key)
        if prev and prev.get('source') == fp and all(os.path.exists(os.path.join(OUT, f)) for f in outputs_of(slug, prev['widths'])):
            images[key] = prev
            print(f'same  {name} -> {key}')
            continue
        if prev:  # remove sizes the new version may not produce
            for f in outputs_of(slug, prev['widths']):
                p = os.path.join(OUT, f)
                if os.path.exists(p):
                    os.remove(p)
        try:
            info = process(os.path.join(SRC, name), slug)
        except Exception as e:  # unreadable file: report and keep going
            print(f'ERROR {name}: {e}')
            continue
        info['source'] = fp
        images[key] = info
        size = sum(os.path.getsize(os.path.join(OUT, f)) for f in outputs_of(slug, info['widths']))
        print(f'made  {name} -> {key}  ({info["width"]}x{info["height"]}, widths {info["widths"]}, {size // 1024} KB)')
        if info['width'] < 1200:
            print(f'      note: only {info["width"]} px wide; use a larger original for cards (1200+) or the top banner (2560+).')

    for key, info in old.items():  # originals that were deleted
        if key not in images:
            slug = key[len(WEB):-4]
            for f in outputs_of(slug, info.get('widths', [])):
                p = os.path.join(OUT, f)
                if os.path.exists(p):
                    os.remove(p)
            print(f'gone  {key} (original removed)')

    with open(MANIFEST, 'w', encoding='utf-8', newline='\n') as f:
        json.dump({'schemaVersion': 1, 'note': 'Generated by scripts/photos.py. Do not edit by hand.',
                   'images': dict(sorted(images.items()))}, f, ensure_ascii=False, indent=2)
        f.write('\n')
    print(f'{len(images)} photo(s) in {os.path.relpath(MANIFEST, ROOT)}')


if __name__ == '__main__':
    main()
