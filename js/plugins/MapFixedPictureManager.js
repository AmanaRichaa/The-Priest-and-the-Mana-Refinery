/*:
 * @target MZ
 * @plugindesc マップ固定ピクチャ＋エネミー別残り回数管理（最大15箇所・エネミーID1～40）
 * 
 * @command DecreaseRandomRoomCount
 * @text ランダムな1部屋の残り回数を1減らす
 * @desc 有効・未停止・残り回数1以上の部屋から抽選します。敵19は対象外です。
 *
 *
 * @command DecreaseEnemyCount
 * @text エネミーの残り回数を減らす
 * @desc 指定エネミーIDの残り回数を減らします。
 *
 * @arg enemyId
 * @text エネミーID
 * @type number
 * @min 1
 * @max 40
 * @default 1
 *
 * @arg amount
 * @text 減少量
 * @type number
 * @min 1
 * @default 1
 *
 * @command DecreaseSlotCount
 * @text 表示場所の残り回数を減らす
 * @desc 指定表示場所に設定されているエネミーの残り回数を減らします。
 *
 * @arg slot
 * @text 表示場所
 * @type number
 * @min 1
 * @max 15
 * @default 1
 *
 * @arg amount
 * @text 減少量
 * @type number
 * @min 1
 * @default 1
 *
 * @command CheckPositions
 * @text 座標条件を再確認
 * @desc 座標条件をその場で再確認します。通常は自動判定されます。
 *
 * @command StartEnemy16Control
 * @text エネミー16特殊処理を開始
 * @desc 戦闘開始時に1回実行し、5ターン計測と座標履歴を初期化します。
 *
 * @command AdvanceEnemy16Turn
 * @text エネミー16のターンを1進める
 * @desc 1ターンにつき1回実行します。条件を満たしていれば5ターンごとに残り回数を1減らします。
 *
 * @command StopEnemy16Control
 * @text エネミー16特殊処理を終了
 * @desc 戦闘終了時に実行し、特殊処理を停止します。
 *
 * @command DecreaseEnemy35ByVariable582
 * @text 敵35：変数582で確率減算
 * @desc 177がONのとき、確率「1－変数582÷99」で残り回数を1減らします。
 * 
 * 
 * @help
 * ============================================================================
 * MapFixedPictureManager.js
 * ============================================================================
 *
 * 【基本仕様】
 *
 * 表示場所1～15
 *
 * 場所1  → スイッチ161 / エネミーID変数201 / ピクチャ1
 * 場所2  → スイッチ162 / エネミーID変数202 / ピクチャ2
 * ...
 * 場所15 → スイッチ175 / エネミーID変数215 / ピクチャ15
 *
 * 【残り回数】
 *
 * エネミーID1  → 変数521
 * エネミーID2  → 変数522
 * ...
 * エネミーID40 → 変数560
 *
 * 例：
 *
 * 変数203 = 7
 *
 * の場合、表示場所3にはエネミーID7が設定されています。
 * エネミーID7の残り回数は変数527から取得されます。
 *
 * ============================================================================
 * 【残り回数が0になった時】
 * ============================================================================
 *
 * 場所1  → スイッチ202、203
 * 場所2  → スイッチ213、214
 * 場所3  → スイッチ224、225
 * 場所4  → スイッチ235、236
 * ...
 * 場所15 → スイッチ356、357
 *
 * ============================================================================
 * 【エネミーID16専用処理】
 * ============================================================================
 *
 * 戦闘開始時：
 * 「エネミー16特殊処理を開始」を1回実行してください。
 *
 * 1ターン経過時：
 * 「エネミー16のターンを1進める」を1ターンにつき1回実行してください。
 *
 * 戦闘終了時：
 * 「エネミー16特殊処理を終了」を1回実行してください。
 *
 * 変数201～215のうち、値が16の場所を対象座標として自動判定します。
 * 最初のアクターは変数378とスイッチ92、別のアクターは変数379を
 * 既存イベント側で取得してください。
 *
 * 最初のアクターが対象座標へ入ると、残り回数を初期値へ戻し、
 * 5ターン計測を0へ戻します。滞在中はターン減少を停止します。
 * 離脱後は再び5ターンごとに1減少し、別のアクターが入ると0になります。
 *
 * ============================================================================
 */

(() => {

    "use strict";

    const pluginName =
        document.currentScript.src.match(/([^/]+)\.js$/)[1];

    const MAX_SLOTS = 15;
    const BASE_PICTURE_ID = 1;
    const BASE_SLOT_SWITCH_ID = 161;
    const BASE_SLOT_ENEMY_VARIABLE_ID = 201;
    const BASE_ENEMY_COUNT_VARIABLE_ID = 521;
    const MAX_ENEMY_ID = 40;

    const FIXED_ENEMY_IMAGES = {
        1: "UI/roomnum/小数字/小白なし",
        17: "UI/roomnum/小数字/小白なし"

    };

    // ============================================================================
    // 残り回数0到達時の共通設定
    // ============================================================================

    // 全敵共通で実行するコモンイベントID
    const ZERO_COMMON_EVENT_ID = 293;

    // コモンイベント293へ敵IDを渡す変数
    // 使用していない変数IDへ変更可能
    const ZERO_TRIGGER_ENEMY_VARIABLE_ID = 380;    

    // 0到達時に対応スイッチをONにする敵ID
    const ZERO_SWITCH_ON_ENEMY_IDS = [
        2,
        3,
        4,
        5,
        8,
        13,
        19,
        20,
        21,
        24,
        27,
        29,
        31,
        39
        
    ];

    const ENEMY_INITIAL_COUNTS = {
        1: 6,
        2: 5,
        3: 5,
        4: 3,
        5: 5,
        6: 5,
        7: 5,
        8: 4,
        9: 5,
        10: 5,
        11: 5,
        12: 5,
        13: 3,
        14: 5,
        15: 4,
        16: 3,
        17: 6,
        18: 5,
        19: 3,
        20: 3,
        21: 5,
        22: 5,
        23: 3,
        24: 5,
        25: 5,
        26: 5,
        27: 4,
        28: 5,
        29: 5,
        30: 5,
        31: 5,
        32: 5,
        33: 5,
        34: 5,
        get 35() {
            return $gameSwitches &&
                $gameSwitches.value(177)
                ? 3
                : 5;
        },
        36: 5,
        37: 5,
        38: 5,
        39: 4,
        40: 5
    };

    const ZERO_SWITCH_A_BASE = 202;
    const ZERO_SWITCH_B_BASE = 203;
    const ZERO_SWITCH_STEP = 11;

    const MAP_IDS = [
        9, 17, 19, 26, 46, 47, 48, 49, 50,
        51, 52, 53, 54, 55, 56, 68, 71, 85, 86, 93
    ];

    const ERASE_ON_TRANSFER = true;

    const SLOT_POSITIONS = [
        { x: 8,  y: 1 },
        { x: 14, y: 1 },
        { x: 20, y: 1 },
        { x: 32, y: 1 },
        { x: 38, y: 1 },
        { x: 44, y: 1 },

        { x: 8,  y: 15 },
        { x: 14, y: 15 },
        { x: 20, y: 15 },
        { x: 32, y: 15 },
        { x: 38, y: 15 },
        { x: 44, y: 15 },

        { x: 20, y: 29 },
        { x: 26, y: 29 },
        { x: 32, y: 29 }
    ];

    const COUNT_IMAGES = {
        0: "UI/roomnum/小数字/小白0",
        1: "UI/roomnum/小数字/小白1",
        2: "UI/roomnum/小数字/小白2",
        3: "UI/roomnum/小数字/小白3",
        4: "UI/roomnum/小数字/小白4",
        5: "UI/roomnum/小数字/小白5",
        6: "UI/roomnum/小数字/小白なし",
        7: "UI/roomnum/小数字/小白なし",
        8: "UI/roomnum/小数字/小白なし",
        9: "UI/roomnum/小数字/小白なし",
        10: "UI/roomnum/小数字/小白なし"
    };

    const PICTURE_ORIGIN = 0;
    const PICTURE_SCALE_X = 100;
    const PICTURE_SCALE_Y = 100;
    const PICTURE_OPACITY = 255;

    function stateRange(min, max) {
        return Array.from(
            { length: max - min + 1 },
            (_, i) => min + i
        );
    }

    // ============================================================================
    // アクターへのステート付与による減少設定
    // ============================================================================
    //
    // いずれかのアクターに指定ステートが付与されたとき、
    // 対応する敵IDの残り回数をamountの値だけ減らします。
    //
    // enemyId：減少させる敵ID
    // states ：条件となるステートID
    // amount ：残り回数の減少量
    //
    // states: [103]
    //   → ステート103が付与されたとき
    //
    // states: [109, 45]
    //   → ステート109または45が付与されたとき
    //
    // states: stateRange(40, 50)
    //   → ステート40～50のいずれかが付与されたとき
    //
    // 同じステートをすでに持っている状態で再度addStateされた場合は、
    // RPGツクール側で新規付与と判定されない可能性があります。    

    const GLOBAL_ACTOR_STATE_RULES = [
        {
            enemyId: 2,
            states: [103],
            amount: 1
        },
        {
            enemyId: 8,
            states: [
                ...stateRange(50, 51),
                ...stateRange(29, 30),
                78,
                141
            ],
            amount: 1
        },
        {
            enemyId: 13,
            states: [77,110,116,122,131,136,138,142,144,146,148,159,170,171,175,179],
            amount: 1
        },
        {
            enemyId: 15,
            states: [29,30],
            amount: 1
        },        
        {
            enemyId: 21,
            states: [
                ...stateRange(44, 45),
                ...stateRange(41, 42),

            ],
            amount: 1
        }, 
        {
            enemyId: 21,
            states: [101],
            amount: 5
        },             
        {
            enemyId: 23,
            states: stateRange(47, 48),
            amount: 1
        },        
        {
            enemyId: 27,
            states: [
                ...stateRange(46, 48),
                ...stateRange(117, 119),
                78
            ],
            amount: 1
        },
        {
            enemyId: 27,
            states: [141],
            amount: 1,
            operation: "increase"
        },        
        {
            enemyId: 31,
            states: [
                ...stateRange(41, 42),
                19,
                77,
                110,
                116,
                122,
                131,
                136,
                138,
                142,
                144,
                148,
                159,
                170,
                171
            ],
            amount: 1
        },        
        // 敵35：177がOFFなら、新規付与で1減少
        {
            enemyId: 35,
            states: stateRange(28, 30),
            amount: 1,
            operation: "decrease",
            conditionSwitchId: 177,
            conditionSwitchValue: false
        },
        // 敵35：177がONなら、新規付与で1減少
        {
            enemyId: 35,
            states: stateRange(28, 30),
            amount: 1,
            operation: "decrease",
            conditionSwitchId: 177,
            conditionSwitchValue: true
        },            

        {
            enemyId: 39,
            states: [
                ...stateRange(35, 36),
                ...stateRange(50, 51),
                1
            ],
            amount: 1
        }
    ];

    // ============================================================================
    // 指定ステートが「全アクターから完全になくなった」ときの個別判定
    // ============================================================================
    //
    // statesに指定したステートを個別に監視します。
    // 指定ステートが解除されたとき、そのステートを持つアクターが
    // ほかに一人もいなければ、敵の残り回数を減らします。
    //
    // この設定の場合：
    // ・ステート40が全アクターからなくなる → 敵1を1減らす
    // ・ステート41が全アクターからなくなる → 敵1を1減らす
    // ・ステート42が全アクターからなくなる → 敵1を1減らす
    //
    // 40・41・42をひとまとめで判定する設定ではありません。    

    const ALL_ACTORS_STATE_REMOVED_INDIVIDUAL_RULES = [
        {
            enemyId: 3,
            states: [105, 106, 107],
            amount: 1
        }
    ];

    // ============================================================================
    // 指定ステート群が「全アクターからすべてなくなった」ときのグループ判定
    // ============================================================================
    //
    // statesに指定したステートを1つのグループとして扱います。
    // グループ内のステートが全アクターからすべてなくなったとき、
    // 対応する敵の残り回数を減らします。
    //
    // 現在は空配列のため、この条件による減少は発生しません。    

    const ALL_ACTORS_STATE_REMOVED_GROUP_RULES = [];

    // ============================================================================
    // アクター1人ごとのステート解除による減少設定
    // ============================================================================
    //
    // 指定ステートがアクターから解除されるたびに、
    // 対応する敵の残り回数を減らします。
    //
    // ほかのアクターに同じステートが残っているかは問いません。
    //
    // この設定の場合：
    // アクター1人からステート40～50のいずれかが解除されるたびに、
    // 敵1の残り回数を1減らします。

    const ACTOR_STATE_REMOVED_EACH_RULES = [
        // 敵35：177がONなら、各アクターのステート30解除で1増加
        {
            enemyId: 35,
            states: [30],
            amount: 1,
            operation: "increase",
            conditionSwitchId: 177,
            conditionSwitchValue: true
        },               
        {
            enemyId: 5,
            states: stateRange(43, 45),
            amount: 1
        },
        {
            enemyId: 15,
            states: [123,124,125],
            amount: 1
        },        
        {
            enemyId: 23,
            states: [130],
            amount: 1
        },
        {
            enemyId: 20,
            states: [40,41,42,26,27],
            amount: 1
        }                
    ];
    

    // ============================================================================
    // 特定アクターへの特定ステート付与による減少設定
    // ============================================================================
    //
    // 指定アクターに指定ステートが付与されたときだけ、
    // 対応する敵の残り回数を減らします。
    //
    // actorId：条件となるアクターID
    // stateId：条件となるステートID
    // enemyId：減少させる敵ID
    // amount ：減少量
    //
    // この設定の場合：
    // アクターID1にステート112が付与されたとき、
    // 敵ID4の残り回数を1減らします。    

    const PERSONAL_ACTOR_STATE_RULES = [
        {
            actorId: 1,
            stateId: 101,
            enemyId: 21,
            amount: 5
        }
    ];

    // ============================================================================
    // 指定座標への進入による減少設定
    // ============================================================================
    //
    // アクターが指定マップの指定座標へ入った瞬間、
    // 対応する敵の残り回数を減らします。
    // 座標に滞在しているだけでは繰り返し減少しません。
    // 一度座標から離れ、再び入ると再度減少します。
    //
    // actorId：対象アクターID
    //          0の場合は、すべてのアクターが対象
    // mapId  ：対象マップID
    // x、y   ：対象座標
    // enemyId：減少させる敵ID
    // amount ：減少量
    //
    // この設定の場合：
    // マップ31の座標(9,9)へいずれかのアクターが入ると、
    // 敵ID1の残り回数を1減らします。    

    const POSITION_RULES = [
        {
            actorId: 0,
            mapId: 31,
            x: 9,
            y: 9,
            enemyId: 1,
            amount: 1
        }
    ];

    // ============================================================================
    // スイッチONによる減少設定
    // ============================================================================
    //
    // 指定スイッチがOFFからONへ変化した瞬間、
    // 対応する敵の残り回数を減らします。
    //
    // ONのままでは繰り返し減少しません。
    // 一度OFFに戻し、再びONにすると再度減少します。
    //
    // switchId：条件となるスイッチID
    // enemyId ：減少させる敵ID
    // amount  ：減少量
    //
    // この設定の場合：
    // スイッチ2がOFFからONになると、
    // 敵ID1の残り回数を1減らします。    

    const SWITCH_RULES = [
        {
            switchId: 2,
            enemyId: 1,
            amount: 1
        }
    ];

    const SPECIAL_ENEMY_ID = 16;
    const SPECIAL_TURN_INTERVAL = 2;
    const FIRST_ACTOR_VARIABLE_ID = 378;
    const OTHER_ACTOR_VARIABLE_ID = 379;
    const FIRST_ACTOR_SWITCH_ID = 92;

    const SPECIAL_SLOT_POSITIONS = [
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

    // ============================================================================
    // 残り回数0到達時の強制退室設定
    // ============================================================================

    // 部屋1～15の入室判定座標
    const ROOM_ACTOR_POSITIONS = [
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

    // 部屋ごとの固有ステート
    // 実際のステートIDへ変更してください。
    // 固有ステートがない部屋は空配列 [] にできます。
    const ROOM_STATE_IDS = [
        [], // 部屋1
        [], // 部屋2
        [], // 部屋3
        [], // 部屋4
        [], // 部屋5
        [], // 部屋6
        [], // 部屋7
        [], // 部屋8
        [], // 部屋9
        [], // 部屋10
        [], // 部屋11
        [], // 部屋12
        [], // 部屋13
        [], // 部屋14
        []  // 部屋15
    ];

    const FORCE_EXIT_COMMON_STATE_IDS = [
        ...stateRange(3, 16),
        17,
        20,
        ...stateRange(52, 76),
        ...stateRange(301, 340),
        502
    ];

    // 部屋スイッチの法則
    const ROOM_SWITCH_BASE_A = 201;
    const ROOM_SWITCH_BASE_B = 206;
    const ROOM_SWITCH_BASE_C = 208;
    const ROOM_SWITCH_BASE_D = 210; // 追加
    const ROOM_SWITCH_STEP = 11;

    // 部屋別変数：部屋1＝41～部屋15＝55
    const ROOM_VARIABLE_BASE_ID = 41;

    // 敵別変数：敵1＝281～敵40＝320
    const ENEMY_ROOM_VARIABLE_BASE_ID = 281;

    // 強制退室時の移動距離
    const FORCE_EXIT_MOVE_DISTANCE = 3;    

    // ============================================================================
    // 指定装備なしで対象座標へ入ったときの減少設定
    // ============================================================================ 

    // 必要となる防具ID
    const REQUIRED_POSITION_ARMOR_ID = 51;

    // 未装備で対象座標へ入ったとき、
    // 残り回数を減らす敵ID
    const UNEQUIPPED_TARGET_ENEMY_ID = 4;     

    // 対象座標
    // 配列の1番目＝表示場所1・変数201
    // 配列の2番目＝表示場所2・変数202
    // ...
    // 配列の15番目＝表示場所15・変数215
    const UNEQUIPPED_SLOT_POSITIONS = [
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

    // アクターごと・場所ごとの進入状態を保存
    const unequippedPositionInside = new Map();  
    
    // ============================================================================
    // スイッチ419：残り回数関連の処理を全停止
    // ============================================================================
    function isCountSystemPaused() {
        // マップ未設定時と対象外マップでは、残り回数の処理を停止
        if (!$gameMap || !MAP_IDS.includes($gameMap.mapId())) {
            return true;
        }

        // 対象マップでは、従来どおりスイッチ419で停止
        return $gameSwitches.value(419);
    }

    function pictureIdForSlot(slot) {
        return BASE_PICTURE_ID + slot - 1;
    }

    function slotSwitchId(slot) {
        return BASE_SLOT_SWITCH_ID + slot - 1;
    }

    function slotEnemyVariableId(slot) {
        return BASE_SLOT_ENEMY_VARIABLE_ID + slot - 1;
    }

    function enemyCountVariableId(enemyId) {
        return BASE_ENEMY_COUNT_VARIABLE_ID + enemyId - 1;
    }

    function zeroSwitchA(slot) {
        return ZERO_SWITCH_A_BASE +
            (slot - 1) * ZERO_SWITCH_STEP;
    }

    function zeroSwitchB(slot) {
        return ZERO_SWITCH_B_BASE +
            (slot - 1) * ZERO_SWITCH_STEP;
    }

    function enemyIdAtSlot(slot) {
        return Number(
            $gameVariables.value(
                slotEnemyVariableId(slot)
            )
        ) || 0;
    }

    function countForEnemy(enemyId) {
        if (
            enemyId < 1 ||
            enemyId > MAX_ENEMY_ID
        ) {
            return 0;
        }

        const value = Number(
            $gameVariables.value(
                enemyCountVariableId(enemyId)
            )
        ) || 0;

        return Math.max(0, value);
    }

    // =========================================================================
    // 敵19：変数601による残り回数管理
    // =========================================================================

    const ENEMY19_ID = 19;
    const ENEMY19_PROGRESS_VARIABLE_ID = 601;

    // 同期処理中の再呼び出し・途中初期化を防止
    let enemy19SyncBusy = false;

    // 変数601を0～4の整数として取得
    function enemy19Progress() {
        const value = Number(
            $gameVariables.value(
                ENEMY19_PROGRESS_VARIABLE_ID
            )
        );

        if (!Number.isFinite(value)) {
            return 0;
        }

        return Math.min(
            4,
            Math.max(0, Math.floor(value))
        );
    }

    // 表示専用の残り回数

    function displayCountForEnemy(enemyId) {

        // 停止中は保存済みの残り回数を表示
        if (isCountSystemPaused()) {
            return countForEnemy(enemyId);
        }

        if (Number(enemyId) === ENEMY19_ID) {
            return Math.max(
                0,
                3 - enemy19Progress()
            );
        }

        return countForEnemy(enemyId);
    }

    // 敵19のコモンイベントが予約待ち・予約済み・実行中か
    function hasPendingEnemy19CommonEvent() {
        return zeroCommonEventQueue().some(
            data =>
                Number(data.enemyId) === ENEMY19_ID
        );
    }

    // 敵19を終了後に初期化できるか
    function canResetEnemy19() {
        return (
            !enemy19SyncBusy &&
            isZeroHandled(ENEMY19_ID) &&
            !hasPendingEnemy19CommonEvent() &&
            areZeroSwitchesOffForEnemy(ENEMY19_ID)
        );
    }

    // 変数601を正として、変数539を同期する
    function syncEnemy19Count() {

        if (isCountSystemPaused()) return;

        if (
            enemy19SyncBusy ||
            !$gameVariables ||
            !$gameSystem
        ) {
            return;
        }

        enemy19SyncBusy = true;

        try {
            // 0到達確定後は、正式な初期化まで4を保持
            const progress = isZeroHandled(ENEMY19_ID)
                ? 4
                : enemy19Progress();

            if (
                $gameVariables.value(
                    ENEMY19_PROGRESS_VARIABLE_ID
                ) !== progress
            ) {
                $gameVariables.setValue(
                    ENEMY19_PROGRESS_VARIABLE_ID,
                    progress
                );
            }

            // 601=3では、内部回数を1で保持する
            const internalCount =
                progress >= 4
                    ? 0
                    : Math.max(1, 3 - progress);

            const countVariableId =
                enemyCountVariableId(ENEMY19_ID);

            if (
                $gameVariables.value(countVariableId) !==
                internalCount
            ) {
                $gameVariables.setValue(
                    countVariableId,
                    internalCount
                );
            }

            // 対象マップに敵19の部屋があるときだけ確定
            if (
                progress >= 4 &&
                !isZeroHandled(ENEMY19_ID) &&
                $gameMap &&
                MAP_IDS.includes($gameMap.mapId()) &&
                slotsForEnemy(ENEMY19_ID).length > 0
            ) {
                processZeroForEnemy(ENEMY19_ID);
            }
        } finally {
            enemy19SyncBusy = false;
        }
    }

    // 変数601が変更されたら、その場で同期
    const _Enemy19_GameVariables_setValue =
        Game_Variables.prototype.setValue;

    Game_Variables.prototype.setValue = function(
        variableId,
        value
    ) {
        _Enemy19_GameVariables_setValue.call(
            this,
            variableId,
            value
        );

        if (
            Number(variableId) ===
                ENEMY19_PROGRESS_VARIABLE_ID &&
            !enemy19SyncBusy
        ) {
            syncEnemy19Count();
        }
    };    

    function countImageName(count) {
        return COUNT_IMAGES[count] || "";
    }

    function isSlotEnabled(slot) {
        if (!MAP_IDS.includes($gameMap.mapId())) {
            return false;
        }

        return $gameSwitches.value(
            slotSwitchId(slot)
        );
    }

    function slotsForEnemy(enemyId) {
        const result = [];

        for (
            let slot = 1;
            slot <= MAX_SLOTS;
            slot++
        ) {
            if (enemyIdAtSlot(slot) === enemyId) {
                result.push(slot);
            }
        }

        return result;
    }

    // ============================================================================
    // 0到達設定の取得
    // ============================================================================

    function zeroActionRule(enemyId) {
        enemyId = Number(enemyId) || 0;
        const turnOnSwitches =
            enemyId === 35
                ? $gameSwitches.value(177)
                : ZERO_SWITCH_ON_ENEMY_IDS.includes(
                    enemyId
                );
        return {
            // ZERO_SWITCH_ON_ENEMY_IDSに登録された敵だけtrue
            turnOnSwitches:
                turnOnSwitches,

            // 全敵共通でコモンイベント293
            commonEventId:
                ZERO_COMMON_EVENT_ID,

            // スイッチON対象はスイッチOFF待ち、
            // それ以外はコモンイベント終了後に初期化
            resetMode:
                turnOnSwitches
                    ? "switchOff"
                    : "afterCommonEvent"
        };
    }    

    // ============================================================================
    // 0到達済みフラグ
    // ============================================================================
    //
    // 画面更新のたびに同じ0到達処理が実行されるのを防ぎます。
    // 残り回数が初期化されたときに解除されます。

    function zeroHandledEnemyIds() {
        if (
            !$gameSystem
                ._mapFixedZeroHandledEnemyIds
        ) {
            $gameSystem
                ._mapFixedZeroHandledEnemyIds = [];
        }

        return $gameSystem
            ._mapFixedZeroHandledEnemyIds;
    }

    function isZeroHandled(enemyId) {
        enemyId = Number(enemyId) || 0;

        return zeroHandledEnemyIds().includes(
            enemyId
        );
    }

    function markZeroHandled(enemyId) {
        enemyId = Number(enemyId) || 0;

        if (
            enemyId <= 0 ||
            isZeroHandled(enemyId)
        ) {
            return;
        }

        zeroHandledEnemyIds().push(
            enemyId
        );
    }

    function clearZeroHandled(enemyId) {
        enemyId = Number(enemyId) || 0;

        const ids =
            zeroHandledEnemyIds();

        for (
            let i = ids.length - 1;
            i >= 0;
            i--
        ) {
            if (
                Number(ids[i]) === enemyId
            ) {
                ids.splice(i, 1);
            }
        }
    }

    // ============================================================================
    // 0到達コモンイベント共通キュー
    // ============================================================================

    function zeroCommonEventQueue() {
        if (
            !$gameSystem
                ._mapFixedZeroCommonEventQueue
        ) {
            $gameSystem
                ._mapFixedZeroCommonEventQueue = [];
        }

        return $gameSystem
            ._mapFixedZeroCommonEventQueue;
    }

    function enqueueZeroCommonEvent(
        enemyId,
        commonEventId,
        resetMode
    ) {
        enemyId = Number(enemyId) || 0;

        commonEventId = Math.max(
            0,
            Number(commonEventId) || 0
        );

        if (
            enemyId < 1 ||
            enemyId > MAX_ENEMY_ID
        ) {
            return;
        }

        // コモンイベントがない場合
        if (commonEventId <= 0) {
            if (
                resetMode ===
                    "afterCommonEvent"
            ) {
                resetEnemyCount(enemyId);
            }

            return;
        }

        const queue =
            zeroCommonEventQueue();

        // 同じ敵IDがすでに待機・実行中なら追加しない
        const alreadyQueued =
            queue.some(
                data =>
                    Number(data.enemyId) ===
                        enemyId
            );

        if (alreadyQueued) {
            return;
        }

        queue.push({
            enemyId: enemyId,
            commonEventId: commonEventId,
            resetMode: resetMode,
            phase: "waiting"
        });

        tryReserveNextZeroCommonEvent();
    }

    function tryReserveNextZeroCommonEvent() {

        if (isCountSystemPaused()) return;        

        if (
            !$gameTemp ||
            !$gameSystem
        ) {
            return;
        }

        const queue =
            zeroCommonEventQueue();

        // 現在、このプラグインのコモンイベントが
        // 予約済みまたは実行中なら次を開始しない
        const pluginEventActive =
            queue.some(
                data =>
                    data.phase === "reserved" ||
                    data.phase === "running"
            );

        if (pluginEventActive) {
            return;
        }

        // 別の処理によるコモンイベント予約がある場合は待つ
        if (
            $gameTemp.isCommonEventReserved()
        ) {
            return;
        }

        const data =
            queue.find(
                item =>
                    item.phase === "waiting"
            );

        if (!data) {
            return;
        }

        data.phase = "reserved";

        $gameTemp.reserveCommonEvent(
            Number(data.commonEventId)
        );
    }

    function completeZeroCommonEvent(
        enemyId,
        commonEventId
    ) {
        enemyId = Number(enemyId) || 0;
        commonEventId =
            Number(commonEventId) || 0;

        const queue =
            zeroCommonEventQueue();

        const index =
            queue.findIndex(
                data =>
                    Number(data.enemyId) ===
                        enemyId &&
                    Number(
                        data.commonEventId
                    ) === commonEventId &&
                    data.phase === "running"
            );

        if (index < 0) {
            return;
        }

        const data = queue[index];

        queue.splice(index, 1);

        // 指定タイプの場合のみ、
        // コモンイベント終了後に初期値へ戻す
        if (
            data.resetMode ===
                "afterCommonEvent"
        ) {
            resetEnemyCount(enemyId);
        }

        // スイッチが先にOFFになっていた場合、
        // 敵19の293完了時に初期化を再確認
        if (enemyId === ENEMY19_ID) {
            resetEnemyCount(ENEMY19_ID);
        }        

        // 次のコモンイベントを開始
        tryReserveNextZeroCommonEvent();
    }

    // ============================================================================
    // 残り回数0到達時の強制退室
    // ============================================================================

    function roomSwitchIds(slot) {
        return [
            ROOM_SWITCH_BASE_A +
                (slot - 1) * ROOM_SWITCH_STEP,

            ROOM_SWITCH_BASE_B +
                (slot - 1) * ROOM_SWITCH_STEP,

            ROOM_SWITCH_BASE_C +
                (slot - 1) * ROOM_SWITCH_STEP,

            ROOM_SWITCH_BASE_D +
                (slot - 1) * ROOM_SWITCH_STEP
        ];
    }

    function roomVariableId(slot) {
        return ROOM_VARIABLE_BASE_ID + slot - 1;
    }

    function enemyRoomVariableId(enemyId) {
        return ENEMY_ROOM_VARIABLE_BASE_ID + enemyId - 1;
    }

    function isActorInsideRoomPosition(event, slot) {
        if (!event) {
            return false;
        }

        const position =
            ROOM_ACTOR_POSITIONS[slot - 1];

        if (!position) {
            return false;
        }

        // 基準座標、または基準座標の1マス上を
        // 部屋内として判定
        return (
            event.x === position.x &&
            (
                event.y === position.y ||
                event.y === position.y - 1
            )
        );
    }    

    function actorEventsInsideRoom(slot) {
        if (!$gameMap || !$gameSystem) {
            return [];
        }

        return $gameMap.events().filter(event => {
            const actorId =
                actorIdFromEvent(event);

            return (
                actorId > 0 &&
                isActorInsideRoomPosition(
                    event,
                    slot
                )
            );
        });
    }

    function removeForceExitStates(actor, slot) {
        if (!actor) {
            return;
        }

        const roomStates =
            Array.isArray(
                ROOM_STATE_IDS[slot - 1]
            )
                ? ROOM_STATE_IDS[slot - 1]
                : [];

        const stateIds = [
            ...roomStates,
            ...FORCE_EXIT_COMMON_STATE_IDS
        ];

        // 重複するステートIDを除去
        const uniqueStateIds = [
            ...new Set(
                stateIds
                    .map(Number)
                    .filter(id => id > 0)
            )
        ];

        mapFixedForceExitStateRemovalDepth++;

        try {
            for (const stateId of uniqueStateIds) {
                if (
                    actor.isStateAffected(
                        stateId
                    )
                ) {
                    actor.removeState(stateId);
                }
            }
        } finally {
            mapFixedForceExitStateRemovalDepth--;
        }
    }

    function forceMoveActorOut(event, slot) {
        if (!event) {
            return;
        }

        const position =
            ROOM_ACTOR_POSITIONS[slot - 1];

        // 基本は従来どおり3歩
        let moveDistance =
            FORCE_EXIT_MOVE_DISTANCE;

        if (position) {
            // 部屋の基準座標にいるアクターは1歩
            if (
                event.x === position.x &&
                event.y === position.y
            ) {
                moveDistance = 1;
            }

            // 基準座標の1マス上にいるアクターは2歩
            else if (
                event.x === position.x &&
                event.y === position.y - 1
            ) {
                moveDistance = 2;
            }
        }

        const routeList = [
            {
                code:
                    Game_Character.ROUTE_THROUGH_ON,
                parameters: []
            },
            {
                code:
                    Game_Character.ROUTE_TURN_180D,
                parameters: []
            }
        ];

        for (
            let i = 0;
            i < moveDistance;
            i++
        ) {
            routeList.push({
                code:
                    Game_Character.ROUTE_MOVE_FORWARD,
                parameters: []
            });
        }

        routeList.push({
            code:
                Game_Character.ROUTE_THROUGH_OFF,
            parameters: []
        });

        routeList.push({
            code:
                Game_Character.ROUTE_END,
            parameters: []
        });

        event.forceMoveRoute({
            list: routeList,
            repeat: false,
            skippable: true,
            wait: false
        });
    }

    function forceExitRoomBySlot(slot, enemyId) {
        slot = Number(slot) || 0;

        if (
            slot < 1 ||
            slot > MAX_SLOTS
        ) {
            return;
        }

        const actorEvents =
            actorEventsInsideRoom(slot);

        // 先にアクターのステートを解除
        for (const event of actorEvents) {
            const actorId =
                actorIdFromEvent(event);

            const actor =
                $gameActors.actor(actorId);

            removeForceExitStates(
                actor,
                slot
            );
        }

        // 部屋スイッチ4個をOFF
        for (
            const switchId of
            roomSwitchIds(slot)
        ) {
            $gameSwitches.setValue(
                switchId,
                false
            );
        }

        // 敵15・16・23・35は、スイッチ177がOFFの間、部屋変数の値を保持する
        const keepRoomVariable =
            [15, 16, 23, 35].includes(enemyId) &&
            !$gameSwitches.value(177);

        if (!keepRoomVariable) {
            $gameVariables.setValue(roomVariableId(slot), 0);
        }

    }

    function forceExitRoomsForEnemy(enemyId) {
        enemyId = Number(enemyId) || 0;

        if (
            enemyId < 1 ||
            enemyId > MAX_ENEMY_ID
        ) {
            return;
        }

        // 敵1＝変数281、敵40＝変数320
        $gameVariables.setValue(
            enemyRoomVariableId(enemyId),
            0
        );

        // 同じ敵が複数の部屋に配置されている場合も
        // すべての該当部屋を処理する
        const slots =
            slotsForEnemy(enemyId);

        for (const slot of slots) {
            forceExitRoomBySlot(slot, enemyId);
        }
    }
    
    //==================================================
    // 敵15・16・23の退室先を全員分確保する
    //==================================================

    function planRoomExits(enemyId) {

        const plan = [];
        const used = new Set();

        for (const slot of slotsForEnemy(enemyId)) {

            const { x, y } =
                ROOM_ACTOR_POSITIONS[slot - 1];

            for (const ev of actorEventsInsideRoom(slot)) {

                // 消去済みイベントを除外
                if (ev.isErased()) continue;

                // 移動中・ジャンプ中・移動ルート実行中は保留
                if (
                    ev.isMoving() ||
                    ev.isJumping() ||
                    ev.isMoveRouteForcing()
                ) {
                    return null;
                }

                // 基準座標の下1マス、下2マスのみ候補
                const dest = [y + 1, y + 2].find(dy => {

                    // マップ外・予約済み座標を除外
                    if (
                        !$gameMap.isValid(x, dy) ||
                        used.has(x + "," + dy)
                    ) {
                        return false;
                    }

                    // 全方向が通行不可のマスを除外
                    if (
                        ![2, 4, 6, 8].some(d =>
                            $gameMap.isPassable(x, dy, d)
                        )
                    ) {
                        return false;
                    }

                    // アクター・敵・障害物イベントを確認
                    return !$gameMap.eventsXy(x, dy).some(e => {

                        if (e.isErased()) return false;

                        const u =
                            $gameSystem.EventToUnit(
                                e.eventId()
                            );

                        return (
                            u &&
                            (
                                u[0] === "actor" ||
                                u[0] === "enemy"
                            )
                        ) || (
                            e.isNormalPriority() &&
                            !e.isThrough()
                        );

                    });
                });

                // 移動先が確保できなければ全体を保留
                if (dest === undefined) {
                    return null;
                }

                // 他のアクターとの重複防止
                used.add(x + "," + dest);

                plan.push({
                    ev,
                    x,
                    y: dest,
                    id: actorIdFromEvent(ev)
                });
            }
        }

        return plan;
    } 
    
    // ============================================================================
    // 残り回数0到達時の敵ステート付与
    // ============================================================================

    // 敵ID : 付与するステートID
    const ZERO_ENEMY_STATE_RULES = {
        13: 82,
        20: 80
    };

    // 部屋1に対応するイベントID
    const ZERO_ENEMY_EVENT_BASE = 27;

    function applyZeroEnemyState(enemyId) {

        // 付与するステートIDを取得
        const stateId =
            ZERO_ENEMY_STATE_RULES[enemyId];

        // 設定対象外の敵
        if (!stateId) {
            return;
        }

        // ステートデータの存在確認
        if (!$dataStates || !$dataStates[stateId]) {
            return;
        }

        // SRPGシステムの存在確認
        if (
            !$gameSystem ||
            !$gameMap ||
            typeof $gameSystem.EventToUnit !== "function" ||
            typeof $gameSystem.isSRPGMode !== "function" ||
            !$gameSystem.isSRPGMode()
        ) {
            return;
        }

        // 既存の関数を利用して対象の部屋を取得
        const slots = slotsForEnemy(enemyId);

        for (const slot of slots) {

            // 部屋番号からイベントIDを取得
            const eventId =
                ZERO_ENEMY_EVENT_BASE + slot - 1;

            // イベントの存在確認
            const event = $gameMap.event(eventId);

            if (!event || event._erased) {
                continue;
            }

            // SRPGユニットを取得
            const unit =
                $gameSystem.EventToUnit(eventId);

            // 敵ユニット以外は対象外
            if (
                !unit ||
                unit[0] !== "enemy" ||
                !unit[1]
            ) {
                continue;
            }

            const enemy = unit[1];

            // 敵であることを確認
            if (
                typeof enemy.isEnemy !== "function" ||
                !enemy.isEnemy()
            ) {
                continue;
            }

            // 敵IDの一致確認
            if (enemy.enemyId() !== enemyId) {
                console.warn(
                    "[MapFixedPictureManager] 敵ID不一致",
                    {
                        eventId: eventId,
                        expectedEnemyId: enemyId,
                        actualEnemyId: enemy.enemyId()
                    }
                );
                continue;
            }

            // 戦闘不能の場合は付与しない
            if (enemy.isDead()) {
                continue;
            }

            // 付与済みの場合は再付与しない
            if (enemy.isStateAffected(stateId)) {
                continue;
            }

            // ステート付与
            enemy.addState(stateId);
        }
    }    

    function processZeroForEnemy(enemyId) {

        if (isCountSystemPaused()) return;

        enemyId = Number(enemyId) || 0;

        if (
            enemyId < 1 ||
            enemyId > MAX_ENEMY_ID
        ) {
            return;
        }
      
        // 敵19は601が4になるまで終了処理を禁止
        if (
            enemyId === ENEMY19_ID &&
            enemy19Progress() < 4
        ) {
            return;
        }        

        if (countForEnemy(enemyId) !== 0) {
            return;
        }

        // 同じ0到達処理を繰り返さない
        if (isZeroHandled(enemyId)) {
            return;
        }

        markZeroHandled(enemyId);

        // 残り回数0到達時の敵ステート付与
        applyZeroEnemyState(enemyId);

        // スイッチON対象かどうかに関係なく、
        // 0になった敵が配置されている部屋から強制退室
        forceExitRoomsForEnemy(enemyId);

        const rule =
            zeroActionRule(enemyId);        

        // スイッチONタイプ
        if (rule.turnOnSwitches) {
            const slots =
                slotsForEnemy(enemyId);

            for (const slot of slots) {
                $gameSwitches.setValue(
                    zeroSwitchA(slot),
                    true
                );

                $gameSwitches.setValue(
                    zeroSwitchB(slot),
                    true
                );
            }
        }

        // コモンイベントを共通キューへ追加
        enqueueZeroCommonEvent(
            enemyId,
            rule.commonEventId,
            rule.resetMode
        );
    }


    // ============================================================================
    // 部屋の加算・減算停止判定
    // 停止スイッチ、対応スイッチA・BのどれかがONなら停止
    // ============================================================================
    function isEnemyCountDecreasePaused(enemyId) {
        enemyId = Number(enemyId) || 0;

        if (
            !Number.isInteger(enemyId) ||
            enemyId < 1 ||
            enemyId > MAX_ENEMY_ID ||
            !$gameVariables ||
            !$gameSwitches
        ) {
            return false;
        }

        for (let slot = 1; slot <= MAX_SLOTS; slot++) {
            if (enemyIdAtSlot(slot) !== enemyId) {
                continue;
            }

            const pauseSwitchId =
                210 + (slot - 1) * 11;

            if (
                $gameSwitches.value(pauseSwitchId) ||
                $gameSwitches.value(zeroSwitchA(slot)) ||
                $gameSwitches.value(zeroSwitchB(slot))
            ) {
                return true;
            }
        }

        return false;
    }  

    // ========================================================================
    // 変数201～215に対象の敵IDが登録されているか
    // ========================================================================
    function isEnemyRegisteredInRoom(enemyId) {
        enemyId = Number(enemyId);

        if (
            !Number.isInteger(enemyId) ||
            enemyId < 1 ||
            enemyId > MAX_ENEMY_ID ||
            !$gameVariables
        ) {
            return false;
        }

        for (let variableId = 201; variableId <= 215; variableId++) {
            if (Number($gameVariables.value(variableId)) === enemyId) {
                return true;
            }
        }

        return false;
    }    

    function decreaseEnemyCount(
        enemyId,
        amount = 1
    ) {

        if (isCountSystemPaused()) return;

        enemyId = Number(enemyId) || 0;

        // 変数201～215に対象の敵IDがなければ減少しない
        if (!isEnemyRegisteredInRoom(enemyId)) {
            return;
        }

        // 敵19は変数601専用管理。
        // ステート・通常コマンドなどからは減算しない。
        if (enemyId === ENEMY19_ID) {
            return;
        }

        // 配置先の部屋の停止スイッチがONなら減算しない。
        // 停止中の減算は蓄積せず、その場で破棄する。
        if (isEnemyCountDecreasePaused(enemyId)) {
            return;
        }

        amount = Math.max(
            0,
            Number(amount) || 0
        );

        if (
            enemyId < 1 ||
            enemyId > MAX_ENEMY_ID
        ) {
            return;
        }

        if (amount <= 0) {
            return;
        }

        const variableId =
            enemyCountVariableId(enemyId);

        const oldValue =
            countForEnemy(enemyId);

        const newValue = Math.max(
            0,
            oldValue - amount
        );

        if (newValue === oldValue) {
            return;
        }

        $gameVariables.setValue(
            variableId,
            newValue
        );

        if (
            oldValue > 0 &&
            newValue === 0
        ) {
            processZeroForEnemy(enemyId);
        }
    }

    // ========================================================================
    // 残り回数の増加
    // 初期回数が上限。0・停止中・敵19は対象外。
    // ========================================================================
    function increaseEnemyCount(enemyId, amount = 1) {

        if (isCountSystemPaused()) return;

        enemyId = Number(enemyId);

        if (
            !Number.isInteger(enemyId) ||
            enemyId < 1 ||
            enemyId > MAX_ENEMY_ID ||
            enemyId === ENEMY19_ID
        ) {
            return;
        }

        // 変数201～215に対象の敵IDがなければ増加しない
        if (!isEnemyRegisteredInRoom(enemyId)) {
            return;
        }

        if (isEnemyCountDecreasePaused(enemyId)) {
            return;
        }

        amount = Number(amount);

        if (!Number.isFinite(amount) || amount <= 0) {
            return;
        }

        amount = Math.floor(amount);
        if (amount <= 0) {
            return;
        }

        // 初期回数が設定されている敵だけ対象
        if (
            !Object.prototype.hasOwnProperty.call(
                ENEMY_INITIAL_COUNTS,
                enemyId
            )
        ) {
            return;
        }

        const initialCount =
            Number(ENEMY_INITIAL_COUNTS[enemyId]);

        if (
            !Number.isFinite(initialCount) ||
            initialCount <= 0
        ) {
            return;
        }

        const upperLimit = Math.floor(initialCount);
        const oldValue = countForEnemy(enemyId);

        // 0からの復活はしない。
        // 初期回数以上の場合も変更しない。
        if (
            !Number.isFinite(oldValue) ||
            oldValue <= 0 ||
            oldValue >= upperLimit
        ) {
            return;
        }

        const newValue = Math.min(
            upperLimit,
            oldValue + amount
        );

        $gameVariables.setValue(
            enemyCountVariableId(enemyId),
            newValue
        );
    }

    // ========================================================================
    // ルールの設定に応じて増加・減少を振り分ける
    // operation省略時は従来どおり減少
    // ========================================================================
    function applyEnemyCountRule(rule) {

        if (isCountSystemPaused()) return;

        if (!rule) {
            return;
        }

        // スイッチ条件がある設定だけ、現在の状態を確認
        const conditionSwitchId =
            Number(rule.conditionSwitchId || 0);

        if (conditionSwitchId > 0) {
            const requiredValue =
                rule.conditionSwitchValue === true;

            if (
                $gameSwitches.value(conditionSwitchId) !==
                requiredValue
            ) {
                return;
            }
        }

        let enemyId = Number(rule.enemyId || 0);

        // 敵ID未指定の場合は、表示場所から取得
        if (!(enemyId > 0)) {
            const slot = Number(rule.slot || 0);

            if (
                !Number.isInteger(slot) ||
                slot < 1 ||
                slot > MAX_SLOTS
            ) {
                return;
            }

            enemyId = enemyIdAtSlot(slot);
        }

        const operation =
            String(rule.operation || "decrease")
                .trim()
                .toLowerCase();

        if (operation === "increase") {
            const amount =
                rule.amount == null
                    ? 1
                    : Number(rule.amount);

            increaseEnemyCount(enemyId, amount);
        } else if (operation === "decrease") {
            // 既存の減少量の解釈を維持
            decreaseEnemyCount(
                enemyId,
                Number(rule.amount || 1)
            );
        }
    }    

    function resetEnemyCount(enemyId) {

        if (isCountSystemPaused()) return;

        enemyId = Number(enemyId) || 0;

        if (
            enemyId < 1 ||
            enemyId > MAX_ENEMY_ID
        ) {
            return;
        }

        // 敵19専用の終了後初期化
        if (enemyId === ENEMY19_ID) {
            // 対応スイッチがすべてOFF、
            // かつ敵19の293が完了するまで待つ
            if (!canResetEnemy19()) {
                return;
            }

            enemy19SyncBusy = true;

            try {
                $gameVariables.setValue(
                    ENEMY19_PROGRESS_VARIABLE_ID,
                    0
                );

                $gameVariables.setValue(
                    enemyCountVariableId(ENEMY19_ID),
                    ENEMY_INITIAL_COUNTS[ENEMY19_ID]
                );

                clearZeroHandled(ENEMY19_ID);
            } finally {
                enemy19SyncBusy = false;
            }

            return;
        }

        // 他の敵は従来どおり
        if (
            !Object.prototype.hasOwnProperty.call(
                ENEMY_INITIAL_COUNTS,
                enemyId
            )
        ) {
            return;
        }

        const initialCount = Math.max(
            0,
            Number(
                ENEMY_INITIAL_COUNTS[enemyId]
            ) || 0
        );

        $gameVariables.setValue(
            enemyCountVariableId(enemyId),
            initialCount
        );

        clearZeroHandled(enemyId);
    }  


    function areZeroSwitchesOffForEnemy(enemyId) {
        enemyId = Number(enemyId) || 0;

        if (
            enemyId < 1 ||
            enemyId > MAX_ENEMY_ID
        ) {
            return false;
        }

        const slots = slotsForEnemy(enemyId);

        if (slots.length <= 0) {
            return false;
        }

        for (const slot of slots) {
            const switchA = zeroSwitchA(slot);
            const switchB = zeroSwitchB(slot);

            if (
                $gameSwitches.value(switchA) ||
                $gameSwitches.value(switchB)
            ) {
                return false;
            }
        }

        return true;
    }

    function decreaseSlotCount(
        slot,
        amount = 1
    ) {

        if (isCountSystemPaused()) return;

        slot = Number(slot) || 0;

        if (
            slot < 1 ||
            slot > MAX_SLOTS
        ) {
            return;
        }

        const enemyId = enemyIdAtSlot(slot);

        if (
            enemyId < 1 ||
            enemyId > MAX_ENEMY_ID
        ) {
            return;
        }

        decreaseEnemyCount(
            enemyId,
            amount
        );
    }

    function refreshSlot(slot) {
        const pictureId =
            pictureIdForSlot(slot);

        const current =
            $gameScreen.picture(pictureId);

        if (!isSlotEnabled(slot)) {
            if (
                current &&
                current._mapFixedEnemyCount
            ) {
                $gameScreen.erasePicture(
                    pictureId
                );
            }

            return;
        }

        const enemyId =
            enemyIdAtSlot(slot);

        if (
            enemyId < 1 ||
            enemyId > MAX_ENEMY_ID
        ) {
            if (
                current &&
                current._mapFixedEnemyCount
            ) {
                $gameScreen.erasePicture(
                    pictureId
                );
            }

            return;
        }

        const count =
            displayCountForEnemy(enemyId);

        const fixedImage =
            FIXED_ENEMY_IMAGES[enemyId];

        // 調査値取得機能がない場合も、未調査扱いにする
        const researchValue =
            window.EnemyResearch &&
            typeof window.EnemyResearch.value === "function"
                ? window.EnemyResearch.value(enemyId)
                : 0;

        // 調査値3未満は、残り回数に関係なく同じ画像
        const imageName =
            researchValue < 3
                ? "UI/roomnum/小数字/白はてな"
                : (fixedImage || countImageName(count));

        if (!imageName) {
            if (
                current &&
                current._mapFixedEnemyCount
            ) {
                $gameScreen.erasePicture(
                    pictureId
                );
            }

            return;
        }

        const pos =
            SLOT_POSITIONS[slot - 1];

        if (!pos) {
            return;
        }

        if (
            current &&
            current._mapFixedEnemyCount &&
            current._mapFixedSlot === slot &&
            current._mapFixedEnemyId === enemyId &&
            current._mapFixedCount === count &&
            current._mapFixedImageName === imageName &&
            current._mapFixedMapId === $gameMap.mapId() &&
            current._mapFixedOrigin === PICTURE_ORIGIN
        ) {
            return;
        }

        // 同じ管理画像が表示中なら、再表示しない。
        // この後の管理情報更新・0到達処理は従来どおり実行する。
        if (
            !current ||
            !current._mapFixedEnemyCount ||
            current.name() !== imageName ||
            current._mapFixedOrigin !== PICTURE_ORIGIN
        ) {
            $gameScreen.showPicture(
                pictureId,
                imageName,
                PICTURE_ORIGIN,
                0,
                0,
                PICTURE_SCALE_X,
                PICTURE_SCALE_Y,
                PICTURE_OPACITY,
                0
            );
        }

        const picture =
            $gameScreen.picture(pictureId);

        if (picture) {
            picture._mapFixedEnemyCount = true;
            picture._mapFixedSlot = slot;
            picture._mapFixedEnemyId = enemyId;
            picture._mapFixedCount = count;
            picture._mapFixedImageName = imageName;
            picture._mapFixedX = pos.x;
            picture._mapFixedY = pos.y;
            picture._mapFixedMapId =
                $gameMap.mapId();
            picture._mapFixedOrigin =
                PICTURE_ORIGIN;
        }

        if (
            count === 0 &&
            !fixedImage
        ) {
            processZeroForEnemy(enemyId);
        }
    }

    function refreshAllSlots() {
        for (
            let slot = 1;
            slot <= MAX_SLOTS;
            slot++
        ) {
            refreshSlot(slot);
        }
    }

    const _Game_Picture_initialize =
        Game_Picture.prototype.initialize;

    Game_Picture.prototype.initialize =
        function() {
            _Game_Picture_initialize.call(this);

            this._mapFixedEnemyCount = false;
            this._mapFixedSlot = 0;
            this._mapFixedEnemyId = 0;
            this._mapFixedImageName = "";
            this._mapFixedCount = 0;
            this._mapFixedX = 0;
            this._mapFixedY = 0;
            this._mapFixedMapId = 0;
            this._mapFixedOrigin = 1;
        };

    const _Sprite_Picture_updatePosition =
        Sprite_Picture.prototype.updatePosition;

    Sprite_Picture.prototype.updatePosition =
        function() {
            const picture = this.picture();

            if (
                picture &&
                picture._mapFixedEnemyCount
            ) {
                if (
                    picture._mapFixedMapId !==
                    $gameMap.mapId()
                ) {
                    this.x = -9999;
                    this.y = -9999;
                    return;
                }

                const tileWidth =
                    $gameMap.tileWidth();

                const tileHeight =
                    $gameMap.tileHeight();

                const screenX =
                    (
                        $gameMap.adjustX(
                            picture._mapFixedX
                        ) + 0.5
                    ) * tileWidth;

                const screenY =
                    (
                        $gameMap.adjustY(
                            picture._mapFixedY
                        ) + 0.5
                    ) * tileHeight;

                let mapScreenX;
                let mapScreenY;

                if (
                    picture._mapFixedOrigin === 0
                ) {
                    mapScreenX =
                        screenX - tileWidth / 2;

                    mapScreenY =
                        screenY - tileHeight / 2;
                } else {
                    mapScreenX = screenX;
                    mapScreenY = screenY;
                }

                const scene =
                    SceneManager._scene;

                const spriteset =
                    scene && scene._spriteset;

                const baseSprite =
                    spriteset &&
                    spriteset._baseSprite;

                const pictureContainer =
                    this.parent;

                if (
                    baseSprite &&
                    pictureContainer
                ) {
                    const baseScaleX =
                        baseSprite.scale.x;

                    const baseScaleY =
                        baseSprite.scale.y;

                    const globalX =
                        baseSprite.x +
                        mapScreenX * baseScaleX;

                    const globalY =
                        baseSprite.y +
                        mapScreenY * baseScaleY;

                    let extraScale = 1.0;

                    if (baseScaleX <= 0.66) {
                        extraScale = 0.85;
                    } else if (
                        baseScaleX <= 0.81
                    ) {
                        extraScale = 0.90;
                    }

                    const sizeCorrectionX =
                        tileWidth *
                        baseScaleX *
                        (1 - extraScale) / 2;

                    const sizeCorrectionY =
                        tileHeight *
                        baseScaleY *
                        (1 - extraScale) / 2;

                    this.x =
                        (
                            globalX -
                            pictureContainer.x
                        ) /
                        pictureContainer.scale.x +
                        sizeCorrectionX;

                    this.y =
                        (
                            globalY -
                            pictureContainer.y
                        ) /
                        pictureContainer.scale.y +
                        sizeCorrectionY;
                } else {
                    this.x = mapScreenX;
                    this.y = mapScreenY;
                }

                return;
            }

            _Sprite_Picture_updatePosition.call(
                this
            );
        };

    const _MapFixedPicture_SpritePicture_updateScale =
        Sprite_Picture.prototype.updateScale;

    Sprite_Picture.prototype.updateScale =
        function() {
            _MapFixedPicture_SpritePicture_updateScale.call(
                this
            );

            const picture = this.picture();

            if (
                !picture ||
                !picture._mapFixedEnemyCount
            ) {
                return;
            }

            const scene =
                SceneManager._scene;

            const spriteset =
                scene && scene._spriteset;

            const baseSprite =
                spriteset &&
                spriteset._baseSprite;

            if (!baseSprite) {
                return;
            }

            const baseScaleX =
                baseSprite.scale.x;

            const baseScaleY =
                baseSprite.scale.y;

            let extraScale = 1.0;

            if (baseScaleX <= 0.66) {
                extraScale = 0.85;
            } else if (
                baseScaleX <= 0.81
            ) {
                extraScale = 0.90;
            }

            this.scale.x *=
                baseScaleX * extraScale;

            this.scale.y *=
                baseScaleY * extraScale;
        };

    // ============================================================================
    // 敵31：部屋内でアクターが新しく戦闘不能になったら1減算
    // ============================================================================

    const ENEMY31_DEATH_ENEMY_ID = 31;
    const ENEMY31_DEATH_STATE_ID = 1;

    // 対象マップかつSRPG中だけ有効
    function isEnemy31DeathCheckActive() {
        return !!(
            $gameSystem &&
            $gameMap &&
            $gameVariables &&
            $gameSwitches &&
            MAP_IDS.includes($gameMap.mapId()) &&
            typeof $gameSystem.isSRPGMode === "function" &&
            $gameSystem.isSRPGMode()
        );
    }

    // 減算待ちデータ。
    // Game_Systemに保存し、セーブ・ロードにも引き継ぐ。
    function enemy31DeathQueue() {
        if (
            !Array.isArray(
                $gameSystem._mapFixedEnemy31DeathQueue
            )
        ) {
            $gameSystem._mapFixedEnemy31DeathQueue = [];
        }

        return $gameSystem._mapFixedEnemy31DeathQueue;
    }

    // 戦闘不能になる直前の部屋を調べる
    function captureEnemy31DeathRoom(actor) {

        if (isCountSystemPaused()) return null;

        if (!isEnemy31DeathCheckActive()) {
            return null;
        }

        if (
            !actor ||
            !actor.isActor() ||
            actor.isStateAffected(ENEMY31_DEATH_STATE_ID)
        ) {
            return null;
        }

        // 停止中に発生した戦闘不能は記録しない
        if (
            isEnemyCountDecreasePaused(
                ENEMY31_DEATH_ENEMY_ID
            )
        ) {
            return null;
        }

        // すでに0なら追加処理なし
        if (countForEnemy(ENEMY31_DEATH_ENEMY_ID) <= 0) {
            return null;
        }

        const actorId = actor.actorId();
        const slots = slotsForEnemy(ENEMY31_DEATH_ENEMY_ID);

        for (const event of $gameMap.events()) {
            // すでに消去されているイベントは対象外
            if (event.isErased()) {
                continue;
            }

            if (actorIdFromEvent(event) !== actorId) {
                continue;
            }

            for (const slot of slots) {
                if (isActorInsideRoomPosition(event, slot)) {
                    return {
                        mapId: $gameMap.mapId(),
                        slot: slot
                    };
                }
            }
        }

        return null;
    }

    // 実際にステートが新規登録される箇所を監視する。
    // addState経由と、HP0による登録の両方を対象にする。
    const _MapFixedEnemy31_GameActor_addNewState =
        Game_Actor.prototype.addNewState;

    Game_Actor.prototype.addNewState = function(stateId) {
        const deathRoom =
            Number(stateId) === ENEMY31_DEATH_STATE_ID
                ? captureEnemy31DeathRoom(this)
                : null;

        _MapFixedEnemy31_GameActor_addNewState.call(
            this,
            stateId
        );

        // 実際にステート1が付いた場合だけ記録する
        if (
            deathRoom &&
            this.isStateAffected(ENEMY31_DEATH_STATE_ID)
        ) {
            enemy31DeathQueue().push(deathRoom);
        }
    };

    // 戦闘不能の登録処理を抜けた後、マップ更新側で減算する
    function processEnemy31DeathQueue() {

        if (isCountSystemPaused()) return;

        if (!$gameSystem) {
            return;
        }

        const queue = enemy31DeathQueue();

        if (queue.length === 0) {
            return;
        }

        // 先に取り出して、同じ記録の再処理を防ぐ
        const pending = queue.splice(0, queue.length);

        // SRPG終了後・対象外マップでは破棄する
        if (!isEnemy31DeathCheckActive()) {
            return;
        }

        for (const data of pending) {
            // マップ移動後に別の部屋へ誤適用しない
            if (data.mapId !== $gameMap.mapId()) {
                continue;
            }

            // 敵の配置が変わっていた場合は破棄する
            if (
                enemyIdAtSlot(data.slot) !==
                ENEMY31_DEATH_ENEMY_ID
            ) {
                continue;
            }

            // 現在位置や現在の生死は再判定しない。
            // 戦闘不能になった瞬間の部屋を使用する。
            //
            // 停止判定・0到達処理は既存関数に任せる。
            decreaseEnemyCount(
                ENEMY31_DEATH_ENEMY_ID,
                1
            );
        }
    } 
    
    // ========================================================================
    // 敵自身へのステート新規付与による残り回数減算
    // ========================================================================

    const ENEMY_SELF_STATE_RULES = [
        // 以下は設定例です。実際に使う敵ID・ステートIDへ変更してください。

        {
            enemyId: 39,
            states: [18],
            amount: 1
        }
    ];

    // 敵39以外の敵にステート18が新しく付いたら、
    // 敵39の残り回数を1減らす。
    const _MapFixedPicture_GameEnemy_addState =
        Game_Enemy.prototype.addState;

    Game_Enemy.prototype.addState = function(stateId) {
        const wasAffected = this.isStateAffected(stateId);

        // 元のステート付与処理を実行する
        _MapFixedPicture_GameEnemy_addState.call(this, stateId);

        if (Number(stateId) !== 18) return;
        if (this.enemyId() === 39) return;
        if (wasAffected || !this.isStateAffected(stateId)) return;
        if (!$gameSystem || !$gameSystem.isSRPGMode()) return;

        decreaseEnemyCount(39, 1);
    };

    const _MapFixedPicture_GameActor_addState =
        Game_Actor.prototype.addState;

    Game_Actor.prototype.addState =
        function(stateId) {
            // StateRecoverによる下位ステート付与かを確認する
            const excludeRecoverAddition =
                this._stateRecoverMapFixedExcludedStateId ===
                Number(stateId);

            const wasAffected =
                this.isStateAffected(stateId);

            // ステート付与そのものは、必ず通常どおり実行する
            _MapFixedPicture_GameActor_addState.call(
                this,
                stateId
            );

            const isAffected =
                this.isStateAffected(stateId);

            if (
                excludeRecoverAddition ||
                wasAffected ||
                !isAffected
            ) {
                return;
            }

            const actorId =
                this.actorId();

            for (
                const rule of
                GLOBAL_ACTOR_STATE_RULES
            ) {
                const states =
                    Array.isArray(rule.states)
                        ? rule.states
                        : [];

                const matched =
                    states.some(
                        id =>
                            Number(id) ===
                            Number(stateId)
                    );

                if (!matched) {
                    continue;
                }

                applyEnemyCountRule(rule);

            }

            for (
                const rule of
                PERSONAL_ACTOR_STATE_RULES
            ) {
                if (
                    Number(rule.actorId) !==
                    Number(actorId)
                ) {
                    continue;
                }

                if (
                    Number(rule.stateId) !==
                    Number(stateId)
                ) {
                    continue;
                }

                applyEnemyCountRule(rule);                

            }
        };

    function getAllGameActors() {
        if (
            !$gameActors ||
            !$gameActors._data
        ) {
            return [];
        }

        return $gameActors._data.filter(
            actor => !!actor
        );
    }

    function anyActorHasState(stateId) {
        const actors =
            getAllGameActors();

        return actors.some(
            actor =>
                actor.isStateAffected(
                    Number(stateId)
                )
        );
    }

    function anyActorHasAnyState(states) {
        const stateList =
            Array.isArray(states)
                ? states.map(Number)
                : [];

        if (stateList.length <= 0) {
            return false;
        }

        const actors =
            getAllGameActors();

        return actors.some(
            actor =>
                stateList.some(
                    stateId =>
                        actor.isStateAffected(
                            stateId
                        )
                )
        );
    }

    function processEachActorStateRemoved(
        actorId,
        removedStateId
    ) {
        for (
            const rule of
            ACTOR_STATE_REMOVED_EACH_RULES
        ) {
            if (
                !rule ||
                !Array.isArray(rule.states)
            ) {
                continue;
            }

            const matched =
                rule.states.some(
                    stateId =>
                        Number(stateId) ===
                        Number(removedStateId)
                );

            if (!matched) {
                continue;
            }

            applyEnemyCountRule(rule);            


        }
    }

    function processIndividualStateRemoved(
        removedStateId
    ) {
        for (
            const rule of
            ALL_ACTORS_STATE_REMOVED_INDIVIDUAL_RULES
        ) {
            const states =
                Array.isArray(rule.states)
                    ? rule.states.map(Number)
                    : [];

            if (
                !states.includes(
                    Number(removedStateId)
                )
            ) {
                continue;
            }

            if (
                anyActorHasState(
                    removedStateId
                )
            ) {
                continue;
            }

            applyEnemyCountRule(rule);            

        }
    }

    function processGroupStateRemoved(
        removedStateId
    ) {
        for (
            const rule of
            ALL_ACTORS_STATE_REMOVED_GROUP_RULES
        ) {
            const states =
                Array.isArray(rule.states)
                    ? rule.states.map(Number)
                    : [];

            if (
                !states.includes(
                    Number(removedStateId)
                )
            ) {
                continue;
            }

            if (
                anyActorHasAnyState(states)
            ) {
                continue;
            }

            applyEnemyCountRule(rule);            

        }
    }

    // 死亡処理中のアクターだけ、
    // ステート解除による残り回数の減算を除外する。
    const mapFixedDyingActors = new WeakSet();

    const _MapFixedPicture_GameBattlerBase_die =
        Game_BattlerBase.prototype.die;

    Game_BattlerBase.prototype.die = function() {
        const alreadyDying =
            mapFixedDyingActors.has(this);

        mapFixedDyingActors.add(this);

        try {
            return _MapFixedPicture_GameBattlerBase_die.apply(
                this,
                arguments
            );
        } finally {
            if (!alreadyDying) {
                mapFixedDyingActors.delete(this);
            }
        }
    };    

    let mapFixedStateClearDepth = 0;

    // 強制退室によるステート解除中は、
    // 「ステート解除による残り回数減少」を実行しない
    let mapFixedForceExitStateRemovalDepth = 0;    

    const _MapFixedPicture_GameBattlerBase_eraseState =
        Game_BattlerBase.prototype.eraseState;

    Game_BattlerBase.prototype.eraseState =
        function(stateId) {
            const isActorTarget =
                this.isActor &&
                this.isActor();

            const wasAffected =
                isActorTarget &&
                this.isStateAffected(stateId);

            _MapFixedPicture_GameBattlerBase_eraseState.call(
                this,
                stateId
            );

            if (!wasAffected) {
                return;
            }

            if (
                mapFixedDyingActors.has(this) ||
                mapFixedStateClearDepth > 0 ||
                mapFixedForceExitStateRemovalDepth > 0
            ) {
                return;
            }   

            processEachActorStateRemoved(
                this.actorId(),
                stateId
            );

            processIndividualStateRemoved(
                stateId
            );

            processGroupStateRemoved(
                stateId
            );
        };

    const _MapFixedPicture_GameBattlerBase_clearStates =
        Game_BattlerBase.prototype.clearStates;

    Game_BattlerBase.prototype.clearStates =
        function() {
            // 死亡処理中は、ステートの一括解除だけ実行する。
            // 解除による残り回数の減算判定は行わない。
            if (mapFixedDyingActors.has(this)) {
                return _MapFixedPicture_GameBattlerBase_clearStates.apply(
                    this,
                    arguments
                );
            }

            const isActorTarget =
                this.isActor &&
                this.isActor();

            if (!isActorTarget) {
                _MapFixedPicture_GameBattlerBase_clearStates.call(
                    this
                );
                return;
            }

            if (
                !this._states ||
                this._states.length <= 0
            ) {
                _MapFixedPicture_GameBattlerBase_clearStates.call(
                    this
                );
                return;
            }

            const eachRemovedStatesBefore =
                new Set();

            for (
                const rule of
                ACTOR_STATE_REMOVED_EACH_RULES
            ) {
                if (
                    !rule ||
                    !Array.isArray(rule.states)
                ) {
                    continue;
                }

                for (
                    const stateId of
                    rule.states
                ) {
                    const id =
                        Number(stateId);

                    if (
                        this.isStateAffected(id)
                    ) {
                        eachRemovedStatesBefore.add(
                            id
                        );
                    }
                }
            }

            const individualBefore =
                new Map();

            ALL_ACTORS_STATE_REMOVED_INDIVIDUAL_RULES.forEach(
                (rule, ruleIndex) => {
                    const states =
                        Array.isArray(rule.states)
                            ? rule.states.map(Number)
                            : [];

                    for (
                        const stateId of
                        states
                    ) {
                        const key =
                            `${ruleIndex}:${stateId}`;

                        individualBefore.set(
                            key,
                            anyActorHasState(stateId)
                        );
                    }
                }
            );

            const groupBefore =
                new Map();

            ALL_ACTORS_STATE_REMOVED_GROUP_RULES.forEach(
                (rule, ruleIndex) => {
                    const states =
                        Array.isArray(rule.states)
                            ? rule.states.map(Number)
                            : [];

                    groupBefore.set(
                        ruleIndex,
                        anyActorHasAnyState(states)
                    );
                }
            );

            mapFixedStateClearDepth++;

            try {
                _MapFixedPicture_GameBattlerBase_clearStates.call(
                    this
                );
            } finally {
                mapFixedStateClearDepth--;
            }

            for (
                const stateId of
                eachRemovedStatesBefore
            ) {
                if (
                    !this.isStateAffected(
                        stateId
                    )
                ) {
                    processEachActorStateRemoved(
                        this.actorId(),
                        stateId
                    );
                }
            }

            ALL_ACTORS_STATE_REMOVED_INDIVIDUAL_RULES.forEach(
                (rule, ruleIndex) => {
                    const states =
                        Array.isArray(rule.states)
                            ? rule.states.map(Number)
                            : [];

                    for (
                        const stateId of
                        states
                    ) {
                        const key =
                            `${ruleIndex}:${stateId}`;

                        if (
                            individualBefore.get(
                                key
                            ) !== true
                        ) {
                            continue;
                        }

                        if (
                            anyActorHasState(
                                stateId
                            )
                        ) {
                            continue;
                        }

                        applyEnemyCountRule(rule);                        

                    }
                }
            );

            ALL_ACTORS_STATE_REMOVED_GROUP_RULES.forEach(
                (rule, ruleIndex) => {
                    if (
                        groupBefore.get(
                            ruleIndex
                        ) !== true
                    ) {
                        return;
                    }

                    const states =
                        Array.isArray(rule.states)
                            ? rule.states.map(Number)
                            : [];

                    if (
                        anyActorHasAnyState(
                            states
                        )
                    ) {
                        return;
                    }

                    applyEnemyCountRule(rule);                    

                }
            );
        };

    const _Game_Switches_setValue =
        Game_Switches.prototype.setValue;

    Game_Switches.prototype.setValue =
        function(switchId, value) {
            const oldValue =
                this.value(switchId);

            _Game_Switches_setValue.call(
                this,
                switchId,
                value
            );

            const newValue =
                this.value(switchId);

            // スイッチ419がONなら残り回数関連の処理を停止
            if (isCountSystemPaused()) return;

            // 敵35：177がOFF→ONになった瞬間、残り回数を3にする            

            if (
                Number(switchId) === 177 &&
                !oldValue &&
                newValue &&
                $gameVariables
            ) {
                $gameVariables.setValue(
                    enemyCountVariableId(35),
                    3
                );

                // 以前の0到達済み記録を解除
                clearZeroHandled(35);
            }                           

            if (
                oldValue &&
                !newValue
            ) {
                for (
                    let slot = 1;
                    slot <= MAX_SLOTS;
                    slot++
                ) {
                    const switchA =
                        zeroSwitchA(slot);

                    const switchB =
                        zeroSwitchB(slot);

                    if (
                        Number(switchId) !==
                            switchA &&
                        Number(switchId) !==
                            switchB
                    ) {
                        continue;
                    }

                    const enemyId =
                        enemyIdAtSlot(slot);

                    if (
                        enemyId < 1 ||
                        enemyId > MAX_ENEMY_ID
                    ) {
                        continue;
                    }

                    if (
                        countForEnemy(enemyId) !==
                        0
                    ) {
                        continue;
                    }

                    if (
                        !areZeroSwitchesOffForEnemy(
                            enemyId
                        )
                    ) {
                        continue;
                    }

                    resetEnemyCount(enemyId);
                }
            }

            if (
                !oldValue &&
                newValue
            ) {
                for (
                    const rule of
                    SWITCH_RULES
                ) {
                    if (
                        Number(rule.switchId) !==
                        Number(switchId)
                    ) {
                        continue;
                    }

                    applyEnemyCountRule(rule);                    

                }
            }
        };

    function actorIdFromEvent(event) {
        if (!event) {
            return 0;
        }

        if (!$gameSystem) {
            return 0;
        }

        if (!$gameSystem.EventToUnit) {
            return 0;
        }

        const unit =
            $gameSystem.EventToUnit(
                event.eventId()
            );

        if (
            !unit ||
            !unit[1]
        ) {
            return 0;
        }

        const battler = unit[1];

        if (
            battler.isActor &&
            battler.isActor()
        ) {
            return battler.actorId();
        }

        return 0;
    }

    function enemy16ControlData() {
        if (
            !$gameSystem
                ._mapFixedEnemy16Control
        ) {
            $gameSystem
                ._mapFixedEnemy16Control = {
                    active: false,
                    elapsedTurns: 0,
                    firstActorId: 0,
                    firstHasEntered: false,
                    firstWasInside: false,
                    otherWasInside: false
                };
        }

        return $gameSystem
            ._mapFixedEnemy16Control;
    }

    function enemy16TargetPositions() {
        const result = [];

        for (
            let slot = 1;
            slot <= MAX_SLOTS;
            slot++
        ) {
            if (
                enemyIdAtSlot(slot) !==
                SPECIAL_ENEMY_ID
            ) {
                continue;
            }

            const pos =
                SPECIAL_SLOT_POSITIONS[
                    slot - 1
                ];

            if (pos) {
                result.push(pos);
            }
        }

        return result;
    }

    function actorIdsAtEnemy16Positions() {
        const positions =
            enemy16TargetPositions();

        if (positions.length <= 0) {
            return [];
        }

        const result = [];

        for (
            const event of
            $gameMap.events()
        ) {
            const actorId =
                actorIdFromEvent(event);

            if (actorId <= 0) {
                continue;
            }

            const inside =
                positions.some(
                    pos =>
                        event.x === pos.x &&
                        event.y === pos.y
                );

            if (inside) {
                result.push(actorId);
            }
        }

        return result;
    }

    function setEnemy16CountToZero() {

        if (isCountSystemPaused()) return;

        const current =
            countForEnemy(
                SPECIAL_ENEMY_ID
            );

        if (current > 0) {
            decreaseEnemyCount(
                SPECIAL_ENEMY_ID,
                current
            );
        }
    }

    function startEnemy16Control() {

        if (isCountSystemPaused()) return;

        $gameVariables.setValue(
            FIRST_ACTOR_VARIABLE_ID,
            0
        );

        $gameVariables.setValue(
            OTHER_ACTOR_VARIABLE_ID,
            0
        );

        $gameSwitches.setValue(
            FIRST_ACTOR_SWITCH_ID,
            false
        );

        $gameSystem
            ._mapFixedEnemy16Control = {
                active: true,
                elapsedTurns: 0,
                firstActorId: 0,
                firstHasEntered: false,
                firstWasInside: false,
                otherWasInside: false
            };

        checkEnemy16PositionControl();
    }

    function stopEnemy16Control() {

        if (isCountSystemPaused()) return;

        const data =
            enemy16ControlData();

        data.active = false;
        data.elapsedTurns = 0;
        data.firstWasInside = false;
        data.otherWasInside = false;
    }

    function checkEnemy16PositionControl() {

        if (isCountSystemPaused()) return;

        const data =
            enemy16ControlData();

        if (
            !data.active ||
            !$gameMap
        ) {
            return;
        }

        const actorIds =
            actorIdsAtEnemy16Positions();

        const variableFirstActorId =
            Number(
                $gameVariables.value(
                    FIRST_ACTOR_VARIABLE_ID
                )
            ) || 0;

        // 変数378とスイッチ92から、
        // 最初のアクターを登録
        if (
            data.firstActorId <= 0 &&
            $gameSwitches.value(
                FIRST_ACTOR_SWITCH_ID
            ) &&
            variableFirstActorId > 0
        ) {
            data.firstActorId =
                variableFirstActorId;
        }

        if (data.firstActorId <= 0) {
            return;
        }

        const firstInside =
            actorIds.includes(
                data.firstActorId
            );

        // 最初のアクターが対象座標へ入った瞬間
        if (
            firstInside &&
            !data.firstWasInside
        ) {
            // 敵16の残り回数を初期値へ戻す
            resetEnemyCount(
                SPECIAL_ENEMY_ID
            );

            // 3ターン計測を0へ戻す
            data.elapsedTurns = 0;

            data.firstHasEntered = true;
        }

        // 最初のアクターが対象座標から離れた瞬間
        if (
            !firstInside &&
            data.firstWasInside
        ) {
            // 3ターン計測を0から再開
            data.elapsedTurns = 0;
        }

        data.firstWasInside =
            firstInside;
    }    


    function advanceEnemy16Turn() {

        if (isCountSystemPaused()) return;

        const data = enemy16ControlData();

        if (!data.active) {
            return;
        }

        // 入退室の確認は停止中も実行する。
        // 入室による回数回復・入退室による計測リセットは従来どおり。
        checkEnemy16PositionControl();

        // 部屋の停止スイッチがONなら、
        // 経過ターンを増やさず現在値を保持する。
        if (isEnemyCountDecreasePaused(SPECIAL_ENEMY_ID)) {
            return;
        }

        // 登録アクターが対象座標にいる間も計測を停止する。
        if (
            data.firstActorId > 0 &&
            data.firstWasInside
        ) {
            return;
        }

        data.elapsedTurns++;

        if (
            data.elapsedTurns >=
            SPECIAL_TURN_INTERVAL
        ) {
            decreaseEnemyCount(
                SPECIAL_ENEMY_ID,
                1
            );

            data.elapsedTurns = 0;
        }
    }

    const positionInside = new Map();

    // ============================================================================
    // 防具ID51を装備しているか
    // ============================================================================

    function hasRequiredPositionArmor(actor) {
        if (!actor) {
            return false;
        }

        const armor =
            $dataArmors[
                REQUIRED_POSITION_ARMOR_ID
            ];

        return !!(
            armor &&
            actor.isEquipped(armor)
        );
    }

    // ============================================================================
    // 指定装備なしで対象座標へ入った瞬間の判定
    // ============================================================================

    function checkUnequippedPositionRules() {

        if (isCountSystemPaused()) return;

        if (
            !$gameMap ||
            !$gameSystem
        ) {
            return;
        }

        const currentKeys =
            new Set();

        for (
            const event of
            $gameMap.events()
        ) {
            const actorId =
                actorIdFromEvent(event);

            if (actorId <= 0) {
                continue;
            }

            const actor =
                $gameActors.actor(actorId);

            if (!actor) {
                continue;
            }

            for (
                let slot = 1;
                slot <=
                    UNEQUIPPED_SLOT_POSITIONS.length;
                slot++
            ) {
                const position =
                    UNEQUIPPED_SLOT_POSITIONS[
                        slot - 1
                    ];

                const key =
                    `${actorId}:${slot}`;

                const inside =
                    event.x === position.x &&
                    event.y === position.y;

                if (inside) {
                    currentKeys.add(key);
                }

                const wasInside =
                    unequippedPositionInside
                        .get(key) === true;
                    

                // 対象の敵が配置された部屋への進入時だけ処理する
                if (
                    inside &&
                    !wasInside &&
                    enemyIdAtSlot(slot) === UNEQUIPPED_TARGET_ENEMY_ID
                ) {
                    if (
                        UNEQUIPPED_TARGET_ENEMY_ID >=
                            1 &&
                        UNEQUIPPED_TARGET_ENEMY_ID <=
                            MAX_ENEMY_ID
                    ) {
                        if (
                            hasRequiredPositionArmor(
                                actor
                            )
                        ) {
                            // 防具ID51を装備している：
                            // 残り回数を初期値へ戻す
                            resetEnemyCount(
                                UNEQUIPPED_TARGET_ENEMY_ID
                            );
                        } else {
                            // 防具ID51を装備していない：
                            // 残り回数を1減らす
                            decreaseEnemyCount(
                                UNEQUIPPED_TARGET_ENEMY_ID,
                                1
                            );
                        }
                    }
                }
            }
        }

        // 現在対象座標にいる
        // アクターと場所の組み合わせを保存
        unequippedPositionInside.clear();

        for (const key of currentKeys) {
            unequippedPositionInside.set(
                key,
                true
            );
        }
    }    


    function checkPositionRules() {

        if (isCountSystemPaused()) return;

        if (
            POSITION_RULES.length <= 0
        ) {
            return;
        }

        const actorEvents = [];

        for (
            const event of
            $gameMap.events()
        ) {
            const actorId =
                actorIdFromEvent(event);

            if (actorId > 0) {
                actorEvents.push({
                    event: event,
                    actorId: actorId
                });
            }
        }

        POSITION_RULES.forEach(
            (rule, ruleIndex) => {
                const ruleMapId =
                    Number(
                        rule.mapId || 0
                    );

                for (
                    const data of
                    actorEvents
                ) {
                    const actorId =
                        data.actorId;

                    if (
                        Number(
                            rule.actorId || 0
                        ) !== 0 &&
                        Number(
                            rule.actorId
                        ) !== actorId
                    ) {
                        continue;
                    }

                    const key =
                        `${ruleIndex}:${actorId}`;

                    const inCorrectMap =
                        ruleMapId === 0 ||
                        ruleMapId ===
                            $gameMap.mapId();

                    const inside =
                        inCorrectMap &&
                        data.event.x ===
                            Number(rule.x) &&
                        data.event.y ===
                            Number(rule.y);

                    const wasInside =
                        positionInside.get(
                            key
                        ) === true;

                    if (
                        inside &&
                        !wasInside
                    ) {

                        applyEnemyCountRule(rule);                        

                    }

                    positionInside.set(
                        key,
                        inside
                    );
                }
            }
        );
    }

    // ============================================================================
    // 共通キューのコモンイベント開始・終了検出
    // ============================================================================

    const _Game_Interpreter_setupReservedCommonEvent =
        Game_Interpreter.prototype
            .setupReservedCommonEvent;

    Game_Interpreter.prototype
        .setupReservedCommonEvent =
        function() {
            let queueData = null;

            if (
                $gameTemp &&
                $gameTemp.isCommonEventReserved()
            ) {

                const reservedCommonEventId =
                    Array.isArray(
                        $gameTemp._commonEventQueue
                    )
                        ? Number(
                            $gameTemp._commonEventQueue[0]
                        ) || 0
                        : Number(
                            $gameTemp._commonEventId
                        ) || 0;

                queueData =
                    zeroCommonEventQueue()
                        .find(
                            data =>
                                data.phase ===
                                    "reserved" &&
                                Number(
                                    data.commonEventId
                                ) ===
                                    reservedCommonEventId
                        ) || null;
            }

            // スイッチ419がONの間は、
            // このプラグインの0到達コモンイベントを開始しない
            if (queueData && isCountSystemPaused()) {
                return false;
            }

            const result =
                _Game_Interpreter_setupReservedCommonEvent
                    .call(this);            


            if (
                result &&
                queueData
            ) {
                queueData.phase = "running";

                const enemyId =
                    Number(
                        queueData.enemyId
                    ) || 0;

                this._mapFixedZeroEnemyId =
                    enemyId;

                this._mapFixedZeroCommonEventId =
                    Number(
                        queueData.commonEventId
                    ) || 0;

                // コモンイベント293へ、
                // 今回0になった敵IDを渡す
                $gameVariables.setValue(
                    ZERO_TRIGGER_ENEMY_VARIABLE_ID,
                    enemyId
                );
            }

            return result;
        };

    const _Game_Interpreter_terminate =
        Game_Interpreter.prototype.terminate;

    Game_Interpreter.prototype.terminate =
        function() {
            const enemyId =
                Number(
                    this._mapFixedZeroEnemyId
                ) || 0;

            const commonEventId =
                Number(
                    this
                        ._mapFixedZeroCommonEventId
                ) || 0;

            _Game_Interpreter_terminate.call(
                this
            );

            if (
                enemyId > 0 &&
                commonEventId > 0
            ) {
                this._mapFixedZeroEnemyId = 0;
                this._mapFixedZeroCommonEventId = 0;

                completeZeroCommonEvent(
                    enemyId,
                    commonEventId
                );
            }
        };    

    const _Scene_Map_update =
        Scene_Map.prototype.update;

    Scene_Map.prototype.update =
        function() {
            _Scene_Map_update.call(this);

            if (
                SceneManager
                    .isSceneChanging()
            ) {
                return;
            }

            // スイッチ419がONの間はピクチャ表示のみ更新
            if (isCountSystemPaused()) {
                refreshAllSlots();
                return;
            }

            //==================================================
            // 敵15・16・23の退室保留処理
            // 10フレームごとに再確認
            //==================================================

            const pending = $gameMap._fixedExitPending;

            if (pending && Graphics.frameCount % 10 === 0) {

                for (const key of Object.keys(pending)) {

                    const id = Number(key);

                    // 保留条件がなくなった場合は削除
                    if (
                        pending[key] !== $gameMap.mapId() ||
                        countForEnemy(id) !== 0 ||
                        isZeroHandled(id) ||
                        !slotsForEnemy(id).length
                    ) {

                        delete pending[key];

                    } else {

                        // 退室処理を再試行
                        processZeroForEnemy(id);

                    }
                }
            }

            // 敵19の表示・内部回数を同期。
            // 初回表示やセーブロード後にも対応する。
            syncEnemy19Count();            

            // 敵19の終了条件が揃っていたら初期化
            if (canResetEnemy19()) {
                resetEnemyCount(ENEMY19_ID);
            }

            // 敵31：戦闘不能による減算待ちを処理
            processEnemy31DeathQueue();

            // 待機中の0到達コモンイベントを順番に予約
            tryReserveNextZeroCommonEvent();

            refreshAllSlots();
            checkPositionRules();
        };

    const _Game_Player_performTransfer =
        Game_Player.prototype.performTransfer;

    Game_Player.prototype.performTransfer =
        function() {
            if (ERASE_ON_TRANSFER) {
                for (
                    let slot = 1;
                    slot <= MAX_SLOTS;
                    slot++
                ) {
                    const pictureId =
                        pictureIdForSlot(
                            slot
                        );

                    const picture =
                        $gameScreen.picture(
                            pictureId
                        );

                    if (
                        picture &&
                        picture
                            ._mapFixedEnemyCount
                    ) {
                        $gameScreen.erasePicture(
                            pictureId
                        );
                    }
                }
            }

            positionInside.clear();
            unequippedPositionInside.clear();

            _Game_Player_performTransfer.call(
                this
            );
        };

    PluginManager.registerCommand(
        pluginName,
        "CheckPositions",
        () => {
            checkPositionRules();
            checkEnemy16PositionControl();
            checkUnequippedPositionRules();
        }
    );

    PluginManager.registerCommand(
        pluginName,
        "StartEnemy16Control",
        () => {
            startEnemy16Control();
        }
    );

    PluginManager.registerCommand(
        pluginName,
        "AdvanceEnemy16Turn",
        () => {
            advanceEnemy16Turn();
        }
    );

    PluginManager.registerCommand(
        pluginName,
        "StopEnemy16Control",
        () => {
            stopEnemy16Control();
        }
    );

    PluginManager.registerCommand(
        pluginName,
        "DecreaseSlotCount",
        args => {
            decreaseSlotCount(
                Number(args.slot),
                Number(args.amount || 1)
            );
        }
    );

    PluginManager.registerCommand(
        pluginName,
        "CheckPositions",
        () => {
            checkPositionRules();
            checkEnemy16PositionControl();
            checkUnequippedPositionRules();
        }
    );    

    const _DataManager_extractSaveContents =
        DataManager.extractSaveContents;

    DataManager.extractSaveContents =
        function(contents) {
            _DataManager_extractSaveContents.call(
                this,
                contents
            );

            positionInside.clear();
            unequippedPositionInside.clear();

            const queue =
                zeroCommonEventQueue();

            for (const data of queue) {
                // 予約だけされ、まだ開始していなかった処理は
                // ロード後に再予約できる状態へ戻す
                if (data.phase === "reserved") {
                    data.phase = "waiting";
                }
            }
        };    

    // ランダムな1部屋の残り回数を1減らす
    PluginManager.registerCommand(
        pluginName,
        "DecreaseRandomRoomCount",
        () => {
            if (!$gameMap || !$gameSystem ||
                !$gameVariables || !$gameSwitches) {
                return;
            }

            if (!MAP_IDS.includes($gameMap.mapId())) {
                return;
            }

            // 抽選対象外にする敵ID
            // 敵19は変数601による専用管理なので除外
            const excludedEnemyIds = [1, ENEMY19_ID];

            const candidates = [];

            for (let slot = 1; slot <= MAX_SLOTS; slot++) {
                if (!isSlotEnabled(slot)) continue;

                const enemyId = enemyIdAtSlot(slot);

                if (!Number.isInteger(enemyId)) continue;
                if (enemyId < 1 || enemyId > MAX_ENEMY_ID) continue;
                if (excludedEnemyIds.includes(enemyId)) continue;
                if (isEnemyCountDecreasePaused(enemyId)) continue;
                if (isZeroHandled(enemyId)) continue;
                if (countForEnemy(enemyId) <= 0) continue;

                candidates.push(slot);
            }

            // 対象がなければ何もしない
            if (candidates.length === 0) return;

                // 抽選対象の中から、敵8がいる部屋を探す
                const prioritySlots = candidates.filter(
                    slot => enemyIdAtSlot(slot) === 8
                );

                // 敵8の部屋があれば優先。なければ全候補から抽選
                const selectionPool =
                    prioritySlots.length > 0
                        ? prioritySlots
                        : candidates;

                const index = Math.floor(
                    Math.random() * selectionPool.length
                );
                const slot = selectionPool[index];

                // 既存の減算・0到達処理を利用
                decreaseSlotCount(slot, 1);
        }
    );        

    PluginManager.registerCommand(
        pluginName,
        "DecreaseEnemy35ByVariable582",
        () => {
            if (
                !$gameMap ||
                !$gameSystem ||
                !$gameVariables ||
                !$gameSwitches
            ) {
                return;
            }

            // ON時のみ実行
            if (!$gameSwitches.value(177)) {
                return;
            }

            // このプラグインの対象マップのみ
            if (!MAP_IDS.includes($gameMap.mapId())) {
                return;
            }

            // 敵35が有効な部屋に配置されている場合のみ
            const hasEnabledRoom =
                slotsForEnemy(35).some(
                    slot => isSlotEnabled(slot)
                );

            if (!hasEnabledRoom) {
                return;
            }

            // 停止中・0到達済み・残り0なら抽選しない
            if (
                isEnemyCountDecreasePaused(35) ||
                isZeroHandled(35) ||
                countForEnemy(35) <= 0
            ) {
                return;
            }

            const value =
                Number($gameVariables.value(582));

            // 設定範囲外なら何もしない
            if (
                !Number.isFinite(value) ||
                value < 1 ||
                value > 99
            ) {
                return;
            }

            const probability = 1 - value / 99;

            if (Math.random() < probability) {
                decreaseEnemyCount(35, 1);
            }
        }
    );

})();