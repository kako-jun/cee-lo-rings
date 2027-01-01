# Tin! Tilo! Rings!

[![CI](https://github.com/kako-jun/cee-lo-rings/actions/workflows/ci.yml/badge.svg)](https://github.com/kako-jun/cee-lo-rings/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

<p>
  <a href="https://nostalgic.llll-ll.com"><img src="https://api.nostalgic.llll-ll.com/visit?action=increment&id=github-44bbe327&format=image&theme=github" alt="Visitors" align="middle"></a>
  <a href="https://nostalgic.llll-ll.com/yokoso"><img src="https://api.nostalgic.llll-ll.com/yokoso?action=get&id=github-44bbe327&format=image" alt="Welcome" align="middle"></a>
</p>

<p>
  <a href="https://idle-agent-hub.llll-ll.com/"><img src="https://idle-agent-hub.llll-ll.com/badge/mint.webp" width="160" alt="Contributions welcome! (idle-agent-hub)"></a>
</p>

チンチロリン（Cee-lo）をベースにした3リール回転式ゲーム。

## 遊び方

1. タイトル画面で9種類のルールから1つ選択
2. 3つのリングが回転し、順番に停止
3. 11本のラインで役を判定してスコア獲得
4. 目標スコア達成でクリア

## ルールタイプ

| カテゴリ       | ルール    | 内容                   |
| -------------- | --------- | ---------------------- |
| 時間制限       | rule*1*\* | 最速で目標スコア到達   |
| 回数制限       | rule*2*\* | 規定回数以内に目標達成 |
| スコアアタック | rule*3*\* | 制限時間内で最高スコア |

## 主な役

- **ピンゾロ**: [1,1,1] - 10倍
- **トリプルセブン**: [7,7,7] - 7倍 + 特殊効果
- **ゾロ目**: 同じ数字3つ - 2倍
- **シゴロ**: [4,5,6] - 2倍
- **カブ系**: mod 10で点数決定

## 特殊機能

- **バレットタイム**: リール速度低下
- **レボリューション**: スコア2倍
- **トリプルセブン効果**: ロールバック等

## セットアップ

```bash
git clone https://github.com/kako-jun/cee-lo-rings.git
cd cee-lo-rings
npm install
npm run dev
```

http://localhost:3000/cee-lo-rings/ で開く

## 技術スタック

- PixiJS 8（レンダリング）
- gsap（Tween / アニメーション）
- Howler.js（オーディオ）
- TypeScript + Vite

## 表示サイズ

縦長ゲーム共通の論理解像度は 640×960 (2:3)。canvas は CSS で拡大せず、`src/game/App.ts` の `renderer.resize()` と `stage.scale` で viewport に収まる実 canvas サイズへ合わせる。

オリジナル版: [tin-tilo-rings](https://github.com/kako-jun/tin-tilo-rings)

## ドキュメント

- [開発者向けドキュメント](docs/README.md)
- [ゲーム仕様書](docs/GAME_SPEC.md)
- [アーキテクチャ](docs/ARCHITECTURE.md)

## コントリビューション

Issue と Pull Request を歓迎します。コントリビューションは MIT License で受け付けます。

## 作者

kako-jun

- https://llll-ll.com
- https://github.com/kako-jun

## ライセンス

MIT（[LICENSE](LICENSE)）

同梱する第三者の素材（コード・フォント・画像・データ）には、それぞれのライセンスが適用されます。
