/*:
 * @target MZ
 * @plugindesc スキル使用者の敵を、指定マップの指定リージョンへランダムワープさせます。
 * @author Kikihato
 *
 * @help
 * ■概要
 * スキルを使用した敵イベントを保存し、
 * ユニット行動後イベントで演出・ステート付与を行ってから、
 * 同じマップ内の指定リージョンへワープさせます。
 *
 * ■導入位置
 * SRPG_core_MZ.js など、SRPGギア関連プラグインより下。
 *
 * ■設定
 * ソース内の CONFIG.mapRules を編集してください。
 *
 * 例：
 * mapRules: {
 *     1: [60],
 *     2: [60],
 *     5: [60, 61]
 * }
 *
 * マップID1・2ではリージョン60、
 * マップID5ではリージョン60・61が候補になります。
 *
 * 設定していないマップではワープしません。
 * 別マップへの転送には対応していません。
 *
 * ■イベント構成
 * 1. 対象スキルの「使用効果：コモンイベント」で、
 *    プラグインコマンド「使用者を記録」を実行。
 *
 * 2. 戦闘マップに <type:afterAction> のイベントを作成。
 *
 * 3. 条件分岐のスクリプト：
 *    EnemySkillRandomWarp.hasPending()
 *
 * 4. 条件成立時に、
 *    メッセージ・ピクチャ・ステート付与などを実行。
 *
 * 5. 最後にプラグインコマンド「ワープ実行」。
 *
 * ■対象アクターの取得
 * EnemySkillRandomWarp.targetActorId()
 *
 * 記録時の対象がアクターでなければ0を返します。
 *
 * ■使用者のイベントID取得
 * EnemySkillRandomWarp.subjectEventId()
 *
 * ■ワープ先から除外する場所
 * ・設定リージョン以外
 * ・現在地
 * ・イベントがあるマス
 *   消去済み・すり抜け・非表示も含めて除外
 * ・上下左右のどの方向にも地形通行できないマス
 *
 * ■通行判定について
 * 通常の地上ユニット用です。
 * 飛行・特殊な地形通過能力は考慮しません。
 * 隔離された床などは許可リージョンから外してください。
 *
 * ■注意
 * ・スキル使用者が敵の場合だけ記録します。
 * ・単体対象のスキルを想定しています。
 * ・同じ敵の同じ行動内で重複登録されても1件にまとめます。
 * ・ワープ先がない場合は移動せず、予約を解除します。
 * ・行動回数は変更しません。
 * ・スキルの命中判定は行いません。
 * ・座標監視型の別プラグインは、ワープ先に反応する場合があります。
 *
 * @command RecordUser
 * @text 使用者を記録
 * @desc 現在行動中の敵と、その対象アクターを記録します。
 *
 * @command ExecuteWarp
 * @text ワープ実行
 * @desc 記録した敵を指定リージョンへ移動します。候補がなくても記録を解除します。
 *
 * @command ClearPending
 * @text 記録を解除
 * @desc ワープせずに記録を解除します。
 */

(() => {
    "use strict";

    // ============================================================
    // 設定
    // ============================================================

    const CONFIG = {

        // --------------------------------------------------------
        // ワープを許可するマップIDとリージョンID
        //
        // 左側：マップID
        // 右側：ワープ先に使用するリージョンIDの配列
        //
        // 下記は設定例です。
        // 実際に使用する戦闘マップのIDへ変更してください。
        // --------------------------------------------------------

        mapRules: {
            9: [60],  // day1
            26: [60],  // day2
            17: [60],  // day3
            19: [60],  // day4
            46: [60],  // day5
            47: [60],  // day6
            48: [60],  // day7
            49: [60],  // day8
            50: [60],  // day9
            51: [60],  // day10
            52: [60],  // day11
            53: [60],  // day12
            54: [60],  // day13
            55: [60],  // day14
            56: [60],   // day15
            67: [60],   // 体験版用  
            70: [60],   // 体験版用           
            68: [60]   // 実験用
        },

        // --------------------------------------------------------
        // ワープの成否を代入するスイッチ
        //
        // 0：使用しない
        // 1以上：指定スイッチへ結果を代入
        //
        // ワープ成功：ON
        // ワープ失敗・記録解除：OFF
        // --------------------------------------------------------

        resultSwitchId: 0,

        // --------------------------------------------------------
        // F8コンソールへの確認ログ
        // true：表示する
        // false：表示しない
        // --------------------------------------------------------

        debug: false
    };

    const PLUGIN_NAME = "EnemySkillRandomWarp_MZ";

    // 一時情報は $gameTemp に保存。
    // ニューゲーム・ロード時には持ち越しません。

    const PENDING_KEY = "_enemySkillRandomWarpPending";

    // ============================================================
    // 共通処理
    // ============================================================

    function debugLog(...args) {
        if (CONFIG.debug) {
            console.log("[EnemySkillRandomWarp]", ...args);
        }
    }

    function setResult(success) {
        const switchId = Number(CONFIG.resultSwitchId);

        if (
            Number.isInteger(switchId) &&
            switchId > 0 &&
            $gameSwitches
        ) {
            $gameSwitches.setValue(switchId, !!success);
        }
    }

    function isSrpgMode() {
        return !!(
            $gameSystem &&
            typeof $gameSystem.isSRPGMode === "function" &&
            $gameSystem.isSRPGMode()
        );
    }

    function getUnit(eventId) {
        if (
            !$gameSystem ||
            typeof $gameSystem.EventToUnit !== "function"
        ) {
            return null;
        }

        return $gameSystem.EventToUnit(eventId);
    }

    function getPending() {
        if (!$gameTemp) {
            return null;
        }

        return $gameTemp[PENDING_KEY] || null;
    }

    function clearPending() {
        if ($gameTemp) {
            $gameTemp[PENDING_KEY] = null;
        }

        setResult(false);
    }

    function getActiveEvent() {
        if (
            !$gameTemp ||
            typeof $gameTemp.activeEvent !== "function"
        ) {
            return null;
        }

        return $gameTemp.activeEvent();
    }

    function getTargetEvent() {
        if (
            !$gameTemp ||
            typeof $gameTemp.targetEvent !== "function"
        ) {
            return null;
        }

        return $gameTemp.targetEvent();
    }

    // 記録が現在の行動に対応し、使用者が生存しているか確認。

    function validPending() {
        const pending = getPending();

        if (!pending) {
            return null;
        }

        if (
            !isSrpgMode() ||
            pending.mapId !== $gameMap.mapId()
        ) {
            clearPending();
            return null;
        }

        const activeEvent = getActiveEvent();

        if (
            !activeEvent ||
            activeEvent.eventId() !== pending.subjectEventId
        ) {
            clearPending();
            return null;
        }

        const event = $gameMap.event(pending.subjectEventId);
        const unit = getUnit(pending.subjectEventId);

        if (
            !event ||
            event._erased ||
            !unit ||
            unit[0] !== "enemy" ||
            !unit[1] ||
            !unit[1].isAlive()
        ) {
            clearPending();
            return null;
        }

        return pending;
    }

    // ============================================================
    // スキル使用者を記録
    // ============================================================

    function recordUser() {
        setResult(false);

        if (!isSrpgMode()) {
            clearPending();
            return;
        }

        const activeEvent = getActiveEvent();

        if (!activeEvent) {
            clearPending();
            debugLog("行動中のイベントを取得できませんでした。");
            return;
        }

        const subjectEventId = activeEvent.eventId();
        const subjectUnit = getUnit(subjectEventId);

        if (
            !subjectUnit ||
            subjectUnit[0] !== "enemy" ||
            !subjectUnit[1] ||
            !subjectUnit[1].isAlive()
        ) {
            clearPending();
            debugLog("使用者が生存中の敵ではないため記録しません。");
            return;
        }

        const mapId = $gameMap.mapId();

        // 同じ行動での重複記録を防止。
        const existing = getPending();

        if (
            existing &&
            existing.mapId === mapId &&
            existing.subjectEventId === subjectEventId
        ) {
            return;
        }

        const targetEvent = getTargetEvent();
        const targetEventId = targetEvent
            ? targetEvent.eventId()
            : 0;

        const targetUnit = targetEventId > 0
            ? getUnit(targetEventId)
            : null;

        const targetActorId = (
            targetUnit &&
            targetUnit[0] === "actor" &&
            targetUnit[1] &&
            targetUnit[1].isActor()
        )
            ? targetUnit[1].actorId()
            : 0;

        $gameTemp[PENDING_KEY] = {
            mapId: mapId,
            subjectEventId: subjectEventId,
            targetEventId: targetEventId,
            targetActorId: targetActorId
        };

        debugLog("記録しました。", $gameTemp[PENDING_KEY]);
    }

    // ============================================================
    // ワープ先判定
    // ============================================================

    function positionKey(x, y) {
        return `${x},${y}`;
    }

    // 全イベントを対象にする。
    // _erased や through による除外は意図的に行わない。

    function occupiedPositions() {
        const positions = new Set();

        for (const event of $gameMap.events()) {
            positions.add(positionKey(event.x, event.y));
        }

        return positions;
    }

    // 現在地からの移動経路ではなく、
    // 到着先の床から隣接床へ地形上出入りできるかを確認する。

    function hasGroundExit(x, y) {
        const directions = [2, 4, 6, 8];

        for (const direction of directions) {
            const nextX = $gameMap.roundXWithDirection(
                x,
                direction
            );

            const nextY = $gameMap.roundYWithDirection(
                y,
                direction
            );

            if (!$gameMap.isValid(nextX, nextY)) {
                continue;
            }

            // 幅または高さ1のループマップなどへの対策。
            if (nextX === x && nextY === y) {
                continue;
            }

            const reverseDirection = 10 - direction;

            if (
                $gameMap.isPassable(x, y, direction) &&
                $gameMap.isPassable(
                    nextX,
                    nextY,
                    reverseDirection
                )
            ) {
                return true;
            }
        }

        return false;
    }

    function makeCandidates(event) {
        const mapId = $gameMap.mapId();

        if (
            !Object.prototype.hasOwnProperty.call(
                CONFIG.mapRules,
                mapId
            )
        ) {
            debugLog("設定されていないマップです。", mapId);
            return [];
        }

        const rule = CONFIG.mapRules[mapId];

        if (!Array.isArray(rule)) {
            debugLog("リージョン設定が配列ではありません。", mapId);
            return [];
        }

        const regionIds = new Set(
            rule
                .map(Number)
                .filter(id =>
                    Number.isInteger(id) &&
                    id >= 1 &&
                    id <= 255
                )
        );

        if (regionIds.size === 0) {
            return [];
        }

        const occupied = occupiedPositions();
        const candidates = [];

        const width = $gameMap.width();
        const height = $gameMap.height();

        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {

                if (
                    !regionIds.has(
                        $gameMap.regionId(x, y)
                    )
                ) {
                    continue;
                }

                if (x === event.x && y === event.y) {
                    continue;
                }

                if (occupied.has(positionKey(x, y))) {
                    continue;
                }

                if (!hasGroundExit(x, y)) {
                    continue;
                }

                candidates.push({ x: x, y: y });
            }
        }

        return candidates;
    }

    // ============================================================
    // ワープ実行
    // ============================================================

    function executeWarp() {
        setResult(false);

        const pending = validPending();

        if (!pending) {
            return false;
        }

        const event = $gameMap.event(
            pending.subjectEventId
        );

        // 実行時に候補を作成し、最新のイベント位置を参照する。
        const candidates = makeCandidates(event);

        // 成否にかかわらず今回の記録を消費する。
        $gameTemp[PENDING_KEY] = null;

        if (candidates.length === 0) {
            debugLog("移動可能なワープ先がありません。");
            return false;
        }

        const index = Math.floor(
            Math.random() * candidates.length
        );

        const destination = candidates[index];

        const oldX = event.x;
        const oldY = event.y;

        // イベントそのものを移動させる。
        // アクター・敵の行動回数は変更しない。
        event.locate(destination.x, destination.y);

        // SRPGギアの移動・射程表示用テーブルを破棄。
        if (
            typeof $gameTemp.clearMoveTable === "function"
        ) {
            $gameTemp.clearMoveTable();
        }

        if (
            typeof $gameTemp.setResetMoveList === "function"
        ) {
            $gameTemp.setResetMoveList(true);
        }

        $gameMap.requestRefresh();

        setResult(true);

        debugLog(
            "ワープ成功",
            {
                eventId: event.eventId(),
                from: { x: oldX, y: oldY },
                to: destination
            }
        );

        return true;
    }

    // ============================================================
    // イベント用の公開関数
    // ============================================================

    window.EnemySkillRandomWarp = {

        hasPending() {
            return !!validPending();
        },

        subjectEventId() {
            const pending = validPending();

            return pending
                ? pending.subjectEventId
                : 0;
        },

        targetActorId() {
            const pending = validPending();

            return pending
                ? pending.targetActorId
                : 0;
        },

        targetEventId() {
            const pending = validPending();

            return pending
                ? pending.targetEventId
                : 0;
        },

        recordUser,

        executeWarp,

        clearPending
    };

    // ============================================================
    // プラグインコマンド
    // ============================================================

    PluginManager.registerCommand(
        PLUGIN_NAME,
        "RecordUser",
        function() {
            recordUser();
        }
    );

    PluginManager.registerCommand(
        PLUGIN_NAME,
        "ExecuteWarp",
        function() {
            executeWarp();
        }
    );

    PluginManager.registerCommand(
        PLUGIN_NAME,
        "ClearPending",
        function() {
            clearPending();
        }
    );

})();