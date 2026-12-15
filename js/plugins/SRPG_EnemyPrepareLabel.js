/*:
 * @target MZ
 * @plugindesc SRPG戦闘中、敵・アクターの指定ステートに応じたアイコンを頭上に表示します。
 *
 * @help
 * SRPG_core_MZ.js より下に配置してください。
 *
 * 対象は敵・アクターの両方です。
 * 条件を満たすアイコンを横並びで表示します。
 * 同じグループ内のステートが複数付いていても、
 * そのグループのアイコンは1個だけ表示します。
 *
 * ステートの付与・解除や行動制御は行いません。
 * プラグインコマンドはありません。
 */

(() => {
    "use strict";

    // =========================================================
    // 設定
    // =========================================================
    const SETTINGS = {
        // 上から順に、左から右へ表示します。
        rules: [
            {
                stateIds: [181],
                iconIndex: 204
            },
            {
                stateIds: [23],
                iconIndex: 175
            },
            {
                stateIds: [151],
                iconIndex: 176
            },                           
            {
                stateIds: [
                    110, 116, 122, 131, 138,
                    144, 146, 148, 159, 170, 171, 175, 179
                ],
                iconIndex: 56
            },
            {
                stateIds: [
                    130, 150, 183
                ],
                iconIndex: 9
            },  
            {
                stateIds: [
                    180, 182
                ],
                iconIndex: 81
            },                      
            {
                stateIds: [
                    77, 136, 142
                ],
                iconIndex: 7
            }
        ],

        iconScale: 1.1,    // 表示倍率
        iconSpacing: 4,    // アイコン同士の隙間
        gap: 8,            // 頭から離す距離
        offsetX: 0,        // 正で右、負で左

        blink: true,       // trueで点滅、falseで常時点灯
        blinkFrames: 150,  // 点滅1周期の長さ
        minOpacity: 0      // 最も薄い時の不透明度
    };

    // =========================================================
    // 表示対象のユニットを取得
    // =========================================================
    function getTargetBattler(sprite) {
        const character = sprite._character;

        if (!(character instanceof Game_Event)) {
            return null;
        }

        if (character._erased || character.isTransparent()) {
            return null;
        }

        if (!$gameSystem ||
            typeof $gameSystem.isSRPGMode !== "function" ||
            !$gameSystem.isSRPGMode()) {
            return null;
        }

        if (typeof $gameSystem.EventToUnit !== "function") {
            return null;
        }

        const unit =
            $gameSystem.EventToUnit(character.eventId());

        // 敵・アクターの両方を対象
        if (!unit ||
            (unit[0] !== "enemy" && unit[0] !== "actor") ||
            !unit[1]) {
            return null;
        }

        const battler = unit[1];

        if (battler.isDead() || battler.isHidden()) {
            return null;
        }

        return battler;
    }

    // =========================================================
    // アイコン表示用のコンテナを作成
    // =========================================================
    function createLabel(owner) {
        const label = new Sprite();
        const bitmap = ImageManager.loadSystem("IconSet");

        const width = ImageManager.iconWidth;
        const height = ImageManager.iconHeight;

        label._prepareIcons = [];

        for (const rule of SETTINGS.rules) {
            const icon = new Sprite(bitmap);
            const index = Math.max(
                0, Math.floor(rule.iconIndex)
            );

            const sx = (index % 16) * width;
            const sy = Math.floor(index / 16) * height;

            icon.setFrame(sx, sy, width, height);
            icon.anchor.set(0.5, 1);
            icon.scale.set(
                SETTINGS.iconScale,
                SETTINGS.iconScale
            );

            icon.visible = false;

            label.addChild(icon);
            label._prepareIcons.push(icon);
        }

        label.visible = false;

        // 標準のキャラクターより手前に表示
        label.z = 9;
        owner.parent.addChild(label);

        owner._enemyPrepareLabelSprite = label;

        return label;
    }

    // =========================================================
    // 表示更新
    // =========================================================
    const _Sprite_Character_update =
        Sprite_Character.prototype.update;

    Sprite_Character.prototype.update = function() {
        _Sprite_Character_update.call(this);

        const battler = getTargetBattler(this);
        let label = this._enemyPrepareLabelSprite;

        if (!battler) {
            if (label) label.visible = false;
            return;
        }

        // グループごとに、1つ以上の対象ステートがあるか判定
        const active = SETTINGS.rules.map(rule =>
            rule.stateIds.some(stateId =>
                battler.isStateAffected(stateId)
            )
        );

        if (!active.some(Boolean)) {
            if (label) label.visible = false;
            return;
        }

        if (!this.parent) {
            if (label) label.visible = false;
            return;
        }

        if (!label) {
            label = createLabel(this);
        }

        // キャラクターの親が変更された場合も追従
        if (label.parent !== this.parent) {
            this.parent.addChild(label);
        }

        const count = active.filter(Boolean).length;

        const step =
            ImageManager.iconWidth * SETTINGS.iconScale +
            SETTINGS.iconSpacing;

        // 表示するアイコン全体を中央揃えにする
        const startX = -((count - 1) * step) / 2;

        let displayIndex = 0;

        for (let i = 0; i < active.length; i++) {
            const icon = label._prepareIcons[i];

            icon.visible = active[i];

            if (active[i]) {
                icon.x = startX + displayIndex * step;
                icon.y = 0;
                displayIndex++;
            }
        }

        label.x = this.x + SETTINGS.offsetX;
        label.y =
            this.y - this.patternHeight() - SETTINGS.gap;
        label.z = 9;

        label.visible = this.visible && this.opacity > 0;

        if (SETTINGS.blink) {
            const period = Math.max(
                2, SETTINGS.blinkFrames
            );

            const minOpacity = Math.max(
                0, Math.min(255, SETTINGS.minOpacity)
            );

            const phase =
                (Graphics.frameCount % period) / period;

            const rate =
                (Math.cos(phase * Math.PI * 2) + 1) / 2;

            label.opacity = Math.round(
                minOpacity + (255 - minOpacity) * rate
            );
        } else {
            label.opacity = 255;
        }
    };

    // =========================================================
    // 後始末
    // =========================================================
    const _Sprite_Character_destroy =
        Sprite_Character.prototype.destroy;

    Sprite_Character.prototype.destroy = function(options) {
        const label = this._enemyPrepareLabelSprite;
        this._enemyPrepareLabelSprite = null;

        // 親による一括破棄との重複を避ける
        if (label && !label._destroyed && label.parent) {
            label.parent.removeChild(label);

            // ImageManager管理の共通画像は破棄しない
            for (const icon of label._prepareIcons) {
                icon.bitmap = null;
            }

            label.destroy({ children: true });
        }

        _Sprite_Character_destroy.call(this, options);
    };
})();