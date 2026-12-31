# Puts everything of month 5 into one Blender file: the city that blosm_city.py built and the aircraft and vehicles of build_month5.py.
# Usage: python3 tools/build_blend_dubai.py dubai.blend blender/month5-dubai.blend   (needs the bpy module, or run it with blender --background --python)
import bpy, sys, os, runpy
src, out = sys.argv[-2:]; here = os.path.dirname(os.path.abspath(__file__)); bpy.ops.wm.open_mainfile(filepath=os.path.abspath(src)); city = bpy.context.scene; city.name = '1 Dubai'
g = runpy.run_path(os.path.join(here, 'vehicles', 'build_month5.py')); [g[n]() for n in ('freighter', 'buggy', 'tug', 'apron_kit')]; S = bpy.data.scenes['Month 5']; S.name = '2 Aircraft and vehicles'
for i, c in enumerate(S.collection.children):  # side by side, so that they can be looked at
    for o in c.all_objects:
        if o.parent is None: o.location.x += (0, 34, 42, 0)[i % 4]; o.location.y += (0, 0, 0, 120)[i % 4]
t = bpy.data.texts.new('How to use this file'); t.write('Two scenes, chosen from the scene menu at the top right of Blender:\n1 Dubai: streets, 2200 buildings, creek and airfield, made from OpenStreetMap with the Blosm add-on (tools/cities/blosm_city.py).\n2 Aircraft and vehicles: freight plane with hold and cockpit, dune buggy, baggage tug, freight terminal and apron equipment (tools/vehicles/build_month5.py).\nMap data (c) OpenStreetMap contributors, ODbL.')
bpy.context.window.scene = city if bpy.context.window else city; bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(out), compress=True); print('saved', round(os.path.getsize(out) / 1e6, 1), 'MB', [(s.name, len(s.collection.all_objects)) for s in bpy.data.scenes])
