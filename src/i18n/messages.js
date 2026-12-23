import tr from "./tr.js";
import en from "./en.js";
import storyTr from "./story-tr.js";
import storyEn from "./story-en.js";
import { storyTexts } from "./story-lines.js";

export const TRANSLATIONS = {
  tr: { ...tr, ...storyTr, ...storyTexts(0) },
  en: { ...en, ...storyEn, ...storyTexts(1) },
};
export const LANGUAGE_KEY = "maze-chaser-language";
