# Gera uma ilustração SVG: cidade à noite sob céu vermelho escuro (emergência),
# com motoboy na avenida, rastros de luz e brilho de sirene.
import random, sys
random.seed(7)
W, H = 1080, 1920
HZ = 1270  # linha do horizonte (base dos prédios)
out = []
a = out.append
a(f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">')
a('''<defs>
<linearGradient id="ceu" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="#0d0103"/><stop offset="0.35" stop-color="#2a0207"/>
  <stop offset="0.62" stop-color="#6e0610"/><stop offset="0.72" stop-color="#b3141c"/>
  <stop offset="0.78" stop-color="#e2492a"/><stop offset="1" stop-color="#2a0306"/>
</linearGradient>
<radialGradient id="brilho" cx="0.5" cy="0.66" r="0.55">
  <stop offset="0" stop-color="#ff6a3d" stop-opacity="0.55"/><stop offset="0.4" stop-color="#d1121c" stop-opacity="0.25"/>
  <stop offset="1" stop-color="#d1121c" stop-opacity="0"/>
</radialGradient>
<radialGradient id="lua" cx="0.5" cy="0.5" r="0.5">
  <stop offset="0" stop-color="#ffd9c7"/><stop offset="0.55" stop-color="#ff9a7a"/><stop offset="1" stop-color="#ff5a3c" stop-opacity="0"/>
</radialGradient>
<radialGradient id="sirene" cx="0.5" cy="0.5" r="0.5">
  <stop offset="0" stop-color="#ff2a2a" stop-opacity="0.9"/><stop offset="1" stop-color="#ff2a2a" stop-opacity="0"/>
</radialGradient>
<radialGradient id="farol" cx="0" cy="0.5" r="1">
  <stop offset="0" stop-color="#fff4d6" stop-opacity="0.85"/><stop offset="1" stop-color="#fff4d6" stop-opacity="0"/>
</radialGradient>
<linearGradient id="rua" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="#1a0205"/><stop offset="1" stop-color="#050001"/>
</linearGradient>
<linearGradient id="nevoa" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="#ff3b2a" stop-opacity="0"/><stop offset="1" stop-color="#ff3b2a" stop-opacity="0.35"/>
</linearGradient>
<filter id="desfoque"><feGaussianBlur stdDeviation="6"/></filter>
<filter id="desfoque2"><feGaussianBlur stdDeviation="2.2"/></filter>
</defs>''')
a(f'<rect width="{W}" height="{H}" fill="url(#ceu)"/>')
# estrelas fracas no alto
for _ in range(140):
    x, y = random.uniform(0, W), random.uniform(0, 620)
    a(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{random.uniform(0.6,1.8):.2f}" fill="#ffd6cc" opacity="{random.uniform(0.15,0.6):.2f}"/>')
# lua avermelhada com halo
a('<circle cx="790" cy="430" r="230" fill="url(#lua)" opacity="0.35"/>')
a('<circle cx="790" cy="430" r="78" fill="#ffc4ad" opacity="0.92"/>')
a('<circle cx="770" cy="415" r="14" fill="#f2a088" opacity="0.5"/><circle cx="812" cy="452" r="9" fill="#f2a088" opacity="0.45"/>')
# brilho da cidade
a(f'<rect width="{W}" height="{H}" fill="url(#brilho)"/>')
# feixes de luz suaves saindo da cidade (somem para cima)
a('<linearGradient id="feixe" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff4a3a" stop-opacity="0.28"/><stop offset="1" stop-color="#ff4a3a" stop-opacity="0"/></linearGradient>')
for cx, ang in [(230, -16), (520, 4), (860, 18)]:
    a(f'<g transform="rotate({ang} {cx} {HZ-300})"><polygon points="{cx-14},{HZ-300} {cx+14},{HZ-300} {cx+90},{HZ-1150} {cx-90},{HZ-1150}" fill="url(#feixe)" filter="url(#desfoque)"/></g>')

def camada(base, hmin, hmax, wmin, wmax, cor, janelas, op_jan, antena=False, seed=0):
    random.seed(seed)
    x = -20
    while x < W + 20:
        w = random.randint(wmin, wmax)
        h = random.randint(hmin, hmax)
        top = base - h
        a(f'<rect x="{x}" y="{top}" width="{w}" height="{h+700}" fill="{cor}"/>')
        r = random.random()
        if r < 0.25:  # topo escalonado
            a(f'<rect x="{x+w*0.2:.0f}" y="{top-40}" width="{w*0.6:.0f}" height="41" fill="{cor}"/>')
        elif r < 0.4:  # topo triangular
            a(f'<polygon points="{x},{top} {x+w/2:.0f},{top-60} {x+w},{top}" fill="{cor}"/>')
        if antena and random.random() < 0.5:
            ax = x + w * random.uniform(0.3, 0.7)
            a(f'<rect x="{ax:.0f}" y="{top-110}" width="4" height="110" fill="{cor}"/>')
            a(f'<circle cx="{ax+2:.0f}" cy="{top-112}" r="10" fill="url(#sirene)"/><circle cx="{ax+2:.0f}" cy="{top-112}" r="3.5" fill="#ff4040"/>')
        if janelas:
            cols = max(2, w // 22)
            gx = w / cols
            yy = top + 18
            while yy < base - 14:
                for c in range(cols):
                    if random.random() < janelas:
                        cor_j = random.choice(["#ffcf7a", "#ffb35c", "#ff8a4c", "#ffe2a8", "#ff6a4a"])
                        a(f'<rect x="{x+c*gx+5:.1f}" y="{yy:.0f}" width="{gx-10:.1f}" height="9" fill="{cor_j}" opacity="{op_jan*random.uniform(.5,1):.2f}"/>')
                yy += 24
        x += w + random.randint(-6, 10)

camada(HZ - 40, 380, 760, 70, 150, "#4a060c", 0.10, 0.35, seed=1)   # fundo, enevoado
a(f'<rect x="0" y="{HZ-520}" width="{W}" height="520" fill="url(#nevoa)"/>')
camada(HZ - 10, 260, 600, 80, 170, "#25030a", 0.22, 0.75, antena=True, seed=2)  # meio
camada(HZ + 10, 140, 380, 110, 220, "#0f0104", 0.30, 0.95, antena=True, seed=3)  # frente
# avenida
a(f'<rect x="0" y="{HZ+10}" width="{W}" height="{H-HZ}" fill="url(#rua)"/>')
# reflexo vermelho no asfalto molhado
a(f'<ellipse cx="540" cy="{HZ+60}" rx="620" ry="70" fill="#ff3b2a" opacity="0.22" filter="url(#desfoque)"/>')
for i in range(22):
    x = random.uniform(0, W); y = random.uniform(HZ + 40, HZ + 260)
    a(f'<rect x="{x:.0f}" y="{y:.0f}" width="{random.uniform(2,5):.1f}" height="{random.uniform(20,70):.0f}" fill="#ff7a4a" opacity="{random.uniform(.05,.18):.2f}"/>')
# rastros de luz (longa exposição), em perspectiva
import math
for k in range(14):
    y0 = HZ + 120 + k * 34
    cor = random.choice(["#ff2a2a", "#ff4a3a", "#ffd2a0", "#ffffff"])
    a(f'<path d="M -50 {y0+k*6} C 300 {y0-20} 700 {y0-40} 1130 {y0-60+k*4}" stroke="{cor}" stroke-width="{random.uniform(2,5):.1f}" fill="none" opacity="{random.uniform(.25,.7):.2f}" filter="url(#desfoque2)"/>')
# faixa central tracejada
for i in range(9):
    x = 60 + i * 120
    a(f'<rect x="{x}" y="1650" width="70" height="8" fill="#ffd9b0" opacity="0.35" transform="skewX(-20)"/>')
# motoboy em silhueta, inclinado para frente, com baú de entrega e farol aceso
mx, my, sc = 400, 1700, 1.35
a(f'<ellipse cx="{mx+100*sc:.0f}" cy="{my+40*sc:.0f}" rx="{170*sc:.0f}" ry="14" fill="#000" opacity="0.6"/>')
a(f'<polygon points="{mx+178*sc:.0f},{my-62*sc:.0f} {mx+760},{my-200} {mx+760},{my+60}" fill="url(#farol)" opacity="0.5"/>')
g = f'<g transform="translate({mx},{my}) scale({sc})">'
ink = "#050001"
g += f'<circle cx="0" cy="0" r="36" fill="{ink}"/><circle cx="200" cy="0" r="36" fill="{ink}"/>'
g += '<circle cx="0" cy="0" r="20" fill="#24030a"/><circle cx="200" cy="0" r="20" fill="#24030a"/>'
g += '<circle cx="0" cy="0" r="5" fill="#000"/><circle cx="200" cy="0" r="5" fill="#000"/>'
g += f'<polygon fill="{ink}" points="-20,-24 -10,-34 20,-50 95,-54 120,-64 150,-60 165,-72 176,-82 184,-76 174,-60 206,-2 196,6 160,-28 110,-18 70,-10 30,-12 4,-4 -6,-6"/>'
g += f'<path d="M 40 -18 L -28 -30" stroke="{ink}" stroke-width="9" stroke-linecap="round"/>'
g += f'<rect x="-40" y="-132" width="86" height="72" rx="8" fill="{ink}"/>'
g += '<rect x="-30" y="-118" width="66" height="13" rx="3" fill="#c40000"/>'
g += f'<rect x="-14" y="-62" width="50" height="8" fill="{ink}"/>'
limb = f'stroke="{ink}" stroke-linecap="round" fill="none"'
g += f'<path d="M 72 -60 L 128 -112" {limb} stroke-width="38"/>'
g += f'<path d="M 124 -110 L 174 -80" {limb} stroke-width="17"/>'
g += f'<path d="M 76 -56 L 128 -46 L 108 -14" {limb} stroke-width="22" stroke-linejoin="round"/>'
g += f'<circle cx="142" cy="-142" r="25" fill="{ink}"/>'
g += '<path d="M 150 -150 Q 168 -146 166 -132 L 150 -134 Z" fill="#ff6a4a" opacity="0.85"/>'
g += '</g>'
a(g)
hx, hy = mx + 180*sc, my - 64*sc
a(f'<circle cx="{hx:.0f}" cy="{hy:.0f}" r="10" fill="#fff6dd"/><circle cx="{hx:.0f}" cy="{hy:.0f}" r="32" fill="#fff0c8" opacity="0.35" filter="url(#desfoque)"/>')
tx, ty = mx - 24*sc, my - 36*sc
a(f'<circle cx="{tx:.0f}" cy="{ty:.0f}" r="7" fill="#ff2020"/><circle cx="{tx:.0f}" cy="{ty:.0f}" r="28" fill="url(#sirene)"/>')
# vinheta
a(f'''<radialGradient id="vin" cx="0.5" cy="0.55" r="0.75"><stop offset="0.6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.65"/></radialGradient>
<rect width="{W}" height="{H}" fill="url(#vin)"/>''')
a('</svg>')
open(sys.argv[1], 'w').write('\n'.join(out))
