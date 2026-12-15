/*:
 * @target MZ
 * @plugindesc SRPGギア用リザルトシステム Part3：EXP付与・レベルアップ処理
 * @author
 *
 * @command OpenResultWithExp
 * @text EXP処理付きリザルト画面
 * @desc 戦闘で取得したEXPを付与してリザルト画面を開きます。
 *
 * @help
 * ============================================================================
 * SRPG Result System Part3
 * ============================================================================
 *
 * ■参加者
 *
 * 変数501～520に入っているアクターIDを取得します。
 * 0は参加者として扱いません。
 *
 * ============================================================================
 *
 * ■経験値
 *
 * アクターIDと変数番号を対応させます。
 *
 * アクターID 1  → 変数101
 * アクターID 2  → 変数102
 * アクターID 3  → 変数103
 * ...
 * アクターID 20 → 変数120
 *
 * ============================================================================
 *
 * ■その他
 *
 * 獲得金額 → 変数367
 * ターン数 → 変数3
 *
 * ============================================================================
 *
 * ■処理
 *
 * 1. 参加者取得
 * 2. EXP取得
 * 3. EXP付与前のステータス保存
 * 4. EXP付与
 * 5. EXP付与後のステータス保存
 * 6. リザルト画面表示
 * 7. リザルト終了時に獲得金額を所持金へ加算
 *
 * ============================================================================
 */

(() => {

    "use strict";


    // =========================================================================
    // プラグイン名
    // =========================================================================

    const pluginName =
        document.currentScript.src.match(
            /([^\/]+)\.js$/
        )[1];


    console.log(
        "[SRPG Result Part3] プラグイン読み込み:",
        pluginName
    );


    // =========================================================================
    // 設定
    // =========================================================================

    const PARTICIPANT_VAR_START = 501;
    const PARTICIPANT_VAR_END   = 520;

    const EXP_VAR_START = 101;

    const GOLD_VAR_ID = 367;

    const TURN_VAR_ID = 3;


    // =========================================================================
    // リザルト管理
    // =========================================================================

    const ResultPart3 = {

        _actors: [],

        _expData: {},

        _displayData: {},

        _gold: 0,

        _turns: 0,

        _processed: false,

        _goldReceived: false,


        // =====================================================================
        // 初期化
        // =====================================================================

        clear() {

            this._actors = [];

            this._expData = {};

            this._displayData = {};

            this._gold = 0;

            this._turns = 0;

            this._processed = false;

            this._goldReceived = false;
        },


        // =====================================================================
        // 参加者取得
        // =====================================================================

        readParticipants() {

            this._actors = [];


            for (
                let variableId = PARTICIPANT_VAR_START;
                variableId <= PARTICIPANT_VAR_END;
                variableId++
            ) {

                const actorId =
                    Number(
                        $gameVariables.value(variableId)
                    );


                // 0なら未参加
                if (
                    actorId <= 0
                ) {

                    continue;
                }


                // 存在しないアクターは無視
                const actor =
                    $gameActors.actor(actorId);


                if (!actor) {

                    console.warn(
                        "[SRPG Result Part3] " +
                        "存在しないアクターID:",
                        actorId
                    );

                    continue;
                }


                // 同じアクターが複数入っていた場合は1回だけ
                if (
                    this._actors.includes(actorId)
                ) {

                    continue;
                }


                this._actors.push(actorId);
            }


            console.log(
                "[SRPG Result Part3] 参加者:",
                this._actors
            );
        },


        // =====================================================================
        // EXP取得
        // =====================================================================

        readExp() {

            this._expData = {};


            for (
                const actorId of this._actors
            ) {

                const variableId =
                    EXP_VAR_START +
                    actorId -
                    1;


                let exp =
                    Number(
                        $gameVariables.value(
                            variableId
                        )
                    );


                if (
                    !Number.isFinite(exp)
                ) {

                    exp = 0;
                }


                exp =
                    Math.max(
                        0,
                        Math.floor(exp)
                    );


                this._expData[actorId] =
                    exp;


                console.log(
                    "[SRPG Result Part3] EXP取得:",
                    "ActorID =", actorId,
                    "Variable =", variableId,
                    "EXP =", exp
                );
            }
        },


        // =====================================================================
        // 金額取得
        // =====================================================================

        readGold() {

            let gold =
                Number(
                    $gameVariables.value(
                        GOLD_VAR_ID
                    )
                );


            if (
                !Number.isFinite(gold)
            ) {

                gold = 0;
            }


            this._gold =
                Math.max(
                    0,
                    Math.floor(gold)
                );


            console.log(
                "[SRPG Result Part3] 獲得金額:",
                this._gold
            );
        },


        // =====================================================================
        // ターン数取得
        // =====================================================================

        readTurns() {

            let turns =
                Number(
                    $gameVariables.value(
                        TURN_VAR_ID
                    )
                );


            if (
                !Number.isFinite(turns)
            ) {

                turns = 0;
            }


            this._turns =
                Math.max(
                    0,
                    Math.floor(turns)
                );


            console.log(
                "[SRPG Result Part3] ターン数:",
                this._turns
            );
        },


        // =====================================================================
        // ステータス取得
        // =====================================================================

        getStatus(actor) {

            return {

                // レベル
                level: actor.level,

                // 現在EXP
                exp: actor.currentExp(),

                // 次のレベルに必要な累積EXP
                nextExp:
                    actor.nextLevelExp(),

                // HP
                hp: actor.mhp,

                // MP
                mp: actor.mmp,

                // 攻撃力
                atk: actor.atk,

                // 防御力
                def: actor.def,

                // 魔法攻撃力
                mat: actor.mat,

                // 魔法防御力
                mdf: actor.mdf
            };
        },


        // =====================================================================
        // EXP付与前のデータ保存
        // =====================================================================

        saveBeforeData() {

            this._displayData = {};


            for (
                const actorId of this._actors
            ) {

                const actor =
                    $gameActors.actor(actorId);


                if (!actor) {
                    continue;
                }


                this._displayData[actorId] = {

                    before:
                        this.getStatus(actor),

                    after:
                        null,

                    exp:
                        this._expData[actorId] || 0
                };
            }


            console.log(
                "[SRPG Result Part3] " +
                "EXP付与前データを保存しました。"
            );
        },


        // =====================================================================
        // EXP付与
        // =====================================================================

        giveExp() {

            for (
                const actorId of this._actors
            ) {

                const actor =
                    $gameActors.actor(actorId);


                if (!actor) {
                    continue;
                }


                const exp =
                    this._expData[actorId] || 0;


                console.log(
                    "[SRPG Result Part3] EXP付与:",
                    actor.name(),
                    exp
                );


                // -------------------------------------------------------------
                // EXPを付与
                // -------------------------------------------------------------

                if (
                    exp > 0
                ) {

                    const newExp =
                        actor.currentExp() +
                        exp;


                    actor.changeExp(
                        newExp,
                        false
                    );
                }


                // -------------------------------------------------------------
                // ステータス更新
                // -------------------------------------------------------------

                actor.refresh();


                // -------------------------------------------------------------
                // EXP付与後
                // -------------------------------------------------------------

                this._displayData[actorId].after =
                    this.getStatus(actor);


                console.log(
                    "[SRPG Result Part3] EXP付与後:",
                    actor.name(),
                    this._displayData[actorId]
                );
            }
        },


        // =====================================================================
        // Part2へデータを渡す
        // =====================================================================

        sendDisplayData() {

            if (
                !window.SRPG_ResultDisplayData
            ) {

                console.error(
                    "[SRPG Result Part3] " +
                    "SRPG_ResultDisplayDataが見つかりません。"
                );

                return false;
            }


            SRPG_ResultDisplayData.clear();


            for (
                const actorId of this._actors
            ) {

                const data =
                    this._displayData[actorId];


                if (
                    !data ||
                    !data.after
                ) {

                    continue;
                }


                const before =
                    data.before;

                const after =
                    data.after;

                SRPG_ResultDisplayData.setActorData(
                    actorId,
                    {

                        // ============================================================
                        // 今回獲得したEXP
                        // ============================================================

                        exp:
                            data.exp,


                        // ============================================================
                        // EXP付与前後
                        // ============================================================

                        currentExp: {

                            before:
                                before.exp,

                            after:
                                after.exp
                        },


                        nextExp: {

                            before:
                                before.nextExp,

                            after:
                                after.nextExp
                        },


                        // ============================================================
                        // レベル
                        // ============================================================

                        level: {

                            before:
                                before.level,

                            after:
                                after.level
                        },


                        // ============================================================
                        // ステータス
                        // ============================================================

                        hp: {

                            before:
                                before.hp,

                            after:
                                after.hp
                        },


                        mp: {

                            before:
                                before.mp,

                            after:
                                after.mp
                        },


                        atk: {

                            before:
                                before.atk,

                            after:
                                after.atk
                        },


                        def: {

                            before:
                                before.def,

                            after:
                                after.def
                        },


                        mat: {

                            before:
                                before.mat,

                            after:
                                after.mat
                        },


                        mdf: {

                            before:
                                before.mdf,

                            after:
                                after.mdf
                        }
                    }
                );                    


                
            }

            SRPG_ResultDisplayData.setGold(
                this._gold
            );

            SRPG_ResultDisplayData.setTurns(
                this._turns
            );


            console.log(
                "[SRPG Result Part3] " +
                "金額・ターン数をPart2へ送信しました。"
            );


            console.log(
                "[SRPG Result Part3] " +
                "表示データをPart2へ送信しました。"
            );

            return true;


        },


        // =====================================================================
        // EXP変数を0にする
        // =====================================================================

        clearExpVariables() {

            for (
                const actorId of this._actors
            ) {

                const variableId =
                    EXP_VAR_START +
                    actorId -
                    1;


                $gameVariables.setValue(
                    variableId,
                    0
                );
            }


            console.log(
                "[SRPG Result Part3] " +
                "EXP変数を消去しました。"
            );
        },


        // =====================================================================
        // メイン処理
        // =====================================================================

        process() {

            this.clear();


            console.log(
                "[SRPG Result Part3] ======================="
            );

            console.log(
                "[SRPG Result Part3] リザルト処理開始"
            );


            // -------------------------------------------------------------
            // 参加者
            // -------------------------------------------------------------

            this.readParticipants();


            // -------------------------------------------------------------
            // EXP
            // -------------------------------------------------------------

            this.readExp();


            // -------------------------------------------------------------
            // 金額
            // -------------------------------------------------------------

            this.readGold();


            // -------------------------------------------------------------
            // ターン数
            // -------------------------------------------------------------

            this.readTurns();


            // -------------------------------------------------------------
            // EXP付与前の値を保存
            // -------------------------------------------------------------

            this.saveBeforeData();


            // -------------------------------------------------------------
            // EXP付与
            // -------------------------------------------------------------

            this.giveExp();


            // -------------------------------------------------------------
            // Part2へ表示データを送る
            // -------------------------------------------------------------

            this.sendDisplayData();


            // -------------------------------------------------------------
            // EXP変数をクリア
            // -------------------------------------------------------------

            this.clearExpVariables();


            // -------------------------------------------------------------
            // 処理完了
            // -------------------------------------------------------------

            this._processed = true;


            console.log(
                "[SRPG Result Part3] リザルト処理完了"
            );

            console.log(
                "[SRPG Result Part3] ======================="
            );
        },


        // =====================================================================
        // 参加者取得
        // =====================================================================

        actors() {

            return this._actors.slice();
        },


        // =====================================================================
        // 金額
        // =====================================================================

        gold() {

            return this._gold;
        },


        // =====================================================================
        // ターン
        // =====================================================================

        turns() {

            return this._turns;
        },


        // =====================================================================
        // EXP
        // =====================================================================

        exp(actorId) {

            return this._expData[actorId] || 0;
        },


        // =====================================================================
        // 処理済み
        // =====================================================================

        processed() {

            return this._processed;
        },


        // =====================================================================
        // 金額を所持金へ加算
        // =====================================================================

        receiveGold() {

            if (
                !this._processed
            ) {

                return;
            }


            if (
                this._goldReceived
            ) {

                return;
            }


            if (
                this._gold <= 0
            ) {

                this._goldReceived = true;

                return;
            }


            $gameParty.gainGold(
                this._gold
            );


            console.log(
                "[SRPG Result Part3] " +
                "所持金へ加算:",
                this._gold
            );


            this._goldReceived = true;
        }
    };


    // =========================================================================
    // グローバル公開
    // =========================================================================

    window.SRPG_ResultPart3Manager =
        ResultPart3;


    // =========================================================================
    // Scene終了処理
    // =========================================================================

    const setupScenePatch = function() {

        if (
            !window.Scene_SRPG_Result
        ) {

            console.error(
                "[SRPG Result Part3] " +
                "Scene_SRPG_Resultが見つかりません。"
            );

            return;
        }


        const SceneClass =
            window.Scene_SRPG_Result;


        // -------------------------------------------------------------
        // 二重登録防止
        // -------------------------------------------------------------

        if (
            SceneClass.prototype._ResultPart3Patched
        ) {

            return;
        }


        SceneClass.prototype._ResultPart3Patched =
            true;


        const originalClose =
            SceneClass.prototype.closeResult;


        SceneClass.prototype.closeResult =
            function() {

                console.log(
                    "[SRPG Result Part3] " +
                    "リザルト終了"
                );


                // ---------------------------------------------------------
                // 獲得金額を実際の所持金へ
                // ---------------------------------------------------------

                ResultPart3.receiveGold();


                // ---------------------------------------------------------
                // 元の終了処理
                // ---------------------------------------------------------

                if (
                    originalClose
                ) {

                    originalClose.call(this);
                }
            };
    };


    // =========================================================================
    // プラグインコマンド
    // =========================================================================

    PluginManager.registerCommand(
        pluginName,
        "OpenResultWithExp",
        function() {

            console.log(
                "[SRPG Result Part3] " +
                "EXP処理付きリザルト画面 コマンド実行"
            );


            // -------------------------------------------------------------
            // Part2確認
            // -------------------------------------------------------------

            if (
                !window.Scene_SRPG_Result
            ) {

                console.error(
                    "[SRPG Result Part3] " +
                    "Scene_SRPG_Resultが見つかりません。"
                );

                return;
            }


            // -------------------------------------------------------------
            // Part2の表示データ確認
            // -------------------------------------------------------------

            if (
                !window.SRPG_ResultDisplayData
            ) {

                console.error(
                    "[SRPG Result Part3] " +
                    "SRPG_ResultDisplayDataが見つかりません。"
                );

                return;
            }


            // -------------------------------------------------------------
            // Scene終了処理
            // -------------------------------------------------------------

            setupScenePatch();


            // -------------------------------------------------------------
            // EXPなどの処理
            // -------------------------------------------------------------

            ResultPart3.process();


            // -------------------------------------------------------------
            // リザルト画面を開く
            // -------------------------------------------------------------

            console.log(
                "[SRPG Result Part3] " +
                "リザルト画面を開きます。"
            );


            SceneManager.push(
                window.Scene_SRPG_Result
            );
        }
    );

})();