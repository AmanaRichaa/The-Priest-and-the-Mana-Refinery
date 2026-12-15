/*:
 * @target MZ
 * @plugindesc アクターごと・敵キャラごとの行動回数を配列で記録します。
 * @author kikihato
 *
 * * @help
 * Copyright (c) 2026 kikihato
 *
 * 本プラグインは、本作品専用です。
 * 無断転載、再配布、改変物の配布、他作品への流用を禁止します。
 *
 * このプラグイン単体での販売・譲渡を禁止します。
 *
 * 
 *
 * @help
 * ============================================================================
 * ActorEnemyRecordMZ.js
 * ============================================================================
 *
 * アクター20名 × 敵キャラ45名の各種記録を、通常変数を使わずに
 * 専用データとして保存するプラグインです。
 *
 * 記録内容
 * ---------------------------------------------------------------------------
 * enter
 *   敵キャラのいる部屋に入った回数
 *
 * stay
 *   敵キャラのいる部屋にとどまった回数
 *
 * approach
 *   敵キャラのいる部屋で敵キャラに近づいた回数
 *
 * leave
 *   敵キャラのいる部屋から出た回数
 *
 * talkMiss
 *   敵キャラとの会話選択肢を間違えた回数
 *
 * stateATalkMiss
 *   ステートAが付いている状態で会話選択肢を間違えた回数
 *
 * stateBTalkMiss
 *   ステートBが付いている状態で会話選択肢を間違えた回数
 * 
 * defeat
 *   敗北回数
 *
 * ============================================================================
 * 基本設定
 * ============================================================================
 *
 * アクターIDを直接指定しなかった場合：
 *   「アクターID変数」で指定した変数の値を使用します。
 *
 * 敵キャラ管理番号を直接指定しなかった場合：
 *   「敵キャラ番号変数」で指定した変数の値を使用します。
 *
 * 初期設定：
 *   変数147 = アクターID
 *   変数146 = 敵キャラ管理番号
 *
 * 敵キャラ管理番号は、データベース上の敵IDである必要はありません。
 * 1～45の独自の管理番号として使用できます。
 *
 * ============================================================================
 * スクリプトから使用する方法
 * ============================================================================
 *
 * 1加算：
 *
 * EnemyInteractionRecords.add(アクターID, 敵番号, "項目名");
 *
 * 例：
 *
 * EnemyInteractionRecords.add(1, 3, "enter");
 *
 *
 * 指定数加算：
 *
 * EnemyInteractionRecords.add(1, 3, "stay", 5);
 *
 *
 * 現在値を取得：
 *
 * const value = EnemyInteractionRecords.get(1, 3, "enter");
 *
 *
 * 指定値を代入：
 *
 * EnemyInteractionRecords.set(1, 3, "enter", 10);
 *
 *
 * 会話失敗を記録：
 *
 * EnemyInteractionRecords.addTalkMiss(1, 3);
 *
 * talkMissを1加算し、アクターにステートA/Bが付いていれば
 * stateATalkMiss/stateBTalkMissも自動的に1加算します。
 *
 *
 * アクターIDと敵番号を変数146・147から取得する場合：
 *
 * const actorId = $gameVariables.value(147);
 * const enemyNo = $gameVariables.value(146);
 *
 * EnemyInteractionRecords.add(actorId, enemyNo, "enter");
 *
 *
 * 取得した値を通常変数500へ代入：
 *
 * const value = EnemyInteractionRecords.get(
 *     $gameVariables.value(147),
 *     $gameVariables.value(146),
 *     "enter"
 * );
 *
 * $gameVariables.setValue(500, value);
 *
 * ============================================================================
 * 初期化
 * ============================================================================
 *
 * 指定組み合わせだけ初期化：
 *
 * EnemyInteractionRecords.resetPair(アクターID, 敵番号);
 *
 *
 * 指定アクターの全記録を初期化：
 *
 * EnemyInteractionRecords.resetActor(アクターID);
 *
 *
 * 指定敵キャラの全記録を初期化：
 *
 * EnemyInteractionRecords.resetEnemy(敵番号);
 *
 *
 * 全記録を初期化：
 *
 * EnemyInteractionRecords.resetAll();
 *
 * ============================================================================
 * 注意
 * ============================================================================
 *
 * 記録内容は通常のセーブデータへ自動的に保存されます。
 *
 * プラグインを途中から導入しても、これまで通常変数に保存していた値は
 * 自動では移行されません。
 *
 * @param MaxActors
 * @text 最大アクターID
 * @desc 記録対象にする最大アクターIDです。
 * @type number
 * @min 1
 * @default 20
 *
 * @param MaxEnemies
 * @text 最大敵キャラ管理番号
 * @desc 記録対象にする最大の敵キャラ管理番号です。
 * @type number
 * @min 1
 * @default 45
 *
 * @param ActorVariableId
 * @text アクターID変数
 * @desc コマンドでアクターIDを0にした場合、この変数の値を使用します。
 * @type variable
 * @default 147
 *
 * @param EnemyVariableId
 * @text 敵キャラ番号変数
 * @desc コマンドで敵番号を0にした場合、この変数の値を使用します。
 * @type variable
 * @default 146
 *
 * @param StateAId
 * @text ステートA
 * @desc 会話失敗時に確認するステートAのIDです。0なら使用しません。
 * @type state
 * @default 0
 *
 * @param StateBId
 * @text ステートB
 * @desc 会話失敗時に確認するステートBのIDです。0なら使用しません。
 * @type state
 * @default 0
 *
 * @command AddRecord
 * @text 記録を加算
 * @desc 指定した記録項目を加算します。
 *
 * @arg ActorId
 * @text アクターID
 * @desc 0ならプラグイン設定のアクターID変数を使用します。
 * @type number
 * @min 0
 * @default 0
 *
 * @arg EnemyNo
 * @text 敵キャラ管理番号
 * @desc 0ならプラグイン設定の敵キャラ番号変数を使用します。
 * @type number
 * @min 0
 * @default 0
 *
 * @arg RecordType
 * @text 記録項目
 * @type select
 * @option 部屋に入った回数
 * @value enter
 * @option 部屋にとどまった回数
 * @value stay
 * @option 敵キャラに近づいた回数
 * @value approach
 * @option 部屋から出た回数
 * @value leave
 * @option 会話選択肢を間違えた回数
 * @value talkMiss
 * @option ステートA中の会話失敗回数
 * @value stateATalkMiss
 * @option ステートB中の会話失敗回数
 * @value stateBTalkMiss
 * @option 敗北回数
 * @value defeat
 * @option 踏破数
 * @value clearCount
 * @option ステートC中の会話失敗回数
 * @value stateCTalkMiss
 * @default enter
 * 
 *
 * @arg Amount
 * @text 加算値
 * @desc 通常は1にしてください。
 * @type number
 * @min -999999999
 * @max 999999999
 * @default 1
 *
 * @command AddTalkMiss
 * @text 会話失敗を記録
 * @desc 通常の失敗回数と、ステートA/B中の失敗回数を自動判定して加算します。
 *
 * @arg ActorId
 * @text アクターID
 * @desc 0ならプラグイン設定のアクターID変数を使用します。
 * @type number
 * @min 0
 * @default 0
 *
 * @arg EnemyNo
 * @text 敵キャラ管理番号
 * @desc 0ならプラグイン設定の敵キャラ番号変数を使用します。
 * @type number
 * @min 0
 * @default 0
 *
 * @arg Amount
 * @text 加算値
 * @desc 通常は1にしてください。
 * @type number
 * @min 1
 * @max 999999999
 * @default 1
 *
 * @command SetRecord
 * @text 記録に代入
 * @desc 指定した記録項目へ値を代入します。
 *
 * @arg ActorId
 * @text アクターID
 * @desc 0ならプラグイン設定のアクターID変数を使用します。
 * @type number
 * @min 0
 * @default 0
 *
 * @arg EnemyNo
 * @text 敵キャラ管理番号
 * @desc 0ならプラグイン設定の敵キャラ番号変数を使用します。
 * @type number
 * @min 0
 * @default 0
 *
 * @arg RecordType
 * @text 記録項目
 * @type select
 * @option 部屋に入った回数
 * @value enter
 * @option 部屋にとどまった回数
 * @value stay
 * @option 敵キャラに近づいた回数
 * @value approach
 * @option 部屋から出た回数
 * @value leave
 * @option 会話選択肢を間違えた回数
 * @value talkMiss
 * @option ステートA中の会話失敗回数
 * @value stateATalkMiss
 * @option ステートB中の会話失敗回数
 * @value stateBTalkMiss
 * @option その敵への最後の敗北方法（0=なし、1=A、2=B）
 * @value lastDefeatMethod
 * @option 踏破数
 * @value clearCount
 * @option ステートC中の会話失敗回数
 * @value stateCTalkMiss
 * @default enter
 *
 * @arg Value
 * @text 代入値
 * @type number
 * @min 0
 * @max 999999999
 * @default 0
 *
 * @command GetRecord
 * @text 記録を変数へ取得
 * @desc 指定した記録を通常変数へ代入します。
 *
 * @arg ActorId
 * @text アクターID
 * @desc 0ならプラグイン設定のアクターID変数を使用します。
 * @type number
 * @min 0
 * @default 0
 *
 * @arg EnemyNo
 * @text 敵キャラ管理番号
 * @desc 0ならプラグイン設定の敵キャラ番号変数を使用します。
 * @type number
 * @min 0
 * @default 0
 *
 * @arg RecordType
 * @text 記録項目
 * @type select
 * @option 部屋に入った回数
 * @value enter
 * @option 部屋にとどまった回数
 * @value stay
 * @option 敵キャラに近づいた回数
 * @value approach
 * @option 部屋から出た回数
 * @value leave
 * @option 会話選択肢を間違えた回数
 * @value talkMiss
 * @option ステートA中の会話失敗回数
 * @value stateATalkMiss
 * @option ステートB中の会話失敗回数
 * @value stateBTalkMiss
 * @option 敗北回数
 * @value defeat
 * @option 踏破数
 * @value clearCount
 * @option ステートC中の会話失敗回数
 * @value stateCTalkMiss
 * @default enter
 *
 * @arg DestinationVariableId
 * @text 代入先変数
 * @desc 取得した値を代入する通常変数です。
 * @type variable
 * @default 1
 *
 * @command ResetRecord
 * @text 指定項目を初期化
 * @desc 指定したアクター・敵キャラ・記録項目の組み合わせだけを0にします。
 *
 * @arg ActorId
 * @text アクターID
 * @desc 0ならプラグイン設定のアクターID変数を使用します。
 * @type number
 * @min 0
 * @default 0
 *
 * @arg EnemyNo
 * @text 敵キャラ管理番号
 * @desc 0ならプラグイン設定の敵キャラ番号変数を使用します。
 * @type number
 * @min 0
 * @default 0
 *
 * @arg RecordType
 * @text 初期化する項目
 * @type select
 * @option 部屋に入った回数
 * @value enter
 * @option 部屋にとどまった回数
 * @value stay
 * @option 敵キャラに近づいた回数
 * @value approach
 * @option 部屋から出た回数
 * @value leave
 * @option 会話選択肢を間違えた回数
 * @value talkMiss
 * @option ステートA中の会話失敗回数
 * @value stateATalkMiss
 * @option ステートB中の会話失敗回数
 * @value stateBTalkMiss
 * @option 敗北回数
 * @value defeat
 * @option 踏破数
 * @value clearCount
 * @option ステートC中の会話失敗回数
 * @value stateCTalkMiss
 * @default enter
 *
 * 
 * @command ResetPair
 * @text アクター・敵の記録を初期化
 * @desc 指定したアクターと敵キャラの全項目を0にします。
 *
 * @arg ActorId
 * @text アクターID
 * @desc 0ならプラグイン設定のアクターID変数を使用します。
 * @type number
 * @min 0
 * @default 0
 *
 * @arg EnemyNo
 * @text 敵キャラ管理番号
 * @desc 0ならプラグイン設定の敵キャラ番号変数を使用します。
 * @type number
 * @min 0
 * @default 0
 *
 * @command ResetActor
 * @text アクターの全記録を初期化
 * @desc 指定したアクターが持つ、全敵キャラの記録を0にします。
 *
 * @arg ActorId
 * @text アクターID
 * @desc 0ならプラグイン設定のアクターID変数を使用します。
 * @type number
 * @min 0
 * @default 0
 *
 * @command ResetEnemy
 * @text 敵キャラの全記録を初期化
 * @desc 指定した敵キャラに対する全アクターの記録を0にします。
 *
 * @arg EnemyNo
 * @text 敵キャラ管理番号
 * @desc 0ならプラグイン設定の敵キャラ番号変数を使用します。
 * @type number
 * @min 0
 * @default 0
 *
 * @command ResetAll
 * @text 全記録を初期化
 * @desc このプラグインが保存している全記録を0にします。
 *
 * @command ResetAllExceptDefeat
 * @text defeat以外の全記録を初期化
 * @desc 全アクター・全敵の敗北回数だけを保持し、他の記録と直前の敗北記録を初期化します。
 * 
 * @command RecordLatestDefeat
 * @text 直前の敗北を記録
 * @desc 直前の敗北と敵別の敗北方法を更新します。回数は加算しません。
 *
 * @arg ActorId
 * @text アクターID
 * @type number
 * @min 0
 * @default 0
 * @desc 0なら設定されたアクターID変数を使用します。
 *
 * @arg EnemyNo
 * @text 敵キャラ管理番号
 * @type number
 * @min 0
 * @default 0
 * @desc 0なら設定された敵キャラ番号変数を使用します。
 *
 * @arg Method
 * @text 敗北方法
 * @type select
 * @option 方法A
 * @value 1
 * @option 方法B
 * @value 2
 * @default 1
 *
 * @command GetLatestDefeat
 * @text 直前の敗北を変数へ取得
 * @desc アクターの直前の敵番号・敗北方法・演出未処理状態を取得します。
 *
 * @arg ActorId
 * @text アクターID
 * @type number
 * @min 0
 * @default 0
 * @desc 0なら設定されたアクターID変数を使用します。
 *
 * @arg EnemyVariableId
 * @text 敵番号の代入先変数
 * @type variable
 * @default 0
 * @desc 0なら取得しません。
 *
 * @arg MethodVariableId
 * @text 敗北方法の代入先変数
 * @type variable
 * @default 0
 * @desc 0なら取得しません。記録なし=0、A=1、B=2。
 *
 * @arg PendingVariableId
 * @text 演出未処理の代入先変数
 * @type variable
 * @default 0
 * @desc 0なら取得しません。未処理=1、処理済み・記録なし=0。
 *
 * @command UpdateLatestDefeat
 * @text 直前の敗北の処理状態を変更
 * @desc 演出を処理済みにするか、アクターの直前記録だけを消去します。
 *
 * @arg ActorId
 * @text アクターID
 * @type number
 * @min 0
 * @default 0
 * @desc 0なら設定されたアクターID変数を使用します。
 *
 * @arg Operation
 * @text 操作
 * @type select
 * @option 演出を処理済みにする
 * @value handled
 * @option 直前記録だけを消去する
 * @value clear
 * @default handled
 */

(() => {
    "use strict";

    //-------------------------------------------------------------------------
    // プラグイン名取得
    //-------------------------------------------------------------------------

    const pluginName = (() => {
        const script = document.currentScript;
        if (!script) {
            return "ActorEnemyRecordMZ";
        }

        const match = script.src.match(/([^/]+)\.js$/);
        return match ? decodeURIComponent(match[1]) : "ActorEnemyRecordMZ";
    })();

    const parameters = PluginManager.parameters(pluginName);

    const MAX_ACTORS = Math.max(
        1,
        Number(parameters.MaxActors || 20)
    );

    const MAX_ENEMIES = Math.max(
        1,
        Number(parameters.MaxEnemies || 45)
    );

    const ACTOR_VARIABLE_ID = Math.max(
        1,
        Number(parameters.ActorVariableId || 147)
    );

    const ENEMY_VARIABLE_ID = Math.max(
        1,
        Number(parameters.EnemyVariableId || 146)
    );

    const STATE_A_ID = Math.max(
        0,
        Number(parameters.StateAId || 0)
    );

    const STATE_B_ID = Math.max(
        0,
        Number(parameters.StateBId || 0)
    );

    //-------------------------------------------------------------------------
    // 記録項目
    //
    // 既存セーブとの互換性を維持するため、現在の項目の並び順は
    // 後から変更しないでください。
    //
    // 新しい項目を追加する場合は、必ず末尾へ追加してください。
    //-------------------------------------------------------------------------

    const RECORD_TYPES = Object.freeze({
        enter: 0,
        stay: 1,
        approach: 2,
        leave: 3,
        talkMiss: 4,
        stateATalkMiss: 5,
        stateBTalkMiss: 6,
        defeat: 7,
        lastDefeatMethod: 8,
        clearCount: 9,
        stateCTalkMiss: 10
    });

    const RECORD_TYPE_NAMES = Object.freeze(
        Object.keys(RECORD_TYPES)
    );

    const RECORD_COUNT = RECORD_TYPE_NAMES.length;

    //-------------------------------------------------------------------------
    // 共通処理
    //-------------------------------------------------------------------------

    function normalizeInteger(value, defaultValue = 0) {
        const number = Number(value);

        if (!Number.isFinite(number)) {
            return defaultValue;
        }

        return Math.trunc(number);
    }

    function normalizeRecordValue(value) {
        const number = normalizeInteger(value, 0);

        return Math.max(
            0,
            Math.min(number, Number.MAX_SAFE_INTEGER)
        );
    }

    function isValidActorId(actorId) {
        return (
            Number.isInteger(actorId) &&
            actorId >= 1 &&
            actorId <= MAX_ACTORS
        );
    }

    function isValidEnemyNo(enemyNo) {
        return (
            Number.isInteger(enemyNo) &&
            enemyNo >= 1 &&
            enemyNo <= MAX_ENEMIES
        );
    }

    function isValidRecordType(recordType) {
        return Object.prototype.hasOwnProperty.call(
            RECORD_TYPES,
            recordType
        );
    }

    function makePairKey(actorId, enemyNo) {
        return `${actorId}_${enemyNo}`;
    }

    function resolveActorId(value) {
        const actorId = normalizeInteger(value, 0);

        if (actorId > 0) {
            return actorId;
        }

        return normalizeInteger(
            $gameVariables.value(ACTOR_VARIABLE_ID),
            0
        );
    }

    function resolveEnemyNo(value) {
        const enemyNo = normalizeInteger(value, 0);

        if (enemyNo > 0) {
            return enemyNo;
        }

        return normalizeInteger(
            $gameVariables.value(ENEMY_VARIABLE_ID),
            0
        );
    }

    function warnInvalidActor(actorId) {
        console.warn(
            `[${pluginName}] アクターIDが範囲外です。`,
            `指定値：${actorId}`,
            `有効範囲：1～${MAX_ACTORS}`
        );
    }

    function warnInvalidEnemy(enemyNo) {
        console.warn(
            `[${pluginName}] 敵キャラ管理番号が範囲外です。`,
            `指定値：${enemyNo}`,
            `有効範囲：1～${MAX_ENEMIES}`
        );
    }

    function warnInvalidRecordType(recordType) {
        console.warn(
            `[${pluginName}] 存在しない記録項目です。`,
            `指定値：${recordType}`
        );
    }

    function validateArguments(actorId, enemyNo, recordType) {
        if (!isValidActorId(actorId)) {
            warnInvalidActor(actorId);
            return false;
        }

        if (!isValidEnemyNo(enemyNo)) {
            warnInvalidEnemy(enemyNo);
            return false;
        }

        if (
            recordType !== undefined &&
            !isValidRecordType(recordType)
        ) {
            warnInvalidRecordType(recordType);
            return false;
        }

        return true;
    }

    //-------------------------------------------------------------------------
    // Game_System
    //-------------------------------------------------------------------------

    const _Game_System_initialize = Game_System.prototype.initialize;

    Game_System.prototype.initialize = function() {
        _Game_System_initialize.call(this);
        this.initializeEnemyInteractionRecords();
    };

    Game_System.prototype.initializeEnemyInteractionRecords = function() {
        this._enemyInteractionRecords = {
            version: 2,
            data: {},
            latestDefeatByActor: {}
        };
    };

    Game_System.prototype.ensureEnemyInteractionRecords = function() {
        if (
            !this._enemyInteractionRecords ||
            typeof this._enemyInteractionRecords !== "object"
        ) {
            this.initializeEnemyInteractionRecords();
        }

        const storage = this._enemyInteractionRecords;

        if (
            !storage.data ||
            typeof storage.data !== "object"
        ) {
            storage.data = {};
        }

        // 既存セーブには存在しないため、必要時に追加します。
        if (
            !storage.latestDefeatByActor ||
            typeof storage.latestDefeatByActor !== "object" ||
            Array.isArray(storage.latestDefeatByActor)
        ) {
            storage.latestDefeatByActor = {};
        }

        storage.version = 2;

        return storage;
    };

    //-------------------------------------------------------------------------
    // データ操作
    //-------------------------------------------------------------------------

    function recordStorage() {
        if (!$gameSystem) {
            return null;
        }

        return $gameSystem.ensureEnemyInteractionRecords();
    }

    function getPairData(actorId, enemyNo, createIfMissing) {
        const storage = recordStorage();

        if (!storage) {
            return null;
        }

        const key = makePairKey(actorId, enemyNo);
        let pairData = storage.data[key];

        if (!Array.isArray(pairData) && createIfMissing) {
            pairData = new Array(RECORD_COUNT).fill(0);
            storage.data[key] = pairData;
        }

        if (Array.isArray(pairData) && pairData.length < RECORD_COUNT) {
            while (pairData.length < RECORD_COUNT) {
                pairData.push(0);
            }
        }

        return Array.isArray(pairData) ? pairData : null;
    }

    function removePairIfEmpty(actorId, enemyNo) {
        const storage = recordStorage();

        if (!storage) {
            return;
        }

        const key = makePairKey(actorId, enemyNo);
        const pairData = storage.data[key];

        if (!Array.isArray(pairData)) {
            delete storage.data[key];
            return;
        }

        const hasValue = pairData.some(value => {
            return normalizeRecordValue(value) !== 0;
        });

        if (!hasValue) {
            delete storage.data[key];
        }
    }

    //-------------------------------------------------------------------------
    // 公開API
    //-------------------------------------------------------------------------

    const EnemyInteractionRecords = {
        /**
         * 指定した記録の現在値を取得します。
         */
        get(actorId, enemyNo, recordType) {
            actorId = normalizeInteger(actorId, 0);
            enemyNo = normalizeInteger(enemyNo, 0);
            recordType = String(recordType || "");

            if (!validateArguments(actorId, enemyNo, recordType)) {
                return 0;
            }

            const pairData = getPairData(
                actorId,
                enemyNo,
                false
            );

            if (!pairData) {
                return 0;
            }

            const index = RECORD_TYPES[recordType];

            return normalizeRecordValue(pairData[index]);
        },

        /**
         * 指定した記録へ値を代入します。
         */
        set(actorId, enemyNo, recordType, value) {
            actorId = normalizeInteger(actorId, 0);
            enemyNo = normalizeInteger(enemyNo, 0);
            recordType = String(recordType || "");

            if (!validateArguments(actorId, enemyNo, recordType)) {
                return 0;
            }
           
            // 敗北方法は、0・1・2だけを許可します。
            if (
                recordType === "lastDefeatMethod" &&
                ![0, 1, 2].includes(Number(value))
            ) {
                console.warn(
                    `[${pluginName}] 敗北方法は0・1・2のみ指定できます。`,
                    value
                );

                return this.get(actorId, enemyNo, recordType);
            }            

            const newValue = normalizeRecordValue(value);

            if (newValue === 0) {
                const existingData = getPairData(
                    actorId,
                    enemyNo,
                    false
                );

                if (!existingData) {
                    return 0;
                }

                existingData[RECORD_TYPES[recordType]] = 0;
                removePairIfEmpty(actorId, enemyNo);

                return 0;
            }

            const pairData = getPairData(
                actorId,
                enemyNo,
                true
            );

            pairData[RECORD_TYPES[recordType]] = newValue;

            return newValue;
        },

        /**
         * 指定した記録を加算します。
         */
        add(actorId, enemyNo, recordType, amount = 1) {
            actorId = normalizeInteger(actorId, 0);
            enemyNo = normalizeInteger(enemyNo, 0);
            recordType = String(recordType || "");
            amount = normalizeInteger(amount, 1);

            if (!validateArguments(actorId, enemyNo, recordType)) {
                return 0;
            }

            // 敗北方法は回数ではないため、加算・減算を禁止します。
            if (recordType === "lastDefeatMethod") {
                console.warn(
                    `[${pluginName}] 敗北方法には加算・減算できません。直前の敗北を記録してください。`
                );

                return this.get(actorId, enemyNo, recordType);
            }            

            const currentValue = this.get(
                actorId,
                enemyNo,
                recordType
            );

            return this.set(
                actorId,
                enemyNo,
                recordType,
                currentValue + amount
            );
        },

        /**
         * 指定した記録を1減算します。
         * 0未満にはなりません。
         */
        subtract(actorId, enemyNo, recordType, amount = 1) {
            amount = Math.abs(normalizeInteger(amount, 1));

            return this.add(
                actorId,
                enemyNo,
                recordType,
                -amount
            );
        },

        /**
         * 会話失敗回数を記録します。
         *
         * talkMissを加算し、ステートA/Bが付いている場合は
         * 対応する記録も加算します。
         */
        addTalkMiss(actorId, enemyNo, amount = 1) {
            actorId = normalizeInteger(actorId, 0);
            enemyNo = normalizeInteger(enemyNo, 0);
            amount = Math.max(1, normalizeInteger(amount, 1));

            if (!validateArguments(actorId, enemyNo)) {
                return {
                    talkMiss: 0,
                    stateATalkMiss: 0,
                    stateBTalkMiss: 0
                };
            }

            const actor = $gameActors.actor(actorId);

            const result = {
                talkMiss: this.add(
                    actorId,
                    enemyNo,
                    "talkMiss",
                    amount
                ),
                stateATalkMiss: this.get(
                    actorId,
                    enemyNo,
                    "stateATalkMiss"
                ),
                stateBTalkMiss: this.get(
                    actorId,
                    enemyNo,
                    "stateBTalkMiss"
                )
            };

            if (
                actor &&
                STATE_A_ID > 0 &&
                actor.isStateAffected(STATE_A_ID)
            ) {
                result.stateATalkMiss = this.add(
                    actorId,
                    enemyNo,
                    "stateATalkMiss",
                    amount
                );
            }

            if (
                actor &&
                STATE_B_ID > 0 &&
                actor.isStateAffected(STATE_B_ID)
            ) {
                result.stateBTalkMiss = this.add(
                    actorId,
                    enemyNo,
                    "stateBTalkMiss",
                    amount
                );
            }

            return result;
        },

        /**
         * 指定したアクター・敵キャラ・項目の組み合わせだけを
         * 0に初期化します。
         */
        resetRecord(actorId, enemyNo, recordType) {
            actorId = normalizeInteger(actorId, 0);
            enemyNo = normalizeInteger(enemyNo, 0);
            recordType = String(recordType || "");

            if (!validateArguments(actorId, enemyNo, recordType)) {
                return false;
            }

            this.set(
                actorId,
                enemyNo,
                recordType,
                0
            );

            return true;
        },

        /**
         * 指定組み合わせの全項目を初期化します。
         */
        resetPair(actorId, enemyNo) {
            actorId = normalizeInteger(actorId, 0);
            enemyNo = normalizeInteger(enemyNo, 0);

            if (!validateArguments(actorId, enemyNo)) {
                return false;
            }

            const storage = recordStorage();

            if (!storage) {
                return false;
            }

            delete storage.data[makePairKey(actorId, enemyNo)];

            return true;
        },

        /**
         * 指定アクターの全記録を初期化します。
         */
        resetActor(actorId) {
            actorId = normalizeInteger(actorId, 0);

            if (!isValidActorId(actorId)) {
                warnInvalidActor(actorId);
                return false;
            }

            const storage = recordStorage();

            if (!storage) {
                return false;
            }

            for (let enemyNo = 1; enemyNo <= MAX_ENEMIES; enemyNo++) {
                delete storage.data[makePairKey(actorId, enemyNo)];
            }

            return true;
        },

        /**
         * 指定敵キャラに対する全アクターの記録を初期化します。
         */
        resetEnemy(enemyNo) {
            enemyNo = normalizeInteger(enemyNo, 0);

            if (!isValidEnemyNo(enemyNo)) {
                warnInvalidEnemy(enemyNo);
                return false;
            }

            const storage = recordStorage();

            if (!storage) {
                return false;
            }

            for (let actorId = 1; actorId <= MAX_ACTORS; actorId++) {
                delete storage.data[makePairKey(actorId, enemyNo)];
            }

            return true;
        },

        /**
         * 全記録を初期化します。
         */
        resetAll() {
            const storage = recordStorage();

            if (!storage) {
                return false;
            }

            storage.data = {};

            return true;
        },

        /**
         * 指定アクター・敵キャラの全項目を取得します。
         */
        getAll(actorId, enemyNo) {
            actorId = normalizeInteger(actorId, 0);
            enemyNo = normalizeInteger(enemyNo, 0);

            if (!validateArguments(actorId, enemyNo)) {
                return {};
            }

            const result = {};

            for (const recordType of RECORD_TYPE_NAMES) {
                result[recordType] = this.get(
                    actorId,
                    enemyNo,
                    recordType
                );
            }

            return result;
        },

        /**
         * 指定記録を通常変数へ代入します。
         */
        getToVariable(
            actorId,
            enemyNo,
            recordType,
            variableId
        ) {
            variableId = normalizeInteger(variableId, 0);

            if (variableId <= 0) {
                console.warn(
                    `[${pluginName}] 代入先変数が正しくありません。`,
                    `指定値：${variableId}`
                );
                return 0;
            }

            const value = this.get(
                actorId,
                enemyNo,
                recordType
            );

            $gameVariables.setValue(variableId, value);

            return value;
        },

        /**
         * 使用可能な記録項目名を返します。
         */
        recordTypes() {
            return RECORD_TYPE_NAMES.slice();
        },

        /**
         * 現在の設定を返します。
         */
        settings() {
            return {
                maxActors: MAX_ACTORS,
                maxEnemies: MAX_ENEMIES,
                actorVariableId: ACTOR_VARIABLE_ID,
                enemyVariableId: ENEMY_VARIABLE_ID,
                stateAId: STATE_A_ID,
                stateBId: STATE_B_ID
            };
        }
    };

    window.EnemyInteractionRecords = EnemyInteractionRecords;

    //-------------------------------------------------------------------------
    // 直前の敗北記録
    //
    // 方法：0 = 記録なし / 1 = A / 2 = B
    // 回数の加算は行いません。
    //-------------------------------------------------------------------------

    /**
     * アクターの直前の敗北を取得します。
     * 戻り値はコピーなので、書き換えても保存内容には影響しません。
     */
    EnemyInteractionRecords.getLatestDefeat = function(actorId) {
        actorId = normalizeInteger(actorId, 0);

        const emptyRecord = {
            enemyNo: 0,
            method: 0,
            pending: false
        };

        if (!isValidActorId(actorId)) {
            warnInvalidActor(actorId);
            return emptyRecord;
        }

        const storage = recordStorage();

        if (!storage) {
            return emptyRecord;
        }

        const record = storage.latestDefeatByActor[actorId];

        if (!record || typeof record !== "object") {
            return emptyRecord;
        }

        const enemyNo = normalizeInteger(record.enemyNo, 0);
        const method = normalizeInteger(record.method, 0);

        if (
            !isValidEnemyNo(enemyNo) ||
            (method !== 1 && method !== 2)
        ) {
            return emptyRecord;
        }

        return {
            enemyNo: enemyNo,
            method: method,
            pending: record.pending === true
        };
    };

    /**
     * 敗北が確定したときに呼び出します。
     *
     * ・その敵への最後の敗北方法
     * ・アクター全体での直前の敗北
     *
     * 両方を更新し、演出を未処理にします。
     * stateATalkMiss / stateBTalkMiss / defeat は加算しません。
     */
    EnemyInteractionRecords.recordLatestDefeat = function(
        actorId,
        enemyNo,
        method
    ) {
        actorId = normalizeInteger(actorId, 0);
        enemyNo = normalizeInteger(enemyNo, 0);
        method = Number(method);

        if (!validateArguments(actorId, enemyNo)) {
            return false;
        }

        if (method !== 1 && method !== 2) {
            console.warn(
                `[${pluginName}] 敗北方法は1（A）か2（B）を指定してください。`,
                method
            );
            return false;
        }

        const storage = recordStorage();

        if (!storage) {
            return false;
        }

        // アクター×敵ごとの最後の敗北方法
        this.set(
            actorId,
            enemyNo,
            "lastDefeatMethod",
            method
        );

        // アクターごとの直前の敗北
        storage.latestDefeatByActor[actorId] = {
            enemyNo: enemyNo,
            method: method,
            pending: true
        };

        return true;
    };

    /**
     * 復活後の演出を処理済みにします。
     * 敵番号・敗北方法・回数は保持します。
     */
    EnemyInteractionRecords.markLatestDefeatHandled = function(actorId) {
        actorId = normalizeInteger(actorId, 0);

        if (!isValidActorId(actorId)) {
            warnInvalidActor(actorId);
            return false;
        }

        const storage = recordStorage();

        if (!storage) {
            return false;
        }

        const record = storage.latestDefeatByActor[actorId];

        if (!record || typeof record !== "object") {
            return false;
        }

        record.pending = false;

        return true;
    };

    /**
     * アクターの直前記録だけを消去します。
     * 敵別の最後の敗北方法・各種回数は保持します。
     */
    EnemyInteractionRecords.clearLatestDefeat = function(actorId) {
        actorId = normalizeInteger(actorId, 0);

        if (!isValidActorId(actorId)) {
            warnInvalidActor(actorId);
            return false;
        }

        const storage = recordStorage();

        if (!storage) {
            return false;
        }

        delete storage.latestDefeatByActor[actorId];

        return true;
    };

    //-------------------------------------------------------------------------
    // 既存の初期化処理との連動
    //-------------------------------------------------------------------------

    const _latestDefeat_resetPair = EnemyInteractionRecords.resetPair;

    EnemyInteractionRecords.resetPair = function(actorId, enemyNo) {
        actorId = normalizeInteger(actorId, 0);
        enemyNo = normalizeInteger(enemyNo, 0);

        const result = _latestDefeat_resetPair.call(
            this,
            actorId,
            enemyNo
        );

        if (result) {
            const latest = this.getLatestDefeat(actorId);

            if (latest.enemyNo === enemyNo) {
                this.clearLatestDefeat(actorId);
            }
        }

        return result;
    };

    const _latestDefeat_resetActor = EnemyInteractionRecords.resetActor;

    EnemyInteractionRecords.resetActor = function(actorId) {
        actorId = normalizeInteger(actorId, 0);

        const result = _latestDefeat_resetActor.call(this, actorId);

        if (result) {
            this.clearLatestDefeat(actorId);
        }

        return result;
    };

    const _latestDefeat_resetEnemy = EnemyInteractionRecords.resetEnemy;

    EnemyInteractionRecords.resetEnemy = function(enemyNo) {
        enemyNo = normalizeInteger(enemyNo, 0);

        const result = _latestDefeat_resetEnemy.call(this, enemyNo);

        if (result) {
            for (
                let actorId = 1;
                actorId <= MAX_ACTORS;
                actorId++
            ) {
                const latest = this.getLatestDefeat(actorId);

                if (latest.enemyNo === enemyNo) {
                    this.clearLatestDefeat(actorId);
                }
            }
        }

        return result;
    };

    const _latestDefeat_resetAll = EnemyInteractionRecords.resetAll;

    EnemyInteractionRecords.resetAll = function() {
        const result = _latestDefeat_resetAll.call(this);

        if (result) {
            const storage = recordStorage();
            storage.latestDefeatByActor = {};
        }

        return result;
    };

    //-------------------------------------------------------------------------
    // defeatだけを保持し、それ以外の全記録を初期化
    //-------------------------------------------------------------------------

    EnemyInteractionRecords.resetAllExceptDefeat = function() {
        const storage = recordStorage();

        if (!storage) {
            return false;
        }

        const retainedData = {};

        // 保存済みの全アクター・全敵の組み合わせを確認
        for (const key of Object.keys(storage.data)) {
            const pairData = storage.data[key];

            if (!Array.isArray(pairData)) {
                continue;
            }

            // 敗北回数だけを取得
            const defeat = normalizeRecordValue(
                pairData[RECORD_TYPES.defeat]
            );

            // 敗北回数がある組み合わせだけを残す
            if (defeat > 0) {
                const record = new Array(RECORD_COUNT).fill(0);

                record[RECORD_TYPES.defeat] = defeat;
                retainedData[key] = record;
            }
        }

        // defeat以外の各種記録を初期化
        storage.data = retainedData;

        // 直前の敗北記録も初期化
        storage.latestDefeatByActor = {};

        return true;
    };

    PluginManager.registerCommand(
        pluginName,
        "ResetAllExceptDefeat",
        () => {
            EnemyInteractionRecords.resetAllExceptDefeat();
        }
    );


    //-------------------------------------------------------------------------
    // コマンド：直前の敗北を記録
    //-------------------------------------------------------------------------

    PluginManager.registerCommand(
        pluginName,
        "RecordLatestDefeat",
        args => {
            EnemyInteractionRecords.recordLatestDefeat(
                resolveActorId(args.ActorId),
                resolveEnemyNo(args.EnemyNo),
                args.Method
            );
        }
    );

    //-------------------------------------------------------------------------
    // コマンド：直前の敗北を変数へ取得
    //-------------------------------------------------------------------------

    PluginManager.registerCommand(
        pluginName,
        "GetLatestDefeat",
        args => {
            // 代入先が入力用変数と同じでも、先に記録を取得します。
            const actorId = resolveActorId(args.ActorId);

            const record =
                EnemyInteractionRecords.getLatestDefeat(actorId);

            const destinations = [
                [args.EnemyVariableId, record.enemyNo],
                [args.MethodVariableId, record.method],
                [args.PendingVariableId, record.pending ? 1 : 0]
            ];

            for (const [destination, value] of destinations) {
                const variableId = normalizeInteger(destination, 0);

                if (variableId > 0) {
                    $gameVariables.setValue(variableId, value);
                }
            }
        }
    );

    //-------------------------------------------------------------------------
    // コマンド：直前の敗北の処理状態を変更
    //-------------------------------------------------------------------------

    PluginManager.registerCommand(
        pluginName,
        "UpdateLatestDefeat",
        args => {
            const actorId = resolveActorId(args.ActorId);

            if (args.Operation === "handled") {
                EnemyInteractionRecords.markLatestDefeatHandled(actorId);
            } else if (args.Operation === "clear") {
                EnemyInteractionRecords.clearLatestDefeat(actorId);
            }
        }
    );    

    //-------------------------------------------------------------------------
    // プラグインコマンド：記録を加算
    //-------------------------------------------------------------------------

    PluginManager.registerCommand(
        pluginName,
        "AddRecord",
        args => {
            const actorId = resolveActorId(args.ActorId);
            const enemyNo = resolveEnemyNo(args.EnemyNo);
            const recordType = String(args.RecordType || "");
            const amount = normalizeInteger(args.Amount, 1);

            EnemyInteractionRecords.add(
                actorId,
                enemyNo,
                recordType,
                amount
            );
        }
    );

    //-------------------------------------------------------------------------
    // プラグインコマンド：会話失敗を記録
    //-------------------------------------------------------------------------

    PluginManager.registerCommand(
        pluginName,
        "AddTalkMiss",
        args => {
            const actorId = resolveActorId(args.ActorId);
            const enemyNo = resolveEnemyNo(args.EnemyNo);
            const amount = Math.max(
                1,
                normalizeInteger(args.Amount, 1)
            );

            EnemyInteractionRecords.addTalkMiss(
                actorId,
                enemyNo,
                amount
            );
        }
    );

    //-------------------------------------------------------------------------
    // プラグインコマンド：記録に代入
    //-------------------------------------------------------------------------

    PluginManager.registerCommand(
        pluginName,
        "SetRecord",
        args => {
            const actorId = resolveActorId(args.ActorId);
            const enemyNo = resolveEnemyNo(args.EnemyNo);
            const recordType = String(args.RecordType || "");
            const value = normalizeRecordValue(args.Value);

            EnemyInteractionRecords.set(
                actorId,
                enemyNo,
                recordType,
                value
            );
        }
    );

    //-------------------------------------------------------------------------
    // プラグインコマンド：記録を通常変数へ取得
    //-------------------------------------------------------------------------

    PluginManager.registerCommand(
        pluginName,
        "GetRecord",
        args => {
            const actorId = resolveActorId(args.ActorId);
            const enemyNo = resolveEnemyNo(args.EnemyNo);
            const recordType = String(args.RecordType || "");
            const destinationVariableId = normalizeInteger(
                args.DestinationVariableId,
                0
            );

            EnemyInteractionRecords.getToVariable(
                actorId,
                enemyNo,
                recordType,
                destinationVariableId
            );
        }
    );

    //-------------------------------------------------------------------------
    // プラグインコマンド：指定項目を初期化
    //-------------------------------------------------------------------------

    PluginManager.registerCommand(
        pluginName,
        "ResetRecord",
        args => {
            const actorId = resolveActorId(args.ActorId);
            const enemyNo = resolveEnemyNo(args.EnemyNo);
            const recordType = String(args.RecordType || "");

            EnemyInteractionRecords.resetRecord(
                actorId,
                enemyNo,
                recordType
            );
        }
    );    

    //-------------------------------------------------------------------------
    // プラグインコマンド：指定組み合わせを初期化
    //-------------------------------------------------------------------------

    PluginManager.registerCommand(
        pluginName,
        "ResetPair",
        args => {
            const actorId = resolveActorId(args.ActorId);
            const enemyNo = resolveEnemyNo(args.EnemyNo);

            EnemyInteractionRecords.resetPair(
                actorId,
                enemyNo
            );
        }
    );

    //-------------------------------------------------------------------------
    // プラグインコマンド：指定アクターを初期化
    //-------------------------------------------------------------------------

    PluginManager.registerCommand(
        pluginName,
        "ResetActor",
        args => {
            const actorId = resolveActorId(args.ActorId);

            EnemyInteractionRecords.resetActor(actorId);
        }
    );

    //-------------------------------------------------------------------------
    // プラグインコマンド：指定敵キャラを初期化
    //-------------------------------------------------------------------------

    PluginManager.registerCommand(
        pluginName,
        "ResetEnemy",
        args => {
            const enemyNo = resolveEnemyNo(args.EnemyNo);

            EnemyInteractionRecords.resetEnemy(enemyNo);
        }
    );

    //-------------------------------------------------------------------------
    // プラグインコマンド：全記録を初期化
    //-------------------------------------------------------------------------

    PluginManager.registerCommand(
        pluginName,
        "ResetAll",
        () => {
            EnemyInteractionRecords.resetAll();
        }
    );
})();