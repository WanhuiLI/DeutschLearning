# 德语学习卡 · Deutsch

一个适合 iPhone Safari 的德语学习 PWA。首页下拉菜单可切换名词和动词变位模块。复习进度保存在当前设备。

## 模块 1：名词

当前有 1,097 张名词卡，其中 946 张可对应到 Goethe A1–B1、telc《Einfach gut!》A1–B1 或 telc《Einfach besser! 500》B2 的词目，另有 151 张精选补充词。卡背显示冠词、复数和强/弱/混合变格类型；正面以英文提示，可切换中文。网页语音使用设备的德语语音。

## 模块 2：动词变位

当前准备了 173 个 A1–B2 常用动词学习条目，其中 158 个能与 Goethe 或 telc 词目对应；等级用于学习参考，词库不是官方完整清单。每轮练一个动词的六个人称，固定顺序为 ich、du、er/sie/es、wir、ihr、sie/Sie。可以练 Präsens、Präteritum 和 Perfekt；Perfekt 的每个人称都要求输入助动词与 Partizip II，例如 `habe gemacht`。答案直接拼写，支持 ä/ö/ü/ß 快捷输入。

进度按“动词 + 时态”分别保存在本机。Präteritum 的可接受变体会一并判对；当前 Perfekt 以数据中标注的常用助动词为准。词库仍是精选集，不代表 A1–B2 所有动词。

来源入口：[Goethe 考试准备页](https://www.goethe.de/de/spr/prf.html)、[telc 下载中心](https://www.telc.net/lehrmaterialien/downloadbereich/)。Goethe 的考试词表范围为 A1–B1，没有覆盖所有通用 B2 词汇的完整考试表；telc《Einfach besser! 500》属于职业德语材料。

## 后续模块建议

1. **动词词族**：以词根分组，比较可分与不可分前缀、搭配和含义变化。
2. **形容词词尾**：按冠词类型、性、数和格练直接拼写。
3. **搭配与支配**：动词 + 介词 + 格，以及常用名词搭配，适合从 B1 向 B2 过渡。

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
- `app.js`：名词卡和复习逻辑
- `verb-module.js`、`verbs.json`：动词题型、动词词库和变位数据
- `manifest.webmanifest`、`sw.js`：主屏幕与离线支持
- `icon-512.png`、`apple-touch-icon.png`：应用图标
- `Wortkarte-Widget.js`：可选的 Scriptable 桌面小组件脚本
