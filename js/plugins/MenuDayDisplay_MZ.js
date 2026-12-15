/*:
 * @target MZ
 * @plugindesc メインメニューの所持金欄を、変数617の日数表示に変更します。

 *
 * @help
 * メインメニューの所持金欄に
 * 「Day 変数617の値」を表示します。
 *
 * 例：変数617が7の場合 → Day 7
 *
 * 実際の所持金や、ショップの所持金表示は変更しません。
 * メニュー関連プラグインより下に配置してください。
 *
 * プラグインコマンドはありません。
 */

(() => {
    "use strict";

    const DAY_VARIABLE_ID = 617;

    const _Scene_Menu_createGoldWindow =
        Scene_Menu.prototype.createGoldWindow;

    Scene_Menu.prototype.createGoldWindow = function() {
        _Scene_Menu_createGoldWindow.call(this);

        const window = this._goldWindow;
        if (!window) return;

        // このメニューに作成されたウィンドウだけ表示を変更する。
        window.refresh = function() {
            this.contents.clear();
            this.resetFontSettings();
            this.contents.fontSize = 30; // 文字サイズ


            const day = $gameVariables.value(DAY_VARIABLE_ID);
            const text = `Day ${day}`;

            this.drawText(
                text,
                0,
                0,
                this.contentsWidth(),
                "center"
            );
        };

        window.refresh();
    };

    const _Scene_Menu_start = Scene_Menu.prototype.start;

    Scene_Menu.prototype.start = function() {
        _Scene_Menu_start.call(this);

        // メニュー表示時に最新の日数へ更新する。
        if (this._goldWindow) {
            this._goldWindow.refresh();
        }
    };
})();