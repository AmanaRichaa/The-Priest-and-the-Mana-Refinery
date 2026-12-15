/*:
 * @target MZ
 * @plugindesc 指定した職業の必要経験値を一定量ずつ増加させます。
 * @author kikihato
 * 
 * @help
 *
 * 本プラグインは、本作品専用です。
 * 無断転載、再配布、改変物の配布、他作品への流用を禁止します。
 *
 * このプラグイン単体での販売・譲渡を禁止します。
 *
 * @help
 * ファイル名：ActorLinearExpMZ.js
 *
 * 対象の職業のメモ欄に、次を記入してください。
 *
 * <LinearExp>
 *
 * 現在レベルから次レベルまでの必要経験値：
 * 60 + 20 × 現在レベル
 *
 * 例：
 * Lv1 → Lv2：80
 * Lv2 → Lv3：100
 * Lv3 → Lv4：120
 *
 * タグのない職業は、従来の経験値計算を使用します。
 *
 * データベースの経験値曲線の表示は変更しません。
 * ゲーム実行中の必要経験値を変更します。
 */

(() => {
    "use strict";

    const BASE = 60;
    const PER_LEVEL = 20;

    const _expForLevel =
        Game_Actor.prototype.expForLevel;

    Game_Actor.prototype.expForLevel = function(level) {
        const classData = this.currentClass();

        if (!classData || !classData.meta.LinearExp) {
            return _expForLevel.call(this, level);
        }

        // 指定レベルに到達するまでの累計経験値
        const n = Math.max(0, Math.floor(level) - 1);

        return BASE * n
            + PER_LEVEL * n * (n + 1) / 2;
    };
})();