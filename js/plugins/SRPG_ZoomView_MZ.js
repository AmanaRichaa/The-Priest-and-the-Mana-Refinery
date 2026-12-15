/*:
 * @target MZ
 * @plugindesc SRPGギア戦闘中の段階ズーム＋マウス座標補正

 *
 * @help
 * ============================================================================
 * SRPG Zoom View MZ
 * ============================================================================
 *
 * SRPGギアの戦闘マップを段階的にズームアウトします。
 *
 * Qキーを押すたびに、
 *
 *   通常
 *     ↓
 *   1段階ズーム
 *     ↓
 *   2段階ズーム
 *     ↓
 *   通常
 *
 * と切り替わります。
 *
 * ============================================================================
 * 【今回の修正版について】
 * ============================================================================
 *
 * ズーム時に発生するマウス座標のズレを修正します。
 *
 * SRPG_MouseOperation_MZ.js は、
 *
 *   $gameMap.canvasToMapX(TouchInput._mouseX)
 *   $gameMap.canvasToMapY(TouchInput._mouseY)
 *
 * によってマウス位置からマップ座標を取得しています。
 *
 * 本プラグインではズーム中、この座標をズーム前の画面座標へ
 * 逆変換してからSRPGギアへ渡します。
 *
 * これにより、
 *
 *   ・マウスカーソル位置
 *   ・SRPGカーソル位置
 *   ・移動予定地点
 *   ・攻撃対象位置
 *   ・範囲表示
 *
 * のズレを抑えます。
 *
 * ============================================================================
 *
 * @param Zoom1
 * @text 1段階目倍率
 * @type number
 * @decimals 2
 * @min 0.10
 * @max 1.00
 * @default 0.80
 *
 * @param Zoom2
 * @text 2段階目倍率
 * @type number
 * @decimals 2
 * @min 0.10
 * @max 1.00
 * @default 0.65
 *
 * @param ZoomKey
 * @text ズーム切替キー
 * @type select
 * @option Q
 * @value q
 * @option W
 * @value w
 * @option E
 * @value e
 * @option A
 * @value a
 * @option S
 * @value s
 * @option D
 * @value d
 * @option Z
 * @value z
 * @option X
 * @value x
 * @option C
 * @value c
 * @default q
 *
 * @param Smooth
 * @text ズームを滑らかにする
 * @type boolean
 * @on ON
 * @off OFF
 * @default true
 *
 * @param SmoothSpeed
 * @text ズーム速度
 * @type number
 * @decimals 2
 * @min 0.01
 * @max 1.00
 * @default 0.15
 *
 * @param ShowLevel
 * @text ズーム段階表示
 * @type boolean
 * @on ON
 * @off OFF
 * @default false
 *
 * @command ResetZoom
 * @text ズームを通常に戻す
 *
 * @command SetZoom
 * @text ズーム段階を指定
 *
 * @arg Level
 * @text ズーム段階
 * @type select
 * @option 通常
 * @value 0
 * @option 1段階
 * @value 1
 * @option 2段階
 * @value 2
 * @default 0
 */

(() => {
    "use strict";

    const pluginName =
        document.currentScript.src.match(/([^\/]+)\.js$/)[1];

    const parameters =
        PluginManager.parameters(pluginName);

    // =========================================================================
    // 設定
    // =========================================================================

    const ZOOM1 =
        Number(parameters["Zoom1"] || 0.80);

    const ZOOM2 =
        Number(parameters["Zoom2"] || 0.65);

    const ZOOM_KEY =
        String(parameters["ZoomKey"] || "q").toLowerCase();

    const SMOOTH =
        String(parameters["Smooth"] || "true") === "true";

    const SMOOTH_SPEED =
        Number(parameters["SmoothSpeed"] || 0.15);

    const SHOW_LEVEL =
        String(parameters["ShowLevel"] || "false") === "true";


    // =========================================================================
    // ズーム状態
    // =========================================================================

    let zoomLevel = 0;

    let currentZoom = 1.0;

    let targetZoom = 1.0;


    // =========================================================================
    // ズーム倍率
    // =========================================================================

    function getZoomScale(level) {

        switch (level) {

            case 1:
                return ZOOM1;

            case 2:
                return ZOOM2;

            default:
                return 1.0;
        }
    }


    // =========================================================================
    // SRPG戦闘中か
    // =========================================================================

    function isSrpgBattle() {

        if (!$gameSystem) {
            return false;
        }

        if (
            typeof $gameSystem.isSRPGMode ===
            "function"
        ) {
            return $gameSystem.isSRPGMode();
        }

        return false;
    }


    // =========================================================================
    // キー登録
    // =========================================================================

    const keyMap = {

        q: 81,
        w: 87,
        e: 69,

        a: 65,
        s: 83,
        d: 68,

        z: 90,
        x: 88,
        c: 67
    };

    const keyCode =
        keyMap[ZOOM_KEY] || 81;

    Input.keyMapper[keyCode] =
        ZOOM_KEY;


    // =========================================================================
    // ズーム切替
    // =========================================================================

    function changeZoomLevel() {

        if (!isSrpgBattle()) {
            return;
        }

        zoomLevel++;

        if (zoomLevel > 2) {
            zoomLevel = 0;
        }

        targetZoom =
            getZoomScale(zoomLevel);
    }


    // =========================================================================
    // ★重要
    //
    // ズームされた画面上の座標を、
    // ズーム前のキャンバス座標へ戻す。
    //
    // 例：
    //
    // zoom = 0.65
    //
    // 画面上100px
    // ↓
    // (100 - 中心補正) / 0.65
    //
    // として元の座標へ戻す。
    // =========================================================================

    function convertZoomedCanvasX(x) {

        if (!isSrpgBattle()) {
            return x;
        }

        if (Math.abs(currentZoom - 1.0) < 0.001) {
            return x;
        }

        const zoom = currentZoom;

        const offsetX =
            Graphics.width *
            (1 - zoom) / 2;

        return (
            x - offsetX
        ) / zoom;
    }


    function convertZoomedCanvasY(y) {

        if (!isSrpgBattle()) {
            return y;
        }

        if (Math.abs(currentZoom - 1.0) < 0.001) {
            return y;
        }

        const zoom = currentZoom;

        const offsetY =
            Graphics.height *
            (1 - zoom) / 2;

        return (
            y - offsetY
        ) / zoom;
    }


    // =========================================================================
    // ★Game_Map.canvasToMapX
    //
    // SRPG_MouseOperation_MZ.js が使用している重要な処理。
    //
    // ズーム中だけ入力座標を逆変換してから
    // 元のcanvasToMapXへ渡します。
    // =========================================================================

    const _Game_Map_canvasToMapX =
        Game_Map.prototype.canvasToMapX;

    Game_Map.prototype.canvasToMapX =
        function(x) {

            if (isSrpgBattle()) {

                x =
                    convertZoomedCanvasX(x);
            }

            return _Game_Map_canvasToMapX.call(
                this,
                x
            );
        };


    // =========================================================================
    // ★Game_Map.canvasToMapY
    // =========================================================================

    const _Game_Map_canvasToMapY =
        Game_Map.prototype.canvasToMapY;

    Game_Map.prototype.canvasToMapY =
        function(y) {

            if (isSrpgBattle()) {

                y =
                    convertZoomedCanvasY(y);
            }

            return _Game_Map_canvasToMapY.call(
                this,
                y
            );
        };


    // =========================================================================
    // Spriteset_Map
    // =========================================================================

    const _Spriteset_Map_createTilemap =
        Spriteset_Map.prototype.createTilemap;

    Spriteset_Map.prototype.createTilemap =
        function() {

            _Spriteset_Map_createTilemap.call(this);

            // -------------------------------------------------------------
            // 元の状態を保存
            // -------------------------------------------------------------

            if (this._baseSprite) {

                this._srpgZoomOriginalScaleX =
                    this._baseSprite.scale.x;

                this._srpgZoomOriginalScaleY =
                    this._baseSprite.scale.y;

                this._srpgZoomOriginalX =
                    this._baseSprite.x;

                this._srpgZoomOriginalY =
                    this._baseSprite.y;
            }

            if (this._tilemap) {

                this._srpgZoomOriginalTilemapWidth =
                    this._tilemap.width;

                this._srpgZoomOriginalTilemapHeight =
                    this._tilemap.height;
            }
        };


    // =========================================================================
    // ズーム更新
    // =========================================================================

    Spriteset_Map.prototype.updateSrpgZoom =
        function() {

            if (!this._baseSprite) {
                return;
            }


            // -------------------------------------------------------------
            // SRPG戦闘外
            // -------------------------------------------------------------

            if (!isSrpgBattle()) {

                if (
                    currentZoom !== 1.0 ||
                    targetZoom !== 1.0
                ) {

                    currentZoom = 1.0;
                    targetZoom = 1.0;

                    this.applySrpgZoom();
                }

                return;
            }


            // -------------------------------------------------------------
            // 滑らかなズーム
            // -------------------------------------------------------------

            if (SMOOTH) {

                const difference =
                    targetZoom - currentZoom;

                if (
                    Math.abs(difference) >
                    0.001
                ) {

                    currentZoom +=
                        difference *
                        SMOOTH_SPEED;

                } else {

                    currentZoom =
                        targetZoom;
                }

            } else {

                currentZoom =
                    targetZoom;
            }


            this.applySrpgZoom();
        };


    // =========================================================================
    // ズーム描画
    // =========================================================================

    Spriteset_Map.prototype.applySrpgZoom =
        function() {

            if (!this._baseSprite) {
                return;
            }

            const zoom =
                currentZoom;


            // =================================================================
            // 通常表示
            // =================================================================

            if (
                Math.abs(zoom - 1.0) <
                0.001
            ) {

                this._baseSprite.scale.x =
                    this._srpgZoomOriginalScaleX || 1.0;

                this._baseSprite.scale.y =
                    this._srpgZoomOriginalScaleY || 1.0;

                this._baseSprite.x =
                    this._srpgZoomOriginalX || 0;

                this._baseSprite.y =
                    this._srpgZoomOriginalY || 0;


                if (this._tilemap) {

                    if (
                        this._srpgZoomOriginalTilemapWidth
                    ) {

                        this._tilemap.width =
                            this._srpgZoomOriginalTilemapWidth;
                    }

                    if (
                        this._srpgZoomOriginalTilemapHeight
                    ) {

                        this._tilemap.height =
                            this._srpgZoomOriginalTilemapHeight;
                    }
                }

                return;
            }


            // =================================================================
            // ズームアウト
            // =================================================================

            this._baseSprite.scale.x =
                (this._srpgZoomOriginalScaleX || 1.0) *
                zoom;

            this._baseSprite.scale.y =
                (this._srpgZoomOriginalScaleY || 1.0) *
                zoom;


            // -------------------------------------------------------------
            // 画面中央を基準にズーム
            // -------------------------------------------------------------

            const baseX =
                this._srpgZoomOriginalX || 0;

            const baseY =
                this._srpgZoomOriginalY || 0;


            this._baseSprite.x =
                baseX +
                Graphics.width *
                (1 - zoom) / 2;

            this._baseSprite.y =
                baseY +
                Graphics.height *
                (1 - zoom) / 2;


            // -------------------------------------------------------------
            // Tilemap描画領域
            //
            // screenTileX / screenTileY は変更しない。
            // -------------------------------------------------------------

            if (this._tilemap) {

                const width =
                    Math.ceil(
                        Graphics.width / zoom
                    ) + 96;

                const height =
                    Math.ceil(
                        Graphics.height / zoom
                    ) + 96;


                this._tilemap.width =
                    Math.max(
                        this._srpgZoomOriginalTilemapWidth || 0,
                        width
                    );

                this._tilemap.height =
                    Math.max(
                        this._srpgZoomOriginalTilemapHeight || 0,
                        height
                    );
            }
        };


    // =========================================================================
    // Spriteset_Map update
    // =========================================================================

    const _Spriteset_Map_update =
        Spriteset_Map.prototype.update;

    Spriteset_Map.prototype.update =
        function() {

            // 先に今回フレームのズーム位置と倍率を確定
            this.updateSrpgZoom();

            // 確定したズーム情報を使って
            // イベントや固定ピクチャを更新
            _Spriteset_Map_update.call(this);
        };        


    // =========================================================================
    // Scene_Map
    // =========================================================================

    const _Scene_Map_update =
        Scene_Map.prototype.update;

    Scene_Map.prototype.update =
        function() {

            _Scene_Map_update.call(this);

            if (!isSrpgBattle()) {
                return;
            }

            if (
                Input.isTriggered(ZOOM_KEY)
            ) {

                changeZoomLevel();
            }
        };


    // =========================================================================
    // プラグインコマンド
    // =========================================================================

    PluginManager.registerCommand(
        pluginName,
        "ResetZoom",
        function() {

            zoomLevel = 0;

            targetZoom = 1.0;

            currentZoom = 1.0;
        }
    );


    PluginManager.registerCommand(
        pluginName,
        "SetZoom",
        function(args) {

            const level =
                Number(args.Level || 0);

            zoomLevel =
                Math.max(
                    0,
                    Math.min(
                        2,
                        level
                    )
                );

            targetZoom =
                getZoomScale(zoomLevel);
        }
    );


    // =========================================================================
    // 戦闘終了時リセット
    // =========================================================================

    const _Game_System_srpgBattleEnd =
        Game_System.prototype.srpgBattleEnd;

    if (_Game_System_srpgBattleEnd) {

        Game_System.prototype.srpgBattleEnd =
            function() {

                _Game_System_srpgBattleEnd.call(this);

                zoomLevel = 0;

                targetZoom = 1.0;

                currentZoom = 1.0;
            };
    }


    // =========================================================================
    // デバッグ表示
    // =========================================================================

    const _Scene_Map_createAllWindows =
        Scene_Map.prototype.createAllWindows;

    Scene_Map.prototype.createAllWindows =
        function() {

            _Scene_Map_createAllWindows.call(this);

            if (!SHOW_LEVEL) {
                return;
            }

            const rect =
                new Rectangle(
                    0,
                    0,
                    180,
                    60
                );

            this._srpgZoomDebugWindow =
                new Window_Base(rect);

            this._srpgZoomDebugWindow.opacity =
                180;

            this.addWindow(
                this._srpgZoomDebugWindow
            );
        };


    const _Scene_Map_updateZoomDebug =
        Scene_Map.prototype.update;

    Scene_Map.prototype.update =
        function() {

            _Scene_Map_updateZoomDebug.call(this);

            if (
                SHOW_LEVEL &&
                this._srpgZoomDebugWindow
            ) {

                this._srpgZoomDebugWindow.contents.clear();

                this._srpgZoomDebugWindow.drawText(
                    "ZOOM : " + zoomLevel,
                    0,
                    0,
                    160,
                    36,
                    "center"
                );
            }
        };

})();