"""把第九批武將及範圍技能特效接入 V0.1.17 的本機 HTML 預覽。"""
import argparse
import hashlib
from pathlib import Path
import re

HERE = Path(__file__).resolve().parent
BASE_SHA = "149ab4c7fcc2e5a3dc645b5e613f22d9cc32e730e7dfc9dd6214b8f5b041b24c"
VIEW_START = '<script type="text/plain" id="part-view">'
VIEW_END = "return Kb(YC);})();"


def replace_once(source, before, after):
    if source.count(before) != 1:
        raise ValueError("找不到唯一的 V0.1.17 接點 " + before[:70])
    return source.replace(before, after, 1)


def read_module(path):
    return re.sub(r"^export ", "", path.read_text(encoding="utf-8"), flags=re.MULTILINE)


def patch_view(view):
    view = replace_once(
        view, "||O4[e]||_4(e)", "||O4[e]||tksBatch9.namedSkin9(e,t,r)||_4(e)"
    )
    # 保留糧車與馱馬，移除已被半球取代的圈。
    view = replace_once(
        view,
        'let c=new pt(new ai(Em.radius-.12,Em.radius,48).rotateX(-Math.PI/2),'
        'new $t({color:9429152,transparent:!0,opacity:.6,depthWrite:!1}));'
        'return i.add(r,c),t.add(i),{root:i,g:r,ring:c,body:s,wheels:l,horse:a,roll:0,t:0}',
        'return i.add(r),t.add(i),{root:i,g:r,body:s,wheels:l,horse:a,roll:0,t:0}',
    )
    view = replace_once(view, ",s.ring.position.set(a.x,d+.05,a.z),s.ring.visible=c.casting", "")

    # 同一個 InstancedMesh 處理糧車與軍師範圍技能。
    start = view.index("function kC(t){let e=(l,a,c)=>")
    end = view.index("function GC(t){", start)
    view = view[:start] + "function kC(t){return tksSkillVfx.createAreaAuras(kn,t,Em,Za,Nh)}" + view[end:]
    view = replace_once(view, "M?.(Y),_?.(Y,c,it)", "M?.(Y,c),_?.(Y,c,it)")

    # 現有敵方預警及各武器光效先照常繪製，出招後再加波紋。
    view = replace_once(
        view, "function GC(t){let e=gb(t),n=wb(t),i=Ab(t)",
        "function GC(t){let ripple=tksSkillVfx.createUltimateRipples(kn,t),e=gb(t),n=wb(t),i=Ab(t)",
    )
    view = replace_once(
        view, "n(s),i(s,l,a),e.draw((s.casts||[]).filter(u=>!u.u.unseen));",
        "n(s),i(s,l,a);let casts=(s.casts||[]).filter(u=>!u.u.unseen);"
        "e.draw(casts);ripple(s,casts,l);",
    )
    models = read_module(HERE.parent / "general-models-batch9" / "hero_models_9.js")
    effects = read_module(HERE / "skill_effects.js")
    return replace_once(
        view, VIEW_END,
        "\nconst tksBatch9=(()=>{\n" + models + "\nreturn {namedSkin9};\n})();\n"
        "const tksSkillVfx=(()=>{\n" + effects
        + "\nreturn {createAreaAuras,createUltimateRipples};\n})();\n" + VIEW_END,
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("base", type=Path, help="GitHub V0.1.17 的原始 game.html")
    parser.add_argument("output", type=Path, help="另存的 HTML 路徑")
    args = parser.parse_args()
    if args.output.resolve() == args.base.resolve():
        parser.error("輸出路徑須與原始 game.html 不同")
    data = args.base.read_bytes()
    if hashlib.sha256(data).hexdigest() != BASE_SHA:
        parser.error("原始 game.html 與已驗證的 V0.1.17 版本不同")
    html = data.decode("utf-8")
    if html.count(VIEW_START) != 1:
        parser.error("找不到唯一的渲染模組")
    before, view_and_after = html.split(VIEW_START, 1)
    view, after = view_and_after.split("</script>", 1)
    patched = patch_view(view)
    with args.output.open("x", encoding="utf-8", newline="") as target:
        target.write(before + VIEW_START + patched + "</script>" + after)


if __name__ == "__main__":
    main()
