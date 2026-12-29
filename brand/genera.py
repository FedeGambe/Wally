"""Genera tutto il kit di marca di Wally (SVG, PNG, icone, animazioni) da un'unica geometria.

Uso:  python brand/genera.py <Montserrat-VariableFont_wght.ttf>
Serve: pip install fonttools brotli playwright pillow  (e `playwright install chromium`)
I testi diventano tracciati: i file finali non hanno bisogno del font.
"""
import random
import shutil
import sys
from pathlib import Path

from fontTools import subset
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

QUI = Path(__file__).parent

# ---------- Colori ----------
PIENI = ['#15b4b6', '#00a19a', '#00a063', '#009340', '#209a38']
CHIARI = ['#8bcdce', '#7fbfbb', '#83bf96', '#83b975', '#83b873']  # letti dalla tavola originale
INCHIOSTRO, NOTTE = '#1d1d1b', '#060a13'

# Per ogni versione: colori pieni, colori chiari, opacità della parte chiara, colore del logotipo.
VERSIONI = {
    'colore': (PIENI, CHIARI, 1, INCHIOSTRO),
    'negativo': (PIENI, CHIARI, 1, '#ffffff'),
    'nero': (['#000000'] * 5, ['#000000'] * 5, .6, '#000000'),
    'bianco': (['#ffffff'] * 5, ['#ffffff'] * 5, .7, '#ffffff'),
}

# ---------- Simbolo: stesse coordinate di app/frontend/src/components/LogoWally.tsx, riportate a 0,0 ----------
LARGA, CALO = 102, 63  # larghezza della barra e quanto scende il lato destro
PEND = CALO / LARGA    # 31,7 gradi
BARRE = [(x - 268, y - 228, t - 228, f - 228) for x, y, t, f in
         [(268, 320, 423, 625), (423, 383, 567, 895), (586, 228, 403, 989), (748, 320, 567, 895), (910, 253, 360, 692)]]
SW, SH = 744, 824


def poli(x, alto, basso, extra=''):
    p = f'{x},{alto} {x + LARGA},{alto + CALO} {x + LARGA},{basso + CALO} {x},{basso}'
    return f'<polygon points="{p}"{extra}/>'


def par(x, y, l, a, attr):
    """Parallelogramma largo l e alto a, col taglio del logo."""
    return f'<path d="M{x:.1f} {y:.1f}l{l:.1f} {l * PEND:.1f}v{a:.1f}l{-l:.1f} {-l * PEND:.1f}z" {attr}/>'


def op(o):
    return '' if o == 1 else f' fill-opacity="{o}"'


def simbolo(v):
    pieni, chiari, o, _ = VERSIONI[v]
    r = ''
    for i, (x, y, t, f) in enumerate(BARRE):
        # La parte chiara entra di poco sotto quella piena (che è opaca): niente filo tra le due.
        r += poli(x, y, t + 12, f' fill="{chiari[i]}"{op(o)}') + poli(x, t, f, f' fill="{pieni[i]}"')
    return SW, SH, r


def simbolo_timbro(colore):
    """Un solo inchiostro, senza trasparenze: il taglio diventa uno spazio vuoto (incisione, timbro, ricamo)."""
    return SW, SH, f'<g fill="{colore}">' + ''.join(poli(x, y, t - 13) + poli(x, t + 13, f) for x, y, t, f in BARRE) + '</g>'


# Sotto i 24px: barre piene, senza taglio, su griglia intera.
RIDOTTO = [(2, 5, 15), (8, 7, 24), (14, 1, 28), (20, 5, 24), (26, 2, 17)]


def ridotto(colori):
    return ''.join(f'<path d="M{x} {a}l4 2.5V{b + 2.5}l-4-2.5z" fill="{c}"/>' for (x, a, b), c in zip(RIDOTTO, colori))


# ---------- Lettere ----------
def carica_font(percorso):
    global GLIFI
    GLIFI = {w: instantiateVariableFont(TTFont(percorso), {'wght': w}).getGlyphSet() for w in (600, 700, 800)}


def lettera(peso, c, sx=1.0, sy=1.0, dx=0.0):
    """Tracciato della lettera col bordo sinistro a dx e la cima a 0 (maiuscole alte 700 unità)."""
    g = GLIFI[peso]
    b = BoundsPen(g)
    g[c].draw(b)
    x0, _, x1, _ = b.bounds
    p = SVGPathPen(g, lambda n: f'{n:.1f}'.rstrip('0').rstrip('.'))
    g[c].draw(TransformPen(p, (sx, 0, 0, -sy, dx - x0 * sx, 700 * sy)))
    return (x1 - x0) * sx, p.getCommands()


# Logotipo: Montserrat SemiBold con scala verticale 90% e le distanze misurate sul logo originale.
# Bordi sinistri delle lettere e larghezza totale, in proporzione all'altezza delle maiuscole.
LOGO_X, LOGO_W = [0, 2.0, 3.641, 4.902, 5.891], 6.97


def logotipo(alto):
    """(larghezza, [tracciati delle lettere]) per un'altezza delle maiuscole data."""
    sy = alto / 700
    return LOGO_W * alto, [lettera(600, c, sy / .9, sy, x * alto)[1] for c, x in zip('WALLY', LOGO_X)]


def scritta(alto, colore, dx=0.0, dy=0.0):
    w, d = logotipo(alto)
    return w, f'<path transform="translate({dx:g} {dy:g})" fill="{colore}" d="{"".join(d)}"/>'


TRATTI_W = [0, .295, .5, .705, 1]  # dove si incontrano i quattro tratti della W
# I due tratti centrali devono formare un taglio continuo: terza cima = seconda + .205 * larghezza * PEND.


def taglio(w, cime, larghezza=None):
    """Bordo superiore a dente di sega della parte piena: un gradino inclinato per ogni tratto."""
    xs = [w * t for t in TRATTI_W] if len(cime) == 4 else [0, larghezza or w]
    return ' '.join(f'{a:.1f},{y} {b:.1f},{y + (b - a) * PEND:.1f}' for a, b, y in zip(xs, xs[1:], cime))


STELO_L = 200
# Per lettera: dove cade il taglio (uno per tratto) e spazio prima della lettera dopo.
LETTERING = [('W', [170, 87, 233, 50], 14), ('A', [110], 88), ('L', [190], 88), ('L', [260], 6), ('Y', [70], 0)]


def pezzi_lettering():
    x, r = 0, []
    for c, cime, spazio in LETTERING:
        w, d = lettera(800, c)
        linea = taglio(w, cime, STELO_L if c == 'L' else None)
        fine = f' {w + 9:.1f},{cime[0] + STELO_L * PEND:.1f}' if c == 'L' else ''
        r.append((x, w, d, linea + fine))
        x += w + spazio
    return x, r


def lettering(v, uid):
    pieni, chiari, o, _ = VERSIONI[v]
    tot, pz = pezzi_lettering()
    r = ''
    for i, (x, w, d, linea) in enumerate(pz):
        k = f'{uid}{i}'
        r += (f'<g transform="translate({x:.1f})"><clipPath id="{k}"><path d="{d}"/></clipPath><g clip-path="url(#{k})">'
              f'<rect x="-9" y="-9" width="{w + 18:.1f}" height="718" fill="{chiari[i]}"{op(o)}/>'
              f'<polygon points="{linea} {w + 9:.1f},709 -9,709" fill="{pieni[i]}"/></g></g>')
    return tot, 700, r


def monogramma(v, uid):
    pieni, chiari, o, _ = VERSIONI[v]
    w, d = lettera(700, 'W', 1 / .9)
    linea = taglio(w, [180, 96, 253, 60])
    sfuma = lambda n, c: (f'<linearGradient id="{uid}{n}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="{w:.0f}" y2="0">'
                          f'<stop stop-color="{c[0]}"/><stop offset=".5" stop-color="{c[2]}"/><stop offset="1" stop-color="{c[4]}"/></linearGradient>')
    return w, 700, (f'<defs>{sfuma("p", pieni)}{sfuma("c", chiari)}<clipPath id="{uid}t"><path d="{d}"/></clipPath></defs><g clip-path="url(#{uid}t)">'
                    f'<rect x="-9" y="-9" width="{w + 18:.1f}" height="718" fill="url(#{uid}c)"{op(o)}/>'
                    f'<polygon points="{linea} {w + 9:.1f},709 -9,709" fill="url(#{uid}p)"/></g>')


# ---------- Segni leggeri: un accenno al logo ----------
def cime(v):
    """Restano solo le cinque banconote: il ritmo del logo senza le barre."""
    b = [(x, y, t - y) for x, y, t, _ in BARRE]
    return 744, max(y + a for _, y, a in b) + 63, ''.join(par(x, y, 102, a, f'fill="{c}"') for (x, y, a), c in zip(b, VERSIONI[v][0]))


def parola_bold(alto):
    """WALLY in Montserrat ExtraBold, stesse proporzioni della scritta: (larghezza, tracciati, bordi sinistri)."""
    sy, x, d, xs = alto / 700, 0, [], []
    for c, spazio in zip('WALLY', (.13, .23, .21, .08, 0)):
        w, t = lettera(800, c, sy / .9, sy, x)
        d.append(t)
        xs.append(x)
        x += w + spazio * alto
    return x, d, xs


def elle(v, n, x, bold):
    """(punta colorata, resto) della L numero n (0 o 1) col bordo sinistro a x, su maiuscole alte 340. Da ritagliare sulla lettera."""
    pieni, _, _, inch = VERSIONI[v]
    stelo, y = 112 if bold else 80, (84, 128)[n]  # stelo: poco più largo del tratto verticale della L
    sotto = y + (18 if bold else 14)
    punta = f'fill="{pieni[(0, 4)[n]]}"' + (' fill-opacity=".55"' if v in ('nero', 'bianco') else '')
    return (par(x - 2, -100, stelo, 100 + y, punta),
            f'<path fill="{inch}" d="M{x - 2:.1f} {sotto}l{stelo} {stelo * PEND:.1f}h500V400H{x - 2:.1f}z"/>')


def accento(v, bold=False):
    """La scritta di sempre; solo la punta delle due L è tagliata e colorata."""
    alto = 340
    if bold:
        w, d, xs = parola_bold(alto)
    else:
        (w, d), xs = logotipo(alto), [x * alto for x in LOGO_X]
    r = f'<path fill="{VERSIONI[v][3]}" d="{d[0]}{d[1]}{d[4]}"/>'
    for n, i in enumerate((2, 3)):
        k = f'ac{v}{int(bold)}{n}'
        r += f'<clipPath id="{k}"><path d="{d[i]}"/></clipPath><g clip-path="url(#{k})">{"".join(elle(v, n, xs[i], bold))}</g>'
    return w, alto, r


def parola_bold(alto):
    """WALLY in Montserrat ExtraBold, stesse proporzioni della scritta: (larghezza, tracciati, bordi sinistri)."""
    sy, x, d, xs = alto / 700, 0, [], []
    for c, spazio in zip('WALLY', (.13, .23, .21, .08, 0)):
        w, t = lettera(800, c, sy / .9, sy, x)
        d.append(t)
        xs.append(x)
        x += w + spazio * alto
    return x, d, xs


def accento(v, bold=False):
    """La scritta di sempre; solo la punta delle due L è tagliata e colorata."""
    pieni, _, _, inch = VERSIONI[v]
    alto, stelo = 340, 112 if bold else 80  # stelo: poco più largo del tratto verticale della L
    if bold:
        w, d, xs = parola_bold(alto)
    else:
        (w, d), xs = logotipo(alto), [x * alto for x in LOGO_X]
    r = f'<path fill="{inch}" d="{d[0]}{d[1]}{d[4]}"/>'
    for n, (i, y) in enumerate(((2, 84), (3, 128))):
        x, k = xs[i], f'ac{v}{int(bold)}{n}'
        punta = f'fill="{pieni[(0, 4)[n]]}"' + (' fill-opacity=".55"' if v in ('nero', 'bianco') else '')
        sotto = y + (18 if bold else 14)
        r += (f'<clipPath id="{k}"><path d="{d[i]}"/></clipPath><g clip-path="url(#{k})">' + par(x - 2, -100, stelo, 100 + y, punta)
              + f'<path fill="{inch}" d="M{x - 2:.1f} {sotto}l{stelo} {stelo * PEND:.1f}h500V400H{x - 2:.1f}z"/></g>')
    return w, alto, r


def cime_scritta(v, bold=False):
    """Le cime sopra, la scritta sotto alla stessa larghezza."""
    cw, ch, corpo = cime(v)
    inch, w = VERSIONI[v][3], cw
    if bold:
        alto = w / parola_bold(1000)[0] * 1000
        testo = f'<path fill="{inch}" d="{"".join(parola_bold(alto)[1])}"/>'
    else:
        alto = w / LOGO_W
        testo = scritta(alto, inch)[1]
    return w, ch + 105 + alto, corpo + f'<g transform="translate(0 {ch + 105:.1f})">{testo}</g>'


# ---------- Composizioni ----------
CAP_V, STACCO_V = 112, 97       # verticale: altezza della scritta e distanza dal simbolo (dal logo originale)
CAP_O, STACCO_O = 340, 190      # orizzontale


def verticale(sim, colore):
    w = LOGO_W * CAP_V
    return w, SH + STACCO_V + CAP_V, f'<g transform="translate({(w - SW) / 2:.1f})">{sim[2]}</g>' + scritta(CAP_V, colore, 0, SH + STACCO_V)[1]


def orizzontale(sim, colore):
    return SW + STACCO_O + LOGO_W * CAP_O, SH, sim[2] + scritta(CAP_O, colore, SW + STACCO_O, (SH - CAP_O) / 2)[1]


def svg(w, h, corpo, titolo='Wally', attr=''):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:.6g} {h:.6g}" width="{w:.6g}" height="{h:.6g}" '
            f'role="img" aria-label="{titolo}"{attr}>{corpo}</svg>\n')


def sfumatura(uid, w, h):
    """Azzurro in basso a sinistra, verde in alto a destra: la direzione della crescita."""
    return (f'<linearGradient id="{uid}" gradientUnits="userSpaceOnUse" x1="0" y1="{h}" x2="{w}" y2="0"><stop stop-color="{PIENI[0]}"/>'
            f'<stop offset=".5" stop-color="{PIENI[1]}"/><stop offset="1" stop-color="{PIENI[4]}"/></linearGradient>')


def posa(comp, x, y, alto):
    w, h, corpo = comp
    k = alto / h
    return f'<g transform="translate({x - w * k / 2:.1f} {y - alto / 2:.1f}) scale({k:.5f})">{corpo}</g>'


# ---------- Motivo: il simbolo ingrandito fino a diventare sfondo ----------
MOTIVI = {  # fondo, fascia chiara, parte piena
    'colore': ('#15b4b6', ['#36c4c5', '#22b3ad', '#22b27a', '#1ca35a', '#3aab50'], PIENI),
    'notte': (NOTTE, ['#0b2630', '#08282c', '#082a22', '#08281a', '#0e2a18'], ['#081a24', '#061c21', '#061d1a', '#061c14', '#0a1d13']),
    'chiaro': ('#ffffff', ['#e3f5f5', '#dcf1f0', '#dcf1e8', '#dceee3', '#e2f1e5'], ['#cdeeee', '#c4e7e5', '#c4e7d8', '#c4e2d0', '#cce7d1']),
}
# Inizio e spessore della fascia: ritmo del frontespizio originale, abbassato per lasciare campo pulito al logo.
CIME = [(.45, .20), (.64, .16), (.45, .27), (.45, .34), (.62, .16)]
# Per lo sfondo animato: calcolate perché, in tutto il ciclo, i bordi di due bande vicine non si allineino mai
# (stacco minimo 50 su 1080). Se cambiano ampiezze o tempi di `sfondo`, vanno ricalcolate.
CIME_MOSSE = [(.47, .26), (.61, .22), (.42, .26), (.46, .32), (.60, .22)]


def motivo(nome, w, h, classe=False):
    fondo, fasce, pieni = MOTIVI[nome]
    s, r = w / 5, f'<rect width="{w}" height="{h}" fill="{fondo}"/>'
    for i, (a, sp) in enumerate(CIME_MOSSE if classe else CIME):
        x, y, y2, giu = i * s, a * h, (a + sp) * h, h * 1.6
        d = s * PEND
        pol = lambda p, q, c: f'<polygon points="{x:.1f},{p:.1f} {x + s + .6:.1f},{p + d:.1f} {x + s + .6:.1f},{q:.1f} {x:.1f},{q:.1f}" fill="{c}"/>'
        c1, c2 = pol(y, giu, fasce[i]), pol(y2, giu, pieni[i])
        r += f'<g class="col" style="--i:{i}">{c1}<g class="liv">{c2}</g></g>' if classe else c1 + c2
    return r


# ---------- Motivi di superficie: tagli, banconote, mosaico ----------
LM, HM = 1920, 1080


def tinta(v, i, forza):
    """Colore della barra i (0-4): bianco sulla sfumatura, colori di marca sugli altri fondi."""
    return f'fill="{"#ffffff" if v == "colore" else PIENI[i]}" fill-opacity="{forza * {"colore": .3, "notte": .6, "chiaro": .32}[v]:.3f}"'


def tagli(v):
    """La linea del taglio, continua da un bordo all'altro e sempre più spessa verso il basso."""
    r, n = '', 5
    s = LM / n
    spesso = lambda y: 1.5 + 27 * max(0, min(1, y / HM)) ** 1.6
    for c in range(n):
        x0, x1 = c * s, (c + 1) * s
        for q in range(-26, 24):
            y0, y1 = q * 48 + x0 * PEND, q * 48 + x1 * PEND
            if y1 > -5 and y0 < HM:
                r += f'<path d="M{x0:.1f} {y0:.1f}L{x1:.1f} {y1:.1f}v{spesso(y1):.1f}L{x0:.1f} {y0 + spesso(y0):.1f}z" {tinta(v, c, .8)}/>'
    return r


def banconote(v):
    """Le parti chiare del logo staccate: rade in alto, fitte in basso."""
    rnd, r, n = random.Random(7), '', 16
    s = LM / n
    for c in range(n):
        y = -60 + rnd.random() * 260
        while y < HM:
            a = rnd.choice([46, 70, 104, 150])
            u = max(0, y / HM)
            if rnd.random() < .18 + .75 * u:
                r += par(c * s + 12, y, s - 24, a, tinta(v, c * 5 // n, rnd.choice([.4, .7, 1])))
            y += a + 24
    return r


def mosaico(v):
    """Barre accostate senza spazi: superficie piena, tono su tono."""
    rnd, r, n = random.Random(4), '', 12
    s = LM / n
    for c in range(n):
        y = -s * PEND - rnd.random() * 150
        while y < HM:
            a = rnd.choice([90, 140, 210, 300])
            r += par(c * s, y, s, a, tinta(v, c * 5 // n, rnd.choice([.12, .3, .5, .75, 1])))
            y += a
    return r


def fondo(v):
    if v == 'colore':
        return f'<defs>{sfumatura("pf", LM, HM)}</defs><rect width="{LM}" height="{HM}" fill="url(#pf)"/>'
    return f'<rect width="{LM}" height="{HM}" fill="{NOTTE if v == "notte" else "#ffffff"}"/>'


# ---------- Animazioni: si muovono solo transform e opacity, e lo stato fermo è sempre il logo finito ----------
CURVA = 'cubic-bezier(.16,1,.3,1)'
FERMO = '@media(prefers-reduced-motion:reduce){.%s *{animation:none!important}}'


def barre_animate(v, uid, sagoma=True):
    """Barra = sagoma fissa che fa da maschera; dentro, la parte piena scorre e l'inclinazione non cambia mai."""
    pieni, chiari, o, _ = VERSIONI[v]
    r = ''
    for i, (x, y, t, f) in enumerate(BARRE):
        stile = f'--i:{i};--su:{t - y}px;--pieno:{f - t}px;--h:{f - y + CALO}px;--v:{-120 if i % 2 else 120}px'
        chiara = poli(x, y, f if sagoma else t + 12, f' class="chiara" fill="{chiari[i]}"{op(o)}')
        piena = poli(x, t, f + (SH if sagoma else 0), f' class="piena" fill="{pieni[i]}"')
        if sagoma:
            r += (f'<clipPath id="{uid}{i}">{poli(x, y, f)}</clipPath><g class="barra" style="{stile}"><g clip-path="url(#{uid}{i})">'
                  f'<g class="dentro">{chiara}{piena}</g></g></g>')
        else:
            r += f'<g class="barra" style="{stile}">{chiara}{piena}</g>'
    return r


def lettere_animate(alto, colore, dx, dy, uid):
    w, d = logotipo(alto)
    return (f'<clipPath id="{uid}m"><rect x="{dx - 4:.1f}" y="{dy - 4:.1f}" width="{w + 8:.1f}" height="{alto + 8}"/></clipPath><g clip-path="url(#{uid}m)">'
            f'<g transform="translate({dx:.1f} {dy:.1f})" fill="{colore}">' + ''.join(f'<path class="lett" style="--i:{i}" d="{p}"/>' for i, p in enumerate(d)) + '</g></g>')


def animazioni():
    r = {}

    def metti(nome, v, w, h, corpo, css, margine=0, attr=''):
        k = f'wally-{nome}'
        m = margine
        r[f'{nome}-{v}'] = (f'<svg xmlns="http://www.w3.org/2000/svg" class="{k}" viewBox="{-m} {-m} {w + 2 * m:.6g} {h + 2 * m:.6g}" width="{w + 2 * m:.6g}" '
                            f'height="{h + 2 * m:.6g}" role="img" aria-label="Wally"{attr}><style>{css.replace("&", "." + k)}{FERMO % k}</style>{corpo}</svg>\n')

    for v in ('colore', 'negativo', 'bianco'):
        inch = VERSIONI[v][3]
        w = LOGO_W * CAP_V
        h = SH + STACCO_V + CAP_V
        metti('intro', v, w, h,
              f'<g transform="translate({(w - SW) / 2:.1f})">{barre_animate(v, f"wi{v}")}</g>' + lettere_animate(CAP_V, inch, 0, SH + STACCO_V, f'wi{v}'),
              f'& .barra{{animation:wi-e .8s {CURVA} calc(var(--i)*.06s) both}}'
              f'& .piena{{animation:wi-l .9s {CURVA} calc(.4s + var(--i)*.07s) both}}'
              f'& .lett{{animation:wi-t .7s {CURVA} calc(.75s + var(--i)*.05s) both}}'
              '@keyframes wi-e{from{opacity:0;transform:translateY(var(--v))}}'
              '@keyframes wi-l{from{transform:translateY(calc(var(--pieno) + 63px))}}'
              '@keyframes wi-t{from{transform:translateY(130px)}}', 0, ' overflow="visible"')
        wo, ho, _ = orizzontale(simbolo(v), inch)
        metti('apertura', v, wo, ho,
              barre_animate(v, f'wa{v}') + lettere_animate(CAP_O, inch, SW + STACCO_O, (SH - CAP_O) / 2, f'wa{v}'),
              f'& .lett{{animation:wa-t .6s {CURVA} calc(var(--i)*.045s) both}}'
              f'& .piena{{animation:wa-l .7s {CURVA} calc(var(--i)*.045s) both}}'
              '@keyframes wa-t{from{opacity:0;transform:translateX(-260px)}}'
              '@keyframes wa-l{from{transform:translateY(calc(var(--su)*-1))}}')

    for v in ('colore', 'bianco'):
        metti('caricamento', v, SW, SH, barre_animate(v, f'wc{v}'),
              ('& .chiara{fill-opacity:.4}' if v == 'bianco' else '') +
              '& .piena{animation:wc-l 1.6s cubic-bezier(.45,0,.55,1) calc(var(--i)*.16s - 1.6s) infinite}'
              '@keyframes wc-l{0%,100%{transform:none}30%{transform:translateY(calc(var(--su)*-.9))}70%{transform:translateY(calc(var(--pieno)*.55))}}')
        metti('crescita', v, SW, SH, barre_animate(v, f'wg{v}'),
              f'& .dentro{{animation:wg-s 1s {CURVA} calc(var(--i)*.09s) both}}'
              f'& .piena{{animation:wg-l .9s {CURVA} calc(.35s + var(--i)*.09s) both}}'
              '@keyframes wg-s{from{transform:translateY(var(--h))}}'
              '@keyframes wg-l{from{transform:translateY(calc(var(--pieno)*.6))}}')
        # Le banconote (parti chiare) cadono nel portafoglio (parti piene).
        metti('risparmio', v, SW, SH, barre_animate(v, f'wr{v}', sagoma=False),
              f'& .chiara{{animation:wr-c .75s cubic-bezier(.3,0,.2,1) calc(var(--i)*.09s) both}}'
              f'& .piena{{animation:wr-p .5s {CURVA} calc(.42s + var(--i)*.09s)}}'
              '@keyframes wr-c{0%{opacity:0;transform:translateY(-230px)}25%{opacity:1}70%{transform:translateY(calc(var(--su)*.45))}100%{transform:none}}'
              '@keyframes wr-p{30%{transform:translateY(22px)}}', 60, ' overflow="visible"')
        # Due keyframe uguali: cambiando nome al passaggio del mouse l'animazione riparte da capo.
        onda = '{40%{transform:translateY(-44px)}70%{transform:translateY(14px)}}'
        metti('onda', v, SW, SH, barre_animate(v, f'wo{v}', sagoma=False),
              '& .barra{animation:wo-a .7s cubic-bezier(.45,0,.3,1) calc(var(--i)*.06s)}'
              ':is(a,button):hover & .barra,&:hover .barra{animation-name:wo-b}'
              f'@keyframes wo-a{onda}@keyframes wo-b{onda}', 48, ' overflow="visible"')
        pieni, chiari, o, _ = VERSIONI[v]
        tot, pz = pezzi_lettering()
        corpo = ''.join(
            f'<g transform="translate({x:.1f})"><clipPath id="wl{v}{i}"><path d="{d}"/></clipPath><g clip-path="url(#wl{v}{i})"><g class="lett" style="--i:{i}">'
            f'<rect x="-9" y="-9" width="{lw + 18:.1f}" height="1500" fill="{chiari[i]}"{op(o)}/>'
            f'<polygon class="piena" points="{linea} {lw + 9:.1f},1700 -9,1700" fill="{pieni[i]}"/></g></g></g>' for i, (x, lw, d, linea) in enumerate(pz))
        metti('lettering', v, tot, 700, corpo,
              f'& .lett{{animation:wl-s .8s {CURVA} calc(var(--i)*.08s) both}}'
              f'& .piena{{animation:wl-l 1s {CURVA} calc(.3s + var(--i)*.08s) both}}'
              '@keyframes wl-s{from{transform:translateY(720px)}}@keyframes wl-l{from{transform:translateY(560px)}}')

    for v in ('colore', 'negativo', 'bianco'):
        # Accento: le lettere salgono, poi le due punte cadono al loro posto come banconote.
        w, d, xs = parola_bold(340)
        corpo = f'<clipPath id="wt{v}m"><rect x="-4" y="-4" width="{w + 8:.1f}" height="348"/></clipPath>'
        su, punte = '', ''
        for i, t in enumerate(d):
            if i in (2, 3):
                k = f'wt{v}{i}'
                punta, resto = elle(v, i - 2, xs[i], True)
                corpo += f'<clipPath id="{k}"><path d="{t}"/></clipPath>'
                su += f'<g class="lett" style="--i:{i}"><g clip-path="url(#{k})">{resto}</g></g>'
                punte += f'<g class="punta" style="--i:{i - 2}"><g clip-path="url(#{k})">{punta}</g></g>'
            else:
                su += f'<path class="lett" style="--i:{i}" fill="{VERSIONI[v][3]}" d="{t}"/>'
        metti('accento', v, w, 340, f'{corpo}<g clip-path="url(#wt{v}m)">{su}</g>{punte}',
              f'& .lett{{animation:wt-s .8s {CURVA} calc(var(--i)*.06s) both}}'
              '& .punta{animation:wt-p .7s cubic-bezier(.3,0,.2,1) calc(.65s + var(--i)*.14s) both}'
              '@keyframes wt-s{from{transform:translateY(360px)}}'
              '@keyframes wt-p{0%{opacity:0;transform:translateY(-190px)}25%{opacity:1}65%{transform:translateY(12px)}100%{transform:none}}',
              60, ' overflow="visible"')

        # Da accento bold a lettering: le lettere si stringono, la parte chiara scende, quella piena sale. Fermo = lettering.
        pieni, chiari, o, inch = VERSIONI[v]
        larga, _, xs = parola_bold(700)
        tot, pz = pezzi_lettering()
        corpo = ''
        for i, (x, lw, t, linea) in enumerate(pz):
            k, x = f'wx{v}{i}', x + (larga - tot) / 2
            punti = [tuple(map(float, q.split(','))) for q in linea.split()]
            fondo_chiaro = ' '.join(f'{a:.1f},{b + 12:.1f}' for a, b in reversed(punti))
            giu = max(b for _, b in punti) + 40
            if i in (2, 3):  # la L dell'accento, riportata nelle misure del lettering
                prima = f'<g transform="scale({.9 * 700 / 340:.5f} {700 / 340:.5f})">{"".join(elle(v, i - 2, 0, True))}</g>'
            else:
                prima = f'<rect x="-9" y="-9" width="{lw + 18:.1f}" height="718" fill="{inch}"/>'
            corpo += (f'<g transform="translate({x:.1f})"><g class="lett" style="--i:{i};--da:{xs[i] - x:.1f}px;--giu:-{giu:.0f}px">'
                      f'<clipPath id="{k}"><path d="{t}"/></clipPath><g clip-path="url(#{k})"><g class="prima">{prima}</g>'
                      f'<polygon class="chiara" points="-9,-900 {lw + 9:.1f},-900 {lw + 9:.1f},{punti[-1][1] + 12:.1f} {fondo_chiaro} -9,{punti[0][1] + 12:.1f}" fill="{chiari[i]}"{op(o)}/>'
                      f'<polygon class="piena" points="{linea} {lw + 9:.1f},1700 -9,1700" fill="{pieni[i]}"/></g></g></g>')
        metti('accento-lettering', v, larga, 700, corpo,
              '& .prima{opacity:0;animation:wx-v .25s linear calc(1.75s + var(--i)*.08s) backwards}'
              f'& .lett{{animation:wx-x 1.1s cubic-bezier(.6,0,.2,1) .6s both}}'
              f'& .chiara{{animation:wx-c .9s cubic-bezier(.5,0,.2,1) calc(.8s + var(--i)*.08s) both}}'
              f'& .piena{{animation:wx-p .9s cubic-bezier(.5,0,.2,1) calc(.8s + var(--i)*.08s) both}}'
              f'@keyframes wx-v{{from{{opacity:1}}}}@keyframes wx-x{{from{{transform:translateX(var(--da)) scaleX({1 / .9:.5f})}}}}'
              '@keyframes wx-c{from{transform:translateY(var(--giu))}}@keyframes wx-p{from{transform:translateY(760px)}}')

    for v in MOTIVI:
        metti('sfondo', v, 1920, 1080, motivo(v, 1920, 1080, True),
              '& .col{animation:ws-c 14s ease-in-out calc(var(--i)*-2.6s) infinite alternate}'
              '& .liv{animation:ws-l 9s ease-in-out calc(var(--i)*-1.7s) infinite alternate}'
              '@keyframes ws-c{from{transform:translateY(-50px)}to{transform:translateY(60px)}}'
              '@keyframes ws-l{from{transform:translateY(-60px)}to{transform:translateY(70px)}}', 0, ' preserveAspectRatio="xMidYMid slice"')
    return r


# ---------- Tavole della guida ----------
def costruzione():
    m, W, H = 130, SW + 260, SH + STACCO_V + CAP_V + 180
    linee = ''
    for x, y, t, f in BARRE:
        linee += f'<path d="M{x} -90V{H - 90}M{x + LARGA} -90V{H - 90}"/>'
        for q in (y, t, f):  # la retta a 31,7 gradi che passa per ogni taglio
            linee += f'<path opacity=".55" d="M{-m} {q - (x + m) * PEND:.1f}L{SW + m} {q + (SW + m - x) * PEND:.1f}"/>'
    w = LOGO_W * CAP_V
    y0 = SH + STACCO_V
    linee += f'<path d="M{-m} {y0}H{SW + m}M{-m} {y0 + CAP_V}H{SW + m}M{-m} {SH}H{SW + m}M{-m} 0H{SW + m}"/>'
    corpo = f'<g opacity=".9">{simbolo("colore")[2]}</g>' + scritta(CAP_V, INCHIOSTRO, (SW - w) / 2, y0)[1]
    return svg(W, H, f'<svg x="0" y="0" width="{W}" height="{H}" viewBox="{-m} -90 {W} {H}">{corpo}<g fill="none" stroke="#33454a" stroke-width="1.6">{linee}</g></svg>', 'Costruzione del logo')


def rispetto():
    x = LARGA * 1.5  # area di rispetto: una barra e mezza
    lw, lh, corpo = orizzontale(simbolo('colore'), INCHIOSTRO)
    W, H = lw + 2 * x, lh + 2 * x
    tacche = ''.join(f'<path transform="translate({a:.0f} {b:.0f}) scale(1.5)" d="M0 0L{LARGA} {CALO}V{LARGA}L0 {LARGA - CALO}z"/>' for a, b in ((0, 0), (W - x, 0), (0, H - x), (W - x, H - x)))
    return svg(W, H, f'<g fill="#15b4b6" opacity=".35">{tacche}</g><path d="M{x} 0V{H}M{W - x} 0V{H}M0 {x}H{W}M0 {H - x}H{W}M0 0H{W}V{H}H0z" fill="none" stroke="#33454a" stroke-width="5" stroke-dasharray="18 14"/>'
               f'<g transform="translate({x} {x})">{corpo}</g>', 'Area di rispetto')


# ---------- Tutti i file ----------
def file_svg():
    f = {}
    for v in VERSIONI:
        inch, s = VERSIONI[v][3], simbolo(v)
        f[f'logo/verticale-{v}'] = svg(*verticale(s, inch))
        f[f'logo/orizzontale-{v}'] = svg(*orizzontale(s, inch))
        f[f'logo/accento-{v}'] = svg(*accento(v))
        f[f'logo/accento-bold-{v}'] = svg(*accento(v, True))
        f[f'logo/cime-verticale-{v}'] = svg(*cime_scritta(v))
        f[f'logo/cime-verticale-bold-{v}'] = svg(*cime_scritta(v, True))
        if v != 'negativo':  # simbolo, cime, lettering e monogramma a colori sono gli stessi su chiaro e su scuro
            f[f'logo/simbolo-{v}'] = svg(*s)
            f[f'logo/monogramma-{v}'] = svg(*monogramma(v, f'wm{v}'))
            f[f'logo/lettering-{v}'] = svg(*lettering(v, f'wt{v}'))
            f[f'logo/cime-{v}'] = svg(*cime(v))
            f[f'logo/ridotto-{v}'] = svg(32, 32, ridotto(VERSIONI[v][0]))
        if v != 'colore':
            w, corpo = scritta(CAP_O, inch)
            if v != 'negativo':
                f[f'logo/logotipo-{v}'] = svg(w, CAP_O, corpo)
    for n, c in (('nero', '#000000'), ('bianco', '#ffffff')):
        t = simbolo_timbro(c)
        f[f'logo/timbro-simbolo-{n}'] = svg(*t)
        f[f'logo/timbro-verticale-{n}'] = svg(*verticale(t, c))

    bianco = simbolo('bianco')
    quadro = lambda uid, r, alto: (f'<defs>{sfumatura(uid, 1024, 1024)}</defs><rect width="1024" height="1024" rx="{r}" fill="url(#{uid})"/>'
                                   + posa(bianco, 512, 512, alto))
    f['icone/app'] = svg(1024, 1024, quadro('wq', 230, 620))
    f['icone/app-quadrata'] = svg(1024, 1024, quadro('wq', 0, 600))      # iOS arrotonda da solo
    f['icone/app-maskable'] = svg(1024, 1024, quadro('wq', 0, 500))      # Android: tutto dentro il cerchio centrale
    f['icone/favicon'] = svg(32, 32, f'<defs>{sfumatura("wf", 32, 32)}</defs><rect width="32" height="32" rx="7" fill="url(#wf)"/>'
                             f'<g transform="translate(4.4 4) scale(.725)">{ridotto(["#fff"] * 5)}</g>')

    v_b, o_b = verticale(bianco, '#ffffff'), orizzontale(bianco, '#ffffff')
    for n in MOTIVI:
        f[f'motivo/motivo-{n}'] = svg(1920, 1080, motivo(n, 1920, 1080), 'Motivo Wally', ' preserveAspectRatio="xMidYMid slice"')
        for m in (tagli, banconote, mosaico):
            f[f'motivo/{m.__name__}-{n}'] = svg(LM, HM, fondo(n) + m(n), 'Motivo Wally', ' preserveAspectRatio="xMidYMid slice"')
    f['social/anteprima-link'] = svg(1200, 630, motivo('colore', 1200, 630) + posa(o_b, 600, 190, 150))
    f['social/post-quadrato'] = svg(1080, 1080, motivo('colore', 1080, 1080) + posa(v_b, 540, 300, 360))
    f['social/storia'] = svg(1080, 1920, motivo('notte', 1080, 1920) + posa(verticale(simbolo('negativo'), '#ffffff'), 540, 560, 520))
    f['social/testata'] = svg(1584, 396, motivo('notte', 1584, 396) + posa(orizzontale(simbolo('negativo'), '#ffffff'), 1230, 100, 90))
    f['social/avatar'] = svg(1080, 1080, f'<defs>{sfumatura("wv", 1080, 1080)}</defs><rect width="1080" height="1080" fill="url(#wv)"/>' + posa(bianco, 540, 540, 520))
    f['guida/costruzione'], f['guida/rispetto'] = costruzione(), rispetto()
    f.update({f'animazioni/{k}': t for k, t in animazioni().items()})
    return f


# File che l'app usa davvero, copiati in app/frontend/public/icon con questi nomi.
PER_APP = {'icone/favicon.svg': 'favicon.svg', 'icone/favicon-32.png': 'favicon-32.png', 'icone/app-192.png': 'app-192.png',
           'icone/app-512.png': 'app-512.png', 'icone/app-maskable-512.png': 'app-maskable-512.png',
           'icone/apple-touch-icon.png': 'apple-touch-icon.png', 'animazioni/caricamento-bianco.svg': 'caricamento.svg',
           'animazioni/intro-negativo.svg': 'intro.svg', 'animazioni/sfondo-notte.svg': 'sfondo.svg',
           'motivo/banconote-notte.svg': 'banconote-notte.svg', 'motivo/tagli-notte.svg': 'tagli-notte.svg',
           'motivo/tagli-chiaro.svg': 'tagli-chiaro.svg'}


def copia_per_app():
    for sorg, dest in PER_APP.items():
        shutil.copyfile(QUI / sorg, QUI.parent / 'app/frontend/public/icon' / dest)


def copertine():
    """Copertine del sito dei progetti (docs/img): motivo a colori con una grana leggera, logo bianco sopra."""
    grana = ('<filter id="{0}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="5"/>'
             '<feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .9 -.25"/></filter><rect width="{1}" height="{2}" filter="url(#{0})" opacity=".22"/>')
    logo = verticale(simbolo('bianco'), '#ffffff')
    fondo = lambda w, h: motivo('colore', w, h) + grana.format(f'gr{w}', w, h)
    sfondo = svg(1600, 900, fondo(1600, 900), attr=' preserveAspectRatio="xMidYMax slice"')
    soggetto = svg(490, 500, posa(logo, 245, 250, 440))
    img = QUI.parent / 'docs' / 'img'
    for nome, t in {
        'cover_sfondo': sfondo, 'banner_sfondo': sfondo, 'cover_soggetto': soggetto, 'banner_soggetto': soggetto,
        'cover_orizzontale': svg(1600, 900, fondo(1600, 900) + posa(logo, 800, 215, 270)),
        'cover_verticale': svg(1080, 1350, fondo(1080, 1350) + posa(logo, 540, 335, 430)),
        'favicon': (QUI / 'icone' / 'favicon.svg').read_text(encoding='utf-8'),
    }.items():
        (img / f'{nome}.svg').write_text(t, encoding='utf-8')


def font_guida(percorso):
    o = subset.Options()
    o.flavor, o.layout_features = 'woff2', ['*']
    t = subset.load_font(percorso, o)
    s = subset.Subsetter(o)
    s.populate(unicodes=[*range(0x20, 0x17f), 0x2013, 0x2014, 0x2018, 0x2019, 0x201c, 0x201d, 0x2026, 0x20ac, 0x2192, 0x00d7])
    s.subset(t)
    (QUI / 'font').mkdir(exist_ok=True)
    subset.save_font(t, str(QUI / 'font/Montserrat.woff2'), o)


def esporta_png(files):
    import io

    from PIL import Image
    from playwright.sync_api import sync_playwright
    lavori = []  # (svg, file png, larghezza)
    for k in files:
        if k.startswith('logo/'):
            lavori.append((k, k.replace('logo/', 'logo/png/'), 512 if 'ridotto' in k else 2000 if 'orizz' in k or 'lett' in k or 'logotipo' in k or 'accento' in k else 1200))
        elif k.startswith('social/'):
            lavori.append((k, k, None))
    lavori += [('icone/app', 'icone/app-512', 512), ('icone/app', 'icone/app-192', 192), ('icone/app-quadrata', 'icone/app-1024', 1024),
               ('icone/app-quadrata', 'icone/apple-touch-icon', 180), ('icone/app-maskable', 'icone/app-maskable-512', 512),
               ('icone/favicon', 'icone/favicon-32', 32), ('icone/favicon', 'icone/favicon-16', 16)]
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page()
        for sorg, dest, larg in lavori:
            t = files[sorg]
            w, h = (float(t.split(f'{a}="')[1].split('"')[0]) for a in ('width', 'height'))
            larg = larg or int(w)
            alt = round(h * larg / w)
            pg.set_viewport_size({'width': larg, 'height': alt})
            pg.set_content(f'<style>body{{margin:0}}svg{{display:block;width:{larg}px;height:{alt}px}}</style>{t}')
            im = Image.open(io.BytesIO(pg.screenshot(omit_background=True)))
            d = QUI / f'{dest}.png'
            d.parent.mkdir(parents=True, exist_ok=True)
            im.save(d, optimize=True)
        b.close()
    return len(lavori)


def manuale_pdf():
    """manuale.html (pagine 1280 x 720) in PDF. Solo questo: python -c "import genera; genera.manuale_pdf()" da brand/."""
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page()
        pg.goto((QUI / 'manuale.html').resolve().as_uri())
        pg.evaluate('document.fonts.ready')
        pg.pdf(path=str(QUI / 'manuale.pdf'), prefer_css_page_size=True, print_background=True)
        b.close()


if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    carica_font(sys.argv[1])
    files = file_svg()
    for k, t in files.items():
        d = QUI / f'{k}.svg'
        d.parent.mkdir(parents=True, exist_ok=True)
        d.write_text(t, encoding='utf-8')
    font_guida(sys.argv[1])
    print(len(files), 'SVG,', esporta_png(files), 'PNG')
    copia_per_app()
    copertine()
    manuale_pdf()
