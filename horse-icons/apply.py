"""將七階馬匹圖示裝入 V0.1.24 的本機遊戲 HTML。"""
import argparse
from base64 import b64encode
import hashlib
from pathlib import Path
import re

HERE = Path(__file__).resolve().parent
BASE = "0c977349384925ddd10537ee60d9debbd08397d9ded2d845ed88e388157cfe33"
MAIN_MARKER = "(()=>{var rD=Object.create;"


def replace_once(text, original, replacement):
    if text.count(original) != 1:
        raise ValueError("找不到唯一的馬廄或角色介面接點 " + original[:60])
    return text.replace(original, replacement, 1)


def patch_main(main):
    tabs = 'w([1,2,3,4,5,6,7].map(k=>[k,`${k}階`]),C,k=>{o.horseT=k,gA()})'
    old_tabs = (
        '(k=>{k.style.cssText="display:grid;grid-template-columns:repeat(7,1fr);gap:4px";'
        'for(let V of k.children)V.style.padding="6px 0";return k})(' + tabs + ')'
    )
    replacements = [
        (old_tabs,
         'tksHorseIcons.decorateHorseTierTabs(' + tabs + ',C),'
         'e("p",{className:"tks-horse-tier-name",textContent:tksHorseIcons.horseTierLabel(C)})'),
        ('let O=z.map(({t:k,k:V,n:$})=>e("div",{className:"arm"},e("b",{textContent:`${k} 階`})',
         'let O=z.map(({t:k,k:V,n:$})=>e("div",{className:"arm"},tksHorseIcons.horseHerdIcon(k)'),
        ('function Z(c,z,C,x,j){let y=C?a(C,{onclick:x,sel:o.bag===c&&KA(c)}):'
         'e("button",{className:`cell off${o.bag===c&&KA(c)?" sel":""}`,onclick:x,title:z},'
         'j?e("img",{src:ne[j],alt:""}):null)',
         'function Z(c,z,C,x,j,horseTier){let y=C?a(C,{onclick:x,sel:o.bag===c&&KA(c)}):'
         'e("button",{className:`cell off${o.bag===c&&KA(c)?" sel":""}`,onclick:x,title:z},'
         'tksHorseIcons.horseTierIcon(horseTier,"doll")||(j?e("img",{src:ne[j],alt:""}):null))'),
        ('"slot_off");s.append(e("div",{id:"doll"}',
         '"slot_off"),horseTier=ks(c)[0]?.t;s.append(e("div",{id:"doll"}'),
        ('Z("horse",($=>$?`坐騎 ${$.t}階`:"坐騎")(ks(c)[0]),null,'
         '()=>P.busy()?P.say("戰鬥中不能去馬廄"):c.enlisted?xA("stable"):P.say("參軍後才能養馬"),"slot_horse")',
         'Z("horse",horseTier?`坐騎 ${horseTier}階`:"坐騎",null,'
         '()=>P.busy()?P.say("戰鬥中不能去馬廄"):c.enlisted?xA("stable"):P.say("參軍後才能養馬"),"slot_horse",horseTier)'),
    ]
    for original, replacement in replacements:
        main = replace_once(main, original, replacement)
    module = re.sub(r"^export ", "", (HERE / "horse_icons.js").read_text(encoding="utf-8"), flags=re.MULTILINE)
    return replace_once(
        main, MAIN_MARKER, "(()=>{\nconst tksHorseIcons=(()=>{\n" + module
        + "\nreturn {horseTierLabel,horseTierIcon,decorateHorseTierTabs,horseHerdIcon};\n})();\nvar rD=Object.create;",
    )


def install(html):
    before, marker, main = html.rpartition("<script>")
    if not marker or not main.startswith(MAIN_MARKER):
        raise ValueError("找不到 V0.1.24 主介面模組")
    atlas = b64encode((HERE / "horse_tier_icons.webp").read_bytes()).decode("ascii")
    css = (HERE / "horse_icons.css").read_text(encoding="utf-8")
    before = replace_once(
        before, "</head>",
        '<style id="tks-horse-icons">\n:root{--tks-horse-atlas:url("data:image/webp;base64,'
        + atlas + '")}\n' + css + "</style>\n</head>",
    )
    return before + marker + patch_main(main)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("base", type=Path, help="V0.1.24 原始 game.html")
    parser.add_argument("output", type=Path, help="另存的預覽 HTML")
    args = parser.parse_args()
    if args.base.resolve() == args.output.resolve():
        parser.error("請使用不同的輸出檔名")
    source = args.base.read_bytes()
    if hashlib.sha256(source).hexdigest() != BASE:
        parser.error("需要已驗證的 GitHub V0.1.24 game.html")
    html = install(source.decode("utf-8"))
    with args.output.open("x", encoding="utf-8", newline="") as target:
        target.write(html)


if __name__ == "__main__":
    main()
