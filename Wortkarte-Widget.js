// Scriptable widget: one German noun, article color, English and Chinese meanings.
// Add this script in Scriptable, then add a Scriptable widget and select it.
const vocabularyURL = "https://wanhuili.github.io/DeutschLearning/vocab.json";
const appURL = "https://wanhuili.github.io/DeutschLearning/";
const colors = {
  der: new Color("#c9e6f3"),
  die: new Color("#f5d3cf"),
  das: new Color("#f3e5b7")
};
const declensionLabels = {
  strong: "强变化",
  weak: "弱变化",
  mixed: "混合变化",
  "plural-only": "仅复数"
};

function pluralText(card) {
  if (card.pluralStatus === "no-common-plural") return "无常用复数";
  if (card.pluralStatus === "plural-only") return "仅复数";
  if (!card.plural) return "复数待补";
  return `复数：die ${card.plural}`;
}

let cards = [];
try {
  const request = new Request(vocabularyURL);
  cards = await request.loadJSON();
} catch (error) {
  cards = [];
}

const widget = new ListWidget();
widget.backgroundColor = new Color("#f6f4ef");
widget.setPadding(14, 15, 14, 15);
widget.url = appURL;

if (cards.length) {
  const slot = Math.floor(Date.now() / (3 * 60 * 60 * 1000));
  const card = cards[slot % cards.length];
  widget.backgroundColor = colors[card.gender] || new Color("#f6f4ef");
  const top = widget.addText(`WORTKARTE  ·  ${card.level}`);
  top.font = Font.semiboldSystemFont(9);
  top.textColor = new Color("#747a72");
  widget.addSpacer(7);

  const word = widget.addText(`${card.gender} ${card.word}`);
  word.font = Font.boldSystemFont(config.widgetFamily === "small" ? 20 : 25);
  word.textColor = new Color("#242823");
  word.minimumScaleFactor = 0.65;

  widget.addSpacer(3);
  const forms = widget.addText(`${pluralText(card)} · ${declensionLabels[card.declension] || "变格待核"}`);
  forms.font = Font.semiboldSystemFont(config.widgetFamily === "small" ? 9 : 11);
  forms.textColor = new Color("#525950");
  forms.minimumScaleFactor = 0.58;

  widget.addSpacer(4);
  const english = widget.addText(card.en || "German noun");
  english.font = Font.mediumSystemFont(config.widgetFamily === "small" ? 12 : 14);
  english.textColor = new Color("#525950");
  english.minimumScaleFactor = 0.75;

  if (config.widgetFamily !== "small") {
    widget.addSpacer(3);
    const chinese = widget.addText(card.zh || "");
    chinese.font = Font.regularSystemFont(12);
    chinese.textColor = new Color("#777a72");
    chinese.minimumScaleFactor = 0.75;
  }

  widget.addSpacer();
  const marker = widget.addText(card.gender === "der" ? "●  阳性" : card.gender === "die" ? "●  阴性" : "●  中性");
  marker.font = Font.semiboldSystemFont(10);
  marker.textColor = new Color("#525950");
} else {
  const message = widget.addText("词库暂时不可用");
  message.font = Font.mediumSystemFont(14);
}

widget.refreshAfterDate = new Date(Date.now() + 3 * 60 * 60 * 1000);
if (config.runsInWidget) {
  Script.setWidget(widget);
} else {
  await widget.presentSmall();
}
Script.complete();
