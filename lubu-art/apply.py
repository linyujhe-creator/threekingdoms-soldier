#!/usr/bin/env python3
"""Generate a standalone V0.1.3 preview with Lü Bu's updated equipment."""
import argparse
from pathlib import Path

ROOT = Path(__file__).resolve().parent
VIEW = '<script type="text/plain" id="part-view">'
HERO_GEAR = 'function Y1(e,t,n,i,r=null){if(t.startsWith("c|"))'


def build(original, destination):
    html = original.read_bytes().decode('utf-8')
    before, tag, rest = html.partition(VIEW)
    renderer, end, after = rest.partition('</script>')
    if '<title>三國小兵傳 V0.1.3</title>' not in before or not tag or not end:
        raise ValueError('請使用原版 V0.1.3 或同系預覽 HTML')
    if renderer.count(HERO_GEAR) != 1 or 'const {tksLubuGear,tksIronMaterial}=' in renderer:
        raise ValueError('找不到唯一裝備接點，或已套過本補丁')
    render_entry = ('function Y1(e,t,n,i,r=null){'
                    'if(t==="lubu"){const mesh=tksLubuGear({Color:te,BufferGeometry:ae,'
                    'BufferAttribute:Re,Vector3:Y,CatmullRomCurve3:jn},nu,X1,Of,e,n,i,r);'
                    'if(mesh)return mesh;}if(t.startsWith("c|"))')
    module = (ROOT / 'lubu-gear.js').read_text(encoding='utf-8').replace('export function ', 'function ')
    if '</script' in module.lower():
        raise ValueError('美術模組不得內含 HTML script 結尾標籤')
    updated = 'const {tksLubuGear,tksIronMaterial}=(()=>{\n' + module + '\nreturn {tksLubuGear:buildLubuGear,tksIronMaterial:lubuIronMaterial};})();\n'
    renderer = renderer.replace(HERO_GEAR, render_entry, 1)
    cape_material = 'baseMat=_t(vt,$t),span=.40+.082*lt.t'
    plain_material = 'let ie=A(Wt,_t(vt,$t),vt===0?F0.highBudget*2:q0)'
    if renderer.count(cape_material) == 1:
        renderer = renderer.replace(cape_material, 'baseMat=tksIronMaterial(_t(vt,$t),Zv,lt.skin,V,vt),span=.40+.082*lt.t', 1)
    elif renderer.count(plain_material) == 1:
        renderer = renderer.replace(plain_material, 'let ie=A(Wt,tksIronMaterial(_t(vt,$t),Zv,lt.skin,V,vt),vt===0?F0.highBudget*2:q0)', 1)
    else:
        raise ValueError('找不到呂布黑鐵材質的接點')
    updated += renderer
    with destination.open('xb') as out:
        out.write((before + tag + updated + end + after).encode('utf-8'))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('input', type=Path)
    parser.add_argument('output', type=Path)
    options = parser.parse_args()
    try:
        build(options.input, options.output)
    except (OSError, ValueError) as error:
        parser.exit(1, f'{error}\n')
    print(options.output)
