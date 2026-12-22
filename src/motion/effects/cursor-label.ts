/* ============================================================
   cursor-label — a small round label follows the pointer over the
   things that can be opened or dragged, and says what they do.
   Markup: data-cursor="Trascina" on the area. One label for the page.
   A mouse only, desktop only. Decorative (aria-hidden): the same
   action is always in the element's own name.
   Its ticker runs only while the label is shown.
   Written for this site.
   ============================================================ */
import { gsap } from "gsap";
import type { Kit } from "../core/kit";

export const hook = "[data-cursor]";

/* ---------- Settings: the site's voice ---------- */
const FOLLOW = 0.18; // how fast the label catches the pointer, per frame

export function init(kit: Kit): void {
  if (!kit.fine) return;
  const areas = kit.query(hook);
  if (!areas.length) return;
  kit.media.add("(min-width: 1025px)", () => {
    const label = document.createElement("span");
    label.className = "cursor-label";
    label.setAttribute("aria-hidden", "true");
    document.body.appendChild(label);
    gsap.set(label, { xPercent: -50, yPercent: -50, scale: 0 });

    const target = { x: 0, y: 0 };
    const pos = { x: 0, y: 0 };
    let shown = false;
    const draw = (): void => {
      pos.x += (target.x - pos.x) * FOLLOW;
      pos.y += (target.y - pos.y) * FOLLOW;
      gsap.set(label, { x: pos.x, y: pos.y });
    };
    const hide = (): void => {
      if (!shown) return;
      shown = false;
      gsap.to(label, { scale: 0, duration: 0.25, ease: "power2.in", overwrite: "auto", onComplete: () => gsap.ticker.remove(draw) });
    };
    const show = (text: string): void => {
      label.textContent = text;
      if (shown) return;
      shown = true;
      gsap.ticker.remove(draw);
      Object.assign(pos, target);
      gsap.ticker.add(draw);
      gsap.to(label, { scale: 1, duration: 0.45, ease: "back.out(1.7)", overwrite: "auto" });
    };

    const undo: (() => void)[] = [];
    areas.forEach((area) => {
      const move = (e: PointerEvent): void => {
        if (e.pointerType !== "mouse") return;
        target.x = e.clientX;
        target.y = e.clientY;
        if (!e.buttons) show(area.dataset.cursor ?? "");
      };
      area.addEventListener("pointermove", move);
      area.addEventListener("pointerleave", hide);
      area.addEventListener("pointerdown", hide);
      undo.push(() => {
        area.removeEventListener("pointermove", move);
        area.removeEventListener("pointerleave", hide);
        area.removeEventListener("pointerdown", hide);
      });
    });
    // the page moving under a still pointer never fires pointerleave
    window.addEventListener("scroll", hide, { passive: true });
    return () => {
      undo.forEach((fn) => fn());
      window.removeEventListener("scroll", hide);
      gsap.ticker.remove(draw);
      label.remove();
    };
  });
}
