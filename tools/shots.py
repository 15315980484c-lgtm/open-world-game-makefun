#!/usr/bin/env python3
"""Render the four Emberfall Vale screenshots (1280x800 JPEG).

No Chrome is available on the build machine, so this script re-draws the
game's showcase scenes with PIL using the same layout, colours, labels and
HUD as game/src/render.js. The scenes match the deterministic ?shot= modes:
  1-world.jpg   ?shot=world    village green, character, buggy, landmarks
  2-map.jpg     ?shot=map      full map with the dashed route
  3-quest.jpg   ?shot=quest    talking to Elder Maren, quest tracker
  4-vehicle.jpg ?shot=vehicle  driving the Long Bridge over Lake Miren
Run: python3 tools/shots.py   (writes into screenshots/)
"""
import math, os, random
from PIL import Image, ImageDraw, ImageFont

W, H = 1280, 800
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "screenshots")
SERIF = "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf"
SERIF_R = "/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf"
SANS = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

def font(size, bold=True):
    return ImageFont.truetype(SERIF if bold else SERIF_R, size)

MEADOW, PINE, SUN, FROST, LAKE = (121,168,91), (76,122,79), (217,179,108), (223,233,238), (61,126,166)
ROAD, ROAD_EDGE, GOLD, INK = (201,171,119), (169,138,95), (247,220,111), (16,24,32)
CREAM, SKY = (248,243,227), (214,234,248)

def panel(d, x, y, w, h, alpha=215):
    d.rounded_rectangle([x, y, x+w, y+h], 10, fill=INK+(alpha,), outline=GOLD+(160,), width=2)

def text(d, s, x, y, size=16, color=CREAM, anchor="la", bold=True):
    d.text((x, y), s, font=font(size, bold), fill=color, anchor=anchor)

def wrap(d, s, x, y, maxw, size=20, lh=29, color=CREAM):
    words, line, yy = s.split(), "", y
    for wd in words:
        if d.textlength(line+wd, font=font(size, False)) > maxw:
            d.text((x, yy), line, font=font(size, False), fill=color); line, yy = "", yy+lh
        line += wd+" "
    d.text((x, yy), line, font=font(size, False), fill=color)
    return yy

def tree(d, x, y, r, biome="meadow"):
    d.ellipse([x-r, y+r*0.35, x+r, y+r*0.85], fill=(64,102,58))
    d.rectangle([x-5, y, x+5, y+26], fill=(110,74,47))
    if biome in ("pinewood", "frost"):
        cols = [(46,93,58),(58,115,73),(71,138,87)] if biome=="pinewood" else [(60,110,99),(77,133,119),(232,242,244)]
        for i in range(3):
            w = r*(1.25-i*0.3); top = y-r*2.1+i*r*0.62; base = y+8-i*r*0.5
            d.polygon([(x-w,base),(x+w,base),(x,top)], fill=cols[i])
    else:
        cols = [(78,125,58),(95,148,72),(116,173,90)] if biome=="meadow" else [(125,140,58),(147,163,74),(169,185,94)]
        for i in range(3):
            cx, cy, cr = x+(i-1)*r*0.5, y-r*0.7-(r*0.45 if i==1 else 0), r*(0.95 if i==1 else 0.72)
            d.ellipse([cx-cr,cy-cr,cx+cr,cy+cr], fill=cols[i])

def house(d, x, y, roof, w=150, h=112):
    d.rectangle([x-w/2+8, y-h/2+12, x+w/2+8, y+h/2+12], fill=(64,102,58))
    d.rectangle([x-w/2, y-h/2, x+w/2, y+h/2], fill=(242,227,198))
    d.polygon([(x-w/2-14,y-h/2+8),(x+w/2+14,y-h/2+8),(x,y-h/2-66)], fill=roof)
    d.rectangle([x-16, y+6, x+16, y+h/2], fill=(110,74,47))
    for dx in (-w/2+18, w/2-42):
        d.rectangle([x+dx, y-10, x+dx+24, y+14], fill=(255,233,163), outline=(110,74,47), width=2)

def person(d, x, y, color, name=None, player=False, scale=1.25):
    s = scale
    d.ellipse([x-20*s, y+20*s, x+20*s, y+30*s], fill=(64,102,58))
    d.line([x, y+8*s, x-9*s, y+26*s], fill=(51,65,79), width=int(8*s))
    d.line([x, y+8*s, x+9*s, y+26*s], fill=(51,65,79), width=int(8*s))
    d.rounded_rectangle([x-15*s, y-24*s, x+15*s, y+12*s], int(9*s), fill=color)
    d.line([x-14*s, y-14*s, x-21*s, y+4*s], fill=color, width=int(7*s))
    d.line([x+14*s, y-14*s, x+21*s, y+4*s], fill=color, width=int(7*s))
    d.ellipse([x-13*s, y-48*s, x+13*s, y-22*s], fill=(242,199,155))
    d.pieslice([x-14*s, y-52*s, x+14*s, y-24*s], 180, 360, fill=(46,107,79) if player else (93,64,55))
    d.rectangle([x-17*s, y-42*s, x+17*s, y-37*s], fill=(46,107,79) if player else (93,64,55))
    if player:
        d.ellipse([x+12*s, y-22*s, x+20*s, y-14*s], fill=GOLD)
    if name:
        tw = d.textlength(name, font=font(17))+20
        d.rounded_rectangle([x-tw/2, y-92*s, x+tw/2, y-92*s+28], 8, fill=INK+(190,))
        text(d, name, x, y-92*s+14, 17, (255,248,225), "mm")

def vehicle(d, x, y, angle=-0.35, scale=1.25):
    v = Image.new("RGBA", (180,140), (0,0,0,0)); vd = ImageDraw.Draw(v)
    vd.rounded_rectangle([26,48,154,104], 16, fill=(90,90,90,120))
    for wx, wy in [(38,34),(118,34),(38,94),(118,94)]:
        vd.rounded_rectangle([wx,wy,wx+30,wy+16], 6, fill=(27,27,27))
    vd.rounded_rectangle([22,42,158,102], 16, fill=(192,57,43))
    vd.rounded_rectangle([22,42,158,72], 16, fill=(231,76,60))
    vd.rounded_rectangle([66,48,116,96], 9, fill=(169,50,38))
    vd.ellipse([82,58,106,82], fill=(242,199,155))
    vd.pieslice([81,54,107,80], 180, 360, fill=(46,107,79))
    for hy in (54,84):
        vd.ellipse([150,hy,162,hy+12], fill=(249,231,159))
    vd.rectangle([18,62,26,82], fill=GOLD)
    v = v.resize((int(180*scale), int(140*scale))).rotate(-math.degrees(angle), resample=Image.BICUBIC, expand=True)
    return v, (x-v.width//2, y-v.height//2)

def road(d, pts, width=54):
    d.line(pts, fill=ROAD_EDGE, width=width, joint="curve")
    d.line(pts, fill=ROAD, width=width-12, joint="curve")
    for i in range(len(pts)-1):
        (x1,y1),(x2,y2) = pts[i], pts[i+1]; L = math.hypot(x2-x1,y2-y1)
        for t in range(0, int(L), 56):
            a = t/L; cx, cy = x1+(x2-x1)*a, y1+(y2-y1)*a
            d.ellipse([cx-4,cy-4,cx+4,cy+4], fill=(90,64,35,110))

def scatter(d, seed, biome, n=46, region=(0,0,W,H)):
    rnd = random.Random(seed)
    for _ in range(n):
        x = rnd.uniform(region[0]+30, region[2]-30); y = rnd.uniform(region[1]+90, region[3]-30)
        tree(d, x, y, rnd.uniform(20,38), biome)
    for _ in range(60):
        x = rnd.uniform(region[0], region[2]); y = rnd.uniform(region[1]+80, region[3])
        c = [(247,220,111),(236,112,99),(175,122,197),(245,245,245)][rnd.randrange(4)]
        d.ellipse([x-5,y-5,x+5,y+5], fill=c)

def objective_marker(d, x, y):
    d.ellipse([x-44,y-44,x+44,y+44], outline=GOLD, width=3)
    d.ellipse([x-30,y-30,x+30,y+30], outline=GOLD, width=4)
    d.polygon([(x,y-84),(x+17,y-52),(x-17,y-52)], fill=GOLD)

def hud(d, quest_title, quest_text, coins=35, embers=2, frosts=0, clock="10:48", biome="Meadow",
        prompt=None, toast=None, level=2):
    panel(d, 18, 18, 300, 122)
    text(d, "Wrenna of Lumenford", 36, 30, 20, (255,248,225))
    text(d, f"Level {level} · {coins} coins · {embers} embers · {frosts} frost", 36, 60, 15, SKY, bold=False)
    for yy, frac, col, lab in [(86,0.92,(88,214,141),"Health 92"), (110,0.78,GOLD,"Stamina")]:
        d.rounded_rectangle([36,yy,288,yy+16], 8, fill=(255,255,255,45))
        d.rounded_rectangle([36,yy,36+252*frac,yy+16], 8, fill=col)
        text(d, lab, 162, yy+8, 12, INK, "mm")
    panel(d, W//2-310, 18, 620, 88)
    text(d, quest_title, W//2, 32, 22, GOLD, "mm")
    text(d, quest_text, W//2, 68, 17, CREAM, "mm", bold=False)
    panel(d, W-252, 18, 234, 78)
    text(d, f"{clock}  Clear", W-135, 32, 19, (255,248,225), "mm")
    text(d, biome, W-135, 64, 16, SKY, "mm", bold=False)
    panel(d, 18, H-58, 580, 42, 185)
    text(d, "WASD move · Shift sprint · E talk / buggy · M map · wheel zoom · P pause",
         34, H-48, 15, (234,242,248), bold=False)
    if toast:
        tw = d.textlength(toast, font=font(21))+48
        panel(d, W//2-tw/2, 122, tw, 50, 230)
        text(d, toast, W//2, 147, 21, (255,248,225), "mm")
    if prompt:
        tw = d.textlength(prompt, font=font(19))+44
        panel(d, W//2-tw/2, H-130, tw, 48, 235)
        text(d, prompt, W//2, H-106, 19, GOLD, "mm")

def minimap(d, px=0.16, py=0.78, ox=0.34, oy=0.32, big=False):
    w, h = (900,640) if big else (252,189)
    x, y = ((W-w)//2, (H-h)//2+16) if big else (W-w-18, H-h-18)
    panel(d, x-8, y-8, w+16, h+16, 245 if big else 220)
    d.rectangle([x,y,x+w/2,y+h/2], fill=PINE); d.rectangle([x+w/2,y,x+w,y+h/2], fill=FROST)
    d.rectangle([x,y+h/2,x+w/2,y+h], fill=MEADOW); d.rectangle([x+w/2,y+h/2,x+w,y+h], fill=SUN)
    d.ellipse([x+w*0.37,y+h*0.38,x+w*0.63,y+h*0.62], fill=LAKE)
    roads = [[(0.16,0.78),(0.31,0.70),(0.43,0.57),(0.5,0.5),(0.59,0.45),(0.73,0.60),(0.83,0.79)],
             [(0.16,0.78),(0.15,0.56),(0.17,0.18)], [(0.17,0.18),(0.34,0.32),(0.5,0.38),(0.69,0.26),(0.84,0.17)],
             [(0.83,0.79),(0.84,0.5),(0.84,0.17)]]
    for line in roads:
        d.line([(x+a*w, y+b*h) for a,b in line], fill=ROAD, width=8 if big else 4, joint="curve")
    # dashed route player -> objective
    x1,y1,x2,y2 = x+px*w, y+py*h, x+ox*w, y+oy*h
    steps = 26
    for i in range(steps):
        if i % 2: continue
        a, b = i/steps, (i+1)/steps
        d.line([x1+(x2-x1)*a, y1+(y2-y1)*a, x1+(x2-x1)*b, y1+(y2-y1)*b], fill=GOLD, width=5 if big else 3)
    landmarks = [("Lumenford Village",0.16,0.78),("Pinewatch Tower",0.17,0.18),("Embergrove",0.34,0.32),
                 ("Lake Miren & the Long Bridge",0.5,0.5),("Sunspire Ruins",0.83,0.79),("Frostgate Keep",0.84,0.17)]
    for name, a, b in landmarks:
        r = 7 if big else 4
        d.ellipse([x+a*w-r,y+b*h-r,x+a*w+r,y+b*h+r], fill=(255,248,225))
        if big: text(d, name, x+a*w, y+b*h-26, 19, INK, "mm")
    r = 11 if big else 7
    d.ellipse([x2-r,y2-r,x2+r,y2+r], fill=GOLD, outline=(125,102,8), width=2)
    d.ellipse([x1-9,y1-9,x1+9,y1+9], fill=(40,116,166), outline=(255,255,255), width=3)
    text(d, "EMBERFALL VALE — click to set a waypoint · M / Esc to close" if big else "MAP · M",
         x+w/2, y-34, 21 if big else 14, GOLD, "mm")
    if big:
        for name,a,b,col in [("Pinewood",0.25,0.20,(255,248,225)),("Frostfields",0.75,0.20,INK),
                             ("Meadow",0.25,0.82,INK),("Sunflats",0.75,0.82,(90,64,35))]:
            text(d, name, x+a*w, y+b*h, 21, col, "mm")

def save(img, name):
    path = os.path.join(OUT, name)
    img.convert("RGB").save(path, "JPEG", quality=82, optimize=True)
    print(name, os.path.getsize(path), "bytes")

def scene_world():
    img = Image.new("RGBA", (W,H), MEADOW+(255,)); d = ImageDraw.Draw(img, "RGBA")
    scatter(d, 11, "meadow", 30)
    road(d, [(-40,700),(320,560),(640,470),(980,330),(1320,240)])
    road(d, [(640,470),(600,180),(620,-40)])
    house(d, 250, 300, (176,58,46)); house(d, 980, 300, (40,116,166))
    house(d, 180, 560, (183,149,11)); house(d, 1060, 580, (108,52,131))
    house(d, 640, 210, (30,132,73))
    # village lamp post
    d.rectangle([634,300,646,420], fill=(138,104,68))
    d.ellipse([618,268,662,312], fill=GOLD); d.ellipse([629,279,651,301], fill=(255,243,176))
    for x,y,r in [(120,180,34),(430,150,30),(850,160,36),(1160,180,32),(90,430,30),(1180,430,34)]:
        tree(d,x,y,r,"meadow")
    # coin + ember pickups
    for x,y in [(520,620),(900,500)]:
        d.ellipse([x-11,y-11,x+11,y+11], fill=GOLD, outline=(183,149,11), width=3)
    objective_marker(d, 640, 150)
    v, pos = vehicle(d, 470, 610, -0.3); img.alpha_composite(v, pos); d = ImageDraw.Draw(img, "RGBA")
    person(d, 790, 400, (142,68,173), "Elder Maren")
    person(d, 640, 520, (40,116,166), None, player=True, scale=1.45)
    person(d, 330, 660, (192,57,43), "Wren the Cartwright")
    tw = d.textlength("Lumenford Village", font=font(22))+30
    d.rounded_rectangle([640-tw/2,96,640+tw/2,132], 9, fill=INK+(175,))
    text(d, "Lumenford Village", 640, 114, 22, (255,248,225), "mm")
    hud(d, "Embers of the Grove  (2/5)", "Gather 5 ember shards in Embergrove (north-west pinewood)",
        prompt="E — Drive the buggy")
    minimap(d)
    save(img, "1-world.jpg")

def scene_map():
    img = Image.new("RGBA", (W,H), PINE+(255,)); d = ImageDraw.Draw(img, "RGBA")
    scatter(d, 23, "pinewood", 40)
    road(d, [(-40,720),(400,560),(800,430),(1320,300)])
    d.rectangle([0,0,W,H], fill=(10,18,28,120))
    hud(d, "Parcel for the Ruins", "Cross the Long Bridge; deliver the parcel to Sable at Sunspire",
        coins=115, embers=5, level=3, biome="Pinewood")
    minimap(d, px=0.31, py=0.70, ox=0.83, oy=0.79, big=True)
    save(img, "2-map.jpg")

def scene_quest():
    img = Image.new("RGBA", (W,H), MEADOW+(255,)); d = ImageDraw.Draw(img, "RGBA")
    scatter(d, 31, "meadow", 24)
    road(d, [(-40,660),(420,540),(860,470),(1320,360)])
    house(d, 240, 290, (176,58,46), 180, 134); house(d, 1040, 300, (40,116,166), 180, 134)
    house(d, 640, 200, (30,132,73), 170, 126)
    for x,y,r in [(110,470,36),(1170,480,36),(430,180,30),(860,170,32)]:
        tree(d,x,y,r,"meadow")
    objective_marker(d, 700, 430)
    v, pos = vehicle(d, 300, 620, -0.25); img.alpha_composite(v, pos); d = ImageDraw.Draw(img, "RGBA")
    person(d, 700, 430, (142,68,173), "Elder Maren", scale=1.6)
    person(d, 575, 500, (40,116,166), None, player=True, scale=1.6)
    person(d, 950, 560, (211,84,0), "Pip")
    hud(d, "A Vale Gone Dim", "Speak with Elder Maren in Lumenford Village", coins=0, embers=0, level=1)
    panel(d, W//2-470, H-252, 780, 128, 245)
    text(d, "Elder Maren — A Vale Gone Dim", W//2-436, H-232, 22, GOLD)
    wrap(d, "The beacon at Frostgate has gone dark, traveller. Gather ember shards from "
            "Embergrove, and the vale may shine again.", W//2-436, H-196, 712, 21, 30)
    text(d, "E / click to continue", W//2+276, H-146, 14, (174,191,208), "ra", bold=False)
    minimap(d, ox=0.17, oy=0.76)
    save(img, "3-quest.jpg")

def scene_vehicle():
    img = Image.new("RGBA", (W,H), LAKE+(255,)); d = ImageDraw.Draw(img, "RGBA")
    # shores: pinewood top-left, meadow bottom-left, frost top-right, sunflats bottom-right
    d.polygon([(0,0),(560,0),(300,300),(0,430)], fill=PINE)
    d.polygon([(0,430),(300,300),(430,620),(0,800)], fill=MEADOW)
    d.polygon([(760,0),(1280,0),(1280,330),(1010,300)], fill=FROST)
    d.polygon([(1010,300),(1280,330),(1280,800),(880,800),(820,560)], fill=SUN)
    rnd = random.Random(41)
    for _ in range(26): tree(d, rnd.uniform(30,430), rnd.uniform(120,330), rnd.uniform(20,34), "pinewood")
    for _ in range(16): tree(d, rnd.uniform(30,300), rnd.uniform(480,730), rnd.uniform(20,32), "meadow")
    for _ in range(16): tree(d, rnd.uniform(900,1240), rnd.uniform(120,280), rnd.uniform(20,32), "frost")
    for _ in range(10): tree(d, rnd.uniform(960,1240), rnd.uniform(500,730), rnd.uniform(18,28), "sunflats")
    # lake glints
    for i in range(9):
        y = 250+i*52; x = 430+(i%3)*130
        d.line([x,y,x+150,y], fill=(255,255,255,110), width=4)
    # Long Bridge, diagonal
    ang = -0.32; cx, cy = 640, 430
    bridge = Image.new("RGBA", (1500,110), (0,0,0,0)); bd = ImageDraw.Draw(bridge)
    bd.rectangle([0,22,1500,88], fill=(138,104,68))
    for x in range(0,1500,52): bd.rectangle([x,22,x+43,88], fill=(166,124,82))
    bd.rectangle([0,10,1500,22], fill=(110,82,51)); bd.rectangle([0,88,1500,100], fill=(110,82,51))
    bridge = bridge.rotate(-math.degrees(ang), resample=Image.BICUBIC, expand=True)
    img.alpha_composite(bridge, (cx-bridge.width//2, cy-bridge.height//2))
    d = ImageDraw.Draw(img, "RGBA")
    objective_marker(d, 1080, 300)
    v, pos = vehicle(d, 640, 430, ang, scale=1.7); img.alpha_composite(v, pos); d = ImageDraw.Draw(img, "RGBA")
    person(d, 1010, 520, (211,84,0), "Pip")
    tw = d.textlength("Lake Miren & the Long Bridge", font=font(22))+30
    d.rounded_rectangle([640-tw/2,196,640+tw/2,232], 9, fill=INK+(175,))
    text(d, "Lake Miren & the Long Bridge", 640, 214, 22, (255,248,225), "mm")
    hud(d, "Parcel for the Ruins", "Cross the Long Bridge; deliver the parcel to Sable at Sunspire",
        coins=115, embers=5, level=3, clock="16:19", biome="Lake Miren",
        prompt="E — Hop out of the buggy", toast="Crossing the Long Bridge over Lake Miren")
    minimap(d, px=0.5, py=0.5, ox=0.83, oy=0.79)
    save(img, "4-vehicle.jpg")

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    scene_world(); scene_map(); scene_quest(); scene_vehicle()
