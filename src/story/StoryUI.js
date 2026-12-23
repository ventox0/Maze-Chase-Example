import { $, canvas } from "../core/dom.js";
import { GameComponent } from "../core/GameComponent.js";

// Konuşma kutusu, kart, ipucu, seçim ve hikâye çubuğu.
export class StoryUI extends GameComponent {
  constructor(game) {
    super(game);
    this.lastKey = "";
    this.lastMood = "";
  }
  bindEvents() {
    $("story-dialog").addEventListener("click", this.game.story.advance);
    $("story-card").addEventListener("click", this.game.story.advance);
    $("story-skip").addEventListener("click", this.game.story.skip);
    $("story-skip-play").addEventListener("click", () => {
      this.game.story.skipPlay();
      // Enter bundan sonra düğmeye değil konuşmaya gitsin.
      canvas.focus({ preventScroll: true });
    });
    $("story-invite").addEventListener("click", () => {
      this.game.challengeMenu.chooseMode("story");
    });
    $("story-chapter-play").addEventListener("click", () => {
      this.game.audio.resumeAudio();
      this.game.story.startChapter(Number($("story-chapter-select").value));
    });
    document.querySelectorAll("[data-story-choice]").forEach((button) =>
      button.addEventListener("click", () => {
        this.game.audio.resumeAudio();
        this.game.story.pick(button.dataset.storyChoice);
      }),
    );
  }

  // Menüde açılmış bölümler; seçilen bölüm başından oynanır.
  renderChapters() {
    const { story, state, menuMode, i18n } = this.game,
      box = $("story-chapters"),
      shown = state === "ready" && menuMode === "story" && story.progress.unlocked > 0;
    box.hidden = !shown;
    if (!shown) return;
    const select = $("story-chapter-select");
    select.innerHTML = story.chapters
      .map((n) => {
        const open = n <= story.progress.unlocked,
          name = i18n.t("story.chapter." + n + ".number") + (open ? " · " + i18n.t("story.chapter." + n) : " · ???");
        return `<option value="${n}"${open ? "" : " disabled"}>${name}</option>`;
      })
      .join("");
    select.value = String(
      story.scenes.find((s) => s.id === story.progress.scene)?.chapter ?? story.progress.unlocked,
    );
  }
  render() {
    const { story, i18n, state } = this.game,
      active = story.active,
      running = active && ["playing", "cutscene", "dying"].includes(state),
      step = running ? story.director.current : null,
      line = step?.kind === "say" ? step.lines[step.index] : null,
      // Oyun sürerken söylenen söz labirenti kapatmaz, alttaki çubukta görünür.
      voice = !line && running ? story.voice : null,
      text = line ? i18n.t(line.key) : "",
      shown =
        line && !this.game.settings.reduced
          ? text.slice(0, story.director.typed())
          : text,
      card = step && ["card", "choice"].includes(step.kind) ? step : null,
      message =
        running && state !== "cutscene" && !line && !card
          ? story.message?.key
          : null,
      invite =
        state === "ready" &&
        this.game.menuMode !== "story" &&
        story.progress.status === "new";
    const key = [
      active, state, i18n.language, story.scene?.id, story.goal, Object.values(story.goalValues).join("/"), voice?.key, line?.key, shown.length,
      card?.key, message, invite, story.lifePulse > 0, story.canSkipPlay,
    ].join("|");
    if (key === this.lastKey) return;
    this.lastKey = key;

    document.documentElement.dataset.story = String(active);
    // Yalnızca o sahnede açık olan yetenekler görünür.
    for (const slot of ["q", "e"])
      document.documentElement.dataset["story" + slot.toUpperCase()] = String(active && story.allows(slot));
    $("story-bar").hidden = !active;
    $("story-skip-play").disabled = !story.canSkipPlay;
    $("story-goal").textContent = voice
      ? i18n.t("story.who." + (voice.who || "spark")) + ": " + i18n.t(voice.key)
      : story.goal
        ? story.goalText()
        : "";
    $("story-goal").classList.toggle("voice", !!voice);
    $("story-invite").hidden = !invite;
    $("lives").classList.toggle("story-pulse", story.lifePulse > 0);

    $("story-hint").hidden = !message;
    if (message) $("story-hint").textContent = i18n.t(message);

    $("story-dialog").hidden = !line;
    if (line) {
      $("story-text").textContent = shown;
      // Ekran okuyucu harf harf değil, satırın tamamını bir kez duyar.
      if ($("story-spoken").textContent !== text)
        $("story-spoken").textContent = text;
      const who = line.who || "spark",
        mood = [who, line.mood, !!story.art.speakerImage(who)].join("|");
      $("story-speaker").textContent = i18n.t("story.who." + who);
      $("story-dialog").dataset.who = line.mood === "dark" ? "dark" : who;
      if (mood !== this.lastMood) {
        const portrait = $("story-portrait");
        story.art.drawPortrait(portrait.getContext("2d"), line.mood, 192, who);
        this.lastMood = mood;
      }
    }

    $("story-card").hidden = !card;
    $("story-choices").hidden = card?.kind !== "choice";
    if (card) {
      $("story-card-text").textContent = i18n.t(card.key, card.titleKey ? { title: i18n.t(card.titleKey) } : {});
      $("story-card").classList.toggle("title", !!card.title);
    }
  }
}
