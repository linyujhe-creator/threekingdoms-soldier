#!/usr/bin/env python3
"""Build a standalone V0.1.3 battlefield trial from the public release."""
import argparse
import hashlib
from pathlib import Path

HERE = Path(__file__).resolve().parent
HASH = 'eeafabb0991329671c14cc4a3e9137a52ee12a492d41692614828bffb870fd04'


COMPATIBLE = {
    HASH,
    '9a38d01214dc6489ec668e22e0882fccd06ba1ebd77f621f6779fe75dfd05831',  # Art
    '6372493a5b4f35b2e65faf0e426da7e7c3ddd7e560d07d4b81897916f4925e68',  # Cape
    'dfc2e1aecdb3313f71794355f11b835720ae00b7f61c3c9a451bbf4f13dbf520',  # ArtCape
}


def edit(source, old, new):
    if source.count(old) != 1:
        raise ValueError('找不到唯一接點：' + old[:120])
    return source.replace(old, new, 1)


def module(name):
    file = HERE / name
    text = file.read_text(encoding='utf-8').replace('export const ', 'const ').replace('export function ', 'function ')
    if '</script' in text.lower():
        raise ValueError(file.name + ' 有 HTML script 結束標籤')
    return text


def within(html, name, function):
    start, tag, body = html.partition(f'<script type="text/plain" id="part-{name}">')
    source, close, end = body.partition('</script>')
    if not tag or not close:
        raise ValueError(name)
    return start + tag + function(source) + close + end


def renderer(source):
    namespace = 'const fieldThree={BoxGeometry:kt,CylinderGeometry:zt,SphereGeometry:He,TorusGeometry:ze,RingGeometry:Jn,Shape:zn,ExtrudeGeometry:_i,Vector2:Gt,Vector3:Y,Quaternion:on,Matrix4:Oe,BufferGeometry:ae,BufferAttribute:Re,InstancedBufferAttribute:oo,Group:We,Mesh:be,InstancedMesh:Sn,ShaderMaterial:Xi,MeshToonMaterial:Qn,MeshLambertMaterial:$n,MeshBasicMaterial:an,DoubleSide:je};let fieldLayer=null;'
    source = edit(source, 'let l=t?null:new sr(12901616,Qi.fill);',
                  namespace+'let l=t?null:new sr(12901616,Qi.fill);')
    source = edit(source, 'let Wt=lt.skin?Y1(V,lt.skin,lt.t,vt,cn[V]||null):pr(V,lt.t,lt.c==="h",vt,cn[V]);',
                  'let Wt=lt.skin==="field:rattan"?buildRattan(fieldThree,X1,V,vt):lt.skin?Y1(V,lt.skin,lt.t,vt,cn[V]||null):pr(V,lt.t,lt.c==="h",vt,cn[V]);')
    source = edit(source, 'r.render(s,o),{...r.info.render,',
                  'V.fieldVisual&&!fieldLayer&&(fieldLayer=createFieldLayer(fieldThree,X1,s)),renderFieldFrame(V),{...r.info.render,fieldFX:fieldLayer?{particles:fieldLayer.weatherBatch.count,fires:fieldLayer.fireBatch.count,modelTriangles:fieldLayer.fieldTriangles}:null,')
    source = edit(source, '};function se(V,lt){yt.compose',
                  '};function renderFieldFrame(battle){const original=a.intensity;try{if(fieldLayer)fieldLayer.draw(battle,o,a,n);r.render(s,o)}finally{a.intensity=original}}function se(V,lt){yt.compose')
    modules = '\n'.join(module(file) for file in ['field-models.js','field-weather.js','field-trial.js'])
    return 'const {createFieldLayer,buildRattan}=(()=>{\n' + modules + '\nreturn {createFieldLayer,buildRattan};})();\n' + source


def battle(source):
    source = edit(source, 'this.sages=null,this.casts=[],this.input.ult',
                  'this.fieldVisual=null,this.sages=null,this.casts=[],this.input.ult')
    source = edit(source, '#H(t){if(fP(t.pose,t.x,t.z,t.yaw,t.tf),t.horse||t.perch){let r=t.perch?K0.towerH:Gn.seat;',
                  '#H(t){const cart=t.fieldChariot&&t.horse&&!t.perch,trail=cart?1.47:0;if(fP(t.pose,t.x-Math.sin(t.yaw)*trail,t.z-Math.cos(t.yaw)*trail,t.yaw,t.tf),t.horse||t.perch){let r=t.perch?K0.towerH:cart?.38:Gn.seat;')
    return source


def build(src,dst):
    data=src.read_bytes()
    if hashlib.sha256(data).hexdigest() not in COMPATIBLE:
        raise ValueError('請用原版 V0.1.3 或已核對的美術／披風預覽')
    html=within(data.decode('utf-8'),'view',renderer)
    html=within(html,'battle',battle)
    html=edit(html,'<div id="chooseBtns">',
        '<div class="chooseBtns" style="display:flex;align-items:center;justify-content:center;gap:.4rem;margin:.6rem 0"><label for="fieldWeather">試練天氣</label><select id="fieldWeather"></select><button id="fieldTrial">新兵種試練</button></div><div id="chooseBtns">')
    script=module('field-weather.js').split('const phase = ',1)[0]+module('field-trial.js')
    html=edit(html,'</body>','<button id="fieldWater" hidden style="position:fixed;z-index:10;top:20%;right:.5rem">水攻演示</button>\n<script>(()=>{\n'
              +script+'\ninstallFieldTrial(document, globalThis);\n})();</script>\n</body>')
    with dst.open('xb') as f:
        f.write(html.encode('utf-8'))


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('input',type=Path)
    parser.add_argument('output',type=Path)
    options=parser.parse_args()
    try:
        build(options.input,options.output)
    except (OSError,ValueError) as error:
        parser.exit(1,f'{error}\n')
    print(options.output)
