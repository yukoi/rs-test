# Royal Sky リビルド — 提案実装

Royal Sky 会社サイト（https://royalsky-group.jp/ ）の**保守性向上を目的とした再実装**。
ユーザー目線で見た目と動きは現状と同じ、コード構造のみを最適化したパッケージ。

## 何が変わったか（要旨）

| 項目 | 本番 | リビルド |
|---|---|---|
| 技術 | Nuxt 3（5,000 行+） | 静的 HTML+CSS+JS（依存ゼロ） |
| デザイントークン | 不在（`#667eea` を 30 箇所ベタ書き） | `styles/tokens.css` に集約 |
| CTA セクション | 4 ページにコピペ重複 | `layout.js` で 1 ファイル生成 |
| ヘッダー / フッター | 各 Vue ファイルに分散 | `layout.js` で動的挿入 |
| i18n shape | ja/vi にズレ（dead key 含む） | 同一 shape を `check-i18n.js` で強制 |
| URL とファイル名の意味 | `workerSupport.vue` = 清掃（逆転） | `services/cleaning.html` = 清掃（意味通り） |
| Quill ブログエディタの本番公開 | 残存 | 含まない |
| AOS（死んでた）の残骸 | 残存 | 含まない（Vue Transition で代替） |
| 未使用画像 | 多数 | 整理（29 枚に絞り込み） |
| SEO meta description | コメントアウト | 全ページ動的設定（canonical / OG / Twitter Card） |
| アクセシビリティ | `<div>` 操作 UI が中心 | `<button>` + aria 属性 + focus-visible |
| モバイル hover 依存 | hover のみ | hover + focus-within + click（タッチ対応） |

## ファイル構成

```
rebuild/
├── README.md                ← このファイル
├── PLAN.md                  ← 実行計画と意思決定の記録
│
├── index.html               ホーム
├── about.html               会社案内
├── contact.html             お問い合わせ
├── services/
│   ├── cleaning.html        清掃サービス
│   ├── talent-support.html  特定技能人材サポート
│   └── restaurant.html      レストラン（Bami Tea）
│
├── styles/
│   ├── tokens.css           デザイントークン（色・余白・タイポを一元管理）
│   ├── base.css             reset / body / 共通アニメ / section-title
│   ├── layout.css           header / nav / footer / scroll-top / CTA
│   └── pages.css            各ページ固有スタイル
│
├── js/
│   ├── site-data.js         サイト構造データ（nav 順 / page paths / 画像 / CTA / SEO meta）
│   ├── i18n.js              辞書読み込み + 言語切替 + localStorage 永続化
│   ├── layout.js            header / footer / CTA / scroll-top の共通挿入と操作
│   ├── home-hero.js         Hero 4枚スライドショー（home ページのみ）
│   └── app.js               エントリポイント
│
├── i18n/
│   ├── ja.json              日本語辞書（193 keys）
│   └── vi.json              ベトナム語辞書（同一 shape 強制）
│
├── images/                  画像（本番から 29 枚移植・未使用 2 枚除外）
│
└── scripts/
    ├── check-i18n.js        ja/vi の shape 一致を検証（pre-commit 推奨）
    └── check-site.js        HTML/i18n key/画像/href/SEO meta の整合検証（strict）
```

## ローカルで動かす

依存ゼロなので、Python が入っていれば即起動できます。

```bash
cd rebuild
python3 -m http.server 5555
# → http://localhost:5555/ でアクセス
```

**注意**: ブラウザ直開き（`file://`）は CORS で `fetch('i18n/*.json')` が失敗するため動きません。必ず HTTP サーバ経由でアクセスしてください。

## 検証スクリプト（commit 前に実行推奨）

```bash
# ja/vi の辞書 shape が一致しているか
node scripts/check-i18n.js

# HTML/data/画像/i18n key の整合性チェック
node scripts/check-site.js
```

どちらも exit 0 で抜ければ OK。CI に組み込めます。

## 変更ルール（運用ガイド）

### テキストを変更したい

→ `i18n/ja.json` と `i18n/vi.json` の対応するキーを直す。**両方触る**。`check-i18n.js` が exit 1 で止めてくれるので、片方だけ変えるとビルドが落ちます。

### 色・余白・タイポを変更したい

→ `styles/tokens.css` の CSS 変数を変える。1 ファイル変えれば全ページに反映されます。

### サービスのナビ順や画像を変更したい

→ `js/site-data.js` を変える。テキストではない構造データ（URL 順序・画像パス・CTA リンク・住所のキー）はすべてここに集約。

### CSS / JS を変更したらブラウザに反映されない時

→ `index.html` 等のキャッシュバスター `?v=20260604c` の値を上げる（例: `?v=20260605a`）。全 HTML 一括変更:

```bash
for f in *.html services/*.html; do
  sed -i '' 's/?v=20260604c/?v=20260605a/g' "$f"
done
```

### ページを追加したい

1. 新規 HTML を作成（既存ページをコピーして雛形にする）
2. `js/site-data.js` の `pages` と必要なら `nav` / `services` に追加
3. `i18n/{ja,vi}.json` に必要なテキストを両言語追加
4. `node scripts/check-site.js` で整合確認

### 画像を追加したい

1. `images/` 配下に追加
2. 参照する側（`js/site-data.js` か HTML 内 `<img>`）にパスを書く
3. `node scripts/check-site.js` でパス実在確認

## 言語切替の仕組み

ja.json / vi.json は完全に独立した別ファイルで、**自動翻訳・自動同期はしません**。手動で両方更新します。ただし「片方だけ更新して忘れる」は `check-i18n.js` の shape 検証が止めます。

URL は ja/vi で同じ（例: `/about.html`）。SEO 上は `<html lang="...">` と OG `og:locale` を切替時に動的更新しています。URL レベルで言語分離したい場合は Astro 移行を検討してください（下記）。

## Astro 移行手順（将来 SEO 強化が必要になったとき）

このコードベースは Astro / Nuxt 3 に**段階的に移行できる**形に意図的に設計しています。

```
HTML shell           → Astro page (.astro)
layout.js header     → layouts/Layout.astro
site-data.js         → content/config.ts または TS const
i18n/*.json          → locales/*.json + @astrojs/i18n
pages.css            → global.css またはコンポーネント CSS
home-hero.js         → components/HomeHero.vue（Island として）
check-i18n.js        → TypeScript 型生成 + 自動検証
check-site.js        → Astro の URL/asset 検証で代替
```

主な利益:
- `/about.html` ↔ `/vi/about.html` のような **URL 単位の言語分離**（SEO 強化）
- `@astrojs/image` での **画像最適化**（WebP/AVIF 自動変換）
- TypeScript 型での **i18n shape 強制**
- ファイルベースルーティングで HTML 自体が不要に

## 元の本番から削減したもの

- `/blog` ページ（Quill エディタが本番公開されていた・削除）
- `@nuxt/content`, `@nuxt/ui`, `@nuxt/scripts`, `@nuxt/test-utils`, `better-sqlite3`, `quill` 等の未使用モジュール
- `data-aos` 属性（AOS スクリプトが実際にはロードされておらず死んでいた）
- 各ページに散在していたページ別の色変数定義（→ tokens.css に統合）
- 未使用画像 2 枚

## 残課題（次の開発者向け）

- **問い合わせフォーム実装**: 現状は LINE / 電話 / メール直書きのみ。フォームを追加するなら Formspree / Netlify Forms 等の導入が簡単
- **/contact の地図**: 本番の Google Maps iframe が `BAMI TEA Motomachi` を指している（本社住所と不一致の可能性）。Kien さん要確認
- **特定技能の許認可情報**: 「人材紹介は体制整備中」と注釈付きで「人材紹介」を打ち出している現状は法務リスクあり。Kien さん要確認
- **アナリティクス**: GA4 / Search Console 未導入
- **テスト**: 機能テスト（Playwright 等）は未導入

これらは「コード構造のリファクタリング」ではなく「内容・運用判断」の領域なので、リビルドのスコープ外として残しています。
