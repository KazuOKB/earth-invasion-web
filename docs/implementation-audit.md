# Earth Invasion Web 実装監査

更新日: 2026-08-14

## 監査の目的

この文書は、Pygame版からの基本移植が完了した時点の`earth-invasion-web`を対象に、次の機能追加へ進む前の設計状態を記録する。

- 今後の現代化を妨げる構造がないか
- プロジェクト所有者が容易に読んで編集できるか
- 現在の規模に対して過剰な抽象化になっていないか

`earth-invasion-game`は参照専用として比較した。今回の監査では実装コードを変更していない。

## Current Architecture

### 全体の依存方向

現在の主な依存方向は次のとおりで、循環依存はない。

```text
main.ts
  ↓
createGame.ts
  ↓
Phaser Scenes ─────→ services/audio.ts
  │                 services/ranking.ts
  │                 sceneHelpers.ts
  ↓
GameSession.ts
  ↓
profiles.ts / types.ts / geometry.ts / constants.ts
```

ゲームルールを保持する`model`はPhaserをimportしていない。Phaser Sceneが入力を`PlayerCommand`へ変換し、`GameSession.update()`の結果である`GameplayEvents`を描画、演出、音声へ変換している。

### src以下のファイル別責務と依存

| ファイル | 現在の責務 | 主な依存先 |
|---|---|---|
| `src/main.ts` | CSSを読み込み、ゲーム生成を開始するエントリーポイント | `style.css`, `game/createGame.ts` |
| `src/style.css` | ページ全体、背景、キャンバスのレスポンシブ表示 | なし |
| `src/game/createGame.ts` | Phaser.Game設定、基準解像度、Scale Manager、Scene登録 | Phaser, `constants.ts`, 全Scene |
| `src/game/constants.ts` | 基準解像度、HUD高さ、画像・音声asset key | なし |
| `src/game/data/profiles.ts` | Normal/Hard/Testのゲーム調整値、難易度切替 | なし |
| `src/game/model/types.ts` | Body、Enemy、Boss、弾、コマンド、ゲームイベントの型 | `profiles.ts`の`GamePhase` |
| `src/game/model/geometry.ts` | 矩形衝突とclampの純粋関数 | `types.ts` |
| `src/game/model/GameSession.ts` | 全ゲーム状態と1回のゲーム更新 | `constants.ts`, `profiles.ts`, `types.ts`, `geometry.ts` |
| `src/game/scenes/BootScene.ts` | 画像/BGMのpreload、load error報告、Titleへの遷移 | Phaser, `constants.ts` |
| `src/game/scenes/TitleScene.ts` | タイトル描画、難易度選択、音量UI、ランキング表示、開始/ルール遷移 | Phaser, `profiles.ts`, audio/ranking service, `sceneHelpers.ts` |
| `src/game/scenes/RulesScene.ts` | ルール描画とTitleへの遷移 | Phaser, audio service, `sceneHelpers.ts` |
| `src/game/scenes/GameScene.ts` | 入力、Session更新、状態の描画同期、HUD、カメラ、演出、音声ディスパッチ、結果遷移 | Phaser, `GameSession.ts`, model types, audio service, constants/helpers |
| `src/game/scenes/ResultScene.ts` | 結果描画、名前入力、ランキング保存、再挑戦/Title遷移 | Phaser, difficulty type, audio/ranking service, helpers |
| `src/game/scenes/sceneHelpers.ts` | メニュー背景、中央テキスト、ランキング文字列の共通描画 | Phaser, constants, ranking type |
| `src/game/services/audio.ts` | Sound Manager unlock、音量、BGM切替、SE生成 | Phaser, `constants.ts` |
| `src/game/services/ranking.ts` | `localStorage`による上位5件の読込・保存 | Browser `localStorage` |

### GameSession.tsの責務

`GameSession`は308行で、次をすべて担当している。

- プレイヤー状態、移動、無敵時間
- プレイヤービームの生成、cooldown、移動、破棄
- 敵弾の生成、照準計算、移動、破棄
- Meteor/Chaser/Shooterのspawn timerと生成
- 直進、追尾、Shooter射撃の敵behavior
- 矩形衝突の適用と対象削除
- Player damageとgame over
- phase timerと固定されたphase遷移
- Boss生成、移動、射撃、HP、撃破
- score加算とgame clear
- 表示/音声向け`GameplayEvents`の生成

したがって、Pygame版より短くはなったものの、質問に挙げられたルール責務は現在も一つのクラスへ集中している。`update()`が処理順を一覧できる点は読みやすいが、新しいmovement、wave、weapon、boss phaseを同じ方法で追加すると条件分岐とprivate methodが増え続ける。

### GameScene.tsの責務

`GameScene`は210行で、ゲームルールの計算そのものはほぼ持っていない。衝突、damage、score、spawn条件は`GameSession`側にあり、この境界は守られている。

一方でPhaser側の責務は広い。

- keyboard inputから`PlayerCommand`への変換
- frame deltaの調整とSession更新
- 背景とparallax
- Player/Enemy/BossのGameObject生成と同期
- projectileとHUDの描画
- muzzle flash、爆発、boss hit、damage、phase表示
- camera shake
- `GameplayEvents`からSE/BGMへの変換
- Result/TitleへのScene遷移

つまり「Phaser固有処理とゲームルールの混在」は強くないが、「Phaser固有の表示・演出・音声・進行調停」が一つに集まり始めている。現状はprivate method名を追えば理解できる規模だが、particle、animation、複数enemy sprite、boss phase演出が増えると最初に読みにくくなる場所である。

## Good Parts

- `model`からPhaserへ依存していない。ブラウザやSceneを起動せずゲームルールをテストできる境界になっている。
- 入力は`PlayerCommand`、出力は`GameplayEvents`であり、キー判定や効果音名が`GameSession`へ入り込んでいない。
- 数字のphase flagではなく`GamePhase`、status文字列、enemy kindを使用している。
- Normal/Hard/Testの調整値が`profiles.ts`へまとまっており、主要な速度や間隔をupdate処理から分離できている。
- `geometry.ts`と`ranking.ts`は小さく、責務が明確な純粋関数/サービスである。
- 各アプリ画面をPhaser Sceneとして分離しているため、TitleやResultの変更がゲームルールへ波及しにくい。
- 音声処理は`audio.ts`へ分離され、ゲーム側はイベント種別だけを通知している。
- entityを並列配列で管理せず、一つのEnemyオブジェクトに必要な状態をまとめている。
- 固定基準解像度とScale Managerにより、ゲーム座標とブラウザ表示サイズを分離している。
- ECS、DI container、汎用event bus、抽象factory階層はなく、現時点の規模に対して追跡しやすい。

## Problems

### 1. GameSessionがv0と同じ集中方向へ進んでいる

Pygame版の`GameSession`は634行あり、entity classや`StageProgress`が別ファイルでも、spawn、behavior、collision、damage、boss、scoreをSessionが調停していた。TypeScript版はenemy配列の統合などで308行まで短縮したが、さらにplayer movementとstage進行までSession内部へ戻している。

行数だけなら直ちに破綻していない。しかし今後の予定機能はすべて同じ変更点へ集中する。

| 追加機能 | 現状で主に変更する場所 |
|---|---|
| enemy movement pattern | `moveEnemies()`とEnemy型 |
| wave system / additional stage | `updateSpawning()`, cooldown field群, `updatePhase()` |
| multiple weapons | `beamCooldown`, `updateWeapon()`, beams |
| boss phases | `moveBoss()`, `updateEnemyFire()`, Boss型、衝突処理 |
| 新しいscore/damage rule | 各collision method |

これらをそのまま追加すると、v0の「機能は分かれて見えるが変更はSessionへ集まる」問題を再現する。

### 2. テスト可能な形だが、自動テストがない

`package.json`にtest scriptやtest dependencyがなく、`src`にもテストがない。Pygame版には固定更新、stage、collision、damage、rankingなどのテストがあったため、これは移植時の大きな後退である。

特に、責務分離を始める前に現在の挙動を固定するcharacterization testが必要である。テストなしで複数systemへ分割すると、設計改善と同時にゲームバランスや更新順を壊しやすい。

### 3. 決定性と時間更新がv0より弱い

- `GameSession`が`Math.random()`を直接呼ぶため、spawn位置とMeteor速度を再現できない。v0はrandom sourceを注入できた。
- v0は固定stepで1秒60回更新していた。v1はSceneの可変deltaを最大0.05秒へ丸めて直接Sessionへ渡している。
- collision、射撃、phase遷移の結果がframe rateの影響を受ける余地がある。

現時点で目立つ不具合とは限らないが、wave検証やboss patternの再現テストには障害になる。

### 4. ルール層が画面/asset都合の定数へ結合している

`GameSession`は`GAME_WIDTH`、`GAME_HEIGHT`、`HUD_HEIGHT`を直接importし、画像由来のentity sizeとscore値もファイル内に持つ。

- v0はworld size、playfield top、random source、各settingsをSessionへ渡していた。
- v1は設定が簡潔になった代わりに、別stage sizeや異なるhitboxのテストがしにくい。
- scoreはv0ではprofile設定だったが、v1では`SCORE`へhardcodeされている。

すべてを外部JSON化する必要はない。ただし「見た目の画像サイズ」と「ゲームルール上のhitbox」は今後分けられる余地を残すべきである。

### 5. Enemy型が将来の分岐増加を予告している

全enemyが`speed`、`trackingSpeed`、`shotCooldown`を持ち、使わない種類では0を入れている。現在の3種類には簡単だが、movement/attack patternが増えると無関係なfieldと`kind`分岐が増える。

今すぐclass hierarchyへ変える必要はない。次のmovement pattern追加時に、TypeScriptのdiscriminated unionか小さなmovement functionを選ぶのが適切である。

### 6. GameSceneのpresentation責務が増加点になっている

Pygame版は`GameplayRenderer`を`app.py`から分離していたが、v1では次が`GameScene`へ戻っている。

- GameObject lifecycleとstate同期
- projectile/HUD描画
- 背景
- effects
- audio event mapping

ゲームルールとの境界は保てているものの、今後の視覚的な現代化はほぼすべてこのファイルを編集することになる。

### 7. GameplayEventsは将来の演出には情報が足りない

現在はdestroyed eventに座標とrewardがあるがenemy kindがない。enemy種類別のparticle、animation、hit soundを追加すると、SessionまたはSceneで情報を追加する必要がある。

これは汎用event busを導入する理由ではない。単純なevent objectへ`kind`など必要な値を足せば十分である。

### 8. Earth画像のasset課題

`public/assets/images/boss.png`はv0と同一ファイルである。RGBA PNGだがalphaは全ピクセル255で、四隅を含む黒背景が不透明に埋め込まれている。v0/v1とも原寸・通常blendで描画しており、Phaserのcropやscaleが原因ではない。

将来のasset改善候補として、黒背景を透明化し、境界のblack matteも調整したPNGを用意する。白outlineやblend modeで隠すのではなく、source assetのalphaを正しくするのが望ましい。これはゲームロジックのrefactorとは分けて扱う。

## Refactoring Recommended Now

### 1. 分割前にGameSessionのcharacterization testを作る

最優先である。少なくとも次を固定する。

- 上下移動とplayfield境界
- held fireとcooldown
- projectile移動と画面外削除
- enemy撃破、score、beam消費
- 接触/敵弾damage、無敵時間、game over
- phase遷移とBoss開始時の敵消去
- Boss hit、clear bonus、game clear

この段階ではproduction classを分割しなくてよい。必要最小限としてrandom sourceを差し替えられるようにすれば、spawnも安定してテストできる。

### 2. 次のpresentation機能を追加する前に描画同期をGameSceneから出す

`syncEnemies()`、`syncBoss()`、`drawProjectiles()`、`drawHud()`は、ルールではなくSession stateのPhaser表現である。これらを一つの小さな`GameplayRenderer`または`GameplayView`へまとめれば、`GameScene`は次に集中できる。

```text
input → session.update → renderer.sync → effects/audio → scene transition
```

entityごとにrenderer classを作る必要はない。まず一つの具体的なhelperで十分である。effectsは現状数が少ないため同時に細分化せず、次のhit effect/animation追加時に別helper化を判断する。

### 3. fixed-stepを再導入する

描画frameとは別に一定stepで`GameSession.update()`を進める。独立したframeworkを導入せず、Scene内の小さなaccumulatorで十分である。waveやboss patternを追加する前に行う方が、速度とcooldownの調整を再現しやすい。

## Refactoring Not Needed Yet

### Player / Projectile class

現在は状態が少なく、単純なdata objectとSession内の関数で追跡できる。getter/setterを持つclassへ変えても読むファイルが増えるだけである。複数weaponやprojectile固有behaviorが実際に追加されるまで不要。

### Enemy class hierarchy

Meteor、Chaser、Shooterごとのsubclassやfactory hierarchyはまだ不要。2つ目の再利用可能movement/attack patternが現れた時点で、小さな関数またはdiscriminated unionから始める。

### CombatSystem / SpawnSystem / StageSystemの一括導入

責務名としては妥当だが、現在すべてを同時にclass化すると、共有配列とSession stateを多数の引数で受け渡すだけになる可能性が高い。

- `CombatSystem`: collision ruleが増え、複数weaponやenemy HPを扱う時点で抽出する。
- `SpawnSystem`: 現在のinterval spawnをwave systemへ置換する設計と同時に作る。
- `StageSystem`: additional stage/wave定義が決まった時点で、時間・wave index・完了条件を担当させる。

現在のmethodをそのまま別classへ移すことは目的にしない。

### ECS

entity数、componentの組合せ、system横断数のいずれもECSを必要とする規模ではない。どの敵がどこで動くかを追いにくくするため導入しない。

### DI container

必要な依存は少なく、constructor parameterまたは単純な関数引数で十分である。random sourceなど個別に差し替えたいものだけ明示的に渡す。

### 汎用event bus

`GameSession.update()`が返す`GameplayEvents`で現在の境界を表現できている。必要なevent fieldを具体的に増やす方が読みやすい。

### JSONによるbehavior言語

数値、wave順序、enemy/weapon IDはdata化に向く。一方、追尾、sine移動、spread shotなどのbehaviorはTypeScript関数として保持する。汎用スクリプト言語は作らない。

## Future Extension Points

### Enemy movement pattern

次のpattern追加時に、`moveEnemies()`の`kind`分岐を増やすのではなく、次の程度の小さな関数を検討する。

```text
moveStraight(enemy, context, dt)
moveTowardPlayer(enemy, context, dt)
moveSine(enemy, context, dt)
```

共通interfaceやregistryは、同じ呼び出し形が2種類以上で確認できてから導入する。

### Wave system / additional stages

現在の`phaseDurations`と3本のspawn cooldownを直接拡張せず、stage dataをwave列として表す。

```text
StageDefinition
  └─ waves[]
       ├─ duration / completion condition
       └─ spawn entries[]
```

StageSystemは「今どのwaveか」、SpawnSystemは「spawn requestをいつ生成するか」だけを担当する。Phaser GameObjectは生成しない。

### Multiple weapons

Player全体をclass化する前に、weapon configとweapon runtime stateを分ける。

```text
WeaponConfig: cooldown, projectile speed, pattern
WeaponState: remaining cooldown
fireWeapon(state, config, player): projectile spawn requests
```

spread/laserなど実際の2種類目ができた時点でpattern関数を分ける。

### Boss phases

Bossにphase ID、phase elapsed、transition conditionを追加し、movementとattack patternを小さな関数として再利用する。Boss専用の巨大classやstate machine frameworkは不要である。

### Hit effects / particles / animation

`GameplayEvents`へenemy kind、damage source、impact positionなど演出に必要な事実を追加する。`GameplayEffects`はPhaser Sceneとeventを受け取り、tween/particle/cameraだけを扱う。ゲームルールはparticle色やshake強度を知らない状態を維持する。

### Asset improvement

Earthの`boss.png`はalpha修正版を別作業で用意する。collision sizeを画像寸法から独立させておけば、余白trimや高解像度化がルールへ影響しない。

## Recommended Next Step

**次に行うべき作業は一つだけ: `GameSession`の現行挙動を固定するcharacterization testを追加する。**

まずtest runnerを一つ選び、Normal/Test profileを使ってmovement、fire、collision、damage、phase、boss clearの主要経路をテストする。乱数が必要なケースだけ、最小限のrandom source注入を行う。

このテストが通る状態を基準にしてから、描画同期の分離やfixed-step復元、将来のwave設計へ進む。最初からCombatSystem/SpawnSystem/StageSystemを同時に作らない。
