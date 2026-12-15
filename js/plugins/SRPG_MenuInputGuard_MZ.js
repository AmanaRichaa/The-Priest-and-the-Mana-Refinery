/*:
 * @target MZ
 * @plugindesc SRPG：ターン終了予約・メニュー復帰時の長押しによる誤操作を防止 v1.0
 * @base SRPG_core_MZ
 * @orderAfter SRPG_core_MZ
 * @help
 * SRPG_core_MZ、SRPG_MouseOperation_MZ、SRPG_UX_Windows_MZ、
 * fullscreanなど、SRPG・入力関連プラグインより下に配置してください。
 *
 * ・ターン終了予約中からマップ入力を禁止します。
 * ・マップ復帰時に押されているタッチ／決定キーは、離すまで無効です。
 * ・敵／自動行動ターン、通常イベント、文章表示中のマップ入力を禁止します。
 * ・禁止中に押された入力も、離すまでマップ操作に引き継ぎません。
 * ・文章送り、選択肢、イベント進行、敵AIは停止しません。
 * ・戦闘準備中、移動先／攻撃対象選択中の通常操作は維持します。
 *
 * コマンド・パラメータはありません。
 * 以前のprocessMapTouchだけを制限する追加コードは削除してください。
 * 既に開けなくなった画面の復旧ではなく、誤操作の予防用です。
 */

(() => {
    "use strict";

    function isSrpg() {
        return $gameSystem && $gameSystem.isSRPGMode();
    }

    function isHeld() {
        return TouchInput.isPressed() || Input.isPressed("ok");
    }

    // ターンが切り替わる前の「終了予約中」も対象にする。
    function isBusy() {
        const phase = $gameSystem.isBattlePhase();
        return $gameTemp.isTurnEndFlag() ||
            $gameMap.isEventRunning() || $gameMessage.isBusy() ||
            (phase !== "actor_phase" && phase !== "battle_prepare");
    }

    function isBlocked() {
        if (!isSrpg()) return false;
        const scene = SceneManager._scene;
        return isBusy() || (scene instanceof Scene_Map &&
            (scene._srpgGuardWaitRelease || scene._srpgGuardBlockFrame));
    }

    function clearMapTouch(scene) {
        scene._touchCount = 0;
        $gameTemp.clearDestination();
    }

    // メニュー等からマップへ戻った時点で、長押しを捕まえる。
    const _start = Scene_Map.prototype.start;
    Scene_Map.prototype.start = function() {
        _start.apply(this, arguments);
        this._srpgGuardWaitRelease = !!(isSrpg() && isHeld());
        this._srpgGuardBlockFrame = this._srpgGuardWaitRelease;
        if (isBlocked()) clearMapTouch(this);
    };

    const _update = Scene_Map.prototype.update;
    Scene_Map.prototype.update = function() {
        if (isSrpg()) {
            if (isBusy() && isHeld()) this._srpgGuardWaitRelease = true;
            // 離したフレームも遮断し、次の更新から再開する。
            this._srpgGuardBlockFrame = !!this._srpgGuardWaitRelease;
            if (this._srpgGuardWaitRelease && !isHeld()) {
                this._srpgGuardWaitRelease = false;
            }
            if (isBlocked()) clearMapTouch(this);
        } else {
            this._srpgGuardWaitRelease = false;
            this._srpgGuardBlockFrame = false;
        }
        // マップ更新自体は止めない。敵AI・イベントは通常進行する。
        _update.apply(this, arguments);
    };

    const _processMapTouch = Scene_Map.prototype.processMapTouch;
    Scene_Map.prototype.processMapTouch = function() {
        if (isBlocked()) {
            clearMapTouch(this);
            return;
        }
        return _processMapTouch.apply(this, arguments);
    };

    // 既に残っているタッチ移動先や決定キーからの選択も防ぐ。
    const _triggerAction = Game_Player.prototype.triggerAction;
    Game_Player.prototype.triggerAction = function() {
        if (isBlocked()) return false;
        return _triggerAction.apply(this, arguments);
    };

    const _startMapEvent = Game_Player.prototype.startMapEvent;
    Game_Player.prototype.startMapEvent = function() {
        if (isBlocked()) return;
        return _startMapEvent.apply(this, arguments);
    };
})();