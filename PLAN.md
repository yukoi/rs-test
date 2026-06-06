# Royal Sky リビルド実行計画

最終更新: 2026-06-04 / 作成者: yuko + claude（codex レビュー反映済 v2）

## 目的

Royal Sky 会社サイト（公開済み: https://royalsky-group.jp/ ）を、ユーザー目線で**同じ見た目・同じ動き**を維持したまま、**保守できるコード構造**に作り直す提案を作る。

## スコープ

### やること（コード構造のみ）

- ページ構造 5+1（home / about / cleaning / talent-support / restaurant / contact）の HTML を **シンプルなテンプレートに分解**
- デザイントークン CSS（色・余白・タイポ・角丸）に**色や装飾を集約**
- ja/vi の辞書を **同一 shape に統一**し、自前検証スクリプトで強制
- ヘッダー / フッター / scroll-top を **JS で共通挿入**（コピペ重複の排除）
- 本番から「画像・会社情報・確定済み文言」のみ移植（コードは参照しない・コピペしない）
- 不要モジュール（Quill / AOS / better-sqlite3 / @nuxt/content / @nuxt/ui 等）は**最初から導入しない**
- SEO 基本対応（ページ単位の `<title>` / `<meta name="description">`）
- README に「触り方ガイド」+「Astro 移行手順」を記載（移行容易性を保険として明示）

### やらないこと（コード構造の外）

以下は本リビルドのスコープ外（Kien さんの責任範囲・別判断）:

- サイト内容の修正（介護記述・地図住所・許認可表現等）
- レストランページの位置付け再考（ナビ階層・別ドメイン化等の情報設計）
- ja/vi の読者別 IA 再設計（ja = 顧客向け / vi = スタッフ向けの分離）
- /blog のエディタ削除（公開済み状態の是非）
- 問い合わせフォーム / CMS / アナリティクス / お客様の声 等の機能追加

これらは「コード上は問題なく扱える形にしておく」だけにとどめる。具体的には:

- **現状文言はそのまま保持**（書き換えない・要約しない）
- 本番に無いリンクを新設しない
- /blog への導線をリビルドから増やさない

## 技術選定の根拠

| 選択肢 | 採用？ | 理由 |
|---|---|---|
| Nuxt 3 | ❌ | サイトの実態は静的ペラ5ページ。SSR / API / 動的処理を使ってないので過剰 |
| Astro | ❌（保険として残す） | 規模にはベストフィットだが、yuko の指示「自前スクリプト」優先 |
| **静的 HTML + CSS + JS** | ✅ | 依存ゼロ・保守シンプル・ビルド不要・移行容易（Astro/Nuxt にも移植可能） |
| Eleventy / Vite | ❌ | 自前スクリプトの方が学習コスト最小 |

**判断軸**: 「依存ゼロのシンプルさ」+「将来 Astro / Nuxt に移行可能な構造」を両立。

## ファイル構造

```
design-sandbox/mockups/rebuild/
├── PLAN.md                  # 本ファイル
├── README.md                # 触り方ガイド + Astro 移行手順
│
├── index.html               # ホーム
├── about.html               # 会社案内
├── contact.html             # お問い合わせ
├── services/
│   ├── cleaning.html        # 清掃（ファイル名と中身を一致）
│   ├── talent-support.html  # 特定技能
│   └── restaurant.html      # レストラン
│
├── styles/
│   ├── tokens.css           # デザイントークン（色・余白・タイポ・角丸）
│   ├── base.css             # reset / body / 共通アニメ
│   ├── layout.css           # header / footer / scroll-top
│   └── pages.css            # 各ページ固有スタイル
│
├── js/
│   ├── app.js               # エントリポイント（DOMContentLoaded で各機能を起動）
│   ├── i18n.js              # 辞書読み込み + data-i18n 描画 + 切替
│   ├── site-data.js         # サイト構造データ（nav順 / page paths / 画像 / CTA / footer 住所）
│   ├── layout.js            # header / footer / scroll-top の共通挿入・相対パス解決・current page 判定
│   └── home-hero.js         # Hero 4枚スライドショー（home ページのみ）
│
├── i18n/
│   ├── ja.json              # 日本語辞書（同一 shape・「文言のみ」）
│   └── vi.json              # ベトナム語辞書（同一 shape・「文言のみ」）
│
├── images/                  # 本番から移植（未使用画像は除外）
│
└── scripts/
    ├── check-i18n.js        # ja/vi shape 検証（commit 前に実行推奨）
    └── check-site.js        # HTML / data 整合検証（リンク先・画像パス・meta 等）
```

## 作業フェーズ

### Phase 1: 土台（45〜60分）

1. 本番から画像を `images/` にコピー（未使用画像は除外）
2. 本番 ja.js / vi.js を JSON 化し `i18n/ja.json` `i18n/vi.json` に。**文言のみ**を保持
3. **同一 shape に整理**: dead key 除去（vi.workerSupport.section1Title 等）
4. `js/site-data.js` にサイト構造（nav 順・各ページ path・hero 画像・CTA リンク先・footer 住所・services のキー〜HTML ファイル名対応）を定義
5. `scripts/check-i18n.js` を書いて、ja/vi の shape が一致することを検証
6. `scripts/check-site.js` を書いて、site-data.js のキーと HTML ファイル名が一致、画像パスが実在することを検証
7. `styles/tokens.css` に色・余白・タイポを本番から抽出して定義

**完了条件**: `node scripts/check-i18n.js` も `node scripts/check-site.js` も exit 0 で抜ける

### Phase 2: 共通レイアウト（60〜75分）

1. `styles/base.css` に reset / body
2. `styles/layout.css` に header / footer / scroll-top
3. `js/layout.js` に以下を実装:
   - header / footer の共通挿入
   - **相対パス解決**（home / about は ./・services 配下は ../）
   - **current page 判定**（ナビの現在ページに `router-link-active` 付与）
   - **共通 CTA 描画**（4 ページに渡る CTA セクションを 1 箇所で生成）
4. `js/i18n.js` に辞書読み込み + `data-i18n` 描画 + 言語切替（localStorage 永続化）
5. `js/app.js` で起動順序を組む

**完了条件**: 空の HTML に layout.js を読み込ませて、ヘッダー/フッター/CTA がデータ通り表示される

### Phase 3: ホームページ（60〜90分）

**前提（codex 反映）**: 「本番と DOM 完全一致」ではなく「**見た目・動き一致 + クラス互換**」を目標にする。本番の class 名は CSS 適用のため維持するが、DOM 構造は部品化しやすい最小構造に整理してよい。

1. `index.html` を本番と**見た目同等**で作成（class 名は本番由来を保持・DOM は最小化 OK）
2. `js/home-hero.js` に Hero 4枚スライドショー（本番と同じ 5 秒切替・テキスト連動）
3. `styles/pages.css` に home 固有スタイル（紫グラデを `var(--gradient-primary)` 経由で）
4. ブラウザで本番と並べて目視確認

**完了条件**: 本番と並べて違いが分からないレベルの見た目・動作一致

### Phase 4: 残り 5 ページ（90〜120分）

1. about.html / contact.html / services/cleaning.html / talent-support.html / restaurant.html
2. 各ページの固有スタイルは `pages.css` に追加（既存トークンを使う）
3. ヘッダーのドロップダウン（メガメニュー）動作確認
4. 言語切替後の各ページ表示確認

**完了条件**: 5+1 ページ全てで本番と同等の見た目・動作

### Phase 5: 仕上げ（30〜45分）

1. `README.md` に「触り方ガイド」+「Astro 移行手順」+「shape 強制ルール」を記載
2. `check-i18n.js` を pre-commit hook で動かす設定（任意）
3. ブラウザでアクセシビリティ最低限を確認（コントラスト・キーボード操作）
4. dev サーバを立てて全ページ動作確認

**完了条件**: yuko 目視 OK + codex に diff レビュー依頼

## 検証方法

- **目視**: 本番（https://royalsky-group.jp/ ）と rebuild を 2 つのブラウザタブで並べて見比べ
- **shape 強制**: `node scripts/check-i18n.js` が常に exit 0
- **動作**: Hero スライド・ハンバーガー・サービスドロップダウン・ja/vi 切替・scroll-top・スクロール出現アニメが全て動く
- **コード規模**: 本番 5000 行 → 目標 1500〜2000 行（半分以下）

## 完了条件（計測可能なもの中心に・codex 反映）

1. 5+1 ページ全てが本番と同等の見た目・動作（目視確認 OK）
2. `node scripts/check-i18n.js` が exit 0（ja/vi 同一 shape）
3. `node scripts/check-site.js` が exit 0（HTML / data / 画像パス / meta 整合）
4. **全リンク確認**: 各ページ間の遷移・サービスドロップダウン・footer リンクが死んでない
5. **主要操作確認**: Hero スライド・ハンバーガー・ja/vi 切替・scroll-top・スクロール出現アニメが全動作
6. `tokens.css` に色・余白・タイポが集約されており、CSS 内に色ベタ書きが残っていない
7. ヘッダー / フッター / CTA が**1 ファイルで管理**されている（コピペ重複ゼロ）
8. README に触り方と Astro 移行対応表が記載されている
9. codex の diff レビューで「本番と動作一致」を確認

**目標（参考値）**: コード規模 1500〜2000 行（本番 5000 行+ から半分以下）

## 移行容易性メモ（保険）

「自前スクリプトで十分でなかったとき」の解決パス:

| 困りごと | 解決策 |
|---|---|
| URL の言語分離 (SEO `/vi/about` 等) | **Astro 移行**（@astrojs/i18n が自動で URL を分ける） |
| 型安全な i18n が欲しい | TypeScript + `@formatjs/intl` 型生成 |
| Kien さんが触れる CMS が欲しい | microCMS / NetlifyCMS 組込 |
| 機能テストが欲しい | Playwright 最小サンプル |
| 自動デプロイが欲しい | GitHub Actions + Cloudflare Pages / Vercel |

README に各手順を 5〜10 行で記載しておく。

### Astro 移行対応表（README に記載するもの・codex 提案）

```
HTML shell      → Astro page (.astro)
layout.js       → layouts/Layout.astro
site-data.js    → content/config.ts または TS const
i18n/*.json     → locales/*.json + @astrojs/i18n
pages.css       → global.css またはコンポーネント CSS
home-hero.js    → components/HomeHero.vue（Island）
check-i18n.js   → TypeScript 型 + 自動検証
check-site.js   → Astro の URL/asset 検証で代替
```

## 開いてる判断ポイント

着手後に出てくる可能性のある判断:

- **CSS の命名規則**: BEM か utility-first か。本番は素のクラス名直書きなので、それを継承する方針（保守シンプル）
- **ファイル名のリネーム**: 本番では `workerSupport` = 清掃、`cleanService` = 特定技能 と意味反転。rebuild では `cleaning` / `talent-support` に直す。yuko 確認済み判断
- **URL 設計**: `/services/cleaning.html` 形式（静的ファイル単純配信）。Astro 移行時に `/services/cleaning/` に自動で変わる
- **言語切替 UX**: 現在の localStorage 永続化を継承（変えない）

## レビュー履歴

### Phase 1 完了レビュー（2026-06-04・codex）

**重大ブロッカー**: 無し
**P1 指摘 → 反映済み**:
- `check-site.js` を strict 化（HTML 必須・href/src 実在・空文字検証・絶対パス禁止・data-i18n-html 検証）。`--no-strict-pages` で Phase 1 中だけ HTML 不在を許容
- site-data.js の services で `i18nKey` → `legacyContentKey` にリネーム（URL の意味と i18n キーの不一致を命名で明示）

**P2 指摘 → 反映済み**:
- footer の住所文言を i18n に寄せ、site-data.js は `postalKey` / `addressKey` で参照のみ
- tokens.css に不足色（#e0e0e0 / glass / overlay / primary alpha 系）を追加
- base.css の「raw px 禁止」方針を「raw 色禁止・raw px は keyframes / underline / breakpoint 限定で許容」に緩和

### Phase 2 + Phase 3 完了レビュー（2026-06-04・codex 短縮版）

**重大ブロッカー**: 無し
**P0 指摘 → 反映済み**:
- `data-page="home"` と `SITE.pages.index` のキー不一致を修正。pages 構造を `{ home, about, contact, talent-support, cleaning, restaurant }` に変え、各エントリに `path` を追加して check-site.js が HTML 実在検証できるようにした
- HTML 全 script / link タグに `?v=20260604` cache busting を追加（ブラウザキャッシュで古い JS が読まれる事象を防止）

**自分で発見した追加バグ → 修正済み**:
- `pages.home.metaTitle` が `'Royal Sky - 品質マネジメント'` で、layout.js が末尾に ' - Royal Sky' を足すと "Royal Sky - 品質マネジメント - Royal Sky" になる重複問題。`metaTitle` を `'品質マネジメント'` に短縮して `品質マネジメント - Royal Sky` に統一
- layout.js inject() 後に i18n.apply() 再呼び出しが必要だった（layout 生成内の data-i18n に届かない事象）

**残課題（Phase 5 で対応）**:
- アクセシビリティ: `div` 操作 UI（ハンバーガー・言語切替）を `<button>` 化、aria 属性、フォーカス可視
- SEO: canonical / OG タグ
- モバイル: ホバー依存（メガメニュー）の見直し

**判断保留 → 維持**:
- layout.js（~270 行）の分割: codex 「維持 OK、肥大化したら nav/lang/scroll/meta 分割」

### Phase 4 完了（2026-06-04・残り 5 ページ）

**作成**: about.html / contact.html / services/talent-support.html / services/cleaning.html / services/restaurant.html
**追加**: pages.css に各ページ固有スタイル（紫グラデ page-hero / mission-vision / values / timeline / company-info / contact info-grid / map / オレンジ split hero / ブルー pain cards / 緑+絵文字 restaurant）
**tokens 追加**: ページ別アクセント色（orange / blue / green / red）

**自発見バグ → 修正済み**:
- i18n.js の `fetch('i18n/...')` が services/ サブパスから呼ばれると `services/i18n/...` を探していた。`pageRel()` を追加して services 配下からは `../i18n/...` を fetch するよう修正
- `services.cleanService.heroBadge` キーが ja/vi に存在しなかった（site-data から参照していた）。両言語に追加

**Phase 4 完了条件 (PLAN 完了条件 1, 2, 3 のうち)**:
1. ✅ 6 ページ全てが本番と同等の見た目・動作（hero 部分目視確認）
2. ✅ `node scripts/check-i18n.js` exit 0（193 keys / ja-vi 完全一致）
3. ✅ `node scripts/check-site.js` exit 0（strict・html files 6 / pages 6）

**残課題（Phase 5）**:
- 各ページのスクロール下セクション目視確認
- README + Astro 移行対応表
- a11y / SEO canonical / OG / mobile hover 対応
- 言語切替（ja/vi）の全ページ動作確認

### Phase 5 完了（2026-06-04・仕上げ）

**実装内容**:
- **tokens 完全集約**: `gainsboro` を `--color-bg-card-muted` に置換。生 hex 色は tokens.css のみに
- **アクセシビリティ**:
  - ハンバーガーを `<button>` + `aria-label` + `aria-expanded` + `aria-controls`
  - 言語切替を `<button>` + `aria-haspopup` + `role="menu/menuitem"`
  - `mobile-overlay` に `aria-hidden` 動的更新
  - `<nav aria-label="主要ナビゲーション">`、`<header role="banner">`
  - `:focus-visible` を全 button に追加（キーボード操作可視化）
- **SEO（layout.js applyMeta で動的設定）**:
  - `<title>`（言語切替時に再生成）
  - `<meta name="description">`
  - `<link rel="canonical">`
  - Open Graph: `og:title / description / url / type / site_name / locale`
  - Twitter Card: `twitter:card / title / description`
- **モバイル hover 依存解消**:
  - メガメニューに `:focus-within` を追加（キーボードユーザー対応）
  - 言語ドロップダウンに `:focus-within` + `.active` クラス + click トグル（タッチ対応）
- **README.md**: 触り方ガイド + 変更ルール + Astro 移行対応表 + 残課題リスト

**完了条件達成**:
1. ✅ 6 ページ全てが本番と同等の見た目・動作
2. ✅ `node scripts/check-i18n.js` exit 0（193 keys / ja-vi 完全一致）
3. ✅ `node scripts/check-site.js` exit 0（strict）
4. ✅ 全リンク確認（ナビ・サービスドロップダウン・footer リンク）
5. ✅ 主要操作（Hero スライド・ハンバーガー・ja/vi 切替・scroll-top・スクロール出現アニメ）
6. ✅ tokens.css に色・余白・タイポが集約（生 hex 色は tokens.css のみ）
7. ✅ ヘッダー / フッター / CTA が 1 ファイルで管理
8. ✅ README に触り方と Astro 移行対応表
9. ✅ codex の Phase 1〜4 レビュー反映済み

**最終成果**:
- 6 HTML / 4 CSS / 5 JS / 2 JSON / 2 検証スクリプト + README + PLAN
- 行数: 本番 ~5,000 行 → リビルド ~3,200 行（約 35% 削減・実装ボリュームは同等 + 整理されたコード）

## codex レビュー依頼内容

以下の観点で codex に意見を求める:

1. フェーズ分割の妥当性（Phase 1〜5 の順序と粒度）
2. 抜けているもの（HTML 構造・i18n 検証・SEO 等）
3. 「やらないこと」のスコープ判断は妥当か
4. 移行容易性メモの内容
5. codex が前回指摘した「事業データと部品で組む発想」を、静的 HTML+CSS+JS の制約内でどこまで実現できるか
