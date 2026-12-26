# 名词卡 · Deutsch

一个适合 iPhone Safari 的德语闪卡 PWA。名词卡正面显示英文，可切换中文；翻开后显示德语名词、冠词、级别和设备合成的德语发音。选择“再考我一次”会把卡片排到稍后；选择“再也别出现”会移到“已掌握”列表，之后仍可单独复习或移回日常卡组。

## 词库范围与来源

当前有 1,097 张名词卡，其中 946 张可对应到 Goethe A1–B1、telc《Einfach gut!》A1–B1 或 telc《Einfach besser! 500》B2 的词目，另有 151 张精选补充词。卡片背面显示复数和名词变格类型：强变化、弱变化（N-Deklination）或混合变化；少数不可数词标为“无常用复数”，复数名词单独标注。词条释义由本项目自行编写，没有复制来源中的例句或整段释义。

这还不是官方词表的完整合并，尤其 B1–B2 仍有很多词未加入。Goethe 的考试词表范围为 A1–B1；Goethe 没有覆盖所有通用 B2 词汇的完整考试名词表。telc B2 这份《Einfach besser! 500》面向职业德语，不能代表通用 B2 全部名词。来源入口：[Goethe 考试准备页](https://www.goethe.de/de/spr/prf.html)、[telc 下载中心](https://www.telc.net/lehrmaterialien/downloadbereich/)。

## 后续模块建议

1. **名词**：冠词、复数、强/弱/混合变格，以及常见复合词拆分。
2. **动词变位**：按人称练 Präsens；另练 Präteritum、Partizip II、haben/sein 助动词，并标记规则、不规则、可分前缀。
3. **动词词族**：以词根分组，比较可分与不可分前缀、搭配和含义变化。
4. **搭配与支配**：动词 + 介词 + 格，以及常用名词搭配，适合从 B1 向 B2 过渡。

每个模块用自己的题卡结构和出题方式，复用同一套进度、间隔复习、筛选、音频和本地存储。

## 安装到 iPhone 主屏幕

1. 将这个文件夹里的全部文件部署到支持 HTTPS 的静态网页托管服务。
2. 在 iPhone 的 Safari 打开部署后的网页地址。
3. 点 Safari 的分享按钮，选择“添加到主屏幕”。

安装后可离线打开。词库、自定义词和复习进度保存在当前设备的浏览器中。

## 在电脑上预览

在这个文件夹内启动一个静态文件服务器，然后用浏览器打开它显示的本地地址。也可以直接打开 `index.html` 预览；通过文件方式打开时，离线缓存不会启用。

## 添加桌面词汇小组件

iPhone 的普通网页应用不能直接提供系统桌面小组件。可选用 Scriptable：安装 Scriptable，在其中新建脚本并粘贴 `Wortkarte-Widget.js`，然后在主屏幕添加 Scriptable 小组件并选择该脚本。小组件会按 iOS 的刷新安排轮换词卡；点它可打开闪卡网页。

## 文件

- `index.html`：界面与样式
- `app.js`：词库、闪卡和复习逻辑
- `manifest.webmanifest`、`sw.js`：主屏幕与离线支持
- `icon-512.png`、`apple-touch-icon.png`：应用图标
- `Wortkarte-Widget.js`：可选的 Scriptable 桌面小组件脚本
