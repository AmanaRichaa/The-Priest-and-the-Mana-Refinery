/*:
 * @target MZ
 * @plugindesc v3.0 クリア後タイトル画面変更・部屋配置記録
 *
 * @param clearSwitch
 * @text クリア判定スイッチ
 * @type switch
 * @default 459
 * @desc OFFからONになった瞬間にクリア情報と配置を保存します。
 *
 * @param background
 * @text クリア後の背景画像
 * @type file
 * @dir img/pictures/TitleEnemy/
 * @default ClearBackground
 *
 * @param foreground
 * @text クリア後の前景画像
 * @type file
 * @dir img/pictures/TitleEnemy/
 * @default ClearForeground
 *
 * @param prefix
 * @text 敵画像の先頭文字
 * @type string
 * @default Enemy_
 *
 * @param maxId
 * @text 敵IDの上限
 * @type number
 * @min 1
 * @default 45
 *
 * @param slots
 * @text 敵画像の配置
 * @type string[]
 * @desc 変数ID,X座標,Y座標,横幅,高さ,左右反転,不透明度
 * @default ["201,0,0,0,0","202,56,216,80,184","203,152,216,80,184","204,536,216,80,192","205,632,216,80,192","206,728,216,80,192","207,8,424,80,192","208,104,424,80,192","209,200,424,80,192","210,536,424,80,192","211,632,424,80,192","212,728,424,80,192"]
 *
 * @param menuWidth
 * @text クリア後メニュー横幅
 * @type number
 * @min 1
 * @default 240
 *
 * @param menuOffsetX
 * @text クリア後メニューX補正
 * @type number
 * @min -9999
 * @max 9999
 * @default 0
 *
 * @param menuBottom
 * @text クリア後メニュー下余白
 * @type number
 * @min 0
 * @default 0
 *
 * @command record
 * @text クリア情報と配置を記録
 * @desc クリアスイッチがONの場合に現在の配置を再記録します。
 *
 * @command waitSave
 * @text 保存完了まで待機
 * @desc タイトルに戻る前などに保存処理の完了を待ちます。
 *
 * @command reset
 * @text クリア記録をリセット
 * @desc 共通クリア記録を消去します。ゲーム内の変数やスイッチは変更しません。
 *
 * @help
 * ==================================================
 * DynamicTitleEnemy_MZ.js
 * ==================================================
 *
 * ■基本仕様
 * スイッチ459がOFFからONになった瞬間に
 * クリア情報と変数201～212を記録します。
 *
 * 記録は全セーブデータ共通です。
 *
 * クリア前はツクール標準タイトル画面を使用します。
 * クリア後は専用タイトル画面を使用します。
 *
 * ■画像保存場所
 *
 * img/pictures/TitleEnemy/
 *
 * ClearBackground.png
 * ClearForeground.png
 * Enemy_01.png
 * Enemy_02.png
 * ...
 * Enemy_45.png
 *
 * ■配置設定
 *
 * 変数ID,X座標,Y座標,横幅,高さ,左右反転,不透明度
 *
 * 例
 * 202,56,216,80,184
 *
 * 左右反転と不透明度は省略可能です。
 *
 * 左右反転
 * 0 = 通常
 * 1 = 反転
 *
 * 不透明度
 * 0～255
 *
 * 横幅または高さが0の場合は記録のみです。
 *
 * 変数の値が0の場合は非表示です。
 *
 * ■注意
 *
 * 部屋変数を初期化する前に
 * クリアスイッチをONにしてください。
 *
 * タイトルへ戻す直前に
 * 「保存完了まで待機」を実行してください。
 *
 * 配布時は未使用ファイルの除外に注意してください。
 *
 * ==================================================
 */

(() => {

    "use strict";

    //==================================================
    // 基本設定
    //==================================================

    const PLUGIN_NAME = "DynamicTitleEnemy_MZ";

    const SAVE_KEY = "clearTitleRooms";

    const IMAGE_FOLDER = "img/pictures/TitleEnemy/";

    const params = PluginManager.parameters(PLUGIN_NAME);

    const CLEAR_SWITCH = Number(
        params.clearSwitch || 459
    );

    const BACKGROUND = params.background ||
        "ClearBackground";

    const FOREGROUND = params.foreground ||
        "ClearForeground";

    const PREFIX = params.prefix || "Enemy_";

    const MAX_ID = Number(params.maxId || 45);

    //==================================================
    // タイトル画面に表示する敵ID一覧
    // 今後追加する場合は、ここにIDを追加
    //==================================================

    const TITLE_ENEMY_IDS = [

        2, 3, 4, 5,

        8,

        13,

        15, 16, 17,

        19, 20, 21,

        23,

        27,

        31,

        35,

        39

    ];    

    //==================================================
    // 敵35の特殊画像設定
    //==================================================

    const SPECIAL_ENEMY_ID = 35;

    const SPECIAL_SWITCH_ID = 177;

    const SPECIAL_IMAGE = "Enemy_35_Ex";    

    const MENU_WIDTH = Number(
        params.menuWidth || 240
    );

    const MENU_OFFSET_X = Number(
        params.menuOffsetX || 0
    );

    const MENU_BOTTOM = Number(
        params.menuBottom || 0
    );

    //==================================================
    // 配置の初期設定
    //
    // 変数ID,X座標,Y座標,横幅,高さ
    //==================================================

    const DEFAULT_SLOTS = [

        "201,0,0,0,0",

        "202,56,216,80,184",
        "203,152,216,80,184",

        "204,536,216,80,192",
        "205,632,216,80,192",
        "206,728,216,80,192",

        "207,8,424,80,192",
        "208,104,424,80,192",
        "209,200,424,80,192",

        "210,536,424,80,192",
        "211,632,424,80,192",
        "212,728,424,80,192"

    ];

    //==================================================
    // 配置設定の読み込み
    //==================================================

    const rooms = [];

    let slotSettings = DEFAULT_SLOTS;

    try {

        const parsed = JSON.parse(
            params.slots || JSON.stringify(DEFAULT_SLOTS)
        );

        if (Array.isArray(parsed)) {
            slotSettings = parsed;
        }

    } catch (error) {

        console.warn(
            PLUGIN_NAME,
            "配置設定の読み込みに失敗しました。",
            error
        );

    }

    for (const row of slotSettings) {

        const [
            variableId,
            x,
            y,
            width,
            height,
            flip = 0,
            opacity = 255
        ] = String(row).split(",").map(Number);

        if (
            !Number.isInteger(variableId) ||
            variableId < 1 ||
            !Number.isInteger(x) ||
            !Number.isInteger(y) ||
            !Number.isInteger(width) ||
            !Number.isInteger(height) ||
            width < 0 ||
            height < 0 ||
            ![0, 1].includes(flip) ||
            !Number.isInteger(opacity) ||
            opacity < 0 ||
            opacity > 255
        ) {

            console.warn(
                PLUGIN_NAME,
                "配置設定に誤りがあります。",
                row
            );

            continue;

        }

        rooms.push({
            variableId,
            x,
            y,
            width,
            height,
            flip,
            opacity
        });

    }

    //==================================================
    // 共通データ管理
    //==================================================

    let titleData = {
        cleared: false,
        rooms: {}
    };

    let pendingSave = null;

    const WAIT_MODE = "DynamicTitleEnemySave";

    //==================================================
    // 共通データの読み込み
    //==================================================

    async function loadTitleData() {

        try {

            const data = await StorageManager.loadObject(
                SAVE_KEY
            );

            if (
                data &&
                data.cleared === true &&
                data.rooms &&
                typeof data.rooms === "object"
            ) {

                titleData = {
                    cleared: true,
                    rooms: data.rooms,
                    enemy35Ex: data.enemy35Ex === true
                };                


            } else {

                titleData = {
                    cleared: false,
                    rooms: {}
                };

            }

        } catch (error) {

            // 初回起動など保存データが存在しない場合

            titleData = {
                cleared: false,
                rooms: {}
            };

        }

    }

    //==================================================
    // ゲーム起動時に共通データを読み込む
    //==================================================

    const _Scene_Boot_create =
        Scene_Boot.prototype.create;

    Scene_Boot.prototype.create = function() {

        _Scene_Boot_create.call(this);

        this._dynamicTitleLoaded = false;

        loadTitleData().finally(() => {

            this._dynamicTitleLoaded = true;

        });

    };

    const _Scene_Boot_isReady =
        Scene_Boot.prototype.isReady;

    Scene_Boot.prototype.isReady = function() {

        return (
            _Scene_Boot_isReady.call(this) &&
            this._dynamicTitleLoaded === true
        );

    };

    //==================================================
    // 共通データの保存
    //==================================================

    function saveTitleData(data) {

        const snapshot = {
            cleared: data.cleared,
            rooms: Object.assign({}, data.rooms),
            enemy35Ex: data.enemy35Ex === true
        };        

        const previous = pendingSave || Promise.resolve();

        const job = previous
            .then(() => {

                return StorageManager.saveObject(
                    SAVE_KEY,
                    snapshot
                );

            })
            .then(() => {

                titleData = snapshot;

            })
            .catch(error => {

                console.error(
                    PLUGIN_NAME,
                    "タイトル情報の保存に失敗しました。",
                    error
                );

                if ($gameMessage) {

                    $gameMessage.add(
                        "Failed to save title data."
                    );

                }

            });

        pendingSave = job;

        job.then(() => {

            if (pendingSave === job) {

                pendingSave = null;

            }

        });

    }

    //==================================================
    // 現在の部屋配置を取得
    //==================================================

    function collectRoomData() {

        const result = {};

        for (const room of rooms) {

            const id = $gameVariables.value(
                room.variableId
            );

            if (
                Number.isInteger(id) &&
                (
                    room.variableId === 201 ||
                    TITLE_ENEMY_IDS.includes(id)
                )
            ) {

                result[room.variableId] = id;

            } else {

                result[room.variableId] = 0;

            }            

        }

        return result;

    }

    //==================================================
    // クリア情報と部屋配置を記録
    //==================================================

    function recordClearData() {

        if (!$gameVariables) return;

        if (!$gameSwitches) return;

        if (!$gameSwitches.value(CLEAR_SWITCH)) return;

        const data = {

            cleared: true,

            rooms: collectRoomData(),

            // 敵35の特殊形態を記録
            enemy35Ex: $gameSwitches.value(SPECIAL_SWITCH_ID)

        };        

        saveTitleData(data);

    }

    //==================================================
    // スイッチ459のOFF→ONを検知
    //==================================================

    const _Game_Switches_setValue =
        Game_Switches.prototype.setValue;

    Game_Switches.prototype.setValue = function(
        switchId,
        value
    ) {

        const oldValue = this.value(switchId);

        _Game_Switches_setValue.call(
            this,
            switchId,
            value
        );

        if (switchId !== CLEAR_SWITCH) return;

        const newValue = this.value(switchId);

        if (!oldValue && newValue) {

            recordClearData();

        }

    };

    //==================================================
    // 保存完了待機
    //==================================================

    const _Game_Interpreter_updateWaitMode =
        Game_Interpreter.prototype.updateWaitMode;

    Game_Interpreter.prototype.updateWaitMode =
        function() {

            if (this._waitMode === WAIT_MODE) {

                if (pendingSave) {

                    return true;

                }

                this.setWaitMode("");

                return false;

            }

            return _Game_Interpreter_updateWaitMode.call(
                this
            );

        };

    //==================================================
    // プラグインコマンド
    // クリア情報と配置を再記録
    //==================================================

    PluginManager.registerCommand(
        PLUGIN_NAME,
        "record",
        function() {

            recordClearData();

            if (pendingSave) {

                this.setWaitMode(WAIT_MODE);

            }

        }
    );

    //==================================================
    // プラグインコマンド
    // 保存完了まで待機
    //==================================================

    PluginManager.registerCommand(
        PLUGIN_NAME,
        "waitSave",
        function() {

            if (pendingSave) {

                this.setWaitMode(WAIT_MODE);

            }

        }
    );

    //==================================================
    // プラグインコマンド
    // クリア記録をリセット
    //==================================================

    PluginManager.registerCommand(
        PLUGIN_NAME,
        "reset",
        function() {

            const data = {

                cleared: false,

                rooms: {}

            };

            saveTitleData(data);

            this.setWaitMode(WAIT_MODE);

        }
    );

    //==================================================
    // 専用画像読み込み
    //==================================================

    function loadTitlePicture(fileName) {

        return ImageManager.loadBitmap(
            IMAGE_FOLDER,
            fileName
        );

    }

    //==================================================
    // 敵画像の生成
    //==================================================

    function createEnemySprite(room, enemyId) {

        let fileName =
            PREFIX + String(enemyId).padStart(2, "0");

        //==================================================
        // 敵35の特殊画像切り替え
        //==================================================

        if (
            enemyId === SPECIAL_ENEMY_ID &&
            titleData.enemy35Ex === true
        ) {

            fileName = SPECIAL_IMAGE;

        }

        const bitmap = loadTitlePicture(fileName);        

        const sprite = new Sprite(bitmap);

        // 原点を中央に設定

        sprite.anchor.set(0.5, 0.5);

        // 枠の中央に配置

        sprite.x = room.x + room.width / 2;

        sprite.y = room.y + room.height / 2;

        // 不透明度

        sprite.opacity = room.opacity;

        // 画像の読み込み完了後にサイズ調整

        bitmap.addLoadListener(b => {

            if (!b.width || !b.height) return;

            // 枠全体を覆う倍率を取得

            const ratio = Math.max(
                room.width / b.width,
                room.height / b.height
            );

            // 切り抜く範囲

            const frameWidth = Math.max(
                1,
                Math.round(room.width / ratio)
            );

            const frameHeight = Math.max(
                1,
                Math.round(room.height / ratio)
            );

            // 画像の中央を基準に切り抜き

            const frameX = Math.floor(
                (b.width - frameWidth) / 2
            );

            const frameY = Math.floor(
                (b.height - frameHeight) / 2
            );

            sprite.setFrame(
                frameX,
                frameY,
                frameWidth,
                frameHeight
            );

            // 表示倍率

            const scaleX =
                room.width / frameWidth;

            const scaleY =
                room.height / frameHeight;

            // 左右反転

            sprite.scale.x =
                room.flip === 1
                    ? -scaleX
                    : scaleX;

            sprite.scale.y = scaleY;

        });

        return sprite;

    }

    //==================================================
    // クリア後タイトル画面
    // 背景 → 敵画像 → 前景
    //==================================================

    const _Scene_Title_createBackground =
        Scene_Title.prototype.createBackground;

    Scene_Title.prototype.createBackground = function() {

        // クリア前は通常のタイトル画面

        if (!titleData.cleared) {

            _Scene_Title_createBackground.call(this);

            return;

        }

        //==============================================
        // 1. 背景イラスト
        //==============================================

        this._backSprite1 = new Sprite(
            loadTitlePicture(BACKGROUND)
        );

        this.addChild(this._backSprite1);

        //==============================================
        // 2. 敵画像
        //==============================================

        this._dynamicEnemyLayer = new Sprite();

        this.addChild(this._dynamicEnemyLayer);

        for (const room of rooms) {

            // 横幅または高さが0なら記録のみ

            if (
                room.width <= 0 ||
                room.height <= 0
            ) {

                continue;

            }

            const enemyId =
                titleData.rooms[room.variableId];

            // 登録されていない敵IDは非表示

            if (
                !Number.isInteger(enemyId) ||
                !TITLE_ENEMY_IDS.includes(enemyId)
            ) {

                continue;

            }                

            const sprite = createEnemySprite(
                room,
                enemyId
            );

            this._dynamicEnemyLayer.addChild(sprite);

        }

        //==============================================
        // 3. 前景イラスト
        //==============================================

        this._backSprite2 = new Sprite(
            loadTitlePicture(FOREGROUND)
        );

        this.addChild(this._backSprite2);

    };

    //==================================================
    // クリア後のゲームタイトル文字を非表示
    //==================================================

    const _Scene_Title_createForeground =
        Scene_Title.prototype.createForeground;

    Scene_Title.prototype.createForeground = function() {

        // クリア前はシステム設定を使用

        _Scene_Title_createForeground.call(this);

        // クリア後のみタイトル文字を非表示

        if (
            titleData.cleared &&
            this._gameTitleSprite
        ) {

            this._gameTitleSprite.visible = false;

        }

    };

    //==================================================
    // クリア後のみメニュー位置を変更
    //==================================================

    const _Scene_Title_commandWindowRect =
        Scene_Title.prototype.commandWindowRect;

    Scene_Title.prototype.commandWindowRect =
        function() {

            const rect =
                _Scene_Title_commandWindowRect.call(this);

            // クリア前はシステム設定のまま

            if (!titleData.cleared) {

                return rect;

            }

            // メニュー横幅

            rect.width = MENU_WIDTH;

            // 画面中央

            rect.x = Math.round(
                (Graphics.boxWidth - rect.width) / 2
            ) + MENU_OFFSET_X;

            // ウィンドウレイヤーの余白補正

            const offsetY =
                (Graphics.height - Graphics.boxHeight) / 2;

            // 画面下端に配置

            rect.y = Math.round(
                Graphics.height -
                offsetY -
                rect.height -
                MENU_BOTTOM
            );

            return rect;

        };

})();