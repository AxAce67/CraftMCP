"""Builds every logo file from branding/source/.

  python3 branding/build.py

Needs Google Chrome (to draw the SVGs) and Pillow. The square icons use the mark redrawn on exact numbers
(see glyph_paths); the wide logos are the files in source/ with their empty edges cut off.
"""
import json
import re
import shutil
import subprocess
import tempfile
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'branding' / 'source'
OUT = ROOT / 'branding'
WEB = ROOT / 'web' / 'public'
GITHUB = ROOT / '.github'
CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
INK = '#141414'
WHITE = '#FFFFFF'

# The mark on a 744 square: four bars of 486 x 228 turning around the middle, 30 apart, each with one corner
# rounded by 158. Measured from source/mark.svg and made exactly symmetric.
LONG, THICK, GAP, RADIUS, SIDE = 486, 228, 30, 158, 744


def bar(x0, y0, x1, y1, corner):
    r = RADIUS
    if corner == 'tr':
        return f'M{x0} {y0}H{x1 - r}A{r} {r} 0 0 1 {x1} {y0 + r}V{y1}H{x0}Z'
    if corner == 'br':
        return f'M{x0} {y0}H{x1}V{y1 - r}A{r} {r} 0 0 1 {x1 - r} {y1}H{x0}Z'
    if corner == 'bl':
        return f'M{x0} {y0}H{x1}V{y1}H{x0 + r}A{r} {r} 0 0 1 {x0} {y1 - r}Z'
    return f'M{x0 + r} {y0}H{x1}V{y1}H{x0}V{y0 + r}A{r} {r} 0 0 1 {x0 + r} {y0}Z'  # tl


def glyph_paths():
    return ''.join([
        bar(0, 0, LONG, THICK, 'tr'),
        bar(SIDE - THICK, 0, SIDE, LONG, 'br'),
        bar(SIDE - LONG, SIDE - THICK, SIDE, SIDE, 'bl'),
        bar(0, SIDE - LONG, THICK, SIDE, 'tl'),
    ])


def glyph_svg(color):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {SIDE} {SIDE}">'
            f'<path fill="{color}" d="{glyph_paths()}"/></svg>\n')


def tile_svg(radius=106, scale=SIDE / 1024, bg=INK, fg=WHITE):
    """The mark on a 1024 tile. scale is the share of the tile the mark takes."""
    size = 1024 * scale
    k = size / SIDE
    off = (1024 - size) / 2
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">'
            f'<rect width="1024" height="1024" rx="{radius}" fill="{bg}"/>'
            f'<path fill="{fg}" transform="translate({off:g} {off:g}) scale({k:g})" d="{glyph_paths()}"/></svg>\n')


def chrome_png(html, width, height, path):
    with tempfile.TemporaryDirectory() as tmp:
        page = Path(tmp) / 'page.html'
        page.write_text(html, encoding='utf-8')
        subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--default-background-color=00000000',
                        '--allow-file-access-from-files', f'--window-size={width},{height}', f'--screenshot={path}',
                        page.as_uri()], check=True, capture_output=True)
    return Image.open(path).convert('RGBA')


def draw_svg(svg_text, width, height, path):
    """Draws an SVG at exactly width x height (supersampled, then reduced)."""
    big = 4 if max(width, height) <= 512 else 2
    with tempfile.TemporaryDirectory() as tmp:
        file = Path(tmp) / 'a.svg'
        file.write_text(svg_text, encoding='utf-8')
        html = f'<html><body style="margin:0"><img src="{file.as_uri()}" style="display:block;width:{width * big}px;height:{height * big}px"></body></html>'
        im = chrome_png(html, width * big, height * big, Path(tmp) / 'a.png')
    im = im.resize((width, height), Image.LANCZOS)
    im.save(path, optimize=True)
    return im


def tighten(name, color=None):
    """Cuts the empty edges off a wide logo from source/ and sets its color."""
    text = (SRC / name).read_text(encoding='utf-8')
    if color:
        text = re.sub(r'fill="#0{5}[01]"', f'fill="{color}"', text)
    vb = [float(v) for v in re.search(r'viewBox="([^"]+)"', text).group(1).split()]
    scale = 4096 / vb[2]
    h = round(vb[3] * scale)
    with tempfile.TemporaryDirectory() as tmp:
        file = Path(tmp) / 'a.svg'
        file.write_text(text, encoding='utf-8')
        html = f'<html><body style="margin:0"><img src="{file.as_uri()}" style="display:block;width:4096px;height:{h}px"></body></html>'
        im = chrome_png(html, 4096, h, Path(tmp) / 'a.png')
    x0, y0, x1, y1 = im.split()[-1].point(lambda a: 255 if a > 8 else 0).getbbox()
    box = [vb[0] + x0 / scale, vb[1] + y0 / scale, (x1 - x0) / scale, (y1 - y0) / scale]
    text = re.sub(r'viewBox="[^"]+"', 'viewBox="%s"' % ' '.join(f'{v:.3f}' for v in box), text, count=1)
    text = re.sub(r'\s(width|height|zoomAndPan|preserveAspectRatio|version)="[^"]*"', '', text.split('>', 1)[0], count=0) + '>' + text.split('>', 1)[1]
    return text, box[2] / box[3]


def share_image(width, height, path):
    """The picture shown when a link is shared (and the GitHub social preview)."""
    fonts = ROOT / 'web' / 'node_modules' / '@fontsource-variable'
    logo = (OUT / 'logo.svg').as_uri()
    glyph = (OUT / 'glyph.svg').as_uri()
    pad = round(width * 0.075)
    html = f'''<html><head>
<link rel="stylesheet" href="{(fonts / 'inter' / 'index.css').as_uri()}">
<link rel="stylesheet" href="{(fonts / 'noto-sans-jp' / 'index.css').as_uri()}">
<style>
  body {{ margin:0; width:{width}px; height:{height}px; background:#fff; position:relative; overflow:hidden;
         font-family:'Inter Variable','Noto Sans JP Variable',sans-serif; color:{INK}; }}
  .grid {{ position:absolute; inset:0; background-image:linear-gradient(#0000000a 1px,transparent 1px),linear-gradient(90deg,#0000000a 1px,transparent 1px);
          background-size:48px 48px; mask-image:linear-gradient(90deg,transparent 35%,#000); }}
  .glyph {{ position:absolute; right:{-round(height * 0.16)}px; top:50%; transform:translateY(-50%); width:{round(height * 0.86)}px; opacity:.07; }}
  .logo {{ position:absolute; left:{pad}px; top:{pad}px; height:{round(height * 0.1)}px; }}
  .text {{ position:absolute; left:{pad}px; bottom:{pad}px; width:{round(width * 0.68)}px; }}
  h1 {{ margin:0; font-size:{round(height * 0.098)}px; line-height:1.12; font-weight:650; letter-spacing:-0.02em; }}
  p {{ margin:{round(height * 0.035)}px 0 0; font-size:{round(height * 0.046)}px; color:#5c5c5c; font-weight:500; }}
  .url {{ position:absolute; right:{pad}px; top:{pad + round(height * 0.025)}px; font-size:{round(height * 0.04)}px; color:#737373; font-weight:500; }}
</style></head><body>
<div class="grid"></div><img class="glyph" src="{glyph}"><img class="logo" src="{logo}">
<div class="url">craftmcp.aki.sh</div>
<div class="text"><h1>Let AI assistants run your Minecraft server, safely.</h1>
<p>Minecraft サーバーを、AI アシスタントから安全に管理する</p></div>
</body></html>'''
    with tempfile.TemporaryDirectory() as tmp:
        im = chrome_png(html, width, height, Path(tmp) / 'a.png')
    im.convert('RGB').save(path, optimize=True)


def main():
    png = OUT / 'png'
    upload = OUT / 'upload'
    for d in (png, upload, WEB / 'brand', GITHUB):
        d.mkdir(parents=True, exist_ok=True)

    # Vector files
    (OUT / 'mark.svg').write_text(tile_svg(), encoding='utf-8')
    (OUT / 'glyph.svg').write_text(glyph_svg(INK), encoding='utf-8')
    (OUT / 'glyph-white.svg').write_text(glyph_svg(WHITE), encoding='utf-8')
    ratios = {}
    for name, color in (('logo.svg', INK), ('logo-white.svg', None), ('wordmark.svg', INK)):
        text, ratios[name] = tighten(name, color)
        (OUT / name).write_text(text, encoding='utf-8')

    # Square images
    tile = tile_svg()
    flat = tile_svg(radius=0)                    # iOS rounds the corners itself
    maskable = tile_svg(radius=0, scale=0.56)    # Android may cut it to a circle of 80%
    for size in (16, 32, 48, 64, 128, 180, 192, 256, 512, 1024):
        draw_svg(tile, size, size, png / f'mark-{size}.png')
    draw_svg(flat, 180, 180, WEB / 'apple-touch-icon.png')
    draw_svg(maskable, 512, 512, WEB / 'icon-maskable-512.png')
    shutil.copy(png / 'mark-192.png', WEB / 'icon-192.png')
    shutil.copy(png / 'mark-512.png', WEB / 'icon-512.png')
    Image.open(png / 'mark-48.png').save(WEB / 'favicon.ico', sizes=[(16, 16), (32, 32), (48, 48)],
                                         append_images=[Image.open(png / 'mark-16.png'), Image.open(png / 'mark-32.png')])
    (WEB / 'favicon.svg').write_text(tile, encoding='utf-8')

    # Wide logos for the website and the README
    for name in ('logo.svg', 'logo-white.svg'):
        shutil.copy(OUT / name, WEB / 'brand' / name)
    shutil.copy(OUT / 'logo.svg', GITHUB / 'logo.svg')
    shutil.copy(OUT / 'logo-white.svg', GITHUB / 'logo-dark.svg')
    draw_svg((OUT / 'logo.svg').read_text(), round(256 * ratios['logo.svg']), 256, png / 'logo-256h.png')
    draw_svg((OUT / 'logo-white.svg').read_text(), round(256 * ratios['logo-white.svg']), 256, png / 'logo-white-256h.png')
    # Emails cannot show SVG: a PNG at twice the 24 px it is shown at
    draw_svg((OUT / 'logo.svg').read_text(), round(48 * ratios['logo.svg']), 48, WEB / 'brand' / 'logo-mail.png')

    # Share images
    share_image(1200, 630, WEB / 'og.png')
    share_image(1280, 640, upload / 'github-social-preview-1280x640.png')

    # For the services that take an uploaded icon
    shutil.copy(png / 'mark-512.png', upload / 'modrinth-icon-512.png')
    draw_svg(flat, 1024, 1024, upload / 'discord-app-icon-1024.png')
    shutil.copy(png / 'mark-512.png', upload / 'github-oauth-logo-512.png')
    draw_svg(flat, 120, 120, upload / 'google-oauth-logo-120.png')

    (WEB / 'site.webmanifest').write_text(json.dumps({
        'name': 'CraftMCP',
        'short_name': 'CraftMCP',
        'start_url': '/dashboard',
        'display': 'standalone',
        'background_color': '#ffffff',
        'theme_color': '#ffffff',
        'icons': [
            {'src': '/icon-192.png', 'sizes': '192x192', 'type': 'image/png'},
            {'src': '/icon-512.png', 'sizes': '512x512', 'type': 'image/png'},
            {'src': '/icon-maskable-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'},
        ],
    }, indent=2) + '\n', encoding='utf-8')
    print('done')


if __name__ == '__main__':
    main()
