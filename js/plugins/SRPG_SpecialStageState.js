/*:
 * @target MZ
 * @plugindesc SRPG Gear用 特殊段階ステート管理 Part2 修正版
 * @author kikihato
 *
 * @help
 * ============================================================================
 * SRPG_SpecialStageState
 * ============================================================================
 *
 * 特殊段階ステートを管理します。
 *
 * 例:
 *
 * 40
 * ↓
 * 41
 * ↓
 * 42
 * ↓
 * 43
 *
 * 43は最終状態です。
 *
 * ============================================================================
 * 【解除可能スキル】
 *
 * 解除したいスキルのメモ欄に、
 *
 * <SpecialStateRelease>
 *
 * と記述してください。
 *
 * このスキルを「他の味方」が特殊ステートを持つ味方に使用した場合、
 * 特殊ステートを解除できます。
 *
 * ============================================================================
 * 【特定ステートだけ解除】
 *
 * <SpecialStateRelease:40,41>
 *
 * とすると、40と41だけ解除できます。
 *
 * ============================================================================
 * 【解除条件】
 *
 * 使用者が味方
 * 対象が味方
 * 使用者と対象が別キャラクター
 * スキルに解除タグがある
 * スキルが命中している
 *
 * 上記を満たした場合に解除します。
 *
 * ============================================================================
 * 【最終状態】
 *
 * finalStateで指定したステートは解除できません。
 *
 * ============================================================================
 */

(function() {

    "use strict";


    // =========================================================================
    // 設定
    // =========================================================================

    var SPECIAL_STATE_GROUPS = [

        {
            states: [129, 130],
            finalState: 131,
            turn: 3
        }

    ];

    // =========================================================================
    // 全マップ共通：ステート進行を停止する座標
    // =========================================================================

    var STOP_POSITIONS = [
        { x: 9,  y: 5 },
        { x: 15, y: 5 },
        { x: 21, y: 5 },
        { x: 33, y: 5 },
        { x: 39, y: 5 },
        { x: 45, y: 5 },

        { x: 9,  y: 19 },
        { x: 15, y: 19 },
        { x: 21, y: 19 },
        { x: 33, y: 19 },
        { x: 39, y: 19 },
        { x: 45, y: 19 },

        { x: 21, y: 33 },
        { x: 27, y: 33 },
        { x: 33, y: 33 }
    ];

    // =========================================================================
    // バトラーに対応するSRPGイベントを取得
    // =========================================================================

    function findSrpgEventByBattler(
        battler
    ) {

        if (
            !battler ||
            !$gameMap ||
            !$gameSystem
        ) {
            return null;
        }

        var events =
            $gameMap.events();

        for (
            var i = 0;
            i < events.length;
            i++
        ) {

            var event =
                events[i];

            if (
                !event ||
                event.isErased()
            ) {
                continue;
            }

            var unit =
                $gameSystem.EventToUnit(
                    event.eventId()
                );

            if (!unit) {
                continue;
            }

            if (unit[1] === battler) {
                return event;
            }

        }

        return null;

    }


    // =========================================================================
    // 全マップ共通の指定地点にいるか判定
    // =========================================================================

    function isBattlerOnStopPosition(
        battler
    ) {

        if (
            !battler ||
            !$gameMap ||
            !$gameSystem
        ) {
            return false;
        }

        /*
        * バトラーに対応するSRPGイベントを取得
        */
        var event =
            findSrpgEventByBattler(
                battler
            );

        if (!event) {
            return false;
        }

        /*
        * 共通座標のいずれかと一致するか
        */
        for (
            var i = 0;
            i < STOP_POSITIONS.length;
            i++
        ) {

            var position =
                STOP_POSITIONS[i];

            if (
                event.x === position.x &&
                event.y === position.y
            ) {

                return true;

            }

        }

        return false;

    }  

    // =========================================================================
    // 解除時の演出設定
    // =========================================================================

    // 解除時に対象へ再生するアニメーションID
    // 0にするとアニメーションなし
    var RELEASE_ANIMATION_ID = 31;

    // 解除時に実行するコモンイベントID
    // 0にするとコモンイベントなし
    var RELEASE_COMMON_EVENT_ID = 291;    


    // =========================================================================
    // 特殊ステートのグループを取得
    // =========================================================================

    function getStateGroup(stateId) {

        for (var i = 0; i < SPECIAL_STATE_GROUPS.length; i++) {

            var group = SPECIAL_STATE_GROUPS[i];

            if (group.states.indexOf(stateId) >= 0) {
                return group;
            }

            if (group.finalState === stateId) {
                return group;
            }
        }

        return null;
    }


    // =========================================================================
    // 特殊ステート判定
    // =========================================================================

    function isSpecialState(stateId) {

        return getStateGroup(stateId) !== null;

    }


    // =========================================================================
    // 最終状態判定
    // =========================================================================

    function isFinalState(stateId) {

        var group = getStateGroup(stateId);

        if (!group) {
            return false;
        }

        return group.finalState === stateId;

    }


    // =========================================================================
    // 内部データ準備
    // =========================================================================

    function setupTurnData(battler) {

        if (!battler._specialStageTurns) {
            battler._specialStageTurns = {};
        }

    }


    // =========================================================================
    // ステート付与
    // =========================================================================

    var _addNewState =
        Game_BattlerBase.prototype.addNewState;

    Game_BattlerBase.prototype.addNewState = function(stateId) {

        _addNewState.call(this, stateId);

        // 特殊ステート、または142・77・126なら解除対象
        if (
            !isSpecialState(stateId) &&
            ![142, 77, 126].includes(stateId)
        ) {
            return false;
        }

        setupTurnData(this);

        var group =
            getStateGroup(stateId);

        if (!group) {
            return;
        }

        /*
         * 最終状態にはターンを設定しない
         */
        if (group.finalState === stateId) {

            delete this._specialStageTurns[stateId];

            return;
        }

        /*
         * 指定ターンを設定
         */
        this._specialStageTurns[stateId] =
            group.turn;

    };


    // =========================================================================
    // 特殊ステートの通常解除を禁止
    // =========================================================================

    var _removeState =
        Game_BattlerBase.prototype.removeState;

    Game_BattlerBase.prototype.removeState = function(stateId) {

        /*
         * 特殊ステート
         */
        if (isSpecialState(stateId)) {

            /*
             * 最終状態
             */
            if (isFinalState(stateId)) {

                console.log(
                    "特殊ステート解除拒否：最終状態",
                    stateId
                );

                return;
            }

            /*
             * 通常解除拒否
             */
            console.log(
                "特殊ステート通常解除拒否",
                stateId
            );

            return;
        }

        /*
         * 通常ステート
         */
        _removeState.call(
            this,
            stateId
        );

    };


    // =========================================================================
    // 特殊ステートを内部的に解除
    // =========================================================================

    function eraseSpecialState(
        battler,
        stateId
    ) {

        if (!battler) {
            return false;
        }

        if (!battler.isStateAffected(stateId)) {
            return false;
        }

        // 戦闘不能ステートは解除対象外
        if (stateId === battler.deathStateId()) {
            return false;
        }

        /*
         * 最終状態は禁止
         */
        if (isFinalState(stateId)) {
            return false;
        }

        /*
         * MZ本来のeraseStateを使用
         *
         * removeStateを経由しないので、
         * 特殊ステート解除禁止処理を回避できます。
         */
        
        battler.eraseState(stateId);

        setupTurnData(battler);

        delete battler._specialStageTurns[stateId];

        battler.refresh();

        // =========================================================================
        // 解除時アニメーション
        // =========================================================================

        if (RELEASE_ANIMATION_ID > 0) {

            if (
                battler.startAnimation &&
                battler.isAlive &&
                battler.isAlive()
            ) {

                battler.startAnimation(
                    RELEASE_ANIMATION_ID,
                    false,
                    0
                );

            }

        }

        // =========================================================================
        // 解除時コモンイベント
        // =========================================================================

        if (RELEASE_COMMON_EVENT_ID > 0) {

            $gameTemp.reserveCommonEvent(
                RELEASE_COMMON_EVENT_ID
            );

        }        


        console.log(
            "特殊ステート解除:",
            stateId
        );

        return true;
    }


    // =========================================================================
    // 次の段階へ進める
    // =========================================================================

    function advanceState(
        battler,
        stateId
    ) {

        var group =
            getStateGroup(stateId);

        if (!group) {
            return;
        }

        /*
         * 最終状態なら終了
         */
        if (isFinalState(stateId)) {
            return;
        }

        var index =
            group.states.indexOf(stateId);

        if (index < 0) {
            return;
        }

        var nextStateId;


        /*
         * 次の段階
         */
        if (
            index + 1 <
            group.states.length
        ) {

            nextStateId =
                group.states[index + 1];

        } else {

            /*
             * 最終状態
             */
            nextStateId =
                group.finalState;

        }


        /*
         * 現在のステートを直接消す
         */
        battler.eraseState(
            stateId
        );

        /*
        * 最終段階のみ通常のステート付与処理を使用
        */
        if (nextStateId === group.finalState) {

            battler.addState(nextStateId);

            // 付与できなかった場合は従来の直接付与
            if (!battler.isStateAffected(nextStateId)) {
                battler.addNewState(nextStateId);
                battler.resetStateCounts(nextStateId);
            }

        } else {

            // 途中段階は従来どおり
            battler.addNewState(nextStateId);

        }        



        /*
         * ターン情報を更新
         */
        setupTurnData(battler);

        delete battler._specialStageTurns[
            stateId
        ];


        /*
         * 最終状態
         */
        if (
            nextStateId ===
            group.finalState
        ) {

            delete battler._specialStageTurns[
                nextStateId
            ];

        } else {

            battler._specialStageTurns[
                nextStateId
            ] = group.turn;

        }


        /*
         * ステータス更新
         */
        battler.refresh();


        /*
         * 段階上昇時のアニメーション
         */
        if (battler.isStateAffected(nextStateId)) {

            var event =
                findSrpgEventByBattler(battler);

            if (event && !event.isErased()) {

                $gameTemp.requestAnimation(
                    [event],
                    106
                );

            }

        }


        /*
         * デバッグログ
         */
        console.log(
            "特殊ステート段階上昇:",
            stateId,
            "->",
            nextStateId
        );

    }


    // =========================================================================
    // ターン更新
    // =========================================================================

    function updateSpecialStageTurns(
        battler
    ) {

        if (!battler) {
            return;
        }

        /*
        * 特殊ステート用のターンデータがない
        */
        if (!battler._specialStageTurns) {
            return;
        }

        /*
        * 管理対象のステートIDを取得
        */
        var stateIds =
            Object.keys(
                battler._specialStageTurns
            );

        /*
        * ステート128～130を管理していない場合は終了
        *
        * 座標検索より先に確認することで、
        * 不要な全イベント検索を防ぎます。
        */
        if (stateIds.length === 0) {
            return;
        }

        /*
        * 本人が指定地点にいる間は、
        * ステート進行カウントを停止する
        */
        if (
            isBattlerOnStopPosition(
                battler
            )
        ) {

            console.log(
                "指定地点のため特殊ステート進行停止:",
                battler.name()
            );

            return;
        }

        for (
            var i = 0;
            i < stateIds.length;
            i++
        ) {

            var stateId =
                Number(
                    stateIds[i]
                );

            /*
            * ステートが存在しない場合は、
            * 残っている管理データを削除
            */
            if (
                !battler.isStateAffected(
                    stateId
                )
            ) {

                delete battler._specialStageTurns[
                    stateId
                ];

                continue;
            }

            /*
            * 最終状態は進行させない
            */
            if (
                isFinalState(
                    stateId
                )
            ) {
                continue;
            }

            /*
            * 残りターンを1減らす
            */
            var remaining =
                battler._specialStageTurns[
                    stateId
                ];

            remaining -= 1;

            /*
            * まだターンが残っている
            */
            if (remaining > 0) {

                battler._specialStageTurns[
                    stateId
                ] = remaining;

                console.log(
                    "特殊ステート残りターン:",
                    stateId,
                    remaining
                );

                continue;
            }

            /*
            * 次段階へ進める
            */
            advanceState(
                battler,
                stateId
            );

        }

    }


    // =========================================================================
    // アクターターン開始時の段階進行
    // 敵ターン終了後にだけ1回実行する
    // =========================================================================

    function updateAllDeployedActorsSpecialStageTurns() {

        if (!$gameMap || !$gameSystem) {
            return;
        }

        var events = $gameMap.events();
        var processedBattlers = [];

        for (var i = 0; i < events.length; i++) {

            var event = events[i];

            if (!event || event.isErased()) {
                continue;
            }

            var unit =
                $gameSystem.EventToUnit(
                    event.eventId()
                );

            if (!unit) {
                continue;
            }

            /*
            * SRPGギアのアクターユニットだけを対象にする
            */
            if (unit[0] !== "actor") {
                continue;
            }

            var battler = unit[1];

            if (
                !battler ||
                !battler.isActor ||
                !battler.isActor()
            ) {
                continue;
            }

            /*
            * 同じアクターの重複処理を防止
            */
            if (
                processedBattlers.indexOf(
                    battler
                ) >= 0
            ) {
                continue;
            }

            processedBattlers.push(
                battler
            );

            /*
            * ステート128～130の残りターンを更新
            */
            updateSpecialStageTurns(
                battler
            );

        }

    }


    // =========================================================================
    // SRPGフェーズ切り替え監視
    // =========================================================================

    var _setBattlePhase =
        Game_System.prototype.setBattlePhase;

    Game_System.prototype.setBattlePhase =
        function(phase) {

            /*
            * 切り替え前のフェーズを保存
            */
            var previousPhase =
                this.isBattlePhase
                    ? this.isBattlePhase()
                    : null;

            /*
            * SRPGギア本来のフェーズ変更
            */
            _setBattlePhase.call(
                this,
                phase
            );

            /*
            * 敵フェーズからアクターフェーズに
            * 切り替わった瞬間だけ実行
            */
            if (
                previousPhase === "enemy_phase" &&
                phase === "actor_phase"
            ) {

                updateAllDeployedActorsSpecialStageTurns();

            }

        };


    // =========================================================================
    // 解除タグ取得
    // =========================================================================

    function getReleaseStateIds(
        item
    ) {

        if (!item) {
            return undefined;
        }

        var note =
            item.note || "";


        /*
         * 全特殊ステート解除
         */
        if (
            /<SpecialStateRelease>/i.test(
                note
            )
        ) {

            return null;
        }


        /*
         * 特定ステート解除
         */
        var match =
            note.match(
                /<SpecialStateRelease\s*:\s*([^>]+)>/i
            );


        if (!match) {
            return undefined;
        }


        return match[1]
            .split(",")
            .map(function(text) {

                return Number(
                    text.trim()
                );

            })
            .filter(function(id) {

                return id > 0;

            });

    }


    // =========================================================================
    // 他の味方による解除判定
    // =========================================================================

    function canReleaseByAlly(
        subject,
        target
    ) {

        if (!subject) {
            return false;
        }

        if (!target) {
            return false;
        }


        /*
         * 自分自身は禁止
         */
        if (subject === target) {

            console.log(
                "特殊ステート解除不可：自分自身"
            );

            return false;
        }


        /*
         * 使用者が味方
         */
        if (
            !subject.isActor ||
            !subject.isActor()
        ) {

            console.log(
                "特殊ステート解除不可：使用者が味方ではない"
            );

            return false;
        }


        /*
         * 対象が味方
         */
        if (
            !target.isActor ||
            !target.isActor()
        ) {

            console.log(
                "特殊ステート解除不可：対象が味方ではない"
            );

            return false;
        }


        return true;

    }


    // =========================================================================
    // スキル使用時の解除処理
    // =========================================================================

    var _apply =
        Game_Action.prototype.apply;

    Game_Action.prototype.apply =
        function(target) {

            /*
             * 通常のスキル処理
             */
            _apply.call(
                this,
                target
            );


            var subject =
                this.subject();

            var item =
                this.item();


            if (
                !subject ||
                !target ||
                !item
            ) {

                return;
            }


            /*
             * 解除タグ確認
             */
            var releaseStateIds =
                getReleaseStateIds(
                    item
                );


            /*
             * 解除タグなし
             */
            if (
                releaseStateIds === undefined
            ) {

                return;
            }


            /*
             * 味方同士か確認
             */
            if (
                !canReleaseByAlly(
                    subject,
                    target
                )
            ) {

                return;
            }


            /*
             * 命中確認
             */
            if (
                target.result &&
                target.result().isHit &&
                !target.result().isHit()
            ) {

                console.log(
                    "特殊ステート解除不可：命中していない"
                );

                return;
            }


            /*
             * 現在のステートを取得
             */
            var states =
                target.states();


            for (
                var i = 0;
                i < states.length;
                i++
            ) {

                var state =
                    states[i];

                var stateId =
                    state.id;

                // 数字の指定がない場合は、登録済みの特殊ステートのみ対象
                // 数字の指定がある場合は、未登録ステートも対象
                if (
                    releaseStateIds === null &&
                    !isSpecialState(stateId)
                ) {
                    continue;
                }


                /*
                 * 最終状態
                 */
                if (
                    isFinalState(
                        stateId
                    )
                ) {

                    console.log(
                        "最終状態のため解除不可:",
                        stateId
                    );

                    continue;
                }


                /*
                 * 特定ステート指定
                 */
                if (
                    releaseStateIds !== null &&
                    releaseStateIds.indexOf(
                        stateId
                    ) < 0
                ) {

                    continue;
                }


                /*
                 * 解除
                 */
                eraseSpecialState(
                    target,
                    stateId
                );

            }

        };


    // =========================================================================
    // 初期化
    // =========================================================================

    var _initMembers =
        Game_BattlerBase.prototype.initMembers;

    Game_BattlerBase.prototype.initMembers =
        function() {

            _initMembers.call(this);

            this._specialStageTurns = {};

        };


    // =========================================================================
    // デバッグ用
    // =========================================================================

    window.SRPGSpecialStageState = {

        groups:
            SPECIAL_STATE_GROUPS,

        isSpecialState:
            isSpecialState,

        isFinalState:
            isFinalState,

        advanceState:
            advanceState,

        eraseSpecialState:
            eraseSpecialState,

        updateTurns:
            updateSpecialStageTurns

    };


})();