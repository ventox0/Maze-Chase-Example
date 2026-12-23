import { GHOSTS } from "./ghosts.js";

// Hikâyede hayalet gibi hareket eden ama hayalet olmayan rakipler.
export const STORY_ACTORS = [
  ...GHOSTS,
  { id: "red", name: "Red Boy", color: "#ff5f5f", speed: 1.06, boy: "red" },
  { id: "yellow", name: "Yellow Boy", color: "#ffe15b", speed: 1, boy: "yellow" },
  ...[1, 2, 3].map((n) => ({
    id: "shadow" + n, name: "Gölge", color: "#8b5cf6", speed: 1, shadow: true,
  })),
  { id: "spark", name: "Kıvılcım", color: "#a35bff", speed: 0.92, giant: true },
];
export const storyActor = (id) => STORY_ACTORS.find((a) => a.id === id);
