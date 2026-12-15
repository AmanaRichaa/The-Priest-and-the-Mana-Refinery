/*:
 * @target MZ
 * @plugindesc v1.0.0 SRPG戦闘中、アクターのリージョン3での停止を禁止します。
 *
 * @help
 * SRPG_ActorRegionNoStop_MZ.js
 *
 * ■概要
 * SRPG戦闘中、アクターがリージョン3を
 * 移動先として選択できなくなります。
 *
 * ■仕様
 * ・リージョン3は通過可能
 * ・リージョン3は停止禁止
 * ・リージョン3の青い移動範囲を非表示
 * ・自動行動、混乱状態のアクターも対象
 * ・敵は対象外
 * ・全マップ共通
 * ・SRPG戦闘外は対象外
 * ・通常の移動コストを維持
 * ・強制移動、引き寄せ、吹き飛ばしは対象外
 *
 * ■配置順
 * SRPG_core_MZ.js
 * SRPG_RangeControl_MZ.js
 * SRPG_AIControl_MZ.js
 * SRPG_MoveMethod_MZ.js
 * SRPG_EnemyRegionBlock_MZ.js
 * などの移動関連プラグインより下に配置してください。
 *
 * ■注意
 * リージョン3に初期配置することは推奨しません。
 *
 * 強制移動などでリージョン3にいる場合は、
 * 行動不能や操作不能を防ぐため、
 * 現在地のみ例外として扱います。
 *
 * ■設定変更
 * NO_STOP_REGION_ID = 3
 * の数字を変更することで対象リージョンを変更できます。
 *
 * ■使用する変数・スイッチ
 * ありません。
 *
 * ■プラグインコマンド
 * ありません。
 */

(() => {

    "use strict";

    // ==========================================
    // 設定
    // ==========================================

    // 停止禁止リージョンID
    const NO_STOP_REGION_ID = 3;

    // ==========================================
    // SRPG戦闘中か確認
    // ==========================================

    function isSrpgBattle() {

        return (
            $gameSystem &&
            typeof $gameSystem.isSRPGMode === "function" &&
            $gameSystem.isSRPGMode()
        );

    }

    // ==========================================
    // アクターイベントか確認
    // ==========================================

    function isActorEvent(event) {

        if (!event) {
            return false;
        }

        if (typeof event.eventId !== "function") {
            return false;
        }

        if (!isSrpgBattle()) {
            return false;
        }

        const unit =
            $gameSystem.EventToUnit(event.eventId());

        return !!(
            unit &&
            unit[0] === "actor" &&
            unit[1]
        );

    }

    // ==========================================
    // 停止禁止マスか確認
    // ==========================================

    function isNoStopRegion(x, y) {

        if (!$gameMap.isValid(x, y)) {
            return false;
        }

        return (
            $gameMap.regionId(x, y) ===
            NO_STOP_REGION_ID
        );

    }

    // ==========================================
    // 停止禁止判定
    // ==========================================

    function isBlockedDestination(event, x, y) {

        if (!isNoStopRegion(x, y)) {
            return false;
        }

        // 強制移動などで既に禁止マスにいる場合、
        // 現在地のみ例外として許可する。
        if (event.x === x && event.y === y) {
            return false;
        }

        return true;

    }

    // ==========================================
    // 移動可能リストから停止禁止マスを除外
    // ==========================================

    function removeNoStopTiles(event) {

        if (!$gameTemp) {
            return;
        }

        const list = $gameTemp.moveList();

        if (!Array.isArray(list)) {
            return;
        }

        let writeIndex = 0;

        for (let i = 0; i < list.length; i++) {

            const pos = list[i];

            // falseは移動可能マス
            // trueは攻撃射程マス

            if (
                pos &&
                pos[2] === false &&
                isBlockedDestination(
                    event,
                    pos[0],
                    pos[1]
                )
            ) {
                continue;
            }

            list[writeIndex] = pos;

            writeIndex++;

        }

        list.length = writeIndex;

    }

    // ==========================================
    // 移動範囲の計算
    // ==========================================

    const _Game_CharacterBase_makeMoveTable =
        Game_CharacterBase.prototype.makeMoveTable;

    if (
        typeof _Game_CharacterBase_makeMoveTable
        !== "function"
    ) {

        throw new Error(
            "SRPG_ActorRegionNoStop_MZ: " +
            "SRPGギア関連プラグインより下に配置してください。"
        );

    }

    Game_CharacterBase.prototype.makeMoveTable =
        function(x, y, move, route, tag) {

            // 元の移動処理を先に実行
            // 通行判定・移動コスト・経路を維持する

            const result =
                _Game_CharacterBase_makeMoveTable.apply(
                    this,
                    arguments
                );

            // アクターのみ処理
            if (isActorEvent(this)) {

                removeNoStopTiles(this);

            }

            return result;

        };

    // ==========================================
    // 自動行動・混乱時の移動先チェック
    // SRPG_AIControl_MZ対応
    // ==========================================

    if (
        typeof Game_Temp.prototype.setAIPos
        === "function"
    ) {

        const _Game_Temp_setAIPos =
            Game_Temp.prototype.setAIPos;

        Game_Temp.prototype.setAIPos = function(pos) {

            if (
                isSrpgBattle() &&
                pos &&
                Number.isFinite(pos.x) &&
                Number.isFinite(pos.y)
            ) {

                const event = this.activeEvent();

                if (
                    isActorEvent(event) &&
                    isBlockedDestination(
                        event,
                        pos.x,
                        pos.y
                    )
                ) {

                    // 独自のAI処理などで禁止マスが
                    // 選ばれた場合は現在地に留まる

                    return _Game_Temp_setAIPos.call(
                        this,
                        {
                            x: event.x,
                            y: event.y
                        }
                    );

                }

            }

            return _Game_Temp_setAIPos.apply(
                this,
                arguments
            );

        };

    }

})();