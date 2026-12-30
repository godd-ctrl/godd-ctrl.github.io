"use strict";
/* Runs before anything is painted: does this visitor want movement? Whoever has asked Windows for less gets a quiet page, and a button to change that here. */
const Motion = {
  less: matchMedia("(prefers-reduced-motion: reduce)"),
  get() { try { return localStorage.getItem("motion"); } catch { return null; } },
  set(v) { try { localStorage.setItem("motion", v); } catch {} },
  quiet() { return this.get() === "off"; },
};
{
  const asked = new URLSearchParams(location.search).get("motion"), root = document.documentElement;
  if (asked === "on" || asked === "off") Motion.set(asked);
  root.classList.add("js"); root.classList.toggle("calm", Motion.quiet());
}
