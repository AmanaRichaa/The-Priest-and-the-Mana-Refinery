/*:
 * @target MZ
 * @plugindesc SRPGギア用リザルトシステム Part1：参加者・EXP・金額・ターン数の取得管理
 *
 * @help
 * ============================================================================
 * SRPG Result System - Part 1
 * ============================================================================
 *
 * SRPGギア用の戦闘リザルトシステムです。
 *
 * Part1では、戦闘終了時に既存の変数からリザルト情報を自動取得し、
 * 後続のリザルト画面で利用できるよう管理します。
 *
 * ----------------------------------------------------------------------------
 * ■ データ取得元
 * ----------------------------------------------------------------------------
 *
 * 【参加アクター】
 * 変数501～520
 *
 * ・変数501～520の値をアクターIDとして扱います。
 * ・値が0の場合は参加者として扱いません。
 * ・順番はアクターID順ではなく、変数501～520に入っている順番を維持します。
 *
 * 例：
 *
 * 変数501 = 7
 * 変数502 = 3
 * 変数503 = 0
 * 変数504 = 12
 *
 * ↓
 *
 * 参加者：
 * 7 → 3 → 12
 *
 * 【獲得EXP】
 * 変数101～120
 *
 * 変数101 = アクターID1の今回獲得EXP
 * 変数102 = アクターID2の今回獲得EXP
 * ...
 * 変数120 = アクターID20の今回獲得EXP
 *
 * 参加者がアクターID7の場合：
 *
 * 変数107の値を取得します。
 *
 * 【獲得金額】
 * 変数367
 *
 * 今回の戦闘で獲得した金額を取得します。
 *
 * 【ターン数】
 * 変数3
 *
 * 今回の戦闘にかかったターン数を取得します。
 *
 * ----------------------------------------------------------------------------
 * ■ Part1で行うこと
 * ----------------------------------------------------------------------------
 *
 * ・参加者取得
 * ・EXP取得
 * ・金額取得
 * ・ターン数取得
 * ・取得したデータの保存
 * ・デバッグ用データ表示
 *
 * ----------------------------------------------------------------------------
 * ■ 注意
 * ----------------------------------------------------------------------------
 *
 * Part1では、まだアクターへのEXP付与は行いません。
 *
 * 戦闘中に既存システムによって変数に保存されたEXPを、
 * リザルト開始時に読み込んで保存するだけです。
 *
 * 実際のEXP付与、レベルアップ、能力値変化の取得は
 * Part3で実装します。
 *
 * ============================================================================
 *
 * @param ActorVariableStart
 * @text 参加者変数開始番号
 * @desc 参加者を取得する変数の開始番号です。
 * @type variable
 * @default 501
 *
 * @param ActorVariableCount
 * @text 参加者変数数
 * @desc 参加者を取得する変数の数です。
 * @type number
 * @min 1
 * @default 20
 *
 * @param ExpVariableStart
 * @text EXP変数開始番号
 * @desc アクターID1のEXPを保存している変数番号です。
 * @type variable
 * @default 101
 *
 * @param GoldVariable
 * @text 獲得金額変数
 * @desc 今回の戦闘で獲得した金額を保存している変数です。
 * @type variable
 * @default 367
 *
 * @param TurnVariable
 * @text ターン数変数
 * @desc 今回の戦闘ターン数を保存している変数です。
 * @type variable
 * @default 3
 *
 * @command ReadResultData
 * @text リザルトデータ取得
 * @desc 現在の変数からリザルトデータを取得します。
 *
 * @command ClearResultData
 * @text リザルトデータ消去
 * @desc 保存しているリザルトデータを消去します。
 *
 * @command DebugResultData
 * @text リザルトデータ確認
 * @desc F8のコンソールに現在のリザルトデータを表示します。
 *
 * ============================================================================
 */

(() => {
    "use strict";

    const pluginName = document.currentScript.src.match(/([^\/]+)\.js$/)[1];

    // =========================================================================
    // パラメータ
    // =========================================================================

    const params = PluginManager.parameters(pluginName);

    const ACTOR_VARIABLE_START =
        Number(params["ActorVariableStart"] || 501);

    const ACTOR_VARIABLE_COUNT =
        Number(params["ActorVariableCount"] || 20);

    const EXP_VARIABLE_START =
        Number(params["ExpVariableStart"] || 101);

    const GOLD_VARIABLE_ID =
        Number(params["GoldVariable"] || 367);

    const TURN_VARIABLE_ID =
        Number(params["TurnVariable"] || 3);


    // =========================================================================
    // SRPG_ResultManager
    // =========================================================================

    /**
     * SRPGリザルト用データ管理クラス
     *
     * Part2、Part3からも利用します。
     */
    class SRPG_ResultManager {

        // ---------------------------------------------------------------------
        // データ初期化
        // ---------------------------------------------------------------------

        static clear() {

            this._data = {
                actors: [],
                exp: {},
                gold: 0,
                turns: 0
            };

            console.log("[SRPG Result] リザルトデータを消去しました。");
        }


        // ---------------------------------------------------------------------
        // リザルトデータ取得
        // ---------------------------------------------------------------------

        static readResultData() {

            // 念のため一度初期化
            this.clear();

            // -------------------------------------------------------------
            // ① 参加アクター取得
            // -------------------------------------------------------------

            for (let i = 0; i < ACTOR_VARIABLE_COUNT; i++) {

                const variableId =
                    ACTOR_VARIABLE_START + i;

                const actorId =
                    Number($gameVariables.value(variableId));

                // 0以下は不参加として扱う
                if (actorId <= 0) {
                    continue;
                }

                // 存在しないアクターIDは無視
                const actor = $gameActors.actor(actorId);

                if (!actor) {

                    console.warn(
                        "[SRPG Result] 存在しないアクターIDを検出しました：",
                        actorId,
                        "変数ID：",
                        variableId
                    );

                    continue;
                }

                // 重複登録防止
                if (!this._data.actors.includes(actorId)) {

                    this._data.actors.push(actorId);
                }
            }


            // -------------------------------------------------------------
            // ② 各アクターのEXP取得
            // -------------------------------------------------------------

            for (const actorId of this._data.actors) {

                /*
                 * アクターIDとEXP変数を対応させます。
                 *
                 * Actor ID 1
                 * → Variable 101
                 *
                 * Actor ID 2
                 * → Variable 102
                 *
                 * ...
                 *
                 * Actor ID 20
                 * → Variable 120
                 */

                const expVariableId =
                    EXP_VARIABLE_START + actorId - 1;

                const exp =
                    Number($gameVariables.value(expVariableId)) || 0;

                this._data.exp[actorId] = exp;
            }


            // -------------------------------------------------------------
            // ③ 獲得金額取得
            // -------------------------------------------------------------

            this._data.gold =
                Number($gameVariables.value(GOLD_VARIABLE_ID)) || 0;


            // -------------------------------------------------------------
            // ④ ターン数取得
            // -------------------------------------------------------------

            this._data.turns =
                Number($gameVariables.value(TURN_VARIABLE_ID)) || 0;


            // -------------------------------------------------------------
            // 取得完了
            // -------------------------------------------------------------

            console.log(
                "[SRPG Result] リザルトデータを取得しました。"
            );

            console.log(
                "[SRPG Result] 参加者：",
                this._data.actors
            );

            console.log(
                "[SRPG Result] EXP：",
                this._data.exp
            );

            console.log(
                "[SRPG Result] 獲得金額：",
                this._data.gold
            );

            console.log(
                "[SRPG Result] ターン数：",
                this._data.turns
            );
        }


        // =========================================================================
        // Getter
        // =========================================================================

        /**
         * リザルトデータ全体
         */
        static data() {

            return this._data;
        }


        /**
         * 参加アクターID一覧
         */
        static actors() {

            return this._data.actors;
        }


        /**
         * アクターごとのEXP
         */
        static exp(actorId) {

            return Number(this._data.exp[actorId] || 0);
        }


        /**
         * 獲得金額
         */
        static gold() {

            return this._data.gold;
        }


        /**
         * ターン数
         */
        static turns() {

            return this._data.turns;
        }


        /**
         * 指定アクターが参加者か
         */
        static isParticipant(actorId) {

            return this._data.actors.includes(actorId);
        }


        /**
         * 参加者数
         */
        static actorCount() {

            return this._data.actors.length;
        }


        // =========================================================================
        // デバッグ
        // =========================================================================

        static debug() {

            console.log(
                "=================================================="
            );

            console.log(
                "[SRPG Result] 現在のリザルトデータ"
            );

            console.log(
                "参加アクター：",
                this._data.actors
            );

            console.log(
                "------------------------------"
            );

            for (const actorId of this._data.actors) {

                const actor =
                    $gameActors.actor(actorId);

                console.log(
                    "アクターID：" + actorId,
                    "名前：" + (actor ? actor.name() : "不明"),
                    "EXP：" + this.exp(actorId)
                );
            }

            console.log(
                "------------------------------"
            );

            console.log(
                "獲得金額：",
                this._data.gold
            );

            console.log(
                "ターン数：",
                this._data.turns
            );

            console.log(
                "=================================================="
            );
        }
    }


    // =========================================================================
    // 初期化
    // =========================================================================

    SRPG_ResultManager.clear();


    // =========================================================================
    // Plugin Command
    // =========================================================================

    PluginManager.registerCommand(
        pluginName,
        "ReadResultData",
        function() {

            SRPG_ResultManager.readResultData();
        }
    );


    PluginManager.registerCommand(
        pluginName,
        "ClearResultData",
        function() {

            SRPG_ResultManager.clear();
        }
    );


    PluginManager.registerCommand(
        pluginName,
        "DebugResultData",
        function() {

            SRPG_ResultManager.debug();
        }
    );


    // =========================================================================
    // グローバル公開
    // =========================================================================
    //
    // Part2、Part3から利用するために公開します。
    //
    // =========================================================================

    window.SRPG_ResultManager =
        SRPG_ResultManager;


    // =========================================================================
    // セーブデータへの保存について
    // =========================================================================
    //
    // このリザルトデータは「今回の戦闘中だけ使用する一時データ」です。
    //
    // セーブデータに保存する必要はないため、
    // Game_Systemなどには追加していません。
    //
    // =========================================================================


})();