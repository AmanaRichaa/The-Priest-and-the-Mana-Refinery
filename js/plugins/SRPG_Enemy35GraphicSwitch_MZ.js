/*:
 * @target MZ
 * @plugindesc 敵35の歩行・顔画像をスイッチ177で切り替えます v1.0.0

 *
 * @help
 * ■配置位置
 * SRPG_core_MZ.jsおよびSRPG表示関連プラグインより下に配置。
 *
 * ■動作
 * 敵35のみ：
 * スイッチ177 OFF = tier-ε の位置0
 * スイッチ177 ON  = tier-ε の位置4
 *
 * ■必要な画像
 * img/characters/tier-ε.png
 * img/faces/tier-ε.png
 *
 * 通常の8キャラ／8顔シートを使用します。
 * 位置番号は0始まりです。
 *
 * ■敵35のメモ欄
 * <characterName:tier-ε>
 * <characterIndex:0>
 * <faceName:tier-ε>
 * <faceIndex:0>
 *
 * ■使用方法
 * イベントの「スイッチの操作」で177を切り替えてください。
 * SRPG戦闘中の切り替えにも対応します。
 *
 * ■顔画像の対象
 * SRPG標準の顔表示に対応します。
 * 「文章の表示」で指定した顔画像は対象外です。
 *
 * ■その他
 * 元データ、敵能力値、イベントの向き・位置は変更しません。
 * 既存セーブにも対応します。
 * プラグインコマンドや設定パラメータはありません。
 */

(() => {
    "use strict";

    const ENEMY_ID = 35;
    const SWITCH_ID = 177;
    const IMAGE = "tier-ε";

    // スイッチOFF：位置0、ON：位置4
    const index = () =>
        $gameSwitches && $gameSwitches.value(SWITCH_ID) ? 4 : 0;

    // 対象が敵35か確認
    const isTarget = battler =>
        battler &&
        battler.isEnemy &&
        battler.isEnemy() &&
        battler.enemyId() === ENEMY_ID;

    // 対象イベントの歩行画像を更新
    function updateEventImage(event) {
        if (
            !$gameSystem ||
            !$gameSystem.isSRPGMode() ||
            event.isErased()
        ) {
            return;
        }

        const unit = $gameSystem.EventToUnit(event.eventId());

        if (
            unit &&
            unit[0] === "enemy" &&
            isTarget(unit[1])
        ) {
            if (
                event.characterName() !== IMAGE ||
                event.characterIndex() !== index()
            ) {
                event.setImage(IMAGE, index());
            }
        }
    }

    // マップ上の対象画像を更新
    function updateMapImages() {
        if (
            $gameMap &&
            $gameSystem &&
            $gameSystem.isSRPGMode()
        ) {
            $gameMap.events().forEach(updateEventImage);
        }
    }

    // SRPGギアによる画像更新後に適用
    const refreshImage = Game_Event.prototype.refreshImage;

    Game_Event.prototype.refreshImage = function() {
        refreshImage.apply(this, arguments);
        updateEventImage(this);
    };

    // イベントページ変更で元の画像に戻る場合にも再適用
    const setupPageSettings =
        Game_Event.prototype.setupPageSettings;

    Game_Event.prototype.setupPageSettings = function() {
        setupPageSettings.apply(this, arguments);
        updateEventImage(this);
    };

    // スイッチ177が切り替わったら歩行画像を更新
    const setValue = Game_Switches.prototype.setValue;

    Game_Switches.prototype.setValue = function(switchId, value) {
        const before = this.value(SWITCH_ID);

        setValue.apply(this, arguments);

        if (before !== this.value(SWITCH_ID)) {
            updateMapImages();
        }
    };

    // マップ表示開始時・ロード後にも現在のスイッチ状態を反映
    const start = Scene_Map.prototype.start;

    Scene_Map.prototype.start = function() {
        start.apply(this, arguments);

        ImageManager.loadCharacter(IMAGE);
        ImageManager.loadFace(IMAGE);

        updateMapImages();
    };

    // SRPG標準の敵顔画像を切り替え
    const drawEnemyFace =
        Window_StatusBase.prototype.drawEnemyFace;

    Window_StatusBase.prototype.drawEnemyFace = function(
        enemy,
        x,
        y,
        width,
        height
    ) {
        if (isTarget(enemy)) {
            this.drawFace(
                IMAGE,
                index(),
                x,
                y,
                width,
                height
            );
        } else {
            drawEnemyFace.apply(this, arguments);
        }
    };

    // 表示中の標準SRPGステータス窓も
    // 次の描画更新で切り替える
    for (const name of [
        "Window_SrpgStatus",
        "Window_SrpgActorCommandStatus",
        "Window_SrpgBattleStatus"
    ]) {
        const klass = globalThis[name];

        if (!klass) {
            continue;
        }

        const update = klass.prototype.update;

        klass.prototype.update = function() {
            update.apply(this, arguments);

            const current = index();

            if (this._enemy35GraphicIndex !== current) {
                this._enemy35GraphicIndex = current;

                if (isTarget(this._battler)) {
                    this.refresh();
                }
            }
        };
    }
})();