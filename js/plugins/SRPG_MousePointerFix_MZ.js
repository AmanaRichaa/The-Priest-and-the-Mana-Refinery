/*:
 * @target MZ
 * @plugindesc マウス操作時のポインター消失防止 v1.1
 *
 * @base SRPG_MouseOperation_MZ
 * @orderAfter SRPG_MouseOperation_MZ
 *
 * @help
 * ■機能
 * マウス操作時にマウスポインターを表示します。
 *
 * SRPGギア内部の非表示判定には干渉せず、
 * マウスポインターの見た目のみを変更します。
 *
 * ■対応操作
 * ・マウス移動
 * ・左クリック
 * ・右クリック
 * ・ホイールスクロール
 *
 * ■導入位置
 * SRPG_MouseOperation_MZ.jsより下
 * プラグイン管理の最下部推奨
 *
 * ■プラグインコマンド
 * ありません。
 *
 * ■更新履歴
 * v1.1
 * ホイールによるアクター切り替えへの干渉を修正。
 *
 * ■利用規約
 * 商用利用・改変自由。
 */

(() => {
    "use strict";

    //========================================
    // マウス操作判定
    //========================================

    let mouseMode = false;

    //========================================
    // ポインター表示用CSS
    //========================================

    const style = document.createElement("style");

    style.textContent = `
        body.srpgMousePointerVisible,
        body.srpgMousePointerVisible canvas {
            cursor: default !important;
        }
    `;

    document.head.appendChild(style);

    //========================================
    // マウスポインター表示
    //========================================

    function showMousePointer() {

        if (mouseMode) return;

        mouseMode = true;

        document.body.classList.add(
            "srpgMousePointerVisible"
        );
    }

    //========================================
    // マウスポインター表示の強制を解除
    //========================================

    function resetMousePointer() {

        if (!mouseMode) return;

        mouseMode = false;

        document.body.classList.remove(
            "srpgMousePointerVisible"
        );
    }

    //========================================
    // マウス移動
    //========================================

    document.addEventListener(
        "mousemove",
        showMousePointer,
        true
    );

    //========================================
    // マウスクリック
    //========================================

    document.addEventListener(
        "mousedown",
        showMousePointer,
        true
    );

    //========================================
    // マウスホイール
    //========================================

    document.addEventListener(
        "wheel",
        showMousePointer,
        {
            capture: true,
            passive: true
        }
    );

    //========================================
    // キーボード操作
    //========================================

    document.addEventListener(
        "keydown",
        resetMousePointer,
        true
    );

    //========================================
    // タッチ操作
    //========================================

    document.addEventListener(
        "touchstart",
        resetMousePointer,
        {
            capture: true,
            passive: true
        }
    );

    //========================================
    // ゲームパッド操作
    //========================================

    const _Input_updateGamepadState =
        Input._updateGamepadState;

    Input._updateGamepadState = function(gamepad) {

        const oldState = (
            this._gamepadStates[gamepad.index] || []
        ).slice();

        _Input_updateGamepadState.call(this, gamepad);

        if (!mouseMode) return;

        const newState =
            this._gamepadStates[gamepad.index] || [];

        if (newState.some((pressed, index) =>
            pressed && !oldState[index]
        )) {
            resetMousePointer();
        }
    };

})();