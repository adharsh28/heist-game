# Fetches the map of Dubai from OpenStreetMap. Runs inside Blender (Text Editor or a script): Blender's own Python does the
# download, nothing is saved, the answers stay in memory (bpy.app.driver_namespace['heist_osm']) until they are packed.
# The data is (c) OpenStreetMap contributors, ODbL. Boxes: airport and Al Ittihad Road, downtown, Al Qudra Street.
import threading, urllib.request, urllib.parse, json, time, gzip, base64, bpy
BOX = {'air': '25.212,55.312,25.288,55.398', 'down': '25.178,55.252,25.236,55.302', 'dune': '24.925,55.285,25.012,55.362'}
WAYS = 'motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|service|pedestrian|motorway_link|trunk_link|primary_link|secondary_link|tertiary_link'
ASK = {
    'roads': 'way["highway"~"^(%s)$"]({b});node["highway"~"^(traffic_signals|crossing)$"]({b});' % WAYS,
    'build': 'way["building"]({b});relation["building"]({b});way["building:part"]({b});relation["building:part"]({b});',
    'land': 'way["natural"~"water|sand|beach|scrub|coastline|wood|desert"]({b});relation["natural"~"water|sand|scrub"]({b});way["leisure"~"park|garden|pitch|golf_course|playground|sports_centre|stadium"]({b});relation["leisure"~"park|garden|golf_course"]({b});way["landuse"~"grass|recreation_ground|cemetery|flowerbed|meadow|construction|brownfield"]({b});way["aeroway"]({b});relation["aeroway"]({b});way["railway"~"^(subway|light_rail|tram)$"]({b});node["natural"="tree"]({b});node["shop"]({b});node["amenity"~"restaurant|cafe|fast_food|pharmacy|bank|fuel|hospital|place_of_worship"]({b});way["amenity"~"school|hospital|parking|place_of_worship|university|marketplace"]({b});way["waterway"]({b});',
}
KEEP = ('building', 'building:levels', 'height', 'min_height', 'building:min_level', 'building:part', 'roof:shape', 'roof:height', 'roof:levels', 'roof:orientation', 'roof:direction', 'roof:colour', 'roof:material', 'building:colour', 'building:material', 'name:en', 'name', 'amenity', 'shop', 'leisure', 'natural', 'landuse', 'aeroway', 'railway', 'religion', 'tourism', 'type', 'layer', 'location', 'highway', 'oneway', 'junction', 'bridge', 'tunnel', 'service', 'area', 'lanes', 'width', 'ref', 'waterway', 'water', 'surface', 'colour')
JOBS = bpy.app.driver_namespace.setdefault('heist_osm', {})
def fetch(name, body, urls=('https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter')):
    J = JOBS[name] = {'state': 'running'}; q = '[out:json][timeout:180];(%s);out tags geom;' % body
    def run():
        for u in urls:
            for k in range(2):
                try: J.update(data=urllib.request.urlopen(urllib.request.Request(u, data=urllib.parse.urlencode({'data': q}).encode(), headers={'User-Agent': 'heist-game map builder (github.com/adharsh28/heist-game)'}), timeout=240).read(), state='done'); return
                except Exception as e: J['error'] = repr(e); time.sleep(12)
        J['state'] = 'failed'
    threading.Thread(target=run, daemon=True).start()
def start():  # one request after the other for each kind, so that the server is not flooded
    for k, body in ASK.items():
        for b, box in BOX.items(): fetch(f'{k}_{b}', body.replace('{b}', box))
# everything of one kind in one packed text: i id, t tags, g line in millionths of a degree (first point, then steps), m members, p point
def pack(kind):
    seen = {}
    for b in BOX:
        for e in json.loads(JOBS[f'{kind}_{b}']['data'])['elements']: seen[(e['type'], e['id'])] = e
    def steps(G): P = [(round(p['lon'] * 1e6), round(p['lat'] * 1e6)) for p in G if p]; return [*P[0]] + [v for a, b in zip(P, P[1:]) for v in (b[0] - a[0], b[1] - a[1])] if P else []
    out = []
    for e in seen.values():
        o = {'i': e['id'], 't': {k: v for k, v in e.get('tags', {}).items() if k in KEEP}}
        if o['t'].get('name:en'): o['t'].pop('name', None)
        if 'geometry' in e: o['g'] = steps(e['geometry'])
        if 'members' in e: o['m'] = [[m.get('role'), m.get('ref'), steps(m.get('geometry', []))] for m in e['members'] if m['type'] == 'way']
        if 'lat' in e: o['p'] = [round(e['lon'] * 1e6), round(e['lat'] * 1e6)]
        out.append(o)
    return base64.b64encode(gzip.compress(json.dumps(out, separators=(',', ':')).encode(), 9)).decode()
