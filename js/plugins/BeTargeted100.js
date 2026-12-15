/*:
 * @target MZ
 * @plugindesc SRPGギア：指定座標・ステート・敵IDに応じて狙われ率を100%にします
 * @author kikihato
 * 
 * @help
 *
 * 本プラグインは、本作品専用です。
 * 無断転載、再配布、改変物の配布、他作品への流用を禁止します。
 *
 * このプラグイン単体での販売・譲渡を禁止します。
 * 
 * ============================================================
 * ■概要
 * ============================================================
 *
 * 指定ステートが付いているアクターが指定座標にいる場合、
 * 対応する敵から見た狙われ率だけを100%に変更します。
 *
 * それ以外の敵に対しては、ステート本来の狙われ率が
 * そのまま使用されます。
 *
 * そのため、指定ステートの特徴で狙われ率を0%に設定すると、
 *
 * ・対応する敵から見た狙われ率：100%
 * ・それ以外の敵から見た狙われ率：0%
 *
 * となります。
 *
 * ============================================================
 * ■例
 * ============================================================
 *
 * 座標（9,4）にアクターがいる
 * 対応する変数201の値が1
 * アクターに指定ステートが付いている
 *
 * この場合、次の敵IDから見た狙われ率が100%になります。
 *
 * 1、51、101、151、201、251、301、351、401、451
 *
 * 指定座標から離れると、ステート本来の狙われ率0%に戻ります。
 *
 * ============================================================
 * ■敵IDの変換
 * ============================================================
 *
 * 敵IDは1～50に変換してから判定します。
 *
 * 1、51、101……451  → 1
 * 2、52、102……452  → 2
 * 50、100、150……500 → 50
 *
 * 変数201～215には1～50を入れてください。
 *
 * ============================================================
 * ■ステートの設定
 * ============================================================
 *
 * プラグイン内のTARGET_STATE_IDSに対象ステートIDを設定します。
 *
 * 例：
 *
 * const TARGET_STATE_IDS = [50];
 *
 * ステート50の特徴には、
 *
 * 特殊能力値 → 狙われ率 → 0%
 *
 * を設定してください。
 *
 * ============================================================
 * ■導入位置
 * ============================================================
 *
 * SRPG_core_MZ.jsなど、SRPGギア関連プラグインより
 * 下に配置してください。
 */

(() => {
    "use strict";

    // ============================================================
    // 設定
    // ============================================================

    /*
     * この特殊処理を適用するステートIDです。
     *
     * 例：
     * ステートID50を使用する場合
     *
     * const TARGET_STATE_IDS = [50];
     *
     * 複数指定する場合
     *
     * const TARGET_STATE_IDS = [50, 51, 52];
     */
    const TARGET_STATE_IDS = [
        502
    ];

    /*
     * 指定座標と対応する変数IDです。
     *
     * 現在判明している座標（9,4）と変数201のみ
     * 記載しています。
     *
     * 変数202～215を使用する場合は、
     * 実際の座標を追加してください。
     */
    const TARGET_POSITION_SETTINGS = [
        { x: 9,  y: 4,  variableId: 201 },
        { x: 15, y: 4,  variableId: 202 },
        { x: 21, y: 4,  variableId: 203 },
        { x: 33, y: 4,  variableId: 204 },
        { x: 39, y: 4,  variableId: 205 },
        { x: 45, y: 4,  variableId: 206 },

        { x: 9,  y: 18, variableId: 207 },
        { x: 15, y: 18, variableId: 208 },
        { x: 21, y: 18, variableId: 209 },
        { x: 33, y: 18, variableId: 210 },
        { x: 39, y: 18, variableId: 211 },
        { x: 45, y: 18, variableId: 212 },

        { x: 21, y: 32, variableId: 213 },
        { x: 27, y: 32, variableId: 214 },
        { x: 33, y: 32, variableId: 215 }      

        /*
         * 追加例：
         *
         * ,{ x: 12, y: 6, variableId: 202 }
         * ,{ x: 15, y: 8, variableId: 203 }
         */
    ];

    /*
     * true：
     * 敵と対象アクターが上下左右に隣接している場合のみ有効
     *
     * false：
     * 敵との距離に関係なく、指定座標にいれば有効
     */
    const REQUIRE_ADJACENT = true;

    /*
     * 条件成立時に返す狙われ率です。
     *
     * 1.0 = 100%
     */
    const MATCHED_TARGET_RATE = 1.0;

    /*
     * F8の開発者ツールに判定結果を表示するかどうかです。
     *
     * 動作確認中はtrueにできます。
     * 通常はfalseで構いません。
     */
    const DEBUG_LOG = false;

    // ============================================================
    // 共通処理
    // ============================================================

    function debugLog(...args) {
        if (DEBUG_LOG) {
            console.log("[SRPG個別狙われ率]", ...args);
        }
    }

    /**
     * 敵IDを1～50へ変換します。
     */
    function normalizeEnemyId(enemyId) {
        const id = Number(enemyId || 0);

        if (id <= 0) {
            return 0;
        }

        return ((id - 1) % 50) + 1;
    }

    /**
     * 対象アクターに指定ステートが付いているか確認します。
     */
    function hasTargetState(actor) {
        if (!actor) {
            return false;
        }

        if (typeof actor.isStateAffected !== "function") {
            return false;
        }

        return TARGET_STATE_IDS.some(stateId => {
            return actor.isStateAffected(stateId);
        });
    }

    /**
     * バトラーに対応するSRPGイベントを取得します。
     */
    function findEventByBattler(battler) {
        if (!battler) {
            return null;
        }

        if (typeof $gameMap === "undefined" || !$gameMap) {
            return null;
        }

        if (typeof $gameSystem === "undefined" || !$gameSystem) {
            return null;
        }

        if (typeof $gameSystem.EventToUnit !== "function") {
            return null;
        }

        const events = $gameMap.events();

        for (const event of events) {
            if (!event) {
                continue;
            }

            if (typeof event.isErased === "function" &&
                event.isErased()) {
                continue;
            }

            const unitData =
                $gameSystem.EventToUnit(event.eventId());

            if (!unitData || !unitData[1]) {
                continue;
            }

            if (unitData[1] === battler) {
                return event;
            }
        }

        return null;
    }

    /**
     * 現在行動中の敵と敵イベントを取得します。
     */
    function getActiveEnemyData() {
        if (typeof $gameTemp === "undefined" || !$gameTemp) {
            return null;
        }

        if (typeof $gameSystem === "undefined" || !$gameSystem) {
            return null;
        }

        if (typeof $gameTemp.activeEvent !== "function") {
            return null;
        }

        if (typeof $gameSystem.EventToUnit !== "function") {
            return null;
        }

        const activeEvent = $gameTemp.activeEvent();

        if (!activeEvent) {
            return null;
        }

        const unitData =
            $gameSystem.EventToUnit(activeEvent.eventId());

        if (!unitData) {
            return null;
        }

        /*
         * アクティブイベントが敵でなければ対象外です。
         */
        if (unitData[0] !== "enemy") {
            return null;
        }

        const enemy = unitData[1];

        if (!enemy) {
            return null;
        }

        if (typeof enemy.isEnemy !== "function" ||
            !enemy.isEnemy()) {
            return null;
        }

        if (typeof enemy.enemyId !== "function") {
            return null;
        }

        return {
            battler: enemy,
            event: activeEvent,
            originalEnemyId: enemy.enemyId(),
            normalizedEnemyId: normalizeEnemyId(enemy.enemyId())
        };
    }

    /**
     * 2つのイベントが上下左右に隣接しているか確認します。
     */
    function areEventsAdjacent(event1, event2) {
        if (!event1 || !event2) {
            return false;
        }

        if (typeof $gameMap === "undefined" || !$gameMap) {
            return false;
        }

        const dx = Math.abs(
            $gameMap.deltaX(event1.x, event2.x)
        );

        const dy = Math.abs(
            $gameMap.deltaY(event1.y, event2.y)
        );

        return dx + dy === 1;
    }

    /**
     * アクターが設定された指定座標にいるか確認します。
     *
     * 条件が一致した設定を返します。
     */
    function findMatchedPositionSetting(
        actorEvent,
        normalizedEnemyId
    ) {
        if (!actorEvent) {
            return null;
        }

        if (typeof $gameVariables === "undefined" ||
            !$gameVariables) {
            return null;
        }

        for (const setting of TARGET_POSITION_SETTINGS) {
            if (!setting) {
                continue;
            }

            const x = Number(setting.x);
            const y = Number(setting.y);
            const variableId =
                Number(setting.variableId || 0);

            if (variableId <= 0) {
                continue;
            }

            /*
             * アクターが指定座標にいるか確認します。
             */
            if (actorEvent.x !== x || actorEvent.y !== y) {
                continue;
            }

            /*
             * 変数201～215の値を取得します。
             */
            const variableEnemyId =
                Number($gameVariables.value(variableId) || 0);

            if (variableEnemyId <= 0) {
                continue;
            }

            /*
             * 敵IDと変数の値を照合します。
             */
            if (normalizedEnemyId !== variableEnemyId) {
                continue;
            }

            return setting;
        }

        return null;
    }

    /**
     * 個別狙われ率100%の条件を満たしているか判定します。
     */
    function shouldUseMatchedTargetRate(actor) {
        /*
         * アクター以外は対象外です。
         */
        if (!actor) {
            return false;
        }

        if (typeof actor.isActor !== "function" ||
            !actor.isActor()) {
            return false;
        }

        /*
         * 戦闘不能の場合は対象外です。
         */
        if (typeof actor.isAlive === "function" &&
            !actor.isAlive()) {
            return false;
        }

        /*
         * 指定ステートがなければ対象外です。
         */
        if (!hasTargetState(actor)) {
            return false;
        }

        /*
         * 現在行動中の敵を取得します。
         */
        const enemyData = getActiveEnemyData();

        if (!enemyData) {
            return false;
        }

        if (enemyData.normalizedEnemyId <= 0) {
            return false;
        }

        /*
         * アクターに対応するマップイベントを取得します。
         */
        const actorEvent = findEventByBattler(actor);

        if (!actorEvent) {
            return false;
        }

        /*
         * アクターの座標、変数、敵IDが一致するか確認します。
         */
        const matchedSetting = findMatchedPositionSetting(
            actorEvent,
            enemyData.normalizedEnemyId
        );

        if (!matchedSetting) {
            return false;
        }

        /*
         * 隣接必須の場合は、敵とアクターの距離を確認します。
         */
        if (REQUIRE_ADJACENT &&
            !areEventsAdjacent(enemyData.event, actorEvent)) {

            debugLog(
                "敵とアクターが隣接していません。",
                {
                    enemyId: enemyData.originalEnemyId,
                    normalizedEnemyId:
                        enemyData.normalizedEnemyId,
                    enemyX: enemyData.event.x,
                    enemyY: enemyData.event.y,
                    actorX: actorEvent.x,
                    actorY: actorEvent.y
                }
            );

            return false;
        }

        debugLog(
            "対応する敵に対して狙われ率100%を適用します。",
            {
                enemyId: enemyData.originalEnemyId,
                normalizedEnemyId:
                    enemyData.normalizedEnemyId,
                variableId: matchedSetting.variableId,
                actorId:
                    typeof actor.actorId === "function"
                        ? actor.actorId()
                        : 0,
                x: actorEvent.x,
                y: actorEvent.y
            }
        );

        return true;
    }

    // ============================================================
    // 狙われ率の個別変更
    // ============================================================

    /*
     * 特殊能力値の取得処理を拡張します。
     *
     * 特殊能力値0番が「狙われ率」です。
     *
     * 条件成立時だけ1.0、つまり100%を返します。
     * 条件不成立時は元の計算結果をそのまま返します。
     */
    const _Game_BattlerBase_sparam =
        Game_BattlerBase.prototype.sparam;

    Game_BattlerBase.prototype.sparam = function(sparamId) {
        const originalValue =
            _Game_BattlerBase_sparam.call(this, sparamId);

        /*
         * sparamId 0以外は元の値を返します。
         */
        if (sparamId !== 0) {
            return originalValue;
        }

        /*
         * 条件成立時は、ステート本来の0%を無視して
         * この敵に対してのみ100%を返します。
         */
        if (shouldUseMatchedTargetRate(this)) {
            return MATCHED_TARGET_RATE;
        }

        /*
         * 条件不成立時は、ステートを含む本来の
         * 狙われ率をそのまま使用します。
         */
        return originalValue;
    };

})();