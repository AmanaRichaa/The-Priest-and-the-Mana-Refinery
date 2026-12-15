/*:
 * @target MZ
 * @plugindesc SRPGギア用リザルトシステム Part2：完成表示版
 * @author
 *
 * @command OpenResult
 * @text リザルト画面を開く
 * @desc リザルト画面を開きます。
 *
 * @help
 * ============================================================================
 * SRPG Result System Part2
 * ============================================================================
 *
 * Part3から渡されたリザルトデータを表示します。
 *
 * 表示内容
 *
 * ・参加者名
 * ・レベル
 * ・HP
 * ・MP
 * ・攻撃力
 * ・防御力
 * ・魔法攻撃力
 * ・魔法防御力
 * ・ターン数
 * ・獲得金額
 *
 * レベルアップ・ステータス変化があった場合
 *
 * 旧値 → 新値
 *
 * と表示します。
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


    // =========================================================================
    // リザルト表示データ
    // =========================================================================

    window.SRPG_ResultDisplayData = {

        _actors: {},

        _order: [],

        _gold: 0,

        _turns: 0,


        // ---------------------------------------------------------------------
        // 初期化
        // ---------------------------------------------------------------------

        clear() {

            this._actors = {};

            this._order = [];

            this._gold = 0;

            this._turns = 0;
        },


        // ---------------------------------------------------------------------
        // アクターデータ登録
        // ---------------------------------------------------------------------

        setActorData(actorId, data) {

            this._actors[actorId] = data;


            if (
                !this._order.includes(actorId)
            ) {

                this._order.push(actorId);
            }
        },


        // ---------------------------------------------------------------------
        // アクター取得
        // ---------------------------------------------------------------------

        actorData(actorId) {

            return this._actors[actorId];
        },


        // ---------------------------------------------------------------------
        // アクターID一覧
        // ---------------------------------------------------------------------

        actorIds() {

            return this._order.slice();
        },


        // ---------------------------------------------------------------------
        // 金額
        // ---------------------------------------------------------------------

        setGold(value) {

            this._gold =
                Number(value) || 0;
        },


        gold() {

            return this._gold;
        },


        // ---------------------------------------------------------------------
        // ターン
        // ---------------------------------------------------------------------

        setTurns(value) {

            this._turns =
                Number(value) || 0;
        },


        turns() {

            return this._turns;
        }
    };


    // =========================================================================
    // リザルトウィンドウ
    // =========================================================================

    class Window_SRPG_Result extends Window_Base {

        initialize(rect) {

            super.initialize(rect);

            this._actorIds = [];

            this._index = 0;

            this.refresh();
        }




        // ================================================================
        // 参加者ID設定
        // ================================================================

        setActorIds(actorIds) {

            this._actorIds =
                Array.isArray(actorIds)
                    ? actorIds.slice()
                    : [];

            this._index = 0;

            this.refresh();
        }


        // ================================================================
        // 現在のアクターID
        // ================================================================

        currentActorId() {

            if (
                this._actorIds.length <= 0
            ) {

                return 0;
            }

            return this._actorIds[
                this._index
            ];
        }


        // ================================================================
        // 前の参加者
        // ================================================================

        cursorUp() {

            if (
                this._actorIds.length <= 1
            ) {

                return;
            }

            this._index--;

            if (
                this._index < 0
            ) {

                this._index =
                    this._actorIds.length - 1;
            }

            this.refresh();
        }


        // ================================================================
        // 次の参加者
        // ================================================================

        cursorDown() {

            if (
                this._actorIds.length <= 1
            ) {

                return;
            }

            this._index++;

            if (
                this._index >=
                this._actorIds.length
            ) {

                this._index = 0;
            }

            this.refresh();
        }


        // ================================================================
        // 更新
        // ================================================================

        update() {

            super.update();
        }


        // ================================================================
        // 再描画
        // ================================================================

        refresh() {

            this.contents.clear();

            this.resetTextColor();


            if (
                this._actorIds.length <= 0
            ) {

                this.drawNoActor();

                return;
            }


            const actorId =
                this.currentActorId();


            const data =
                SRPG_ResultDisplayData.actorData(
                    actorId
                );


            if (!data) {

                return;
            }


            const actor =
                $gameActors.actor(
                    actorId
                );


            if (!actor) {

                return;
            }


            this.drawActorResult(
                actor,
                data
            );


            this.drawPageControl();

            this.drawBottomInfo();
        }


        // ================================================================
        // 参加者なし
        // ================================================================

        drawNoActor() {

            this.drawText(
                "No participants.",
                0,
                0,
                this.contentsWidth(),
                "center"
            );
        }


        // ================================================================
        // アクター結果表示
        // ================================================================

        drawActorResult(actor, data) {

            const lh =
                this.lineHeight();


            const padding =
                10;


            // ============================================================
            // 上部：名前
            // ============================================================

            this.changeTextColor(
                ColorManager.systemColor()
            );


            this.drawText(
                "Participants",
                padding,
                0,
                100,
                "left"
            );


            this.resetTextColor();


            this.drawText(
                actor.name(),
                120,
                0,
                300,
                "left"
            );


            // ============================================================
            // LEVEL UP
            // ============================================================

            const levelUp =
                data.level &&
                Number(data.level.before) !==
                Number(data.level.after);


            if (levelUp) {

                this.changeTextColor(
                    ColorManager.powerUpColor()
                );


                this.drawText(
                    "LEVEL UP!",
                    this.contentsWidth() - 220,
                    0,
                    210,
                    "right"
                );


                this.resetTextColor();
            }


            // ============================================================
            // レベル
            // ============================================================

            const levelY =
                lh * 1.2;


            this.changeTextColor(
                ColorManager.systemColor()
            );


            this.drawText(
                "Level",
                padding,
                levelY,
                100,
                "left"
            );


            this.resetTextColor();


            this.drawValueChange(
                data.level,
                120,
                levelY,
                180
            );


            // ============================================================
            // 獲得EXP
            // ============================================================

            const expLabelY =
                lh * 2.3;


            this.changeTextColor(
                ColorManager.systemColor()
            );


            this.drawText(
                "EXP Gained",
                padding,
                expLabelY,
                100,
                "left"
            );


            this.resetTextColor();


            this.drawText(
                "+" +
                String(data.exp || 0),
                120,
                expLabelY,
                180,
                "left"
            );


            // ============================================================
            // EXPゲージ
            // ============================================================

            this.drawExpGauge(
                data,
                0,
                lh * 3.25,
                this.contentsWidth()
            );


            // ============================================================
            // ステータス見出し
            // ============================================================

            const statusY =
                lh * 5;


            this.changeTextColor(
                ColorManager.systemColor()
            );


            this.drawText(
                "Stats",
                padding,
                statusY,
                150,
                "left"
            );


            this.resetTextColor();


            // ============================================================
            // HP / MP
            // ============================================================

            this.drawStatusPair(
                "HP",
                data.hp,
                "MP",
                data.mp,
                statusY + lh
            );


            // ============================================================
            // 攻撃力 / 魔法攻撃力
            // ============================================================

            this.drawStatusPair(
                "Attack",
                data.atk,
                "M. Attack",
                data.mat,
                statusY + lh * 2.2
            );


            // ============================================================
            // 防御力 / 魔法防御力
            // ============================================================

            this.drawStatusPair(
                "Defense",
                data.def,
                "M. Defense",
                data.mdf,
                statusY + lh * 3.4
            );
        }


        // ================================================================
        // EXPゲージ
        // ================================================================

        drawExpGauge(
            data,
            x,
            y,
            width
        ) {

            if (
                !data.currentExp ||
                !data.nextExp
            ) {

                return;
            }


            const currentExp =
                Number(
                    data.currentExp.after
                );


            const nextExp =
                Number(
                    data.nextExp.after
                );


            if (
                !Number.isFinite(currentExp) ||
                !Number.isFinite(nextExp) ||
                nextExp <= 0
            ) {

                return;
            }


            const rate =
                Math.max(
                    0,
                    Math.min(
                        1,
                        currentExp / nextExp
                    )
                );


            const gaugeX =
                x + 65;


            const gaugeY =
                y + 8;


            const gaugeWidth =
                width - 230;


            const gaugeHeight =
                12;


            // ------------------------------------------------------------
            // EXP
            // ------------------------------------------------------------

            this.changeTextColor(
                ColorManager.systemColor()
            );


            this.drawText(
                "EXP",
                x,
                y,
                60,
                "left"
            );


            this.resetTextColor();


            // ------------------------------------------------------------
            // 背景
            // ------------------------------------------------------------

            this.contents.fillRect(
                gaugeX,
                gaugeY,
                gaugeWidth,
                gaugeHeight,
                ColorManager.gaugeBackColor()
            );


            // ------------------------------------------------------------
            // ゲージ
            // ------------------------------------------------------------

            const fillWidth =
                Math.floor(
                    gaugeWidth * rate
                );


            if (
                fillWidth > 0
            ) {

                this.contents.gradientFillRect(
                    gaugeX,
                    gaugeY,
                    fillWidth,
                    gaugeHeight,
                    ColorManager.mpGaugeColor1(),
                    ColorManager.mpGaugeColor2(),
                    false
                );
            }


            // ------------------------------------------------------------
            // 数値
            // ------------------------------------------------------------

            this.drawText(
                currentExp +
                " / " +
                nextExp,
                gaugeX + gaugeWidth + 15,
                y,
                140,
                "right"
            );
        }


        // ================================================================
        // 2列ステータス
        // ================================================================

        drawStatusPair(
            leftName,
            leftValue,
            rightName,
            rightValue,
            y
        ) {

            const totalWidth =
                this.contentsWidth();


            const columnWidth =
                Math.floor(
                    totalWidth / 2
                );


            // ラベルと数値の間隔
            const labelWidth =
                150;


            // ================================================================
            // 左側
            // ================================================================

            this.changeTextColor(
                ColorManager.systemColor()
            );


            this.drawText(
                leftName,
                10,
                y,
                labelWidth,
                "left"
            );


            this.resetTextColor();


            this.drawValueChange(
                leftValue,
                10 + labelWidth,
                y,
                columnWidth - labelWidth - 20
            );


            // ================================================================
            // 右側
            // ================================================================

            const rightX =
                columnWidth;


            this.changeTextColor(
                ColorManager.systemColor()
            );


            this.drawText(
                rightName,
                rightX + 10,
                y,
                labelWidth,
                "left"
            );


            this.resetTextColor();


            this.drawValueChange(
                rightValue,
                rightX + 10 + labelWidth,
                y,
                columnWidth - labelWidth - 20
            );
        }


        // ================================================================
        // 数値変化
        // ================================================================

        drawValueChange(
            value,
            x,
            y,
            width
        ) {

            if (!value) {

                return;
            }


            const before =
                Number(value.before);


            const after =
                Number(value.after);


            // ------------------------------------------------------------
            // 変化なし
            // ------------------------------------------------------------

            if (
                before === after
            ) {

                this.resetTextColor();


                this.drawText(
                    String(before),
                    x,
                    y,
                    width,
                    "left"
                );


                return;
            }


            // ------------------------------------------------------------
            // 上昇
            // ------------------------------------------------------------

            if (
                after > before
            ) {

                this.changeTextColor(
                    ColorManager.powerUpColor()
                );
            }


            // ------------------------------------------------------------
            // 下降
            // ------------------------------------------------------------

            else {

                this.changeTextColor(
                    ColorManager.powerDownColor()
                );
            }


            this.drawText(
                String(before) +
                " → " +
                String(after),
                x,
                y,
                width,
                "left"
            );


            this.resetTextColor();
        }


        // ================================================================
        // 参加者ページ
        // ================================================================

        drawPageControl() {

            const y =
                this.contentsHeight() -
                this.lineHeight() * 3;


            const text =
                "←  " +
                (
                    this._index + 1
                ) +
                " / " +
                this._actorIds.length +
                "  →";


            this.changeTextColor(
                ColorManager.systemColor()
            );


            this.drawText(
                text,
                0,
                y,
                this.contentsWidth(),
                "center"
            );


            this.resetTextColor();
        }


        // ================================================================
        // ターン数・金額
        // ================================================================

        drawBottomInfo() {

            const y =
                this.contentsHeight() -
                this.lineHeight();


            const half =
                Math.floor(
                    this.contentsWidth() / 2
                );


            // ------------------------------------------------------------
            // ターン数
            // ------------------------------------------------------------

            this.changeTextColor(
                ColorManager.systemColor()
            );


            this.drawText(
                "Turns",
                10,
                y,
                100,
                "left"
            );


            this.resetTextColor();


            this.drawText(
                String(
                    SRPG_ResultDisplayData.turns()
                ),
                130,
                y,
                100,
                "left"
            );


            // ------------------------------------------------------------
            // 金額
            // ------------------------------------------------------------

            this.changeTextColor(
                ColorManager.systemColor()
            );


            this.drawText(
                "ME Refined",
                half,
                y,
                130,
                "left"
            );


            this.resetTextColor();


            this.drawText(
                String($gameVariables.value(7)),
                half + 140,
                y,
                180,
                "left"
            );
        }
    }

    // ================================================================
    // リザルト終了確認ウィンドウ
    // ================================================================

    class Window_SRPG_ResultConfirm extends Window_Command {

        initialize(rect) {

            super.initialize(rect);

            this.openness = 0;

            this.deactivate();
        }


        // ================================================================
        // メッセージ表示
        // ================================================================

        refresh() {

            super.refresh();


            this.changeTextColor(
                ColorManager.normalColor()
            );


            this.drawText(
                "Close the results screen?",
                0,
                0,
                this.contentsWidth(),
                "center"
            );


            this.resetTextColor();
        }


        // ================================================================
        // コマンド位置
        // ================================================================

        itemRect(index) {

            const rect =
                super.itemRect(index);


            rect.y +=
                this.lineHeight();


            return rect;
        }


        // ================================================================
        // コマンド作成
        // ================================================================

        makeCommandList() {

            this.addCommand(
                "Close",
                "exit"
            );


            this.addCommand(
                "Cancel",
                "cancel"
            );
        }
    }    



    // =========================================================================
    // Scene
    // =========================================================================

    class Scene_SRPG_Result extends Scene_MenuBase {

        create() {

            super.create();

            this.createResultWindow();

            this.createConfirmWindow();

            this.playResultSe();
        }        


        // ================================================================
        // リザルトウィンドウ
        // ================================================================

        createResultWindow() {

            const ww =
                Graphics.boxWidth - 80;


            const wh =
                Graphics.boxHeight - 80;


            const wx =
                40;


            const wy =
                40;


            const rect =
                new Rectangle(
                    wx,
                    wy,
                    ww,
                    wh
                );


            this._resultWindow =
                new Window_SRPG_Result(
                    rect
                );


            this._resultWindow.setActorIds(
                SRPG_ResultDisplayData.actorIds()
            );


            this.addWindow(
                this._resultWindow
            );
        }


         

        // ================================================================
        // 終了確認ウィンドウ作成
        // ================================================================

        createConfirmWindow() {

          

            const width =
                420;

            const height =
                this.calcWindowHeight(
                    3,
                    true
                );                

            const x =
                Math.floor(
                    (Graphics.boxWidth -
                    width) / 2
                );


            const y =
                Math.floor(
                    (Graphics.boxHeight -
                    height) / 2
                );


            const rect =
                new Rectangle(
                    x,
                    y,
                    width,
                    height
                );


            this._confirmWindow =
                new Window_SRPG_ResultConfirm(
                    rect
                );


            // ------------------------------------------------------------
            // 終了する
            // ------------------------------------------------------------

            this._confirmWindow.setHandler(
                "exit",
                this.confirmExit.bind(this)
            );


            // ------------------------------------------------------------
            // キャンセル
            // ------------------------------------------------------------

            this._confirmWindow.setHandler(
                "cancel",
                this.cancelExit.bind(this)
            );


            this.addWindow(
                this._confirmWindow
            );
        }        


        // ================================================================
        // リザルト開始SE
        // ================================================================

        playResultSe() {

            AudioManager.playSe({
                name: "Item3",
                volume: 90,
                pitch: 100,
                pan: 0
            });
        }


        // ================================================================
        // 操作
        // ================================================================

        update() {

            super.update();


            // ================================================================
            // 確認ウィンドウ表示中
            // ================================================================

            if (
                this._confirmWindow &&
                this._confirmWindow.active
            ) {

                return;
            }


            // ================================================================
            // 参加者切り替え：左
            // ================================================================

            if (
                Input.isTriggered("left")
            ) {

                this._resultWindow.cursorUp();

                this.showMouseCursor();

                return;
            }


            // ================================================================
            // 参加者切り替え：右
            // ================================================================

            if (
                Input.isTriggered("right")
            ) {

                this._resultWindow.cursorDown();

                this.showMouseCursor();

                return;
            }


            // ================================================================
            // 参加者切り替え：上
            // ================================================================

            if (
                Input.isTriggered("up")
            ) {

                this._resultWindow.cursorUp();

                this.showMouseCursor();

                return;
            }


            // ================================================================
            // 参加者切り替え：下
            // ================================================================

            if (
                Input.isTriggered("down")
            ) {

                this._resultWindow.cursorDown();

                this.showMouseCursor();

                return;
            }


            // ================================================================
            // マウスホイール
            // ================================================================

            if (
                TouchInput.wheelY < 0
            ) {

                this._resultWindow.cursorUp();

                this.showMouseCursor();

                return;
            }


            if (
                TouchInput.wheelY > 0
            ) {

                this._resultWindow.cursorDown();

                this.showMouseCursor();

                return;
            }



            // ================================================================
            // 左クリック
            // ================================================================

            if (
                TouchInput.isTriggered()
            ) {

                this.openExitConfirmation();

                return;
            }


            // ================================================================
            // 決定ボタン
            // ================================================================

            if (
                Input.isTriggered("ok")
            ) {

                this.showMouseCursor();

                this.openExitConfirmation();

                return;
            }
        }

        // ================================================================
        // リザルト終了
        // ================================================================

        confirmExit() {

            this.popScene();
        }        

        // ================================================================
        // 終了確認キャンセル
        // ================================================================

        cancelExit() {

            this._confirmWindow.close();

            this._confirmWindow.deactivate();

            this._resultWindow.activate();
        }   
        
        // ================================================================
        // 終了確認を開く
        // ================================================================

        openExitConfirmation() {

            this.showMouseCursor();

            this._confirmWindow.open();

            this._confirmWindow.activate();

            this._confirmWindow.select(0);

            this._resultWindow.deactivate();
        }
 

        // ================================================================
        // マウスカーソルを表示
        // ================================================================

        showMouseCursor() {

            document.body.style.cursor = "default";
        }

    }    

    // =========================================================================
    // グローバル公開
    // =========================================================================

    window.Window_SRPG_Result =
        Window_SRPG_Result;


    window.Scene_SRPG_Result =
        Scene_SRPG_Result;


    // =========================================================================
    // プラグインコマンド
    // =========================================================================

    PluginManager.registerCommand(
        pluginName,
        "OpenResult",
        function() {

            console.log(
                "[SRPG Result] " +
                "リザルト画面を開きます。"
            );


            SceneManager.push(
                Scene_SRPG_Result
            );
        }
    );

})();