"""Ikona, klatki animacji i grafiki instalatora (python3 tools/art.py)."""
import io, math, os
import cairocffi as cairo
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'desktop')
def rgb(h): return tuple(int(h[i:i+2], 16) / 255 for i in (0, 2, 4))

def rounded(c, x, y, w, h, r):
    c.new_sub_path()
    for cx, cy, a in ((x+w-r, y+r, -90), (x+w-r, y+h-r, 0), (x+r, y+h-r, 90), (x+r, y+r, 180)):
        c.arc(cx, cy, r, math.radians(a), math.radians(a + 90))
    c.close_path()

def icon(c, shift=0.0):
    """Pomarańczowy kafelek Paker: strzałka pobierania wpada do tacki; shift przesuwa strzałkę w górę."""
    g = cairo.LinearGradient(0, 24, 0, 488); g.add_color_stop_rgb(0, *rgb('ff7a33')); g.add_color_stop_rgb(1, *rgb('e9540f'))
    rounded(c, 24, 24, 464, 464, 104); c.set_source(g); c.fill()
    c.set_source_rgb(1, 1, 1); y = shift
    c.move_to(222, 118 + y)
    for q in ((290, 118), (290, 214), (348, 214), (256, 318), (164, 214), (222, 214)): c.line_to(q[0], q[1] + y)
    c.close_path(); c.set_line_join(cairo.LINE_JOIN_ROUND); c.set_line_width(14); c.stroke_preserve(); c.fill()
    c.set_line_cap(cairo.LINE_CAP_ROUND); c.set_line_width(38)
    c.move_to(118, 292); c.line_to(118, 356); c.curve_to(118, 378, 130, 390, 152, 390); c.line_to(360, 390); c.curve_to(382, 390, 394, 378, 394, 356); c.line_to(394, 292); c.stroke()

def render(w, h, draw):
    s = cairo.ImageSurface(cairo.FORMAT_ARGB32, w, h); draw(cairo.Context(s))
    b = io.BytesIO(); s.write_to_png(b); return Image.open(b).convert('RGBA')

def icon_img(size, shift=0.0):
    def d(c): c.scale(size / 512, size / 512); icon(c, shift)
    return render(size, size, d)

def text(c, s, y, size, w, bold=False):
    c.select_font_face('DejaVu Sans', cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD if bold else cairo.FONT_WEIGHT_NORMAL)
    c.set_font_size(size); c.set_source_rgb(1, 1, 1); c.move_to((w - c.text_extents(s)[2]) / 2, y); c.show_text(s)

def welcome(shift):
    def d(c):
        g = cairo.LinearGradient(0, 0, 0, 628); g.add_color_stop_rgb(0, *rgb('2b3646')); g.add_color_stop_rgb(1, *rgb('141a24'))
        c.set_source(g); c.paint()
        c.save(); c.translate(24, 50); c.scale(280 / 512, 280 / 512); icon(c, shift); c.restore()
        text(c, 'Sterowniki', 402, 38, 328, True); text(c, 'by Paker', 445, 27, 328)
        c.set_source_rgb(*rgb('f26522')); c.rectangle(124, 480, 80, 3); c.fill()
        text(c, 'znajdzie', 530, 22, 328); text(c, 'każdy sterownik', 562, 22, 328)
    return render(328, 628, d).convert('RGB')

os.makedirs(f'{ROOT}/renderer/frames', exist_ok=True)
icon_img(512).save(f'{ROOT}/build/icon.png')
sizes = [256, 128, 64, 48, 32, 24, 16]
big = icon_img(256)
big.save(f'{ROOT}/build/icon.ico', sizes=[(s, s) for s in sizes]); big.save(f'{ROOT}/installer/icon.ico', sizes=[(s, s) for s in sizes])
icon_img(128).save(f'{ROOT}/renderer/frames/f0.png')
for i, sh in enumerate((0, -10, -20, -30), 1): welcome(sh).save(f'{ROOT}/installer/welcome-{i}.bmp')
welcome(0).save(f'{ROOT}/installer/welcome.bmp')
h = Image.new('RGB', (300, 114), 'white'); ic = icon_img(104); h.paste(ic, (186, 5), ic); h.save(f'{ROOT}/installer/header.bmp')
icon_img(512).save('/tmp/drivers.png')
fr = [icon_img(256, x) for x in (0, -10, -20, -30, -20, -10)]
fr[0].save('/tmp/drivers-anim.webp', save_all=True, append_images=fr[1:], duration=150, loop=0, lossless=True)
