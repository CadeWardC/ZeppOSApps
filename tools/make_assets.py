#!/usr/bin/env python3
"""Draws every image used by the watch face and the timer app.

Needs Pillow and the Inter Display font (free, SIL Open Font License).
Usage: python3 tools/make_assets.py [folder containing InterDisplay-*.otf]
"""
import math
import os
import sys

from PIL import Image, ImageChops, ImageDraw, ImageFont

FONTS = sys.argv[1] if len(sys.argv) > 1 else "/usr/share/fonts/opentype/inter"
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
FACE = os.path.join(ROOT, "watchface/assets/bipmax.w432-s")
APP = os.path.join(ROOT, "timers-app/assets/bipmax.w432-s")

S = 4  # shapes are drawn 4x too big, then shrunk, for smooth edges
WHITE, GREY = (255, 255, 255), (163, 168, 176)
AMBER, AMBER_DARK, INK = (255, 176, 32), (201, 132, 0), (26, 18, 0)
CARD, CARD_PRESS = (28, 30, 34), (52, 55, 61)
GREEN, RED, ORANGE = (74, 210, 118), (255, 84, 73), (255, 138, 60)
PANEL, TRACK = (22, 24, 28), (58, 61, 68)
BLUE, CLOUD, CLOUD_DARK, SAND = (90, 178, 255), (214, 220, 230), (140, 148, 162), (222, 178, 110)


def font(weight, size):
    return ImageFont.truetype(os.path.join(FONTS, f"InterDisplay-{weight}.otf"), size)


def save(img, base, name):
    path = os.path.join(base, name)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img.save(path, optimize=True)
    return img


def glyph(text, f, w, h, color, outline=0):
    """Text centred in a w x h cell. Every cell shares one baseline."""
    img = Image.new("RGBA", (w, h), color + (0,))
    mask = Image.new("L", (w * S, h * S), 0)
    big = f.font_variant(size=f.size * S)
    cap = -big.getbbox("0", anchor="ls")[1]
    at = (w * S / 2, (h * S + cap) / 2)
    d = ImageDraw.Draw(mask)
    d.text(at, text, font=big, fill=255, anchor="ms")
    if outline:
        inner = Image.new("L", mask.size, 0)
        ImageDraw.Draw(inner).text(at, text, font=big, fill=255, anchor="ms")
        # Shrink the solid shape, then subtract it to leave only the edge.
        solid = ImageChops.invert(inner)
        grown = Image.new("L", mask.size, 0)
        r = outline * S
        for i in range(24):
            a = i * math.pi / 12
            grown = ImageChops.lighter(grown, ImageChops.offset(solid, round(r * math.cos(a)), round(r * math.sin(a))))
        mask = ImageChops.multiply(mask, grown)
    img.putalpha(mask.resize((w, h), Image.LANCZOS))
    return img


class Icon:
    """Canvas in final-size units, drawn large and shrunk at the end."""

    def __init__(self, w, h=None, bg=None, radius=0):
        self.w, self.h = w, h or w
        self.img = Image.new("RGBA", (self.w * S, self.h * S), (0, 0, 0, 0))
        self.d = ImageDraw.Draw(self.img)
        if bg:
            self.rect(0, 0, self.w, self.h, bg, radius)

    def circle(self, x, y, r, c):
        self.d.ellipse([(x - r) * S, (y - r) * S, (x + r) * S, (y + r) * S], fill=c)

    def ring(self, x, y, r, width, c, start=0, end=360):
        self.d.arc([(x - r) * S, (y - r) * S, (x + r) * S, (y + r) * S], start, end, fill=c, width=round(width * S))

    def rect(self, x0, y0, x1, y1, c, r=0):
        self.d.rounded_rectangle([x0 * S, y0 * S, x1 * S - 1, y1 * S - 1], r * S, fill=c)

    def line(self, pts, width, c):
        pts = [(x * S, y * S) for x, y in pts]
        self.d.line(pts, fill=c, width=round(width * S), joint="curve")
        r = width * S / 2
        for x, y in (pts[0], pts[-1]):
            self.d.ellipse([x - r, y - r, x + r, y + r], fill=c)

    def poly(self, pts, c):
        self.d.polygon([(x * S, y * S) for x, y in pts], fill=c)

    def done(self):
        return self.img.resize((self.w, self.h), Image.LANCZOS)


# ---------------------------------------------------------------- watch face

def weather_icon(kind):
    i = Icon(72)

    def sun(x, y, r, rays=True):
        i.circle(x, y, r, AMBER)
        if rays:
            for k in range(8):
                a = k * math.pi / 4
                i.line([(x + (r + 6) * math.cos(a), y + (r + 6) * math.sin(a)),
                        (x + (r + 12) * math.cos(a), y + (r + 12) * math.sin(a))], 4, AMBER)

    def moon(x, y, r):
        i.circle(x, y, r, (240, 230, 190))
        i.circle(x + r * 0.5, y - r * 0.3, r * 0.85, (0, 0, 0, 0))

    def cloud(y=0, c=CLOUD):
        i.circle(24, 38 + y, 13, c)
        i.circle(40, 30 + y, 17, c)
        i.circle(54, 40 + y, 11, c)
        i.rect(22, 38 + y, 56, 51 + y, c, 6)

    def drops(n, size=9):
        for k in range(n):
            x = 38 + (k - (n - 1) / 2) * 12
            i.line([(x + 2, 55), (x - 2, 55 + size)], 4, BLUE)

    def flakes(n):
        for k in range(n):
            i.circle(38 + (k - (n - 1) / 2) * 13, 60 + (k % 2) * 4, 3.5, WHITE)

    def bolt():
        i.poly([(40, 44), (28, 60), (37, 60), (32, 71), (47, 54), (38, 54), (44, 44)], AMBER)

    def bars(c, wavy=False):
        for k, (a, b) in enumerate([(14, 58), (8, 50), (20, 64), (14, 52)]):
            y = 18 + k * 12
            if wavy:
                i.line([(x, y + 3 * math.sin(x / 6)) for x in range(a, b + 1)], 5, c)
            else:
                i.line([(a, y), (b, y)], 5, c)

    up = -8
    if kind == "sunny":
        sun(36, 36, 16)
    elif kind == "clear_night":
        moon(36, 36, 22)
    elif kind == "cloudy":
        sun(48, 24, 13, rays=False); cloud(6)
    elif kind == "cloudy_night":
        moon(50, 22, 14); cloud(6)
    elif kind == "overcast":
        cloud(4, CLOUD_DARK)
    elif kind == "shower":
        sun(50, 18, 11, rays=False); cloud(up); drops(2)
    elif kind == "shower_night":
        moon(52, 16, 12); cloud(up); drops(2)
    elif kind.startswith("rain"):
        cloud(up, CLOUD_DARK if kind != "rain1" else CLOUD); drops(int(kind[-1]), 12 if kind != "rain1" else 8)
    elif kind == "snow_shower":
        sun(50, 18, 11, rays=False); cloud(up); flakes(2)
    elif kind.startswith("snow"):
        cloud(up); flakes(int(kind[-1]))
    elif kind == "sleet":
        cloud(up); drops(1); i.circle(26, 61, 3.5, WHITE); i.circle(50, 61, 3.5, WHITE)
    elif kind == "thunder":
        cloud(up, CLOUD_DARK); bolt()
    elif kind == "hail":
        cloud(up, CLOUD_DARK); i.circle(26, 60, 4.5, WHITE); drops(1); i.circle(50, 60, 4.5, WHITE)
    elif kind == "thunder_hail":
        cloud(up, CLOUD_DARK); bolt(); i.circle(22, 60, 4.5, WHITE); i.circle(54, 60, 4.5, WHITE)
    elif kind == "fog":
        bars(CLOUD)
    elif kind == "haze":
        bars(CLOUD_DARK)
    elif kind == "dust":
        bars(SAND, wavy=True)
    else:  # unknown
        i.line([(26, 36), (46, 36)], 5, GREY)
    return i.done()


# Order is fixed by Zepp OS: position in this list = weather code 0-28.
WEATHER = [
    "cloudy", "shower", "snow_shower", "sunny", "overcast", "rain1", "snow1", "rain2", "snow2", "snow3",
    "rain3", "dust", "sleet", "fog", "haze", "thunder", "snow3", "dust", "rain3", "hail",
    "thunder_hail", "rain3", "dust", "dust", "rain3", "unknown", "cloudy_night", "shower_night", "clear_night",
]


def slot_icon(name):
    i = Icon(36)
    if name == "steps":
        for x, y in ((11, 13), (25, 9)):
            i.d.ellipse([(x - 5) * S, (y - 7) * S, (x + 5) * S, (y + 8) * S], fill=GREEN)
            i.circle(x, y + 14, 4, GREEN)
    elif name == "heart":
        i.circle(12, 14, 7.6, RED); i.circle(24, 14, 7.6, RED)
        i.poly([(5.4, 18), (30.6, 18), (18, 32)], RED)
    elif name == "calories":
        c = ORANGE
        i.circle(18, 23, 10, c); i.poly([(8.5, 20), (17, 2), (21, 10), (24, 8), (27.6, 20)], c)
        i.circle(18, 26, 5, (255, 214, 120))
    elif name == "distance":
        i.circle(18, 14, 10, BLUE); i.poly([(9.4, 19), (26.6, 19), (18, 34)], BLUE); i.circle(18, 14, 4, (0, 0, 0, 0))
    elif name in ("sleep", "sleepscore"):
        i.circle(17, 19, 13, (150, 140, 255)); i.circle(23, 14, 11, (0, 0, 0, 0))
    elif name == "stress":
        i.line([(3, 20), (10, 20), (14, 8), (20, 29), (24, 16), (27, 20), (33, 20)], 3.4, (190, 140, 255))
    elif name == "oxygen":
        i.circle(18, 22, 10, RED); i.poly([(9, 18), (18, 2), (27, 18)], RED)
        i.ring(18, 22, 6, 2.6, WHITE, 20, 100)
    elif name == "humidity":
        i.circle(18, 22, 10, BLUE); i.poly([(9, 18), (18, 2), (27, 18)], BLUE)
    elif name == "wind":
        c = (120, 214, 220)
        i.line([(3, 13), (20, 13)], 3.4, c); i.ring(20, 8.7, 6, 3.4, c, 180, 90)
        i.line([(3, 20), (27, 20)], 3.4, c); i.ring(27, 24.3, 6, 3.4, c, 270, 180)
        i.line([(3, 27), (15, 27)], 3.4, c); i.ring(15, 30, 4.7, 3.4, c, 270, 150)
    elif name == "uv":
        i.circle(18, 18, 7.5, AMBER)
        for k in range(8):
            a = k * math.pi / 4
            i.line([(18 + 11.5 * math.cos(a), 18 + 11.5 * math.sin(a)), (18 + 15 * math.cos(a), 18 + 15 * math.sin(a))], 3, AMBER)
    elif name in ("sun", "sunrise", "sunset"):
        c = AMBER if name != "sunset" else (255, 120, 80)
        i.circle(18, 26, 8.5, c); i.rect(0, 27, 36, 36, (0, 0, 0, 0)); i.line([(3, 29), (33, 29)], 3, c)
        tip, base = (3, 9) if name != "sunset" else (13, 7)
        i.line([(18, 3), (18, 13)], 3, c); i.line([(13, base), (18, tip), (23, base)], 3, c)
    elif name == "alarm":
        i.ring(18, 20, 12, 3.2, AMBER); i.line([(18, 13), (18, 20), (23, 22)], 3, AMBER)
        i.line([(4, 9), (9, 4)], 3.4, AMBER); i.line([(32, 9), (27, 4)], 3.4, AMBER)
    elif name == "bio":
        i.poly([(21, 2), (7, 20), (16, 20), (13, 34), (29, 14), (19, 14)], GREEN)
    elif name == "readiness":
        i.ring(18, 18, 15, 3.4, GREEN); i.line([(11, 18), (16.5, 23.5), (25, 13)], 3.6, GREEN)
    elif name == "hrv":
        i.circle(12, 14, 7.6, RED); i.circle(24, 14, 7.6, RED); i.poly([(5.4, 18), (30.6, 18), (18, 32)], RED)
        i.line([(8, 17), (13, 17), (16, 11), (20, 23), (23, 17), (28, 17)], 2.4, WHITE)
    elif name == "pai":
        i.circle(18, 18, 15, (150, 140, 255)); i.d.text((18 * S, 18.5 * S), "PAI", font=font("Bold", 13 * S), fill=(20, 18, 50), anchor="mm")
    elif name == "empty":
        i.line([(18, 8), (18, 28)], 3.4, GREY); i.line([(8, 18), (28, 18)], 3.4, GREY)
    return i.done()


SLOTS = {  # sample values shown while customising
    "sleepscore": "85/100", "bio": "72", "readiness": "81", "hrv": "48", "pai": "96",
    "steps": "8670", "heart": "86", "calories": "280", "distance": "5.30", "sleep": "7h42m", "stress": "32",
    "oxygen": "98%", "humidity": "42%", "uv": "4", "sun": "06:30", "sunrise": "06:30", "sunset": "18:30", "alarm": "07:00",
}

TIME_CELL, COLON_W, TIME_H = 80, 30, 104


def make_face():
    big, small = font("SemiBold", 128), font("Medium", 28)
    temp, date = font("Medium", 50), font("SemiBold", 32)
    out = lambda img, name: save(img, FACE, "images/" + name)

    for n in "0123456789":
        out(glyph(n, big, TIME_CELL, TIME_H, WHITE), f"time/{n}.png")
        out(glyph(n, big, TIME_CELL, TIME_H, WHITE, outline=2), f"time_aod/{n}.png")
        out(glyph(n, small, 18, 32, WHITE), f"small/{n}.png")
        out(glyph(n, temp, 32, 52, WHITE), f"temp/{n}.png")
        out(glyph(n, date, 22, 36, WHITE), f"date/{n}.png")
        out(glyph(n, font("SemiBold", 36), 24, 40, AMBER), f"seconds/{n}.png")
    for folder, r in (("time", 9), ("time_aod", 5)):
        c = Icon(COLON_W, TIME_H)
        for y in (34, 70):
            c.circle(COLON_W / 2, y, r, WHITE)
        out(c.done(), f"{folder}/colon.png")

    out(glyph("%", small, 26, 32, WHITE), "small/percent.png")
    for name, h, r, top in (("small", 32, 2, 8), ("temp", 52, 3.4, 12)):
        w = 12 if name == "small" else 20
        d = Icon(w, h); d.ring(w / 2, top + r * 1.6, r * 1.8, r * 0.9, WHITE); out(d.done(), f"{name}/degree.png")
        m = Icon(w + 2, h); m.line([(3, h / 2), (w - 1, h / 2)], r * 1.4, WHITE); out(m.done(), f"{name}/minus.png")
    out(glyph(":", small, 10, 32, WHITE), "small/colon.png")
    out(glyph(".", small, 10, 32, WHITE), "small/dot.png")
    # Units are smaller and grey, so the number stands out.
    unit = font("Medium", 17)
    out(glyph("h", small, 18, 32, GREY), "small/hours.png")
    out(glyph("m", small, 26, 32, GREY), "small/minutes.png")
    out(glyph("/100", unit, 38, 32, GREY), "small/of100.png")
    out(glyph("ms", unit, 26, 32, GREY), "small/ms.png")
    out(glyph("km/h", unit, 42, 32, GREY), "small/kmh.png")
    out(glyph("mph", unit, 40, 32, GREY), "small/mph.png")
    out(glyph("--", small, 28, 32, GREY), "small/none.png")
    out(glyph("--", temp, 52, 52, GREY), "temp/none.png")

    for i, day in enumerate(("MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"), 1):
        out(glyph(day, date, 84, 36, AMBER), f"week/{i}.png")
    for i, mon in enumerate("JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC".split(), 1):
        out(glyph(mon, date, 84, 36, WHITE), f"month/{i}.png")
    for name in ("AM", "PM"):
        out(glyph(name, font("SemiBold", 24), 40, 28, GREY), f"{name.lower()}.png")

    for level in range(1, 11):
        b = Icon(46, 24)
        b.rect(0, 0, 41, 24, GREY, 7); b.rect(2.5, 2.5, 38.5, 21.5, (0, 0, 0, 255), 5)
        b.rect(42.5, 8, 46, 16, GREY, 1.5)
        b.rect(5, 5, 5 + 31 * level / 10, 19, RED if level <= 2 else GREEN, min(3, 31 * level / 20))
        out(b.done(), f"battery/{level}.png")

    for code, kind in enumerate(WEATHER):
        out(weather_icon(kind), f"weather/{code}.png")
    for name, c, pts in (("high", RED, [(9, 7), (16, 18), (2, 18)]), ("low", BLUE, [(9, 18), (16, 7), (2, 7)])):
        a = Icon(18, 24); a.poly(pts, c); out(a.done(), f"{name}.png")
    out(Image.new("RGBA", (8, 8), (0, 0, 0, 0)), "tap.png")

    # Step goal bar: ten segments, with 0 to 10 of them lit.
    for lit in range(11):
        b = Icon(208, 12)
        for k in range(10):
            b.rect(k * 21, 0, k * 21 + 19, 12, GREEN if k < lit else TRACK, 3)
        out(b.done(), f"bar_steps/{lit}.png")
    for name in ("wind", "uv"):
        out(slot_icon(name).resize((26, 26), Image.LANCZOS), f"{name}.png")

    t = Icon(200, 50, PANEL, 25)
    t.ring(44, 27, 13, 3.6, AMBER); t.line([(44, 27), (44, 20)], 3.2, AMBER); t.rect(40, 7, 48, 11, AMBER, 1.5)
    t = t.done(); t.alpha_composite(glyph("Timers", font("Medium", 28), 110, 50, WHITE), (66, 0))
    out(t, "timers.png")

    w, h = SLOT_W, SLOT_H
    for name, value in list(SLOTS.items()) + [("empty", "")]:
        icon = slot_icon(name)
        if name not in ("empty", "sun"):
            out(icon, f"icon/{name}.png")
        p = Icon(w, h, PANEL, 20).done()
        p.alpha_composite(icon, ((w - 36) // 2, 5 if value else 21))
        if value:
            p.alpha_composite(glyph(value, small, w, 32, WHITE), (0, 41))
        out(p, f"preview/{name}.png")
    for name, c in (("selected", AMBER), ("unselected", GREY)):
        f = Icon(w, h, c, 22)
        f.rect(3, 3, w - 3, h - 3, (0, 0, 0, 0), 19)
        out(f.done(), f"edit/{name}.png")
    t = Icon(120, 36, AMBER_DARK, 18); out(t.done(), "edit/tip.png")

    make_face_pictures(out)


SLOT_W, SLOT_H = 128, 78
SLOT_BOXES = [(x, y, x + SLOT_W, y + SLOT_H) for x, y in ((288, 212), (152, 358), (288, 358))]


def compose(slots):
    """A still picture of the face, using Zepp's standard sample data."""
    img = Icon(432, 514, (0, 0, 0))
    img.rect(16, 298, 416, 350, PANEL, 20)
    img.rect(16, 358, 144, 436, PANEL, 20)
    img = img.done()
    load = lambda name: Image.open(os.path.join(FACE, "images", name + ".png")).convert("RGBA")

    def row(x, y, *names):
        for n in names:
            img.alpha_composite(load(n), (x, y))
            x += load(n).width

    row(54, 24, "battery/8"); row(108, 20, "small/7", "small/5", "small/percent")
    row(300, 20, "small/8", "small/6"); row(342, 18, "icon/heart")
    row(91, 62, "week/3"); row(193, 62, "date/2", "date/6"); row(257, 62, "month/8")
    row(12, 104, "time/1", "time/0", "time/colon", "time/0", "time/9")
    row(372, 118, "am"); row(370, 162, "seconds/3", "seconds/6")
    row(12, 216, "weather/0"); row(88, 226, "temp/2", "temp/2", "temp/degree")
    row(200, 222, "high"); row(219, 218, "small/2", "small/5", "small/degree")
    row(200, 258, "low"); row(219, 254, "small/1", "small/4", "small/degree")
    row(34, 306, "icon/steps"); row(80, 308, "small/8", "small/6", "small/7", "small/0"); row(190, 318, "bar_steps/8")
    row(28, 367, "wind"); row(60, 364, "small/1", "small/8", "small/kmh")
    row(28, 401, "uv"); row(60, 398, "small/4")
    row(116, 446, "timers")
    for name, box in zip(slots, SLOT_BOXES):
        img.alpha_composite(load("preview/" + name), box[:2])
    return img


def make_face_pictures(out):
    for name, img in (("mask100", compose([])), ("mask70", Image.new("RGBA", (432, 514), (0, 0, 0, 178)))):
        hole = Icon(432, 514, (255, 255, 255, 255))
        for x0, y0, x1, y1 in SLOT_BOXES:
            hole.rect(x0, y0, x1, y1, (0, 0, 0, 0), 20)
        img.putalpha(ImageChops.multiply(img.getchannel("A"), hole.done().getchannel("A")))
        out(img, f"edit/{name}.png")

    # Store thumbnail: 294 x 350 with the screen's rounded corners.
    corners = Icon(432, 514, (255, 255, 255, 255), 106).done().getchannel("A")
    thumb = compose(["bio", "sleepscore", "sun"])
    thumb.putalpha(corners)
    save(thumb.resize((294, 350), Image.LANCZOS), FACE, "preview.png")


# ----------------------------------------------------------------- timer app

def make_app():
    def pair(name, draw, w, h, bg, bg_press, radius):
        for suffix, color in (("", bg), ("_press", bg_press)):
            i = Icon(w, h, color, radius)
            draw(i)
            save(i.done(), APP, f"{name}{suffix}.png")

    def pause(i):
        i.rect(25, 22, 33, 50, WHITE, 3); i.rect(39, 22, 47, 50, WHITE, 3)

    def play(i):
        i.poly([(28, 20), (28, 52), (54, 36)], INK)

    def cross(i):
        i.line([(26, 26), (46, 46)], 5, GREY); i.line([(46, 26), (26, 46)], 5, GREY)

    def erase(i):
        i.poly([(37, 37), (51, 22), (83, 22), (83, 52), (51, 52)], WHITE)
        hole = CARD
        i.line([(59, 30), (73, 44)], 4, hole); i.line([(73, 30), (59, 44)], 4, hole)

    def start(i):
        i.poly([(48, 19), (48, 55), (78, 37)], INK)

    button, press = (52, 55, 61), (84, 88, 96)
    pair("pause", pause, 72, 72, button, press, 36)
    pair("play", play, 72, 72, AMBER, AMBER_DARK, 36)
    pair("delete", cross, 72, 72, button, press, 36)
    pair("erase", erase, 118, 74, CARD, CARD_PRESS, 24)
    pair("start", start, 118, 74, AMBER, AMBER_DARK, 24)

    b = Icon(96)
    b.circle(48, 16, 6, AMBER); b.circle(48, 40, 24, AMBER); b.rect(24, 40, 72, 68, AMBER)
    b.poly([(24, 60), (72, 60), (82, 74), (14, 74)], AMBER); b.circle(48, 80, 8, AMBER)
    save(b.done(), APP, "bell.png")

    # Launcher icon: 248 px with a 4 px clear edge, as the design guide asks.
    i = Icon(248)
    i.circle(124, 124, 120, AMBER)
    i.ring(124, 134, 66, 16, INK)
    i.rect(110, 42, 138, 58, INK, 6); i.rect(117, 54, 131, 72, INK)
    i.line([(124, 134), (124, 98)], 14, INK); i.line([(124, 134), (150, 148)], 14, INK)
    save(i.done(), APP, "icon.png")


if __name__ == "__main__":
    make_face()
    make_app()
