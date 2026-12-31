"""Models five surfaces in Blender and renders them from straight above, as tiles that repeat without a seam: brick, stone, asphalt,
concrete and grass. Run by build.sh:  blender -b --python bake.py -- <folder> [size] [names ...]

Every tile is written as <name>.exr with the passes that pack.py turns into textures: the colour, the normal, the height
(position), the ambient occlusion and the roughness."""
import math
import os
import random
import sys

import bpy
import numpy as np
from mathutils import Vector, noise

folder, size = sys.argv[sys.argv.index('--') + 1], int((sys.argv[sys.argv.index('--') + 2:] or [1024])[0])
only = sys.argv[sys.argv.index('--') + 3:]


# ---- Scene ----

def scene(tile_x, tile_y):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.cycles.samples = 48
    s.cycles.use_denoising = False
    s.cycles.max_bounces = 1
    s.render.resolution_x = size
    s.render.resolution_y = size
    s.render.pixel_aspect_x, s.render.pixel_aspect_y = 1, tile_y / tile_x
    s.world = bpy.data.worlds.new('World')
    s.world.light_settings.distance = 0.03
    camera = bpy.data.objects.new('Camera', bpy.data.cameras.new('Camera'))
    camera.data.type = 'ORTHO'
    camera.data.sensor_fit = 'HORIZONTAL'
    camera.data.ortho_scale = tile_x
    camera.location = (tile_x / 2, tile_y / 2, 1)
    s.collection.objects.link(camera)
    s.camera = camera
    layer = s.view_layers[0]
    layer.use_pass_diffuse_color = layer.use_pass_normal = layer.use_pass_position = layer.use_pass_ambient_occlusion = True
    layer.aovs.add().name = 'Rough'
    layer.aovs['Rough'].type = 'VALUE'
    layer.aovs.add().name = 'Mask'
    layer.aovs['Mask'].type = 'VALUE'
    return s


def render(s, name):
    if hasattr(s.render.image_settings, 'media_type'):
        s.render.image_settings.media_type = 'MULTI_LAYER_IMAGE'
    s.render.image_settings.file_format = 'OPEN_EXR_MULTILAYER'
    s.render.image_settings.color_depth = '32'
    s.render.filepath = os.path.join(folder, name + '.exr')
    bpy.ops.render.render(write_still=True)
    print('BAKED', name)


# ---- Materials ----

class Nodes:
    """Shorthand for a material's node tree"""

    def __init__(self, name):
        self.material = bpy.data.materials.new(name)
        self.material.use_nodes = True
        self.material.displacement_method = 'DISPLACEMENT'
        self.tree = self.material.node_tree
        self.tree.nodes.clear()

    def add(self, kind, inputs=None, **properties):
        node = self.tree.nodes.new(kind)
        for key, value in properties.items():
            setattr(node, key, value)
        for key, value in (inputs or {}).items():
            socket = node.inputs[key]
            if isinstance(value, bpy.types.NodeSocket):
                self.tree.links.new(value, socket)
            else:
                socket.default_value = value
        return node

    def math(self, operation, a, b=0.0, c=0.0, clamp=False):
        return self.add('ShaderNodeMath', {0: a, 1: b, 2: c}, operation=operation, use_clamp=clamp).outputs[0]

    def step(self, value, low, high, to_low=0.0, to_high=1.0):
        node = self.add('ShaderNodeMapRange', {'Value': value, 'From Min': low, 'From Max': high, 'To Min': to_low, 'To Max': to_high}, interpolation_type='SMOOTHSTEP')
        return node.outputs['Result']

    def mix(self, factor, a, b):
        node = self.add('ShaderNodeMix', data_type='RGBA')
        for socket, value in ((node.inputs[0], factor), (node.inputs[6], a), (node.inputs[7], b)):
            if isinstance(value, bpy.types.NodeSocket):
                self.tree.links.new(value, socket)
            else:
                socket.default_value = value
        return node.outputs[2]

    def grey(self, value):
        return self.add('ShaderNodeCombineColor', {0: value, 1: value, 2: value}).outputs[0]

    def around(self, tile_x, tile_y):
        """Coordinates on a torus in four dimensions, in metres: any noise of them repeats with the tile"""
        x, y, _ = self.add('ShaderNodeSeparateXYZ', {0: self.add('ShaderNodeNewGeometry').outputs['Position']}).outputs
        out = []
        for value, tile in ((x, tile_x), (y, tile_y)):
            angle = self.math('MULTIPLY', value, 2 * math.pi / tile)
            out += [self.math('MULTIPLY', self.math(f, angle), tile / (2 * math.pi)) for f in ('COSINE', 'SINE')]
        vector = self.add('ShaderNodeCombineXYZ', {0: out[0], 1: out[1], 2: out[2]}).outputs[0]
        return vector, out[3]

    def noise(self, at, scale, detail=3.0, rough=0.55, seed=0.0):
        vector, w = at
        moved = self.add('ShaderNodeVectorMath', {0: vector, 1: (seed, seed * 0.7, -seed)}, operation='ADD').outputs[0]
        return self.add('ShaderNodeTexNoise', {'Vector': moved, 'W': w, 'Scale': scale, 'Detail': detail, 'Roughness': rough}, noise_dimensions='4D').outputs[0]

    def finish(self, colour, roughness, mask=0.0, height=None):
        shader = self.add('ShaderNodeBsdfDiffuse', {'Color': colour}).outputs[0]
        self.add('ShaderNodeOutputAOV', {'Value': roughness}, aov_name='Rough')
        self.add('ShaderNodeOutputAOV', {'Value': mask}, aov_name='Mask')
        inputs = {'Surface': shader}
        if height is not None:
            inputs['Displacement'] = self.add('ShaderNodeDisplacement', {'Height': height, 'Midlevel': 0.0, 'Scale': 1.0}).outputs[0]
        self.add('ShaderNodeOutputMaterial', inputs)
        return self.material


def plane(s, tile_x, tile_y, cells, material, z=0.0):
    margin = 0.06
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=cells, y_subdivisions=cells, size=1, location=(tile_x / 2, tile_y / 2, z))
    o = bpy.context.object
    o.scale = (tile_x + 2 * margin, tile_y + 2 * margin, 1)
    bpy.ops.object.transform_apply(location=False, scale=True)
    o.data.materials.append(material)
    return o


def mesh(s, name, vertices, faces, material, smooth=True):
    data = bpy.data.meshes.new(name)
    data.from_pydata(vertices, [], faces)
    data.materials.append(material)
    if smooth:
        data.polygons.foreach_set('use_smooth', [True] * len(data.polygons))
    data.update()
    o = bpy.data.objects.new(name, data)
    s.collection.objects.link(o)
    return o


# ---- Brick: American common bond, a course of headers in every sixth, 8 x 2 2/3 inches with the joint (as in tsl-materials.js) ----

def brick():
    LENGTH, COURSE, JOINT = 0.203, 0.0677, 0.0098
    tile_x, tile_y = 8 * LENGTH, 24 * COURSE
    s = scene(tile_x, tile_y)

    n = Nodes('Brick')
    seed = n.add('ShaderNodeAttribute', attribute_type='OBJECT', attribute_name='seed').outputs['Fac']
    local = n.add('ShaderNodeTexCoord').outputs['Object']
    at = (local, n.math('MULTIPLY', seed, 37.0))
    sand = n.noise(at, 900, 2)
    blotch = n.noise(at, 34, 4, 0.6, 3)
    flash = n.noise(at, 9, 2, 0.5, 8)
    tone = n.math('ADD', n.math('MULTIPLY', n.math('FRACT', n.math('MULTIPLY', seed, 7.31)), 0.22), 0.86)
    value = n.math('MULTIPLY', tone, n.math('ADD', 0.55, n.math('ADD', n.math('MULTIPLY', sand, 0.42), n.math('MULTIPLY', blotch, 0.5))))
    value = n.math('MULTIPLY', value, n.step(flash, 0.62, 0.78, 1.0, 0.72))  # scorched in the kiln
    salt = n.step(n.noise(at, 60, 5, 0.7, 14), 0.62, 0.8)  # lime that the rain has washed out
    face = n.mix(n.math('MULTIPLY', salt, 0.35), n.grey(n.math('MULTIPLY', value, 0.42)), (0.72, 0.72, 0.74, 1))
    clay = n.finish(face, n.math('ADD', 0.8, n.math('MULTIPLY', sand, 0.18)))

    m = Nodes('Mortar')
    at = m.around(tile_x, tile_y)
    grains, lumps, wide = m.noise(at, 620, 2), m.noise(at, 95, 4, 0.65, 5), m.noise(at, 11, 3, 0.5, 9)
    height = m.math('ADD', m.math('MULTIPLY', m.math('SUBTRACT', lumps, 0.5), 0.0034), m.math('MULTIPLY', m.math('SUBTRACT', grains, 0.5), 0.0011))
    value = m.math('ADD', 0.2, m.math('ADD', m.math('MULTIPLY', grains, 0.2), m.math('MULTIPLY', wide, 0.18)))
    lime = m.finish(m.grey(value), 0.95, 1.0, height)
    plane(s, tile_x, tile_y, 1100, lime, -0.0045)

    rng = random.Random(4)
    for course in range(24):
        header = course % 6 == 5
        length = LENGTH / 2 if header else LENGTH
        count = 16 if header else 8
        shift = 0.5 * (course % 2)
        for k in range(count):
            w, h = length - JOINT, COURSE - JOINT
            nx, ny = (56 if header else 110), 34
            seed_value = rng.random() * 100
            tilt = [rng.gauss(0, 0.006), rng.gauss(0, 0.004)]
            proud, turn = rng.gauss(0, 0.0006), rng.gauss(0, 0.004)
            offset = Vector((seed_value * 3.1, seed_value * 1.7, seed_value))
            vertices, faces = [], []
            for j in range(ny):
                for i in range(nx):
                    # Rows of vertices crowd at the edges, whose arrises are rounded, ragged and chipped
                    u, v = (0.5 - 0.5 * math.cos(math.pi * i / (nx - 1))) - 0.5, (0.5 - 0.5 * math.cos(math.pi * j / (ny - 1))) - 0.5
                    p = Vector((u * w, v * h, 0))
                    edge = min(w / 2 - abs(p.x), h / 2 - abs(p.y))
                    ragged = noise.noise(p * 130 + offset) * 0.0012 + noise.noise(p * 420 + offset) * 0.0005
                    chip = max(0.0, noise.noise(p * 38 + offset * 2) - 0.42) * 0.03
                    radius = 0.0022 + chip
                    d = max(0.0, edge + ragged - chip * 0.4)
                    z = -radius + math.sqrt(max(0.0, radius ** 2 - max(0.0, radius - d) ** 2)) if d < radius else 0.0
                    z += noise.fractal(p * 26 + offset, 1.0, 2.1, 4) * 0.0011 + noise.noise(p * 700 + offset) * 0.00022
                    pit = noise.noise(p * 190 + offset * 3)
                    if pit > 0.55:
                        z -= (pit - 0.55) * 0.0042
                    # creases that the wire drew across the clay
                    z -= max(0.0, noise.noise(Vector((p.x * 12, p.y * 240, 0)) + offset) - 0.35) * 0.0009
                    if i in (0, nx - 1) or j in (0, ny - 1):
                        z = -0.012
                    vertices.append((p.x - turn * p.y, p.y + turn * p.x, z + proud + p.x * tilt[0] * 0.12 + p.y * tilt[1]))
            for j in range(ny - 1):
                for i in range(nx - 1):
                    a = j * nx + i
                    faces.append((a, a + 1, a + nx + 1, a + nx))
            first = None
            cx, cy = (k + 0.5 - shift) * length, (course + 0.5) * COURSE
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    x, y = cx + dx * tile_x, cy + dy * tile_y
                    if not (-LENGTH < x < tile_x + LENGTH and -COURSE < y < tile_y + COURSE):
                        continue
                    if first is None:
                        first = mesh(s, 'Brick', vertices, faces, clay)
                        o = first
                    else:
                        o = bpy.data.objects.new('Brick', first.data)
                        s.collection.objects.link(o)
                    o.location = (x, y, 0)
                    o['seed'] = seed_value
    render(s, 'brick')


# ---- Limestone: sawn faces, pitted by the rain, with the shells it is made of ----

def stone():
    TILE = 2.48
    s = scene(TILE, TILE)
    n = Nodes('Stone')
    at = n.around(TILE, TILE)
    broad, cloud, grain, fine = n.noise(at, 1.6, 4, 0.55, 2), n.noise(at, 9, 5, 0.6, 7), n.noise(at, 130, 3, 0.6, 11), n.noise(at, 520, 2, 0.5, 3)
    pits = n.step(n.noise(at, 62, 3, 0.55, 21), 0.6, 0.72)
    holes = n.step(n.noise(at, 210, 2, 0.5, 31), 0.66, 0.76)
    vein = n.math('ABSOLUTE', n.math('SUBTRACT', n.noise(at, 5.5, 6, 0.62, 41), 0.5))
    vein = n.math('SUBTRACT', 1.0, n.step(vein, 0.0, 0.018))
    shells = n.add('ShaderNodeTexVoronoi', {'Vector': at[0], 'W': at[1], 'Scale': 85.0, 'Randomness': 1.0}, voronoi_dimensions='4D')
    shell = n.math('SUBTRACT', 1.0, n.step(shells.outputs['Distance'], 0.1, 0.24))
    height = n.math('ADD', n.math('MULTIPLY', n.math('SUBTRACT', cloud, 0.5), 0.0035), n.math('MULTIPLY', n.math('SUBTRACT', grain, 0.5), 0.0014))
    height = n.math('ADD', height, n.math('MULTIPLY', n.math('SUBTRACT', fine, 0.5), 0.0005))
    height = n.math('SUBTRACT', height, n.math('ADD', n.math('MULTIPLY', pits, 0.0026), n.math('MULTIPLY', holes, 0.0012)))
    height = n.math('SUBTRACT', height, n.math('MULTIPLY', vein, 0.0008))
    value = n.math('ADD', 0.27, n.math('ADD', n.math('MULTIPLY', broad, 0.13), n.math('ADD', n.math('MULTIPLY', cloud, 0.12), n.math('MULTIPLY', grain, 0.13))))
    value = n.math('MULTIPLY', value, n.math('SUBTRACT', 1.0, n.math('ADD', n.math('MULTIPLY', pits, 0.34), n.math('MULTIPLY', vein, 0.14))))
    value = n.math('ADD', value, n.math('MULTIPLY', shell, 0.05))
    warm = n.mix(n.step(n.noise(at, 3.1, 4, 0.6, 51), 0.45, 0.75), (1.0, 1.0, 1.0, 1), (1.07, 0.98, 0.84, 1))
    colour = n.add('ShaderNodeVectorMath', {0: n.grey(value), 1: warm}, operation='MULTIPLY').outputs[0]
    plane(s, TILE, TILE, 1800, n.finish(colour, n.math('ADD', 0.68, n.math('MULTIPLY', grain, 0.2)), 0.0, height))
    render(s, 'stone')


# ---- Asphalt: some tens of thousands of stones in their binder, the tops worn flat by the traffic ----

def asphalt():
    TILE = 1.5
    s = scene(TILE, TILE)
    n = Nodes('Binder')
    at = n.around(TILE, TILE)
    grit, lumps, wide = n.noise(at, 700, 2), n.noise(at, 170, 4, 0.65, 5), n.noise(at, 7, 4, 0.55, 9)
    height = n.math('ADD', n.math('MULTIPLY', n.math('SUBTRACT', lumps, 0.5), 0.0032), n.math('MULTIPLY', n.math('SUBTRACT', grit, 0.5), 0.0011))
    height = n.math('ADD', height, n.math('MULTIPLY', n.math('SUBTRACT', wide, 0.5), 0.0022))
    value = n.math('ADD', 0.022, n.math('ADD', n.math('MULTIPLY', grit, 0.06), n.math('MULTIPLY', wide, 0.05)))
    plane(s, TILE, TILE, 1500, n.finish(n.grey(value), 0.9, 0.0, height))

    m = Nodes('Stones')
    colour = m.add('ShaderNodeVertexColor', layer_name='Tint').outputs[0]
    at = m.around(TILE, TILE)
    film = m.step(m.noise(at, 260, 3, 0.6, 4), 0.4, 0.58)  # what is left of the bitumen on them
    face = m.mix(m.math('MULTIPLY', film, 0.8), colour, (0.055, 0.055, 0.058, 1))
    stones = m.finish(face, m.math('ADD', 0.5, m.math('MULTIPLY', film, 0.34)))

    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=1)
    ball = bpy.context.object
    base = np.array([v.co for v in ball.data.vertices])
    triangles = np.array([p.vertices for p in ball.data.polygons])
    bpy.data.objects.remove(ball)
    rng = np.random.default_rng(7)
    vertices, faces, tints, count = [], [], [], 0
    GREYS = [(0.15, 0.15, 0.154), (0.2, 0.194, 0.185), (0.105, 0.108, 0.116), (0.17, 0.155, 0.138), (0.26, 0.254, 0.24), (0.125, 0.12, 0.116)]
    for radius, number in ((0.0062, 11000), (0.0042, 26000), (0.0024, 52000)):
        for _ in range(number):
            r = radius * rng.uniform(0.7, 1.25)
            shape = np.array([rng.uniform(0.8, 1.35), rng.uniform(0.7, 1.05), rng.uniform(0.55, 0.85)]) * r
            facets = base * (1 + rng.normal(0, 0.1, (len(base), 1)))
            turn, lean = rng.uniform(0, 2 * math.pi), rng.normal(0, 0.35, 2)
            c, d = math.cos(turn), math.sin(turn)
            p = facets * shape
            p = np.column_stack([p[:, 0] * c - p[:, 1] * d, p[:, 0] * d + p[:, 1] * c, p[:, 2] + p[:, 0] * lean[0] + p[:, 1] * lean[1]])
            x, y, z = rng.uniform(0, TILE), rng.uniform(0, TILE), rng.uniform(-0.0032, 0.0009)
            p += (x, y, z)
            top = 0.0021 + rng.normal(0, 0.00035)
            p[:, 2] = np.where(p[:, 2] > top, top + (p[:, 2] - top) * 0.12, p[:, 2])
            tint = np.array(GREYS[rng.integers(len(GREYS))]) * rng.uniform(0.75, 1.2)
            for dx in (-TILE, 0, TILE):
                for dy in (-TILE, 0, TILE):
                    if -0.02 < x + dx < TILE + 0.02 and -0.02 < y + dy < TILE + 0.02:
                        vertices.append(p + (dx, dy, 0))
                        faces.append(triangles + count)
                        tints.append(np.tile([*tint, 1], (len(base), 1)))
                        count += len(base)
    vertices, faces, tints = np.concatenate(vertices), np.concatenate(faces), np.concatenate(tints)
    data = bpy.data.meshes.new('Stones')
    data.vertices.add(len(vertices))
    data.vertices.foreach_set('co', vertices.astype(np.float32).ravel())
    data.loops.add(faces.size)
    data.loops.foreach_set('vertex_index', faces.ravel().astype(np.int32))
    data.polygons.add(len(faces))
    data.polygons.foreach_set('loop_start', np.arange(0, faces.size, 3, dtype=np.int32))
    data.update(calc_edges=True)
    data.color_attributes.new('Tint', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', tints.astype(np.float32).ravel())
    data.materials.append(stones)
    s.collection.objects.link(bpy.data.objects.new('Stones', data))
    render(s, 'asphalt')


# ---- Concrete: a flag of the pavement, drawn with a broom while it was wet ----

def concrete():
    TILE = 1.524
    s = scene(TILE, TILE)
    n = Nodes('Concrete')
    at = n.around(TILE, TILE)
    sand, cloud, broad = n.noise(at, 640, 2), n.noise(at, 16, 5, 0.6, 7), n.noise(at, 3.2, 4, 0.55, 2)
    # The broom: noise that is drawn out along x, wavering a little
    x, y, z = n.add('ShaderNodeSeparateXYZ', {0: at[0]}).outputs
    waver = n.math('MULTIPLY', n.math('SUBTRACT', n.noise(at, 5, 2, 0.5, 13), 0.5), 0.006)
    drawn = n.add('ShaderNodeCombineXYZ', {0: n.math('MULTIPLY', x, 0.03), 1: n.math('MULTIPLY', y, 0.03), 2: n.math('ADD', z, waver)}).outputs[0]
    broom = n.noise((drawn, n.math('ADD', at[1], waver)), 330, 2, 0.6, 17)
    faint = n.step(n.noise(at, 6, 3, 0.5, 23), 0.35, 0.65, 0.35, 1.0)
    pits = n.step(n.noise(at, 95, 3, 0.55, 29), 0.66, 0.76)
    bare = n.step(n.noise(at, 11, 5, 0.6, 37), 0.58, 0.7)  # worn down to the stones
    stones = n.add('ShaderNodeTexVoronoi', {'Vector': at[0], 'W': at[1], 'Scale': 120.0, 'Randomness': 1.0}, voronoi_dimensions='4D')
    pebble = n.math('MULTIPLY', n.math('SUBTRACT', 1.0, n.step(stones.outputs['Distance'], 0.18, 0.36)), bare)
    height = n.math('MULTIPLY', n.math('MULTIPLY', n.math('SUBTRACT', broom, 0.5), faint), 0.0042)
    height = n.math('ADD', height, n.math('ADD', n.math('MULTIPLY', n.math('SUBTRACT', cloud, 0.5), 0.0022), n.math('MULTIPLY', n.math('SUBTRACT', sand, 0.5), 0.0009)))
    height = n.math('ADD', n.math('SUBTRACT', height, n.math('MULTIPLY', pits, 0.0028)), n.math('MULTIPLY', pebble, 0.0013))
    value = n.math('ADD', 0.2, n.math('ADD', n.math('MULTIPLY', broad, 0.12), n.math('ADD', n.math('MULTIPLY', cloud, 0.16), n.math('MULTIPLY', sand, 0.17))))
    value = n.math('MULTIPLY', value, n.math('SUBTRACT', 1.0, n.math('MULTIPLY', pits, 0.45)))
    # Grit of a few millimetres, dark and pale, that shows through the skin of cement, and stains a hand across
    dark, pale = n.step(n.noise(at, 74, 3, 0.6, 43), 0.57, 0.68), n.step(n.noise(at, 88, 3, 0.6, 47), 0.58, 0.69)
    stain = n.step(n.noise(at, 8, 5, 0.65, 53), 0.5, 0.72)
    value = n.math('MULTIPLY', value, n.math('ADD', 1.0, n.math('SUBTRACT', n.math('MULTIPLY', pale, 0.3), n.math('MULTIPLY', dark, 0.36))))
    value = n.math('MULTIPLY', value, n.math('SUBTRACT', 1.0, n.math('MULTIPLY', stain, 0.16)))
    tint = n.add('ShaderNodeSeparateColor', {0: stones.outputs['Color']}).outputs[0]
    colour = n.mix(pebble, n.grey(value), n.grey(n.math('ADD', 0.16, n.math('MULTIPLY', tint, 0.36))))
    plane(s, TILE, TILE, 1800, n.finish(colour, n.math('ADD', 0.76, n.math('MULTIPLY', sand, 0.2)), 0.0, height))
    render(s, 'concrete')


# ---- Lawn: every blade of a square metre of grass, mown and trodden ----

def grass():
    TILE = 1.0
    s = scene(TILE, TILE)
    s.world.light_settings.distance = 0.05
    n = Nodes('Soil')
    at = n.around(TILE, TILE)
    crumbs = n.noise(at, 120, 5, 0.65)
    plane(s, TILE, TILE, 500, n.finish(n.mix(crumbs, (0.035, 0.028, 0.02, 1), (0.1, 0.082, 0.058, 1)), 0.95, 0.0, n.math('MULTIPLY', crumbs, 0.006)), -0.004)
    m = Nodes('Blades')
    colour = m.add('ShaderNodeVertexColor', layer_name='Tint').outputs[0]
    blades = m.finish(colour, 0.62)

    rng = np.random.default_rng(3)
    count = 62000
    x, y = rng.uniform(0, TILE, count), rng.uniform(0, TILE, count)
    # Tufts lean together: the same way as their neighbours, on a torus so that it repeats
    def field(seed, scale):
        out = np.empty(count)
        for i in range(count):
            a, b = x[i] * 2 * math.pi, y[i] * 2 * math.pi
            r = scale / (2 * math.pi)
            out[i] = noise.noise(Vector((math.cos(a) * r + seed, math.sin(a) * r + math.cos(b) * r * 0.8, math.sin(b) * r - seed)))
        return out
    turn = (field(5, 5) * 2.4 + field(11, 13) * 1.6) * math.pi + rng.normal(0, 1.5, count)
    tall = np.clip(0.03 + field(17, 9) * 0.016 + rng.normal(0, 0.007, count), 0.012, 0.06)
    lean = np.clip(rng.normal(0.62, 0.28, count) + field(23, 11) * 0.4, 0.05, 1.35)
    wide = rng.uniform(0.0011, 0.0024, count)
    dry = np.clip(field(31, 4) * 1.2 + rng.normal(0, 0.3, count), 0, 1)
    fresh, straw = np.array([0.075, 0.13, 0.028]), np.array([0.3, 0.26, 0.11])
    tint = fresh * rng.uniform(0.6, 1.45, (count, 1)) * np.column_stack([rng.uniform(0.85, 1.25, count), np.ones(count), rng.uniform(0.7, 1.2, count)])
    tint = tint * (1 - dry[:, None] * 0.75) + straw * dry[:, None] * 0.75
    SEGMENTS = 5
    points, tints, faces, base = [], [], [], 0
    for dx in (-TILE, 0, TILE):
        for dy in (-TILE, 0, TILE):
            k = (x + dx > -0.07) & (x + dx < TILE + 0.07) & (y + dy > -0.07) & (y + dy < TILE + 0.07)
            many = int(k.sum())
            if not many:
                continue
            strip = []
            for i in range(SEGMENTS + 1):
                t = i / SEGMENTS
                bend = lean[k] * t
                out = tall[k] * t * np.sin(bend) * 1.15
                up = tall[k] * t * np.cos(bend * 0.9)
                half = wide[k] * (1 - t ** 2.2 * 0.93)
                cx, cy = x[k] + dx + np.cos(turn[k]) * out, y[k] + dy + np.sin(turn[k]) * out
                sx, sy = -np.sin(turn[k]) * half, np.cos(turn[k]) * half
                strip += [np.column_stack([cx - sx, cy - sy, up]), np.column_stack([cx + sx, cy + sy, up + half * 0.35])]
            points.append(np.stack(strip, 1).reshape(-1, 3))
            shade = np.repeat(np.linspace(0.45, 1.15, SEGMENTS + 1), 2)
            tints.append((tint[k][:, None] * shade[None, :, None]).reshape(-1, 3))
            quads = np.array([[i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2] for i in range(SEGMENTS)])
            faces.append((quads[None] + (np.arange(many) * (SEGMENTS + 1) * 2)[:, None, None] + base).reshape(-1, 4))
            base += many * (SEGMENTS + 1) * 2
    points, tints, faces = np.concatenate(points), np.concatenate(tints), np.concatenate(faces)
    data = bpy.data.meshes.new('Blades')
    data.vertices.add(len(points))
    data.vertices.foreach_set('co', points.astype(np.float32).ravel())
    data.loops.add(faces.size)
    data.loops.foreach_set('vertex_index', faces.ravel().astype(np.int32))
    data.polygons.add(len(faces))
    data.polygons.foreach_set('loop_start', np.arange(0, faces.size, 4, dtype=np.int32))
    data.update(calc_edges=True)
    data.color_attributes.new('Tint', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', np.column_stack([tints, np.ones(len(tints))]).astype(np.float32).ravel())
    data.materials.append(blades)
    s.collection.objects.link(bpy.data.objects.new('Blades', data))
    render(s, 'grass')


for make in (brick, stone, asphalt, concrete, grass):
    if not only or make.__name__ in only:
        make()
