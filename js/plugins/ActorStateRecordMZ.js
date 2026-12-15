/*:
 * @target MZ
 * @plugindesc アクター別ステート履歴記録・段階管理・最多記録検索
 * @author kikihato
 *
 * @param StopSwitchId
 * @text 記録停止スイッチ
 * @desc ONの間、ステートの履歴記録を停止します。0で無効です。
 * @type switch
 * @default 0
 *
 * @help
 * ActorStateRecordMZ.js
 *
 * アクターごとに、指定したステートの履歴を記録します。
 *
 * 【記録項目】
 * count    : 累計付与回数
 * entry    : 累計発症回数
 * complete : 最終段階到達回数
 * maxStage : 最高到達段階
 *
 * 【基本スクリプト】
 * StateRecord.count(アクターID, ステートID)
 * StateRecord.entry(アクターID, ステートID)
 * StateRecord.complete(アクターID, ステートID)
 * StateRecord.maxStage(アクターID, ステートID)
 *
 * 【最多記録検索】
 * StateRecord.topId(1, [28,31,40], "count")
 * StateRecord.topValue(1, [28,31,40], "count")
 * StateRecord.topIds(1, [28,31,40], "count")
 *
 * 同率最多の場合、topIdは指定順の先頭を返します。
 * 全て0の場合、topIdは0、topIdsは空配列を返します。
 *
 * 【リセット】
 * StateRecord.reset(1, 28)
 * StateRecord.resetActor(1)
 * StateRecord.resetAll()
 *
 * 【段階変更処理】
 * StateRecord.transaction(actor, () => {
 *     actor.removeState(28);
 *     actor.addState(29);
 * });
 *
 * 段階変更時に旧ステートを先に解除する場合は、
 * 上記のtransactionで一連の処理を囲んでください。
 *
 * 【一時的な記録停止】
 * StateRecord.suspend(() => {
 *     actor.addState(28);
 * });
 *
 * ステートグループはプラグイン内部の
 * STATE_GROUPSで設定してください。
 *
 * 本プラグインは、本作品専用です。
 * 無断転載、再配布、改変物の配布、他作品への流用を禁止します。
 * 本プラグイン単体での販売・譲渡を禁止します。
 */

(() => {
    "use strict";

    //==================================================
    // 基本設定
    //==================================================

    const pluginName = "ActorStateRecordMZ";

    const parameters = PluginManager.parameters(pluginName);

    const STOP_SWITCH_ID =
        Number(parameters.StopSwitchId || 0);

    //==================================================
    // ステートグループ設定
    //
    // 左から順番に段階が上昇します。
    // 先頭のIDがグループの代表IDになります。
    //
    // 単独ステートの場合は [125] のように記載します。
    // 同じステートIDの重複登録は禁止です。
    //==================================================

    const STATE_GROUPS = [

        // 段階ステート
        [25, 26, 27],
        [28, 29, 30],
        [31, 32, 33],
        [34, 35, 36],
        [37, 38, 39],        
        [40, 41, 42],
        [43, 44, 45],
        [46, 47, 48],
        [49, 50, 51]

    ];

    //==================================================
    // 記録項目
    //==================================================

    const RECORD_TYPES = [
        "count",
        "entry",
        "complete",
        "maxStage"
    ];

    //==================================================
    // ステート検索用テーブル
    //==================================================

    const STATE_MAP = new Map();

    const GROUP_MAP = new Map();

    for (const group of STATE_GROUPS) {

        if (!Array.isArray(group) || group.length === 0) {
            throw new Error(
                "ActorStateRecordMZ: 空のグループがあります。"
            );
        }

        const groupId = group[0];

        for (let i = 0; i < group.length; i++) {

            const stateId = group[i];

            if (!Number.isInteger(stateId) || stateId <= 0) {
                throw new Error(
                    "ActorStateRecordMZ: 不正なステートID " +
                    stateId
                );
            }

            if (STATE_MAP.has(stateId)) {
                throw new Error(
                    "ActorStateRecordMZ: ステートID重複 " +
                    stateId
                );
            }

            STATE_MAP.set(stateId, {
                groupId: groupId,
                stage: i + 1
            });
        }

        GROUP_MAP.set(groupId, group);
    }

    //==================================================
    // 一時管理
    // セーブデータには保存しません
    //==================================================

    let suspendDepth = 0;

    const transactions = new WeakMap();

    const addDepths = new WeakMap();

    //==================================================
    // セーブデータ初期化
    //==================================================

    const _Game_System_initialize =
        Game_System.prototype.initialize;

    Game_System.prototype.initialize = function() {

        _Game_System_initialize.call(this);

        this._actorStateRecords = {};

    };

    //==================================================
    // 記録保存領域の取得
    // 既存セーブデータにも対応
    //==================================================

    function storage() {

        if (!$gameSystem._actorStateRecords) {

            $gameSystem._actorStateRecords = {};

        }

        return $gameSystem._actorStateRecords;
    }

    //==================================================
    // アクターIDの確認
    //==================================================

    function validActorId(actorId) {

        return Number.isInteger(actorId) &&
            actorId > 0 &&
            !!$dataActors[actorId];

    }

    //==================================================
    // アクターの確認
    //==================================================

    function validActor(actor) {

        return !!actor &&
            typeof actor.isActor === "function" &&
            actor.isActor() &&
            validActorId(actor.actorId());

    }

    //==================================================
    // 記録可能判定
    //==================================================

    function canRecord() {

        if (!$gameSystem) return false;

        if (suspendDepth > 0) return false;

        if (
            STOP_SWITCH_ID > 0 &&
            $gameSwitches &&
            $gameSwitches.value(STOP_SWITCH_ID)
        ) {
            return false;
        }

        return true;
    }

    //==================================================
    // グループ代表ID取得
    //==================================================

    function getGroupId(stateId) {

        const info = STATE_MAP.get(Number(stateId));

        return info ? info.groupId : 0;

    }

    //==================================================
    // 現在の段階を取得
    //
    // 複数段階が同時に付いている場合は
    // 最も高い段階を採用します。
    //==================================================

    function currentStage(actor, groupId) {

        const group = GROUP_MAP.get(groupId);

        if (!group) return 0;

        for (let i = group.length - 1; i >= 0; i--) {

            if (actor.isStateAffected(group[i])) {
                return i + 1;
            }

        }

        return 0;
    }

    //==================================================
    // 空の記録
    //==================================================

    function emptyRecord() {

        return {
            count: 0,
            entry: 0,
            complete: 0,
            maxStage: 0
        };

    }

    //==================================================
    // 記録データ取得
    //==================================================

    function getRecord(actorId, groupId, create = false) {

        actorId = Number(actorId);

        if (!validActorId(actorId)) return null;

        if (!GROUP_MAP.has(groupId)) return null;

        const data = storage();

        if (!data[actorId]) {

            if (!create) return null;

            data[actorId] = {};

        }

        if (!data[actorId][groupId]) {

            if (!create) return null;

            data[actorId][groupId] = emptyRecord();

        }

        return data[actorId][groupId];
    }

    //==================================================
    // 実際の記録処理
    //==================================================

    function recordChange(
        actor,
        groupId,
        beforeStage,
        afterStage
    ) {

        if (!canRecord()) return;

        if (!validActor(actor)) return;

        // 同一段階・段階下降・解除は記録しない
        if (afterStage <= beforeStage) return;

        const group = GROUP_MAP.get(groupId);

        if (!group) return;

        const record = getRecord(
            actor.actorId(),
            groupId,
            true
        );

        if (!record) return;

        // 累計付与回数
        record.count = (Number(record.count) || 0) + 1;

        // 未発症から付与された場合
        if (beforeStage === 0) {

            record.entry =
                (Number(record.entry) || 0) + 1;

        }

        // 最終段階へ到達した場合
        if (afterStage === group.length) {

            record.complete =
                (Number(record.complete) || 0) + 1;

        }

        // 最高到達段階更新
        record.maxStage = Math.max(
            Number(record.maxStage) || 0,
            afterStage
        );

    }

    //==================================================
    // ステート付与監視
    //==================================================

    const _Game_Battler_addState =
        Game_Battler.prototype.addState;

    Game_Battler.prototype.addState = function(stateId) {

        const info = STATE_MAP.get(Number(stateId));

        // 対象外の場合は通常処理のみ
        if (!info || !validActor(this)) {

            return _Game_Battler_addState.apply(
                this,
                arguments
            );

        }

        const groupId = info.groupId;

        const transaction = transactions.get(this);

        // 一連の段階変更中
        if (transaction) {

            const enabled = canRecord();

            const before = currentStage(this, groupId);

            const result = _Game_Battler_addState.apply(
                this,
                arguments
            );

            const after = currentStage(this, groupId);

            if (
                enabled &&
                canRecord() &&
                after > before &&
                this.isStateAffected(Number(stateId))
            ) {

                transaction.changed.add(groupId);

            }

            return result;
        }

        // 記録停止中
        if (!canRecord()) {

            return _Game_Battler_addState.apply(
                this,
                arguments
            );

        }

        // 同一グループの入れ子による二重記録防止
        let depths = addDepths.get(this);

        if (!depths) {

            depths = new Map();

            addDepths.set(this, depths);

        }

        const depth = depths.get(groupId) || 0;

        depths.set(groupId, depth + 1);

        const beforeStage = currentStage(this, groupId);

        try {

            const result = _Game_Battler_addState.apply(
                this,
                arguments
            );

            if (depth === 0) {

                const afterStage = currentStage(
                    this,
                    groupId
                );

                recordChange(
                    this,
                    groupId,
                    beforeStage,
                    afterStage
                );

            }

            return result;

        } finally {

            if (depth === 0) {

                depths.delete(groupId);

            } else {

                depths.set(groupId, depth);

            }

            if (depths.size === 0) {

                addDepths.delete(this);

            }

        }

    };

    //==================================================
    // 段階変更を一連の処理として判定
    //==================================================

    function transaction(actor, callback) {

        if (typeof callback !== "function") {

            throw new Error(
                "ActorStateRecordMZ: callbackが不正です。"
            );

        }

        if (!validActor(actor)) {

            return callback();

        }

        // 入れ子の場合は外側の処理にまとめる
        if (transactions.has(actor)) {

            return callback();

        }

        const before = new Map();

        for (const groupId of GROUP_MAP.keys()) {

            before.set(
                groupId,
                currentStage(actor, groupId)
            );

        }

        const data = {
            before: before,
            changed: new Set(),
            enabled: canRecord()
        };

        transactions.set(actor, data);

        let result;

        try {

            result = callback();

        } finally {

            transactions.delete(actor);

        }

        if (data.enabled && canRecord()) {

            for (const groupId of data.changed) {

                // 外側のaddStateで記録される場合は除外
                const depths = addDepths.get(actor);

                if (depths && depths.has(groupId)) {
                    continue;
                }

                recordChange(
                    actor,
                    groupId,
                    data.before.get(groupId) || 0,
                    currentStage(actor, groupId)
                );

            }

        }

        return result;

    }

    //==================================================
    // 一時的な記録停止
    //==================================================

    function suspend(callback) {

        if (typeof callback !== "function") {

            throw new Error(
                "ActorStateRecordMZ: callbackが不正です。"
            );

        }

        suspendDepth++;

        try {

            return callback();

        } finally {

            suspendDepth--;

        }

    }

    //==================================================
    // 記録値取得
    //==================================================

    function value(actorId, stateId, type = "count") {

        if (!RECORD_TYPES.includes(type)) return 0;

        const groupId = getGroupId(stateId);

        if (!groupId) return 0;

        const record = getRecord(
            Number(actorId),
            groupId,
            false
        );

        if (!record) return 0;

        return Number(record[type]) || 0;

    }

    //==================================================
    // 最多記録検索
    //
    // 同一グループが複数指定された場合は重複除外
    // 未登録ステートは検索対象外
    // 全て0の場合は該当なし
    //==================================================

    function findTop(
        actorId,
        stateIds,
        type = "count"
    ) {

        const result = {
            id: 0,
            value: 0,
            ids: []
        };

        actorId = Number(actorId);

        if (!validActorId(actorId)) return result;

        if (!Array.isArray(stateIds)) return result;

        if (!RECORD_TYPES.includes(type)) return result;

        const checked = new Set();

        for (const stateId of stateIds) {

            const groupId = getGroupId(stateId);

            if (!groupId) continue;

            if (checked.has(groupId)) continue;

            checked.add(groupId);

            const currentValue = value(
                actorId,
                groupId,
                type
            );

            if (currentValue <= 0) continue;

            if (currentValue > result.value) {

                result.id = groupId;

                result.value = currentValue;

                result.ids = [groupId];

            } else if (currentValue === result.value) {

                result.ids.push(groupId);

            }

        }

        return result;

    }

    //==================================================
    // 個別記録リセット
    //==================================================

    function reset(actorId, stateId) {

        actorId = Number(actorId);

        if (!validActorId(actorId)) return;

        const groupId = getGroupId(stateId);

        if (!groupId) return;

        const data = storage();

        if (data[actorId]) {

            delete data[actorId][groupId];

        }

    }

    //==================================================
    // アクター単位リセット
    //==================================================

    function resetActor(actorId) {

        actorId = Number(actorId);

        if (!validActorId(actorId)) return;

        const data = storage();

        delete data[actorId];

    }

    //==================================================
    // 全記録リセット
    //==================================================

    function resetAll() {

        $gameSystem._actorStateRecords = {};

    }

    //==================================================
    // 外部公開
    //==================================================

    window.StateRecord = {

        // 累計付与回数
        count(actorId, stateId) {

            return value(actorId, stateId, "count");

        },

        // 累計発症回数
        entry(actorId, stateId) {

            return value(actorId, stateId, "entry");

        },

        // 最終段階到達回数
        complete(actorId, stateId) {

            return value(actorId, stateId, "complete");

        },

        // 最高到達段階
        maxStage(actorId, stateId) {

            return value(actorId, stateId, "maxStage");

        },

        // 任意の記録値
        value,

        // 最多記録の代表ステートID
        topId(actorId, stateIds, type = "count") {

            return findTop(
                actorId,
                stateIds,
                type
            ).id;

        },

        // 最多記録の値
        topValue(actorId, stateIds, type = "count") {

            return findTop(
                actorId,
                stateIds,
                type
            ).value;

        },

        // 同率最多を含む代表ステートID一覧
        topIds(actorId, stateIds, type = "count") {

            return findTop(
                actorId,
                stateIds,
                type
            ).ids;

        },

        // 最多記録の全情報
        findTop,

        // グループ代表ID取得
        groupId: getGroupId,

        // 一連の段階変更
        transaction,

        // 一時記録停止
        suspend,

        // リセット
        reset,
        resetActor,
        resetAll

    };

})();