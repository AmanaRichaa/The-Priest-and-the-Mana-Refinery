/*:
 * @target MZ
 * @plugindesc SRPGギア：指定座標にいるアクターを対応する敵から必ず狙わせます

 *
 * @help
 * ============================================================
 * ■機能
 * ============================================================
 *
 * 指定座標にアクターがいる場合、その座標に対応する
 * 変数201～215の敵IDから必ず狙われるようにします。
 *
 * 例：
 *
 * 座標（9,4）  → 変数201
 * 座標（12,6） → 変数202
 *
 * 変数201の値が「2」の場合、
 *
 * 敵ID：
 * 2、52、102、152、202、252、302、352、402、452
 *
 * は、座標（9,4）にいるアクターを必ず攻撃対象にします。
 *
 * 指定座標を離れた場合、この効果はなくなり、
 * ステートなどで設定された通常の狙われ率に戻ります。
 *
 * ============================================================
 * ■敵IDの変換規則
 * ============================================================
 *
 * 元の敵IDを1～50の範囲に変換して判定します。
 *
 * 1、51、101……451 → 1
 * 2、52、102……452 → 2
 * 50、100、150……500 → 50
 *
 * 変数201～215には、1～50の値を入れてください。
 *
 * ============================================================
 * ■重要
 * ============================================================
 *
 * ・単体の敵対象スキルに適用されます。
 * ・全体攻撃、ランダム攻撃、味方対象スキルには適用されません。
 * ・対応する敵とアクターが隣接している場合だけ適用されます。
 * ・指定座標のアクターの狙われ率が0%でも対象になります。
 * ・ステート自体の狙われ率は変更しません。
 * ・指定座標から離れると通常の狙われ率に戻ります。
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
     * 指定座標と、対応する変数IDを設定します。
     *
     * x          ：マップのX座標
     * y          ：マップのY座標
     * variableId ：対応する変数ID
     *
     * 使用しない場所は、行の先頭に「//」を付けてください。
     */

    const FORCED_TARGET_POSITIONS = [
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
    ];

    /*
     * true：
     * 敵と対象アクターが上下左右に隣接している場合だけ強制対象にする
     *
     * false：
     * 距離に関係なく、指定座標にいれば強制対象にする
     */
    const REQUIRE_ADJACENT = true;

    /*
     * デバッグログを表示するかどうか。
     *
     * true  ：F8コンソールに判定内容を表示
     * false ：表示しない
     */
    const DEBUG_LOG = false;

    // ============================================================
    // 共通処理
    // ============================================================

    /**
     * デバッグログを表示します。
     */
    function debugLog(...args) {
        if (DEBUG_LOG) {
            console.log("[SRPG Forced Target]", ...args);
        }
    }

    /**
     * 敵IDを1～50の範囲へ変換します。
     *
     * 1、51、101 → 1
     * 2、52、102 → 2
     * 50、100、150 → 50
     */
    function normalizeEnemyId(enemyId) {
        enemyId = Number(enemyId || 0);

        if (enemyId <= 0) {
            return 0;
        }

        return ((enemyId - 1) % 50) + 1;
    }

    /**
     * バトラーに対応するマップイベントを取得します。
     */
    function findEventByBattler(targetBattler) {
        if (!targetBattler) {
            return null;
        }

        if (!$gameMap) {
            return null;
        }

        if (!$gameSystem) {
            return null;
        }

        if (typeof $gameSystem.EventToUnit !== "function") {
            return null;
        }

        const events = $gameMap.events();

        for (const event of events) {
            if (!event || event.isErased()) {
                continue;
            }

            const unitData = $gameSystem.EventToUnit(event.eventId());

            if (!unitData || !unitData[1]) {
                continue;
            }

            if (unitData[1] === targetBattler) {
                return event;
            }
        }

        return null;
    }

    /**
     * 指定座標にいるアクターを取得します。
     */
    function findActorAtPosition(x, y, opponentsUnit) {
        if (!$gameMap) {
            return null;
        }

        if (!$gameSystem) {
            return null;
        }

        if (typeof $gameSystem.EventToUnit !== "function") {
            return null;
        }

        const events = $gameMap.eventsXy(x, y);

        for (const event of events) {
            if (!event || event.isErased()) {
                continue;
            }

            const unitData = $gameSystem.EventToUnit(event.eventId());

            if (!unitData) {
                continue;
            }

            if (unitData[0] !== "actor") {
                continue;
            }

            const actor = unitData[1];

            if (!actor) {
                continue;
            }

            if (typeof actor.isAlive === "function" && !actor.isAlive()) {
                continue;
            }

            /*
             * 現在の行動における敵対ユニットのメンバーであることを確認します。
             */
            if (opponentsUnit &&
                typeof opponentsUnit.members === "function") {

                const members = opponentsUnit.members();

                if (!members.includes(actor)) {
                    continue;
                }
            }

            return {
                actor: actor,
                event: event
            };
        }

        return null;
    }

    /**
     * 2つのイベントが上下左右に隣接しているか確認します。
     */
    function areEventsAdjacent(event1, event2) {
        if (!event1 || !event2) {
            return false;
        }

        if (!$gameMap) {
            return false;
        }

        /*
         * ループマップにも対応するため、
         * deltaX・deltaYを使用します。
         */
        const dx = Math.abs(
            $gameMap.deltaX(event1.x, event2.x)
        );

        const dy = Math.abs(
            $gameMap.deltaY(event1.y, event2.y)
        );

        return dx + dy === 1;
    }

    /**
     * 行動主体の敵IDを取得します。
     */
    function getNormalizedEnemyId(subject) {
        if (!subject) {
            return 0;
        }

        if (typeof subject.isEnemy !== "function") {
            return 0;
        }

        if (!subject.isEnemy()) {
            return 0;
        }

        if (typeof subject.enemyId !== "function") {
            return 0;
        }

        return normalizeEnemyId(subject.enemyId());
    }

    /**
     * 今回の行動に対応する強制対象アクターを取得します。
     */
    function getForcedTarget(action) {
        if (!action) {
            return null;
        }

        const subject = action.subject();

        if (!subject) {
            return null;
        }

        /*
         * 敵の行動でなければ対象外です。
         */
        if (typeof subject.isEnemy !== "function" ||
            !subject.isEnemy()) {
            return null;
        }

        /*
         * 敵単体対象の行動以外には適用しません。
         */
        if (!action.isForOpponent()) {
            return null;
        }

        if (!action.isForOne()) {
            return null;
        }

        /*
         * ランダム対象スキルには適用しません。
         */
        if (typeof action.isForRandom === "function" &&
            action.isForRandom()) {
            return null;
        }

        const normalizedEnemyId = getNormalizedEnemyId(subject);

        if (normalizedEnemyId <= 0) {
            return null;
        }

        const subjectEvent = findEventByBattler(subject);

        /*
         * SRPGマップ上の敵イベントを取得できなければ
         * 強制対象処理は行いません。
         */
        if (!subjectEvent) {
            return null;
        }

        const opponentsUnit = action.opponentsUnit();

        /*
         * 変数201～215を順番に確認します。
         */
        for (const setting of FORCED_TARGET_POSITIONS) {
            if (!setting) {
                continue;
            }

            const variableId = Number(setting.variableId || 0);
            const x = Number(setting.x);
            const y = Number(setting.y);

            if (variableId <= 0) {
                continue;
            }

            /*
             * 対応する変数の値を取得します。
             */
            const variableEnemyId = Number(
                $gameVariables.value(variableId) || 0
            );

            /*
             * 変数が0以下なら、この設定は無効です。
             */
            if (variableEnemyId <= 0) {
                continue;
            }

            /*
             * 正規化した敵IDと変数の値を比較します。
             */
            if (normalizedEnemyId !== variableEnemyId) {
                continue;
            }

            /*
             * 対応する指定座標にアクターがいるか確認します。
             */
            const targetData = findActorAtPosition(
                x,
                y,
                opponentsUnit
            );

            if (!targetData) {
                debugLog(
                    "対応する座標にアクターがいません。",
                    "敵ID:",
                    subject.enemyId(),
                    "正規化ID:",
                    normalizedEnemyId,
                    "座標:",
                    x,
                    y,
                    "変数:",
                    variableId
                );

                continue;
            }

            /*
             * 隣接必須の場合、敵とアクターの位置を確認します。
             */
            if (REQUIRE_ADJACENT &&
                !areEventsAdjacent(subjectEvent, targetData.event)) {

                debugLog(
                    "敵とアクターが隣接していません。",
                    "敵ID:",
                    subject.enemyId(),
                    "敵座標:",
                    subjectEvent.x,
                    subjectEvent.y,
                    "アクター座標:",
                    targetData.event.x,
                    targetData.event.y
                );

                continue;
            }

            debugLog(
                "強制対象を決定しました。",
                "元の敵ID:",
                subject.enemyId(),
                "正規化ID:",
                normalizedEnemyId,
                "変数:",
                variableId,
                "座標:",
                x,
                y,
                "対象アクターID:",
                targetData.actor.actorId()
            );

            return targetData.actor;
        }

        return null;
    }

    // ============================================================
    // 敵AIによる対象候補の取得
    // ============================================================

    /*
     * 敵が行動を評価するときの対象候補を変更します。
     *
     * これにより、対象アクターの狙われ率が0%であっても、
     * 強制対象として候補に含めます。
     */
    const _Game_Action_itemTargetCandidates =
        Game_Action.prototype.itemTargetCandidates;

    Game_Action.prototype.itemTargetCandidates = function() {
        const forcedTarget = getForcedTarget(this);

        if (forcedTarget) {
            return [forcedTarget];
        }

        return _Game_Action_itemTargetCandidates.call(this);
    };

    // ============================================================
    // 実際の攻撃対象決定
    // ============================================================

    /*
     * 実際にスキルを実行するときの対象を確定します。
     *
     * 対象アクターのTGR（狙われ率）が0%でも、
     * ここで確定対象として直接返すため必ず狙われます。
     */
    const _Game_Action_targetsForOpponents =
        Game_Action.prototype.targetsForOpponents;

    Game_Action.prototype.targetsForOpponents = function() {
        const forcedTarget = getForcedTarget(this);

        if (forcedTarget) {
            /*
             * スキルの連続回数にも対応します。
             */
            if (typeof this.repeatTargets === "function") {
                return this.repeatTargets([forcedTarget]);
            }

            return [forcedTarget];
        }

        return _Game_Action_targetsForOpponents.call(this);
    };

    // ============================================================
    // ランダム対象決定への補助対応
    // ============================================================

    /*
     * SRPGギアやほかのプラグインがdecideRandomTargetを
     * 使用した場合にも、強制対象を設定します。
     */
    const _Game_Action_decideRandomTarget =
        Game_Action.prototype.decideRandomTarget;

    Game_Action.prototype.decideRandomTarget = function() {
        const forcedTarget = getForcedTarget(this);

        if (forcedTarget) {
            const opponentsUnit = this.opponentsUnit();

            if (opponentsUnit &&
                typeof opponentsUnit.members === "function") {

                const targetIndex =
                    opponentsUnit.members().indexOf(forcedTarget);

                if (targetIndex >= 0) {
                    this.setTarget(targetIndex);
                    return;
                }
            }
        }

        _Game_Action_decideRandomTarget.call(this);
    };

})();