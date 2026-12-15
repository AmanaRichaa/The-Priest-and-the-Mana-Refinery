/*:
 * @target MZ
 * @plugindesc 装備画面の敏捷性・運を最大HP・最大MPに変更します。

 *
 * @help
 * 装備画面の能力値を以下の順番で表示します。
 *
 * 最大HP
 * 最大MP
 * 攻撃力
 * 防御力
 * 魔法力
 * 魔法防御力
 *
 * 装備変更時の増減表示にも対応します。
 * プラグインコマンドはありません。
 */

(() => {
    "use strict";

    Window_EquipStatus.prototype.drawAllParams = function() {
        const paramIds = [0, 1, 2, 3, 4, 5];

        for (let i = 0; i < paramIds.length; i++) {
            const x = this.itemPadding();
            const y = this.paramY(i);
            this.drawItem(x, y, paramIds[i]);
        }
    };

    // 装備画面：アクター名の右側に職業名を表示
    Window_EquipStatus.prototype.drawActorName = function(
        actor, x, y, width
    ) {
        // 表示できる横幅
        const totalWidth = Math.min(
            width ?? this.innerWidth,
            this.innerWidth - x - this.itemPadding()
        );

        // 名前と職業に割り当てる幅
        const gap = 8;
        const nameWidth = Math.floor(totalWidth * 0.5);
        const classWidth = totalWidth - nameWidth - gap;

        // アクター名
        Window_StatusBase.prototype.drawActorName.call(
            this, actor, x, y, nameWidth
        );

        // 職業名
        const originalFontSize = this.contents.fontSize;
        this.contents.fontSize = 20;
        this.resetTextColor();

        this.drawText(
            actor.currentClass().name,
            x + nameWidth + gap,
            y,
            classWidth,
            "right"
        );

        this.contents.fontSize = originalFontSize;
    };

})();