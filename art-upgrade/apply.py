#!/usr/bin/env python3
"""Build an isolated art preview from the exact V0.1.3 GitHub release.
No package dependencies. The input and production manifest are never modified.
"""
import argparse
import hashlib
from pathlib import Path


BASE_SHA256 = "eeafabb0991329671c14cc4a3e9137a52ee12a492d41692614828bffb870fd04"
VIEW_TAG = '<script type="text/plain" id="part-view">'
ART = Path(__file__).with_name("visual-art.js")


def edit_once(source, old, new):
    matches = source.count(old)
    if matches != 1:
        raise ValueError(f"Expected one renderer anchor, found {matches}: {old!r}")
    return source.replace(old, new, 1)


def patch_renderer(renderer):
    replacements = [
        # High model skin / cloth and existing cached equipment meshes.
        ("If(ie);let _e=de.hex;",
         "If(ie);battlefieldArt.paintModel(ie,Wt,Ie);let _e=de.hex;"),
        ("vt===0&&If(Wt,!0),lt.skin||Bp(Wt,vt);",
         'vt===0&&If(Wt,!0),lt.skin||Bp(Wt,vt),battlefieldArt.paintArmour(Wt,vt,!!lt.skin);'),
        # Existing procedural ground and scenery atlas; no added terrain batches.
        (',1+Math.floor(s()*2),1)}function Up(e,t,n,i,r)',
         ',1+Math.floor(s()*2),1);battlefieldArt.paintGround(e,t,n,i,r)}function Up(e,t,n,i,r)'),
        ('return Ji=new oi(e),Ji.colorSpace=tn,',
         'return battlefieldArt.paintSceneryAtlas(t),Ji=new oi(e),Ji.colorSpace=tn,'),
        ('s.background=oa(4,512,(ot,pe,_e)=>Up(ot,pe,_e,Zt,Ae[0]))',
         's.background=oa(256,256,(ot,pe,_e)=>{Up(ot,pe,_e,Zt,Ae[0]);battlefieldArt.paintSky(ot,pe,_e,h.season,h.theme)})'),
        # Replace sage rings in their original three instanced batches.
        ('new an({transparent:!0,opacity:l,depthWrite:!1}),24)',
         'new an({transparent:!0,opacity:l,depthWrite:!1,map:battlefieldArt.sealTexture(c=>new oi(c)),toneMapped:!1}),24)'),
        ('n=t(Ss.aura-.22,Ss.aura,.5),i=t(.95,1,.35),r=t(.45,.62,.85)',
         'n=t(Ss.aura*.845,Ss.aura,.65),i=t(.845,1,.30),r=t(.52,.62,.95)'),
        ('s.position.set(f,g,u),s.scale.set(p,1,p),s.updateMatrix(),d.setMatrixAt(a,s.matrix)',
         's.position.set(f,g,u),s.rotation.y=d===r?h.t*.88:d===i?-h.t*.52:0,s.scale.set(p,1,p),s.updateMatrix(),d.setMatrixAt(a,s.matrix)'),
        # Telegraphs and impact rings use the same seal texture and exact outer range.
        ('n=ia.map(Z=>uu(Z,.92,1,Z>=359?40:28))',
         'n=ia.map(Z=>uu(Z,.845,1,Z>=359?40:28))'),
        ('D.renderOrder=3;let wt=',
         'D.renderOrder=3;D.material.map=battlefieldArt.sealTexture(c=>new oi(c));D.material.toneMapped=false;let wt='),
        ('Z.material.color.setHex(k),Z.material.opacity=xt}',
         'Z.material.color.setHex(k),Z.material.opacity=battlefieldArt.effectOpacity(Z,xt)}'),
        ('Z.material.color.copy(k),Z.material.opacity=xt}',
         'Z.material.color.copy(k),Z.material.opacity=battlefieldArt.effectOpacity(Z,xt)}'),
        # Existing whip, crescent and shockwall vertex gradients, baked once per pool.
        ('.setIndex(a),l.computeBoundingSphere(),l}function zl(',
         '.setIndex(a),l.computeBoundingSphere(),battlefieldArt.glowGeometry(l,2,"ribbon")}function zl('),
        ('.setIndex(a),l.computeBoundingSphere(),l}function na(',
         '.setIndex(a),l.computeBoundingSphere(),battlefieldArt.glowGeometry(l,3,"crescent")}function na('),
        ('.setIndex(h),u.computeBoundingSphere(),u}function Sv(',
         '.setIndex(h),u.computeBoundingSphere(),battlefieldArt.glowGeometry(u,3,"shock")}function Sv('),
    ]
    for old, new in replacements:
        renderer = edit_once(renderer, old, new)
    art_source = edit_once(ART.read_text(encoding="utf-8"), "export const battlefieldArt", "const battlefieldArt")
    if "</script" in art_source.lower():
        raise ValueError("Art module contains a closing script tag")
    return f"{art_source}\n{renderer}"


def make_preview(input_path, output_path):
    base = input_path.read_bytes()
    if hashlib.sha256(base).hexdigest() != BASE_SHA256:
        raise ValueError("Expected the original V0.1.3 game.html (commit cff0ff8).")
    html = base.decode("utf-8")
    prefix, tag, body = html.partition(VIEW_TAG)
    renderer, closing_tag, remainder = body.partition("</script>")
    if not tag or not closing_tag or not renderer.startswith("var TKS_view="):
        raise ValueError("V0.1.3 renderer block missing")
    patched = prefix + tag + patch_renderer(renderer) + closing_tag + remainder
    # Exclusively add new files to make repeat builds and updates explicit.
    with output_path.open("xb") as output:
        output.write(patched.encode("utf-8"))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path, help="original V0.1.3 game.html")
    parser.add_argument("output", type=Path, help="new path for a standalone preview HTML")
    args = parser.parse_args()
    try:
        make_preview(args.input, args.output)
    except (OSError, ValueError) as error:
        parser.exit(1, f"{error}\n")
    print(args.output)


if __name__ == "__main__":
    main()
