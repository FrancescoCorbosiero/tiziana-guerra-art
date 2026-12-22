/* ============================================================
   tilt — a picture leans toward the pointer, as if held in the hand,
   and settles back on leave. Markup: data-tilt[="5"] (degrees at the
   edge) on a frame no other effect transforms (a clip-path is fine).
   A mouse only, desktop only.
   Written for this site, after magnetic (same quickTo and return).
   ============================================================ */
import { gsap } from "gsap";
import type { Kit } from "../core/kit";

export const hook = "[data-tilt]";

/* ---------- Settings: the site's voice ---------- */
const DEGREES = 5;
const PERSPECTIVE = 1100; // px

export function init(kit: Kit): void {
  if (!kit.fine) return;
  kit.media.add("(min-width: 1025px)", () => {
    const undo: (() => void)[] = [];
    kit.query(hook).forEach((el) => {
      const max = Number(el.dataset.tilt) || DEGREES;
      gsap.set(el, { transformPerspective: PERSPECTIVE });
      const rx = gsap.quickTo(el, "rotationX", { duration: 0.6, ease: "power3.out" });
      const ry = gsap.quickTo(el, "rotationY", { duration: 0.6, ease: "power3.out" });
      const move = (e: PointerEvent): void => {
        if (e.pointerType !== "mouse") return;
        const r = el.getBoundingClientRect();
        ry(((e.clientX - r.left) / r.width - 0.5) * 2 * max);
        rx(-((e.clientY - r.top) / r.height - 0.5) * 2 * max);
      };
      const leave = (): void => {
        rx(0);
        ry(0);
      };
      el.addEventListener("pointermove", move);
      el.addEventListener("pointerleave", leave);
      undo.push(() => {
        el.removeEventListener("pointermove", move);
        el.removeEventListener("pointerleave", leave);
      });
    });
    return () => undo.forEach((fn) => fn());
  });
}
