#!/usr/bin/env python3
"""Build a new cape preview HTML from the V0.1.3 release or the art PR preview."""
import argparse
import hashlib
from pathlib import Path


ROOT = Path(__file__).resolve().parent
VIEW = '<script type="text/plain" id="part-view">'
BASE = 'eeafabb0991329671c14cc4a3e9137a52ee12a492d41692614828bffb870fd04'
ART_PREVIEW = '9a38d01214dc6489ec668e22e0882fccd06ba1ebd77f621f6779fe75dfd05831'


def replace(source, old, new):
    if source.count(old) != 1:
        raise ValueError(f'找不到唯一披風接點：{old[:125]}')
    return source.replace(old, new, 1)


def patch(view):
    changes = [
        # Create one reusable animation controller per renderer.
        ('mobile:i=!1}={}){let r=new dl({canvas:e,antialias:t||!i',
         'mobile:i=!1}={}){const capeAnimator=createCapeAnimator(oo,Re,cf,t);let capeBadge;let r=new dl({canvas:e,antialias:t||!i'),
        # Convert the old floating back badge into print mapped on the cloth.
        ('V.colorSpace=tn,V.anisotropy=4;let lt=(ft,$t,Zt)=>{let Ae=A(ft,Zt,q0);',
         'V.colorSpace=tn,V.anisotropy=4,capeBadge=V;let lt=(ft,$t,Zt,cloth=false)=>{let Ae=A(ft,cloth?capeAnimator.material(Zt,Zv,capeBadge):Zt,q0);if(cloth)capeAnimator.attach(Ae,.56);'),
        ('n:0,k:0,who:"own"})},vt=()=>new an({map:V,transparent:!0,alphaTest:.4})',
         'n:0,k:0,who:"own",cape:cloth})},vt=()=>new an({map:V,transparent:!0,alphaTest:.4})'),
        ('new zt(.17,.245,.56,14,1,!0,Math.PI-.95,1.9).scale(1,1,.86).translate(0,-.155,-.012),()=>Nn.cape,new Qn({gradientMap:w,side:je})),lt(new S0(.098,24).rotateY(Math.PI).translate(0,-.085,-.195),()=>16777215,vt())',
         'new zt(.17,.245,.56,12,2,!0,Math.PI-.95,1.9).scale(1,1,.86).translate(0,-.155,-.012),()=>Nn.cape,new Qn({gradientMap:w,side:je}),true)'),
        # Full capes and their outlines reuse the same motion and original material settings.
        ('let ie=A(Wt,_t(vt,$t),vt===0?F0.highBudget*2:q0);ie.setColorAt(0,new te),I.set(Zt,{mesh:ie,line:vt===0?A(Ne(Wt),P,F0.outlineBudget*2):null,n:0,k:0})',
         'const cloth=V==="cape",baseMat=_t(vt,$t),span=.40+.082*lt.t;let ie=A(Wt,cloth?capeAnimator.material(baseMat,Zv,capeBadge):baseMat,vt===0?F0.highBudget*2:q0);const line=vt===0?A(Ne(Wt),cloth?capeAnimator.material(P,Zv,null,true):P,F0.outlineBudget*2):null;if(cloth){capeAnimator.attach(ie,span);if(line)capeAnimator.attach(line,span)}ie.setColorAt(0,new te),I.set(Zt,{mesh:ie,line,n:0,k:0,cape:cloth})'),
        ('V.mesh.setColorAt(ft,Tt),V.line&&Ee&&V.k<V.line.instanceMatrix.count&&V.line.setMatrixAt(V.k++,yt)',
         'V.mesh.setColorAt(ft,Tt);if(V.cape)capeAnimator.write(V.mesh,ft);if(V.line&&Ee&&V.k<V.line.instanceMatrix.count){const index=V.k++;V.line.setMatrixAt(index,yt);if(V.cape)capeAnimator.write(V.line,index)}'),
        ('draw(V,lt,vt=!1){if(h||p(),s.fog)',
         'draw(V,lt,vt=!1){capeAnimator.begin(V.time);if(h||p(),s.fog)'),
        ('ge=Wt.get(ot);ge.length===2',
         'ge=Wt.get(ot);if(ot.own||ot.worn?.cape)capeAnimator.prepare(ot,pe);ge.length===2'),
        ('if(un=0,ot.own)for(let le of tt)Qt(ot,le.part),En(le,le.color(ot),_e);',
         'if(un=0,ot.own)for(let le of tt)if(!le.cape||!ui?.cape||!ge.some(pass=>pass.level<2||ot.sage))Qt(ot,le.part),En(le,le.color(ot),_e);'),
        ('for(let ot of Ns())ot.mesh&&Z0(ot.mesh,ot.n),ot.line&&Z0(ot.line,ot.k);',
         'for(let ot of Ns()){if(ot.mesh){Z0(ot.mesh,ot.n);if(ot.cape)capeAnimator.flush(ot.mesh,ot.n)}if(ot.line){Z0(ot.line,ot.k);if(ot.cape)capeAnimator.flush(ot.line,ot.k)}}'),
    ]
    for old, new in changes:
        view = replace(view, old, new)
    module = (ROOT / 'cape-motion.js').read_text(encoding='utf-8').replace('export function ', 'function ')
    if '</script' in module.lower():
        raise ValueError('披風模組不能內含 HTML script 結尾標籤')
    return module + '\n' + view


def build(source, destination):
    data = source.read_bytes()
    if hashlib.sha256(data).hexdigest() != BASE:
        # Art PR v1 inserts only its module in part-view. All cape anchors must
        # still match, and the base is checked against the exact preview bytes.
        if hashlib.sha256(data).hexdigest() != ART_PREVIEW:
            raise ValueError('請使用原版 V0.1.3 game.html 或美術 PR 產生的對應 V0.1.3 預覽')
    html = data.decode('utf-8')
    start, tag, tail = html.partition(VIEW)
    view, close, remainder = tail.partition('</script>')
    if not tag or not close:
        raise ValueError('找不到 V0.1.3 渲染區塊')
    patched = start + tag + patch(view) + close + remainder
    with destination.open('xb') as f:
        f.write(patched.encode('utf-8'))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('input', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    try:
        build(args.input, args.output)
    except (OSError, ValueError) as error:
        parser.exit(1, f'{error}\n')
    print(args.output)
