"""Renders one scene in 3D.  python studio.py job.json   or   blender -b -P studio.py -- job.json

The job file holds the format size, brand colors, texture files and the frames to make. See src/render/film.ts.
"""
import json, math, os, sys
import bpy, bmesh
from mathutils import Quaternion, Vector

J = json.load(open(sys.argv[-1], encoding='utf8'))
R, S, CORNER = math.radians, None, .045
COL, KIND, TEX, TOTAL, DEEP = J['colors'], J['visual'], J['textures'], J['seconds'], J.get('immersive', False)


def use_gpu():
    """Uses a graphics card when there is one, which is many times faster. Otherwise the processor does the work."""
    try:
        prefs = bpy.context.preferences.addons['cycles'].preferences
    except KeyError:
        return
    for kind in ('OPTIX', 'CUDA', 'METAL', 'HIP', 'ONEAPI'):
        try:
            prefs.compute_device_type = kind; prefs.get_devices()
        except TypeError:
            continue
        cards = [d for d in prefs.devices if d.type == kind]
        if cards:
            for d in prefs.devices: d.use = d in cards
            S.cycles.device = 'GPU'; print('GPU', kind, flush=True); return


def reset():
    global S
    bpy.ops.wm.read_factory_settings(use_empty=True)
    S = bpy.context.scene
    S.render.engine = 'CYCLES'
    S.render.resolution_x, S.render.resolution_y = J['w'], J['h']
    S.render.use_persistent_data = True
    S.render.image_settings.file_format = 'JPEG'
    S.render.image_settings.quality = 95
    S.view_settings.view_transform = 'Khronos PBR Neutral'
    c = S.cycles
    c.use_denoising = True
    c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'
    c.denoising_quality, c.denoising_prefilter = 'BALANCED', 'FAST'
    c.max_bounces, c.diffuse_bounces = 4, 2
    use_gpu()


def linear(h):
    v = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in v) + (1,)


def mix(a, b, k):
    p, q = ([int(h[i:i + 2], 16) for i in (1, 3, 5)] for h in (a, b))
    return '#' + ''.join('%02x' % round(x + (y - x) * k) for x, y in zip(p, q))


def bsdf(m): return next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')


def mat(color, rough=.5, metal=0, coat=0):
    m = bpy.data.materials.new('m'); m.use_nodes = True; p = bsdf(m)
    p.inputs['Base Color'].default_value = linear(color)
    p.inputs['Roughness'].default_value, p.inputs['Metallic'].default_value, p.inputs['Coat Weight'].default_value = rough, metal, coat
    return m


def wood():
    m = mat('#5b3b22', .42); nt = m.node_tree; new, link, p = nt.nodes.new, nt.links.new, bsdf(m)
    at, mp, n, r, b = new('ShaderNodeTexCoord'), new('ShaderNodeMapping'), new('ShaderNodeTexNoise'), new('ShaderNodeValToRGB'), new('ShaderNodeBump')
    mp.inputs['Scale'].default_value = (9, .55, 1)
    n.inputs['Scale'].default_value, n.inputs['Detail'].default_value, n.inputs['Distortion'].default_value = 2.2, 12, .7
    lo, hi = r.color_ramp.elements; lo.position, hi.position, lo.color, hi.color = .35, .68, linear('#2a1a10'), linear('#5b3b22')
    b.inputs['Strength'].default_value, b.inputs['Distance'].default_value = .25, .02
    link(at.outputs['Object'], mp.inputs[0]); link(mp.outputs[0], n.inputs[0]); link(n.outputs[0], r.inputs[0]); link(r.outputs[0], p.inputs['Base Color'])
    link(n.outputs[0], b.inputs['Height']); link(b.outputs[0], p.inputs['Normal'])
    return m


def picture(name, glow=0., rough=.45):
    m = mat('#ffffff', rough); nt = m.node_tree; p = bsdf(m); t = nt.nodes.new('ShaderNodeTexImage')
    t.image = bpy.data.images.load(TEX[name]['file'], check_existing=True)
    nt.links.new(t.outputs[0], p.inputs['Emission Color' if glow else 'Base Color'])
    if glow: p.inputs['Base Color'].default_value = (.01, .01, .01, 1); p.inputs['Emission Strength'].default_value = glow
    return m


def link_object(name, data, loc=(0, 0, 0), rot=(0, 0, 0), parent=None, m=None):
    o = bpy.data.objects.new(name, data); S.collection.objects.link(o)
    if m: data.materials.append(m)
    o.location, o.rotation_euler, o.parent = loc, [R(a) for a in rot], parent
    return o


def empty(**k): return link_object('group', None, **k)


def bevel(o, w, n=4):
    b = o.modifiers.new('bevel', 'BEVEL'); b.width, b.segments, b.limit_method, b.angle_limit = w, n, 'ANGLE', R(50)
    return o


def corners(w, h, r, n=10):
    return [(cx + r * math.cos(R(a + 90 * i / n)), cy + r * math.sin(R(a + 90 * i / n)))
            for cx, cy, a in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)) for i in range(n + 1)]


def slab(w, h, d, r, m, edge=.012, **k):
    """A block with rounded corners, centered, `d` thick."""
    q = corners(w, h, r); N = len(q); me = bpy.data.meshes.new('slab')
    me.from_pydata([(x, y, -d / 2) for x, y in q] + [(x, y, d / 2) for x, y in q], [],
                   [tuple(range(N - 1, -1, -1)), tuple(range(N, 2 * N))] + [(i, (i + 1) % N, N + (i + 1) % N, N + i) for i in range(N)])
    me.polygons.foreach_set('use_smooth', [False, False] + [True] * N)
    o = link_object('slab', me, m=m, **k)
    return bevel(o, edge) if edge else o


def sheet(w, h, m, r=0., bend=0., **k):
    """A thin picture facing up, with rounded corners or a paper curl."""
    if r: v = [(x, y, 0) for x, y in corners(w, h, r)]; f = [tuple(range(len(v)))]
    else:
        n = 24; g = [(i / n - .5, j / n - .5) for j in range(n + 1) for i in range(n + 1)]
        v = [(x * w, y * h, bend * ((x + y) ** 2 * 1.2 + max(0, x - .2) * max(0, y + .1) * 2 + .12 * math.sin(5 * x + 3 * y))) for x, y in g]
        f = [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n)]
    me = bpy.data.meshes.new('sheet'); me.from_pydata(v, [], f); uv = me.uv_layers.new()
    for i, l in enumerate(me.loops): uv.data[i].uv = (v[l.vertex_index][0] / w + .5, v[l.vertex_index][1] / h + .5)
    me.polygons.foreach_set('use_smooth', [True] * len(f))
    return link_object('sheet', me, m=m, **k)


def cylinder(r, d, m, r2=None, edge=.01, **k):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=64, radius1=r, radius2=r if r2 is None else r2, depth=d)
    me = bpy.data.meshes.new('cylinder'); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = len(p.vertices) < 6
    o = link_object('cylinder', me, m=m, **k)
    return bevel(o, edge, 3) if edge else o


def light(loc, to, size, power, color='#ffffff', glare=True):
    a = bpy.data.lights.new('light', 'AREA'); a.energy, a.color, a.size = power, linear(color)[:3], size
    o = link_object('light', a, loc=loc); o.visible_glossy = glare; o.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()


def world(color, strength):
    w = bpy.data.worlds.new('world'); S.world = w; w.use_nodes = True
    b = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); b.inputs[0].default_value, b.inputs[1].default_value = linear(color), strength


def inside_window(m):
    """Hides a floor wherever it would cross the flat frame around the picture, seen from the camera only."""
    if not DEEP: return m
    nt = m.node_tree; new, link = nt.nodes.new, nt.links.new; z, aspect, r = J['art'], J['w'] / J['h'], J['art']['h'] * CORNER
    out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'); at, xy, clear, blend, ray = new('ShaderNodeTexCoord'), new('ShaderNodeSeparateXYZ'), new('ShaderNodeBsdfTransparent'), new('ShaderNodeMixShader'), new('ShaderNodeLightPath')
    def calc(op, a, b=0.):
        n = new('ShaderNodeMath'); n.operation = op
        for i, v in enumerate((a, b)):
            if isinstance(v, (int, float)): n.inputs[i].default_value = v
            else: link(v, n.inputs[i])
        return n.outputs[0]
    link(at.outputs['Window'], xy.inputs[0]); q = []
    for axis, mid, half, scale in ((0, z['x'] + z['w'] / 2, z['w'] / 2 * aspect, aspect), (1, 1 - z['y'] - z['h'] / 2, z['h'] / 2, 1.)): q.append(calc('MAXIMUM', calc('SUBTRACT', calc('MULTIPLY', calc('ABSOLUTE', calc('SUBTRACT', xy.outputs[axis], mid)), scale), half / 1.05 - r), 0.))
    beyond = calc('GREATER_THAN', calc('SQRT', calc('ADD', calc('MULTIPLY', q[0], q[0]), calc('MULTIPLY', q[1], q[1]))), r)
    link(calc('MULTIPLY', beyond, ray.outputs['Is Camera Ray']), blend.inputs[0]); link(bsdf(m).outputs[0], blend.inputs[1]); link(clear.outputs[0], blend.inputs[2]); link(blend.outputs[0], out.inputs[0])
    return m


def sweep(color, y0=4., r=5.):
    """A studio floor that curves up into the wall, so there is no horizon line."""
    line = [(-40, 0), (y0, 0)] + [(y0 + r * math.sin(R(90 * i / 40)), r - r * math.cos(R(90 * i / 40))) for i in range(1, 41)] + [(y0 + r, 60)]
    me = bpy.data.meshes.new('sweep'); me.from_pydata([(x, y, z) for y, z in line for x in (-60, 60)], [], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(line) - 1)])
    me.polygons.foreach_set('use_smooth', [True] * (len(line) - 1)); link_object('sweep', me, m=inside_window(mat(color, .85)))


# ---- props ----
def black(): return mat('#0b0c0d', .25, coat=.5)


def phone(tex, glow=1.05, **k):
    e = empty(**k); w, h = .72, 1.5
    slab(w, h, .082, .11, mat('#3a3d3f', .28, 1), .02, parent=e); slab(w - .022, h - .022, .004, .1, black(), 0, parent=e, loc=(0, 0, .0415))
    sheet(w - .06, h - .06, picture(tex, glow, .15), r=.082, parent=e, loc=(0, 0, .0445)); slab(.17, .042, .002, .0205, mat('#000000', .3), 0, parent=e, loc=(0, h / 2 - .085, .0462))
    return e


def laptop(tex, opened=106, **k):
    e = empty(**k); al = mat('#c9ccce', .32, 1); w, d = 3.04, 2.12; keys = mat('#0c0d0e', .5)
    slab(w, d, .09, .11, al, .02, parent=e, loc=(0, 0, .045)); slab(w - .34, .98, .004, .03, mat('#17191b', .6), 0, parent=e, loc=(0, .34, .0905))
    for r in range(5):
        for c in range(14): slab(.158, .158, .018, .022, keys, .004, parent=e, loc=(-1.22 + c * .1877, .72 - r * .185, .098))
    slab(1.1, .66, .003, .05, mat('#bfc2c4', .25, 1), .001, parent=e, loc=(0, -.62, .0905))
    hinge = empty(loc=(0, d / 2 - .02, .08), rot=(-opened, 0, 0), parent=e); slab(w, 2., .05, .11, al, .018, parent=hinge, loc=(0, -1, 0))
    g = empty(parent=hinge, loc=(0, -1, -.0262), rot=(180, 0, 0)); slab(3., 1.96, .002, .095, black(), 0, parent=g); sheet(2.88, 1.8, picture(tex, 1., .2), r=.03, parent=g, loc=(0, 0, .0025))
    return e, hinge


def terminal(tex, **k):
    e = empty(**k); slab(.95, 1.75, .2, .16, mat('#f3f5f1', .35, coat=.3), .05, parent=e); slab(.83, 1.12, .01, .08, black(), 0, parent=e, loc=(0, .22, .1))
    sheet(.78, 1.04, picture(tex, 1.1, .15), r=.06, parent=e, loc=(0, .22, .107))
    for i, c in enumerate(('#d9483b', '#e8b63a', '#1b8a55')): slab(.2, .1, .03, .045, mat(c, .4), .01, parent=e, loc=(-.26 + .26 * i, -.55, .105))
    return e


def block(tex, width, thick=.16, glow=0, **k):
    """A solid 3D card whose face is one of the brand's designed pictures."""
    t = TEX[tex]; h = width * t['h'] / t['w']; e = empty(**k); r = min(width, h) * .12
    slab(width, h, thick, r, mat(t['bg'], .35, coat=.4), .03, parent=e); sheet(width - .05, h - .05, picture(tex, glow, .4), r=max(.01, r - .025), parent=e, loc=(0, 0, thick / 2 + .0015))
    return e


def mug(loc, color):
    m = mat(color, .25, coat=.6); e = empty(loc=loc); cylinder(.3, .62, m, edge=.02, parent=e, loc=(0, 0, .31)); cylinder(.255, .02, mat('#1a0d06', .08), edge=0, parent=e, loc=(0, 0, .622))
    bpy.ops.mesh.primitive_torus_add(major_radius=.17, minor_radius=.04); t = bpy.context.object; t.data.materials.append(m); t.parent, t.location, t.rotation_euler = e, (.36, 0, .32), (R(90), 0, 0)


def tower(w, d, h, **k):
    """An office building with lit windows. The window picture repeats, so any height works."""
    e = empty(**k); slab(w, d, h, .05, mat(mix(COL['ink'], '#ffffff', .1), .3, coat=.5), .015, parent=e, loc=(0, 0, h / 2)); slab(w * .62, d * .62, .07, .03, mat(COL['accent'], .4), .01, parent=e, loc=(0, 0, h + .035)); lit = picture('facade', .9, .3)
    for width, loc, turn in ((w, (0, -d / 2 - .002, h / 2), 0), (d, (w / 2 + .002, 0, h / 2), 90), (d, (-w / 2 - .002, 0, h / 2), -90)):
        o = sheet(width - .1, h - .08, lit, parent=e, loc=loc, rot=(90, 0, turn), r=.01)
        for uv in o.data.uv_layers[0].data: uv.uv = (uv.uv[0], uv.uv[1] * max(1, round(h / .3)) / 8)
    return e


def shop(**k):
    e = empty(**k); slab(.72, .56, .44, .04, mat('#f6f1e6', .6), .015, parent=e, loc=(0, 0, .22)); slab(.6, .01, .24, .004, picture('facade', 1.1, .3), 0, parent=e, loc=(0, -.283, .17)); a, b = mat(COL['accent'], .45), mat('#ffffff', .45)
    for i in range(6): slab(.128, .26, .03, .012, a if i % 2 else b, .004, parent=e, loc=(-.32 + i * .128, -.36, .38), rot=(24, 0, 0))
    return e


# ---- scenes: each returns the point to look at, the camera side, the size to fit, the moves, and the camera's opening offset ----
clamp = lambda x: max(0., min(1., x))
glide = lambda x: 1 - (1 - clamp(x)) ** 4
def spring(x, s=1.35): y = clamp(x) - 1; return 1 + (s + 1) * y ** 3 + s * y * y


class Move:
    """Brings one prop into place: starts `off` away and turned by `turn`, arrives by `at + take`."""
    def __init__(self, o, at, off=(0, 0, 0), turn=(0, 0, 0), take=.6, pop=False, grow=False):
        self.o, self.at, self.off, self.turn, self.take, self.ease, self.grow = o, at, Vector(off), [R(a) for a in turn], take, spring if pop else glide, grow
        self.loc, self.rot = o.location.copy(), o.rotation_euler.copy()
    def __call__(self, t):
        k = self.ease((t - self.at) / self.take); j = 1 - k; self.o.location = self.loc + self.off * j
        self.o.rotation_euler = [a + b * j for a, b in zip(self.rot, self.turn)]
        if self.grow: self.o.scale = [max(.001, k)] * 3


def studio(ref=(0, 0, 1), power=1.):
    dark = J['dark']; room = J['room'] if DEEP else J['bg']; world(room if dark else '#ffffff', .8 if dark else .55); sweep(room)
    light((ref[0] - 4, ref[1] - 2.4, ref[2] + 4), ref, 1.3, 330 * power, '#fff0da'); light((ref[0] + 3.6, ref[1] - 3, ref[2] + 3), ref, 2.4, 80 * power, '#ffffff')
    if dark:
        light((ref[0] + 3, ref[1] + 2, ref[2] + 2.6), ref, 1.4, 190 * power, mix(COL['accent'], '#ffffff', .2)); light((ref[0] + .8, ref[1] - 5.5, ref[2] + 2), ref, 2.4, 150 * power, glare=False)


def build():
    names = list(TEX); plinth = mat(COL['primary'], .35, coat=.6); accent = mat(COL['accent'], .35, coat=.6)
    if KIND == 'desk':
        world('#0a1a22', .35); slab(24, 24, .2, .1, inside_window(wood()), 0, loc=(0, 0, -.1)); moves = []
        for i, (n, x, y, a, b) in enumerate((('doc1', -.62, .62, 17, .10), ('doc2', .78, .5, -13, .08), ('doc3', .1, -1., 5, .05))):
            moves.append(Move(sheet(1.55, 2., picture(n, 0, .55), bend=b, loc=(x, y, .012 + i * .01), rot=(0, 0, a)), i * .2 - .12, (0, -.5, 1.4), (18, 0, (-30, 35, -25)[i]), .4))
        phone('lock', 1.6, loc=(.02, -.05, .16), rot=(0, 0, -7)); mug((-1.25, -.75, 0), COL['primary'])
        light((2.6, 2.2, 2.6), (.2, .2, 0), .5, 150, '#ffcf98'); light((-3, 1, 3), (0, 0, 0), 2, 22, '#6fb4d8')
        return (.05, -.05, .1), (.05, -4.2, 4.3), (3., 2.6), moves, (-.5, -1.2, 1.3)
    if KIND == 'clutter':
        world('#ffffff', .18); slab(30, 30, .2, .1, inside_window(mat(J['room'] if DEEP else J['bg'], .75)), 0, loc=(0, 0, -.1)); o = []
        for n, x, y, a, b in (('doc1', -.75, 1.05, 14, .16), ('doc2', .85, .75, -17, .12)): o.append(sheet(1.7, 2.2, picture(n, 0, .55), bend=b, loc=(x, y, .03 + len(o) * .03), rot=(0, 0, a)))
        e = empty(loc=(.72, -.95, .12), rot=(0, 0, 9)); slab(1.5, 2.1, .16, .06, mat('#1d2430', .6), parent=e); sheet(1.42, 2., picture('note', 0, .6), parent=e, loc=(0, 0, .085)); o.append(e)
        for i in range(14): cylinder(.03, .14, mat('#aab0b3', .25, 1), edge=0, parent=e, loc=(-.62 + i * .095, 1.03, .09), rot=(90, 0, 0))
        o += [terminal('signin', loc=(-.85, -.45, .28), rot=(4, -5, 24)), phone('lock', 1.3, loc=(.28, .22, .36), rot=(3, 4, -14))]
        if not DEEP: mug((1.45, 1.85, 0), '#e9e4d6')
        light((-3.4, 3.4, 4.2), (0, 0, 0), .9, 520, '#fff0d8'); light((4, -2, 4), (0, 0, 0), 3, 90)
        return (0, .1, 0), (0, -1.7, 8.2), (3.8, 4.6), [Move(x, i * .13 - .1, (0, 0, 2.6), (20 * (-1) ** i, 0, 40 * (-1) ** i), .45) for i, x in enumerate(o)], (.5, -.6, 1.8)
    if KIND == 'tiles':
        k = len(names); cols = min(6, math.ceil(math.sqrt(k * 1.3))) if J['wide'] else 2 if k <= 4 else 3 if k <= 12 else 4; rows = math.ceil(k / cols); studio((0, 0, 0), 1.5); moves = []
        for i, n in enumerate(names):
            r = i // cols; here = k - r * cols if r == rows - 1 else cols; x, y = (i % cols - (here - 1) / 2) * 1.16, ((rows - 1) / 2 - r) * 1.18
            moves.append(Move(block(n, 1.04, .18, loc=(x, y, .1 + (.12, 0, .2, 0, .07)[i % 5])), r * .13 + (i % cols) * .09 - .3, (0, 0, -.75), pop=True))
        return (0, 0, .15), (1.1, -6.6, 7.6), (cols * 1.32 + (.75 if DEEP else 0), rows * .92 + .3), moves, (1.6, -1.2, -2.6)
    if KIND == 'website':
        studio(); e, hinge = laptop('site', loc=(0, .3, .34), rot=(0, 0, 12)); slab(3.5, 2.5, .34, .12, plinth, .04, loc=(0, .3, .17), rot=(0, 0, 12)); shut = hinge.rotation_euler.x
        def lid(t): hinge.rotation_euler.x = shut * (.06 + .94 * glide((t - .02) / 1.6))
        return (0, .35, 1.25), (-1., -8.2, 2.1), (4.2 if DEEP else 3.9, 2.9), [lid], (1.7, -.6, .5)
    if KIND == 'phones':
        studio((0, 0, .8)); moves = []
        for i, (x, y, a, h) in enumerate(((-.86, .42, 13, .14), (0, -.35, 0, .2), (.86, .42, -13, .14))):
            slab(1.02, .7, h, .09, plinth, .03, loc=(x, y, h / 2), rot=(0, 0, a)); moves.append(Move(phone(f'screen{i}', loc=(x, y, h + .775), rot=(82, 0, a)), (.18, -.05, .34)[i], (0, 0, 2.), (0, 0, 80), .75))
        return (0, 0, .92), (0, -7.2, .75), (2.7, 1.95), moves, (-1.3, -.9, .5)
    if KIND == 'payment':
        studio((0, 0, .7)); reader = terminal('tap', loc=(-.2, 0, .82), rot=(56, 0, -14)); paid = sheet(.78, 1.04, picture('paid', 1.1, .15), r=.06, parent=reader, loc=(0, .22, .1085))
        for o in S.objects:
            if o.type == 'LIGHT': o.visible_glossy = False  # the tilted screen would mirror them over the amount
        stand = mat('#dfe3dc', .4); slab(.72, .6, .1, .1, stand, loc=(-.15, .2, .05), rot=(0, 0, -14)); slab(.26, .2, .85, .08, stand, loc=(-.15, .24, .42), rot=(0, 0, -14))
        card = block('bank', 1.2, .03, loc=(.55, -.95, .52), rot=(52, -16, 18)); enter = Move(card, -.05, (2.4, -1.2, .8), (0, 0, 50), .7)
        def tap(t): enter(t); card.location += Vector((-.2, .34, .34)) * math.exp(-((t - 1.02) / .13) ** 2); paid.hide_render = t < 1.1
        return (.1, -.1, .85), (.55, -5.4, 1.5), (2.5, 1.75), [tap], (-1.5, -1., .6)
    if KIND == 'chat':
        studio((0, 0, .9)); p = phone('chat', loc=(0, 0, 1.02), rot=(80, 0, -10)); slab(1.2, .8, .24, .1, plinth, .03, loc=(0, .04, .12), rot=(0, 0, -10)); moves = [Move(p, -.08, (0, 0, 2.), (0, 0, 80), .75)]
        for i, (x, y, z, a) in enumerate(((-.42, -.95, 1.62, 12), (.46, -1., .72, -14))): moves.append(Move(block(f'bubble{i}', .98, .1, loc=(x, y, z), rot=(82, 0, a)), .75 + .45 * i, (0, 0, -.2), (0, 0, 20), .45, True, True))
        return (0, 0, .98), (.35, -6., .8), (2.8 if DEEP else 2.45, 2.), moves, (1.2, -.8, .5)
    if KIND == 'search':
        studio((0, 0, .9)); p = phone('search', loc=(0, 0, 1.02), rot=(80, 0, -12)); slab(1.2, .8, .24, .1, plinth, .03, loc=(0, .04, .12), rot=(0, 0, -12))
        return (0, 0, .98), (.35, -6., .8), (2.65, 2.), [Move(p, -.08, (0, 0, 2.), (0, 0, 80), .75), Move(block('query', 1.9, .14, loc=(.05, -1., 1.15), rot=(82, 0, 7)), .6, (0, 0, -.2), (0, 0, 25), .5, True, True)], (1.2, -.8, .5)
    if KIND == 'cards':
        k = len(names); studio((0, 0, k * .45)); moves = []
        for i, n in enumerate(names):
            s = 1 if i % 2 else -1; moves.append(Move(block(n, 2.5, .16, loc=(s * .1, -.12 * i, .5 + (k - 1 - i) * .98), rot=(84, 0, -s * 5)), .1 + i * .26, (s * 3.2, -.8, 0), (0, 0, s * 40), .7))
        return (0, 0, .5 + (k - 1) * .49), (.9, -7.4, .9), (2.95, k * .98 + .1), moves, (-1.2, -.8, .6)
    if KIND == 'dashboard':
        studio((0, 0, 1.2)); panel = block('panel', 3.3, .09, loc=(0, .25, 1.55), rot=(82, 0, 9), glow=.95); moves = [Move(panel, -.1, (0, 2.2, .4), (-30, 0, -60), 1.)]
        for i, (x, y, z, a) in enumerate(((-.82, -.75, .78, 12), (.78, -.95, 1.32, -8), (-.5, -.6, 2.66, 9))[:len(names) - 1]): moves.append(Move(block(names[i + 1], 1.3, .12, loc=(x, y, z), rot=(84, 0, a)), .45 + i * .22, (0, -1.4, .2), (0, 0, 50 * (-1) ** i), .7, True, True))
        slab(2.2, .8, .2, .1, plinth, .03, loc=(.05, .3, .1), rot=(0, 0, 9)); slab(.5, .16, .6, .06, plinth, .03, loc=(.05, .36, .4), rot=(0, 0, 9))
        return (0, 0, 1.55), (-1., -7.6, .9), (3.75, 3.2), moves, (1.6, -.8, .6)
    if KIND == 'hub':
        k = len(names) - 1; mid = Vector((0, 0, 1.95)); studio(mid); glow = mat(COL['accent'], .3, coat=.6); core = block(names[0], 1.18, .3, loc=mid, rot=(86, 0, -8)); moves = [Move(core, -.1, (0, 0, .5), (0, 0, -200), 1.1)]; arms = []
        for i in range(k): arms.append((block(names[i + 1], .92, .14, rot=(86, 0, 0)), cylinder(.028, 1., glow, edge=0), cylinder(.06, .001, glow, edge=0)))
        def ring(t):
            for i, (tile, rod, bead) in enumerate(arms):
                a = 2 * math.pi * i / k + math.pi / 2 + .16 * t - .5; g = spring((t - .3 - i * .1) / .6); at = mid + Vector((1.5 * math.cos(a), .1 - .45 * math.cos(a + .6), 1.42 * math.sin(a))) * max(.05, g)
                tile.location, tile.scale = at, [max(.001, g)] * 3; tile.rotation_euler = (R(86), 0, R(-8 - 10 * math.cos(a)) + (1 - g) * 2)
                rod.location, rod.rotation_euler, rod.scale = (mid + at) / 2 + Vector((0, .1, 0)), (at - mid).to_track_quat('Z', 'Y').to_euler(), (1, 1, max(.01, (at - mid).length)); u = (t * .8 + i / k) % 1
                bead.location, bead.scale = mid.lerp(at, u) + Vector((0, -.02, 0)), (1, 1, 1)
        return mid, (.6, -7.6, .5), (4.1, 4.), moves + [ring], (-1.4, -1.2, .4)
    if KIND == 'growth':
        k = len(names) - 1; studio((0, 0, 1.4), 1.25); moves = []; sizes = (0, .62, 1.05, 1.75)
        for i in range(k):
            x, h = (i - (k - 1) / 2) * 1.12, .34 + i * .3; step = empty(loc=(x, 0, 0)); slab(1.02, 1.3, h, .1, plinth if i < k - 1 else accent, .03, parent=step, loc=(0, 0, h / 2)); block(names[i + 1], .94, .1, parent=step, loc=(0, -.82, .3 + i * .1), rot=(84, 0, 0))
            if i == 0: shop(parent=step, loc=(0, .05, h))
            else: tower(.68, .62, sizes[min(i, 3)], parent=step, loc=(0, .08, h))
            moves.append(Move(step, .1 + i * .3, (0, 0, -3.2), (0, 0, 60), .8, True))
        return (0, 0, 1.38), (-2.6, -7.4, 1.9), (k * 1.12 + .35, 3.5), moves, (1.9, -.6, -.7)
    if KIND == 'network':
        k = len(names) - 1; studio((0, 0, .7), 1.2); glow = mat(COL['accent'], .3, coat=.6); cylinder(2.35, .16, plinth, edge=.04, loc=(0, 0, .08)); head = empty(loc=(0, 0, .16)); tower(.62, .62, 1.75, parent=head); moves = [Move(head, -.05, (0, 0, -2.6), (0, 0, 90), .9, True)]; beads = []
        for i in range(k):
            a = 2 * math.pi * i / k - math.pi / 2 + math.pi / k; p = Vector((1.72 * math.cos(a), 1.6 * math.sin(a), .16)); e = empty(loc=p); (shop if i % 2 == 0 else lambda **q: tower(.46, .46, .62, **q))(parent=e); block(names[i + 1], .86, .08, parent=e, loc=(0, -.5, .26), rot=(76, 0, 0)); moves.append(Move(e, .5 + i * .16, (0, 0, 1.6), (0, 0, 120), .6, True, True))
            d = p.xy.length; slab(d, .05, .02, .02, glow, 0, loc=(p.x / 2, p.y / 2, .17), rot=(0, 0, math.degrees(a))); beads.append((p, cylinder(.07, .07, glow, edge=.02), i / k))
        def flow(t):
            for p, b, o in beads: u = (t * .7 + o) % 1; b.location = (p.x * u, p.y * u, .24 + .5 * math.sin(math.pi * u))
        return (0, 0, .62), (1.2, -6.4, 4.2), (4.9, 3.5), moves + [flow], (-2., -.6, 1.6)
    # One hero object on a base: offer, review, booking, stat and the closing logo.
    n = names[0]; w = {'logo': 1.9, 'booking': 2.}.get(KIND, 2.5); h = w * TEX[n]['h'] / TEX[n]['w']; studio((0, 0, h / 2))
    slab(w * .8, .95, .22, .1, accent if TEX[n]['bg'].lower() != COL['accent'].lower() else plinth, .03, loc=(0, .1, .11), rot=(0, 0, -12)); hero = block(n, w, .3 if KIND == 'logo' else .2, loc=(0, 0, .24 + h / 2), rot=(84, 0, -14))
    moves = [Move(hero, -.05, (0, 0, .7), (0, 0, -250 if KIND == 'logo' else -70), 1.4 if KIND == 'logo' else .9)]
    if KIND == 'booking': moves.append(Move(block('slot', 1.5, .12, loc=(.25, -.85, .42), rot=(82, 0, 8)), .8, (0, 0, -.2), (0, 0, 25), .5, True, True))
    return (0, 0, .15 + h / 2), (.5, -7.4, 1.1), (w + (.8 if DEEP else .25), h + (.95 if DEEP else .45)), moves, (-1., -1.4, .6)


def surround(cam, far, lens, z, aspect):
    """The flat frame around the picture. It stands level with the subject, so whatever comes closer passes in front of it."""
    H = far * 36 / lens; w, h = z['w'] * aspect * H, z['h'] * H; hole = corners(w, h, h * CORNER); big = [(x * 4 * H, y * 4 * H) for x, y in ((1, 1), (-1, 1), (-1, -1), (1, -1))]
    bm = bmesh.new(); ring = lambda pts, d: [bm.verts.new((x, y, -d)) for x, y in pts]; edge = lambda v: [bm.edges.new((v[i], v[(i + 1) % len(v)])) for i in range(len(v))]
    a, b = ring(hole, far), ring(big, far); bmesh.ops.triangle_fill(bm, use_beauty=True, use_dissolve=False, edges=edge(a) + edge(b)); me = bpy.data.meshes.new('surround'); bm.to_mesh(me); bm.free()
    m = mat('#000000', 1); p = bsdf(m); p.inputs['Emission Color'].default_value, p.inputs['Emission Strength'].default_value, p.inputs['Specular IOR Level'].default_value = linear(J['bg']), 1, 0
    o = link_object('surround', me, m=m, parent=cam); q = corners(w, h, h * CORNER); N = len(q); lip = bpy.data.meshes.new('lip'); lip.from_pydata([(x, y, -far) for x, y in q] + [(x, y, -far * 1.05) for x, y in q], [], [(i, (i + 1) % N, N + (i + 1) % N, N + i) for i in range(N)])
    e = mat('#000000', 1); p = bsdf(e); p.inputs['Emission Color'].default_value, p.inputs['Emission Strength'].default_value, p.inputs['Specular IOR Level'].default_value = linear(mix(J['bg'], '#ffffff', .22) if J['dark'] else mix(J['bg'], '#000000', .12)), 1, 0
    for x in (o, link_object('lip', lip, m=e, parent=cam)): x.visible_diffuse = x.visible_glossy = x.visible_shadow = x.visible_transmission = False


def flyers(cam, far, lens, z, aspect):
    """Brand pieces that come out of the picture and pass the viewer. Paths are in the camera's own space."""
    H = 36 / lens; hw, hh = z['w'] * aspect * H / 2, z['h'] * H / 2; made = []; looks = [mat(COL['accent'], .25, coat=.8), mat(COL['primary'], .25, coat=.8), mat('#ffffff', .25, coat=.8)]; n = 0
    # start side and height, end side and height (1 is the edge of the window), size, when it sets off, how long it takes
    for sx, sy, ex, ey, size, at, take in J['flyers']:
        e = empty(parent=cam); m = looks[n % 3]; n += 1
        if n % 2: cylinder(size, size * .3, m, edge=size * .06, parent=e); cylinder(size * .7, size * .34, looks[(n + 1) % 3], edge=size * .03, parent=e)
        else: slab(size * 1.6, size * 1.6, size * .5, size * .4, m, size * .08, parent=e)
        made.append((e, sx, sy, ex, ey, at, take, n))
    def fly(t):
        for e, sx, sy, ex, ey, at, take, i in made:
            u = (t - at) / take; e.hide_render = not 0 <= u <= 1
            for c in e.children: c.hide_render = e.hide_render
            v = clamp(u); d = far * (1.5 * (1 - v) ** 1.6 + .1); w = v ** 1.5; e.location = ((sx + (ex - sx) * w) * hw * d, (sy + (ey - sy) * w) * hh * d, -d); e.rotation_euler = (t * 2.1 + i, t * 1.7 + 2 * i, t * 1.3)
    return fly


def main():
    reset(); target, side, (fw, fh), moves, start = build(); target, side = Vector(target), Vector(side).normalized(); z, aspect, lens = J['art'], J['w'] / J['h'], 34 if DEEP else 52
    # Stand back far enough that the props fit the picture area, then shift the lens so they sit inside it.
    far = lens / 36 * max(fh / z['h'], fw / (z['w'] * aspect)) * (.9 if DEEP else 1); cd = bpy.data.cameras.new('camera'); cam = link_object('camera', cd); S.camera = cam
    cd.lens, cd.sensor_fit, cd.sensor_height, cd.clip_start, cd.clip_end = lens, 'VERTICAL', 36, .02, 500; cd.shift_x, cd.shift_y = -(z['x'] + z['w'] / 2 - .5) * aspect, z['y'] + z['h'] / 2 - .5
    end = target + side * far; aim = (target - end).to_track_quat('-Z', 'Y'); cam.rotation_mode = 'QUATERNION'; pull = Vector(start) * far / 8
    cd.dof.use_dof = True; cd.dof.aperture_fstop = J.get('fstop', 4.); cd.dof.focus_distance = far; turn = 1 if start[0] > 0 else -1; last = J['frames'][-1]
    if DEEP:
        surround(cam, far * 1.04, lens, z, aspect); moves = moves + [flyers(cam, far, lens, z, aspect)]
    def place(t):
        if not DEEP:
            loc = end + pull * (1 - clamp(t / J['settle'])) ** 3; cam.location = loc; cam.rotation_quaternion = (target - end).rotation_difference(target - loc) @ aim; cd.dof.focus_distance = (target - loc).length
        else:
            # All six directions at once: across, up, in and out, plus pan, tilt and roll. It never stops moving.
            come, leave, drift = (1 - clamp(t / 1.1)) ** 3, clamp((t - TOTAL + .4) / .4) ** 2, t / TOTAL - .5
            around = side.copy(); around.rotate(Quaternion((0, 0, 1), R(turn * (58 * come - 30 * drift)))); around.z += .1 * math.sin(t * 1.1) - .05 + .35 * come; around.normalize()
            loc = target + around * far * (1.03 - .1 * drift + .75 * come - .42 * leave); cam.location = loc
            roll = turn * (32 * come + 5 * drift - 20 * leave) + 1.2 * math.sin(t * 1.7); cam.rotation_quaternion = (target - loc).to_track_quat('-Z', 'Y') @ Quaternion((0, 0, 1), R(roll))
        for m in moves: m(t)
    if DEEP: bake(cam, place); S.render.use_motion_blur = True; S.render.motion_blur_shutter = .45
    for f in J['frames']:
        out = os.path.join(J['out'], f'{f:04d}.jpg')
        if not os.path.exists(out):
            S.frame_set(f) if DEEP else place(f / J['fps'])
            S.cycles.samples = J['still_samples'] if f == last and not (DEEP and len(J['frames']) > 1) else J['samples']; S.cycles.seed = f; S.render.filepath = out[:-4] + '.part.jpg'
            bpy.ops.render.render(write_still=True); os.replace(S.render.filepath, out)
        print('FRAME', f, flush=True)


def bake(cam, place):
    """Turns the moves into keyframes, because motion blur needs to know where things are between two frames."""
    bpy.context.preferences.edit.keyframe_new_interpolation_type = 'LINEAR'; count = round(TOTAL * J['fps']); S.frame_start, S.frame_end = -1, count + 1; things = [o for o in S.objects if o.type != 'LIGHT']
    keep = lambda o: (tuple(o.location), tuple(o.rotation_quaternion if o.rotation_mode == 'QUATERNION' else o.rotation_euler), tuple(o.scale), o.hide_render); log = []
    for f in range(-1, count + 2): place(max(-.04, f / J['fps'])); log.append([keep(o) for o in things])
    for i, o in enumerate(things):
        spin = 'rotation_quaternion' if o.rotation_mode == 'QUATERNION' else 'rotation_euler'
        for n, path in enumerate(('location', spin, 'scale', 'hide_render')):
            if all(row[i][n] == log[0][i][n] for row in log): continue
            for f, row in enumerate(log): setattr(o, path, row[i][n]); o.keyframe_insert(path, frame=f - 1)


main()
