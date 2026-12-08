const editor = document.querySelector("#editor");
const clear = document.querySelector("#clear");
const settings = document.querySelector("#settings");
const controls = document.querySelector("#preview-settings");
const previews = document.querySelector("#previews");
const previewTexts = document.querySelectorAll(".preview-text");
const sampleText = previewTexts[0].textContent;
const emptyPreview = document.querySelector("#empty-preview");
const ranges = [...controls.querySelectorAll("input[type='range']")];
const compact = matchMedia("(max-width: 590px)");

function fitBrandSubtitles() {
  for (const brand of document.querySelectorAll(".brand-lines")) {
    const [name, subtitle] = brand.children;
    subtitle.style.fontSize = "";
    const scale = name.getBoundingClientRect().width / subtitle.getBoundingClientRect().width;
    subtitle.style.fontSize = `${parseFloat(getComputedStyle(subtitle).fontSize) * scale}px`;
  }
}

function updateText() {
  const text = editor.value;
  const direction = text ? "auto" : document.documentElement.dir;
  editor.dir = direction;
  for (const preview of previewTexts) {
    preview.dir = direction;
    preview.textContent = text || sampleText;
  }
  emptyPreview.hidden = Boolean(text.trim());
  clear.disabled = text.length === 0;
}

function updateRanges() {
  const [size, line] = ranges;
  previews.style.setProperty("--preview-size", `${size.value}px`);
  previews.style.setProperty("--preview-line", line.value);
  document.querySelector("#size-value").value = `${size.value} px`;
  document.querySelector("#line-value").value = line.value;
}

settings.addEventListener("click", () => {
  const expanded = settings.getAttribute("aria-expanded") === "true";
  controls.hidden = expanded;
  settings.setAttribute("aria-expanded", String(!expanded));
});

clear.addEventListener("click", () => {
  editor.value = "";
  editor.focus();
  updateText();
});

editor.addEventListener("input", updateText);
for (const range of ranges) range.addEventListener("input", updateRanges);

function syncDefaultSize() {
  const size = ranges[0];
  const wasDefault = size.value === size.defaultValue;
  size.defaultValue = compact.matches ? "33" : "40";
  if (wasDefault) size.value = size.defaultValue;
  updateRanges();
}

const tabs = [...document.querySelectorAll('[role="tab"]')];
const glyphPanels = tabs.map(tab => document.getElementById(tab.getAttribute("aria-controls")));
const copyStatus = document.querySelector("#copy-status");
const copyHint = copyStatus.textContent;
let copyTimer;

async function copyGlyph(key) {
  window.clearTimeout(copyTimer);
  document.querySelector(".glyph-key[data-copied]")?.removeAttribute("data-copied");
  try {
    await navigator.clipboard.writeText(key.textContent);
    key.dataset.copied = "";
    copyStatus.textContent = `${copyStatus.dataset.copied} ${key.textContent}`;
  } catch {
    copyStatus.textContent = copyStatus.dataset.failed;
  }
  copyTimer = window.setTimeout(() => {
    key.removeAttribute("data-copied");
    copyStatus.textContent = copyHint;
  }, 2000);
}

for (const panel of glyphPanels) {
  const characters = panel.dataset.characters.includes(" ")
    ? panel.dataset.characters.split(" ")
    : [...panel.dataset.characters];
  for (const character of characters) {
    const key = document.createElement("button");
    key.type = "button";
    key.className = "glyph-key";
    key.textContent = character;
    if (character === "د.ل") {
      key.dir = "rtl";
      key.setAttribute("aria-label", panel.dataset.dinarLabel);
      key.title = panel.dataset.dinarLabel;
    }
    key.addEventListener("click", () => copyGlyph(key));
    panel.append(key);
  }
}

function selectTab(index) {
  tabs.forEach((tab, position) => {
    const selected = position === index;
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
    glyphPanels[position].hidden = !selected;
  });
}

tabs.forEach((tab, index) => {
  tab.addEventListener("click", () => selectTab(index));
  tab.addEventListener("keydown", event => {
    const isRtl = document.documentElement.dir === "rtl";
    const forward = isRtl ? "ArrowLeft" : "ArrowRight";
    const backward = isRtl ? "ArrowRight" : "ArrowLeft";
    const destinations = {
      [forward]: (index + 1) % tabs.length,
      [backward]: (index + tabs.length - 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    };
    const next = destinations[event.key];
    if (next === undefined) return;
    event.preventDefault();
    selectTab(next);
    tabs[next].focus();
  });
});

const dockLinks = [...document.querySelectorAll(".mobile-dock a")];
function syncDock() {
  const active = dockLinks.find(link => link.hash === location.hash) ?? dockLinks[0];
  for (const link of dockLinks) {
    if (link === active) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
}

function syncKeyboard() {
  const keyboardOpen = compact.matches && document.activeElement === editor
    && window.innerHeight - window.visualViewport.height > 150;
  document.body.toggleAttribute("data-keyboard-open", keyboardOpen);
}

if (window.visualViewport) {
  window.visualViewport.addEventListener("resize", syncKeyboard);
  editor.addEventListener("blur", syncKeyboard);
}

window.addEventListener("resize", fitBrandSubtitles);
document.fonts.ready.then(fitBrandSubtitles);
fitBrandSubtitles();

window.addEventListener("hashchange", syncDock);
compact.addEventListener("change", syncDefaultSize);
syncDefaultSize();
updateText();
syncDock();
