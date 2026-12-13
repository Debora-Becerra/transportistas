# Genera data/zonas-geo.js a partir de la capa oficial ign:departamento (IGN / ARBA).
import json, math, sys
from shapely.geometry import shape, LineString, Point, MultiPolygon, Polygon, mapping
from shapely.ops import unary_union, split, polylabel, linemerge

OUT = sys.argv[1]
d = json.load(open('deps.json', encoding='utf-8'))
by = {}
for f in d['features']:
    by[f['properties']['nam']] = shape(f['geometry']).buffer(0)

# nombre IGN -> (id, nombre visible, region)
P = [
 ('Zárate','zarate','Zárate','norte'), ('Campana','campana','Campana','norte'),
 ('Exaltación de la Cruz','exaltacion-de-la-cruz','Exaltación de la Cruz','norte'),
 ('Escobar','escobar','Escobar','norte'), ('Pilar','pilar','Pilar','norte'),
 ('José C. Paz','jose-c-paz','José C. Paz','norte'), ('Malvinas Argentinas','malvinas-argentinas','Malvinas Argentinas','norte'),
 ('Tigre','tigre','Tigre','norte'), ('San Fernando','san-fernando','San Fernando','norte'),
 ('San Miguel','san-miguel','San Miguel','norte'), ('San Isidro','san-isidro','San Isidro','norte'),
 ('Vicente López','vicente-lopez','Vicente López','norte'), ('General San Martín','san-martin','San Martín','norte'),
 ('Tres de Febrero','tres-de-febrero','Tres de Febrero','oeste'), ('Hurlingham','hurlingham','Hurlingham','oeste'),
 ('Ituzaingó','ituzaingo','Ituzaingó','oeste'), ('Morón','moron','Morón','oeste'),
 ('Moreno','moreno','Moreno','oeste'), ('Merlo','merlo','Merlo','oeste'),
 ('Luján','lujan','Luján','oeste'), ('General Rodríguez','general-rodriguez','General Rodríguez','oeste'),
 ('Marcos Paz','marcos-paz','Marcos Paz','oeste'), ('General Las Heras','general-las-heras','General Las Heras','oeste'),
 ('Avellaneda','avellaneda','Avellaneda','sur'), ('Lanús','lanus','Lanús','sur'),
 ('Lomas de Zamora','lomas-de-zamora','Lomas de Zamora','sur'), ('Quilmes','quilmes','Quilmes','sur'),
 ('Almirante Brown','almirante-brown','Almirante Brown','sur'), ('Esteban Echeverría','esteban-echeverria','Esteban Echeverría','sur'),
 ('Ezeiza','ezeiza','Ezeiza','sur'), ('Florencio Varela','florencio-varela','Florencio Varela','sur'),
 ('Berazategui','berazategui','Berazategui','sur'), ('Presidente Perón','presidente-peron','Presidente Perón','sur'),
 ('San Vicente','san-vicente','San Vicente','sur'), ('Cañuelas','canuelas','Cañuelas','sur'),
 ('Brandsen','coronel-brandsen','Coronel Brandsen','sur'), ('La Plata','la-plata','La Plata','sur'),
 ('Ensenada','ensenada','Ensenada','sur'), ('Berisso','berisso','Berisso','sur'),
]

geoms = {}
for ign, zid, name, reg in P:
    g = by[ign]
    parts = list(getattr(g, 'geoms', [g]))
    if ign == 'San Fernando':
        # sección continental (la sección de islas del Delta es un polígono separado)
        parts = [p for p in parts if p.centroid.y < -34.40]
        parts = [max(parts, key=lambda p: p.area)]
    else:
        parts = [max(parts, key=lambda p: p.area)]  # descarta islotes desconectados (p. ej. Isla Martín García)
    geoms[zid] = unary_union(parts)

caba = unary_union([g for n, g in by.items() if n.startswith('Comuna ')]).buffer(0.00005).buffer(-0.00005)
if caba.geom_type == 'MultiPolygon':
    caba = max(caba.geoms, key=lambda p: p.area)
geoms['caba'] = caba

# ---------- División comercial de La Matanza (aproximada a partir de Mapa2026.png) ----------
lm = by['La Matanza']
lm = max(getattr(lm, 'geoms', [lm]), key=lambda p: p.area)
def border(a, b):
    l = a.buffer(0.0004).intersection(b.buffer(0.0004)).intersection(a.boundary.buffer(0.0006))
    return l
# punto este: unión La Matanza / Lomas de Zamora / Esteban Echeverría
tri = lm.buffer(0.0008).intersection(by['Lomas de Zamora'].buffer(0.0008)).intersection(by['Esteban Echeverría'].buffer(0.0008))
E = tri.centroid
# borde La Matanza - Merlo, recorrido desde el extremo junto a Morón
merlo_b = lm.boundary.intersection(by['Merlo'].buffer(0.0008))
merlo_b = linemerge(merlo_b) if merlo_b.geom_type == 'MultiLineString' else merlo_b
if merlo_b.geom_type == 'MultiLineString':
    merlo_b = max(merlo_b.geoms, key=lambda l: l.length)
moron = by['Morón']
c0, c1 = Point(merlo_b.coords[0]), Point(merlo_b.coords[-1])
if c0.distance(moron) > c1.distance(moron):
    merlo_b = LineString(list(merlo_b.coords)[::-1])
# En el original, el sector naranja ocupa ~27% del borde con Merlo (30 px de ~110 px)
W = merlo_b.interpolate(0.27, normalized=True)
# trazo del límite en px del original (de oeste a este)
img = [(441,578),(455,590),(470,600),(482,593),(497,600),(505,585),(520,580)]
iw, ie = complex(*img[0]), complex(*img[-1])
rw, re_ = complex(W.x, -W.y), complex(E.x, -E.y)
k = (re_ - rw) / (ie - iw)
pts = []
for x, y in img:
    z = rw + (complex(x, y) - iw) * k
    pts.append((z.real, -z.imag))
# extender extremos para cortar limpio
def ext(a, b, f=0.02):
    return (a[0] + (a[0]-b[0])*f/math.hypot(a[0]-b[0], a[1]-b[1]), a[1] + (a[1]-b[1])*f/math.hypot(a[0]-b[0], a[1]-b[1]))
line = LineString([ext(pts[0], pts[1])] + pts + [ext(pts[-1], pts[-2])])
pieces = list(split(lm, line).geoms)
pieces.sort(key=lambda p: p.centroid.y, reverse=True)  # norte primero
lm_n = unary_union(pieces[:1]) if len(pieces) == 2 else None
if len(pieces) != 2:
    # agrupar por lado de la línea respecto de CABA
    near = [p for p in pieces if p.distance(caba) < 0.01]
    lm_n = unary_union(near)
    lm_s = unary_union([p for p in pieces if p not in near])
else:
    lm_s = pieces[1]
geoms['la-matanza-noreste'] = lm_n
geoms['la-matanza-suroeste'] = lm_s
json.dump({'split_line': [list(p) for p in pts]}, open('lm_split.json', 'w'))

# ---------- Proyección ----------
lat0 = -34.75
cx = math.cos(math.radians(lat0))
allg = unary_union(list(geoms.values()))
minx, miny, maxx, maxy = allg.bounds
S = 1000 / ((maxx - minx) * cx)
def pr(x, y):
    return ((x - minx) * cx * S, (maxy - y) * S)
W_ = (maxx - minx) * cx * S
H_ = (maxy - miny) * S

def path(g, tol):
    g = g.simplify(tol, preserve_topology=True)
    polys = list(getattr(g, 'geoms', [g]))
    out = []
    for p in polys:
        if p.geom_type != 'Polygon' or p.area < 1e-7:
            continue
        for ring in [p.exterior] + list(p.interiors):
            cs = [pr(x, y) for x, y in ring.coords[:-1]]
            s = 'M' + 'L'.join('%.1f %.1f' % c for c in cs) + 'Z'
            out.append(s)
    return ''.join(out)

zones = {}
for zid, g in geoms.items():
    lab = polylabel(max(getattr(g, 'geoms', [g]), key=lambda p: p.area), tolerance=0.0005)
    # radio inscrito aproximado (para decidir cuándo mostrar el rótulo)
    r = max(getattr(g, 'geoms', [g]), key=lambda p: p.area).exterior.distance(lab) * S
    bx = g.bounds
    x0, y0 = pr(bx[0], bx[3]); x1, y1 = pr(bx[2], bx[1])
    lx, ly = pr(lab.x, lab.y)
    zones[zid] = {
        'd': path(g, 0.00035),
        'label': [round(lx, 1), round(ly, 1)],
        'r': round(r, 1),
        'bbox': [round(x0, 1), round(y0, 1), round(x1 - x0, 1), round(y1 - y0, 1)],
        'area_km2': round(g.area * (111.32 ** 2) * cx, 1),
    }

dep = pr(-58.4662533, -34.6543345)
out = {
    'fuente': 'IGN - Instituto Geográfico Nacional, capa ign:departamento (fuente catastral ARBA). CABA: unión de comunas.',
    'viewBox': [0, 0, round(W_, 1), round(H_, 1)],
    'deposito': {'x': round(dep[0], 1), 'y': round(dep[1], 1), 'lat': -34.6543345, 'lng': -58.4662533},
    'zonas': zones,
}
with open(OUT, 'w', encoding='utf-8') as fh:
    fh.write('/* Geometría generada automáticamente desde datos oficiales del IGN. No editar a mano.\n'
             '   Las tarifas NO están acá: se editan en data/tarifas.js */\n')
    fh.write('window.FIXY_ZONAS_GEO = ')
    json.dump(out, fh, ensure_ascii=False, separators=(',', ':'))
    fh.write(';\n')
print('viewBox', out['viewBox'], 'zonas', len(zones))
for z, v in zones.items():
    print(z, v['area_km2'], 'r=', v['r'])
