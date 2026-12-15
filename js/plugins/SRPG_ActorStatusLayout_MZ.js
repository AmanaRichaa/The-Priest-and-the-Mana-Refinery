/*:
 * @target MZ
 * @plugindesc 【SRPGギア】アクター選択時のステータス配置変更・ステート16個表示 v1.0
 *
 * @orderAfter SRPG_core_MZ
 * @orderAfter StatusMaxHpMp_MZ
 *
 * @help
 * ■ 概要
 * SRPG戦闘中にアクターを選択した際、
 * 画面下部に表示されるステータスウィンドウの
 * レイアウトを変更します。
 *
 * ■ 変更内容
 * ・顔画像の表示領域を削除
 * ・アクター名を左上に表示
 * ・職業を中央上に表示
 * ・レベル、経験値ゲージを左側に表示
 * ・HP、MPゲージを右側に表示
 * ・最下段にステートアイコンを最大16個表示
 * ・17個以上の場合は超過数を表示
 *
 * ■ 変更しない内容
 * ・ウィンドウサイズ
 * ・ウィンドウ位置
 * ・通常メニュー画面
 * ・個別ステータス画面
 * ・敵ステータス画面
 * ・ステートの効果、付与、解除
 *
 * ■ 対応環境
 * RPGツクールMZ
 * SRPG_core_MZ.js
 * StatusMaxHpMp_MZ.js
 *
 * ■ 導入位置
 * SRPG_core_MZ.jsおよび
 * StatusMaxHpMp_MZ.jsより下に配置してください。
 *
 * ■ 注意
 * 標準32pxアイコン、TP非表示の構成を想定しています。
 *
 * ■ プラグインコマンド
 * ありません。
 */

(() => {
    "use strict";

    // ==================================================
    // 設定
    // ==================================================

    // ステートアイコンの最大表示数
    const MAX_ICONS = 16;

    // ステートアイコンの横間隔
    const ICON_WIDTH = 32;

    // 超過数の文字サイズ
    const OVERFLOW_FONT_SIZE = 18;

    // ==================================================
    // レイアウト設定
    // ==================================================

    // アクター名
    const NAME_X = 8;
    const NAME_Y = 0;

    // 職業
    const CLASS_X = 188;
    const CLASS_Y = 0;

    // レベル・経験値ゲージ
    const LEVEL_X = 8;
    const LEVEL_Y = 36;

    // HP・MPゲージ
    // ウィンドウ内側の右端からの距離
    const GAUGE_RIGHT = 176;

    const HP_Y = 6;
    const MP_Y = 36;

    // アイコンの下余白
    const ICON_BOTTOM_MARGIN = 2;

    // ==================================================
    // SRPGギアの存在確認
    // ==================================================

    if (
        typeof Window_SrpgActorCommandStatus ===
        "undefined"
    ) {
        console.warn(
            "SRPG_ActorStatusLayout_MZ : " +
            "SRPG_core_MZ.jsが見つかりません。"
        );

        return;
    }

    const proto =
        Window_SrpgActorCommandStatus.prototype;

    // ==================================================
    // 元の描画処理を保存
    // ==================================================

    const _drawItem = proto.drawItem;

    // ==================================================
    // アクター選択時のステータス描画変更
    // ==================================================

    proto.drawItem = function() {

        const actor = this._battler;

        // アクター以外は従来の処理
        if (
            !actor ||
            !actor.isActor()
        ) {
            return _drawItem.apply(
                this,
                arguments
            );
        }

        // ----------------------------------------------
        // ウィンドウ内側の幅
        // ----------------------------------------------

        const width = this.innerWidth;

        // ゲージの開始位置
        const gaugeX = width - GAUGE_RIGHT;

        // ----------------------------------------------
        // アクター名
        // ----------------------------------------------

        this.resetTextColor();

        this.drawActorName(
            actor,
            NAME_X,
            NAME_Y,
            CLASS_X - NAME_X - 8
        );

        // ----------------------------------------------
        // 職業
        // ----------------------------------------------

        this.resetTextColor();

        this.drawActorClass(
            actor,
            CLASS_X,
            CLASS_Y,
            gaugeX - CLASS_X - 8
        );

        // ----------------------------------------------
        // レベル・経験値ゲージ
        // SRPGギア本来の描画処理を使用
        // ----------------------------------------------

        this.drawActorLevel(
            actor,
            LEVEL_X,
            LEVEL_Y
        );

        // ----------------------------------------------
        // HPゲージ
        // StatusMaxHpMp_MZの処理を維持
        // ----------------------------------------------

        this.placeGaugeSrpg(
            actor,
            "hp",
            gaugeX,
            HP_Y
        );

        // ----------------------------------------------
        // MPゲージ
        // WPに名称変更している場合も対応
        // ----------------------------------------------

        this.placeGaugeSrpg(
            actor,
            "mp",
            gaugeX,
            MP_Y
        );

        // ----------------------------------------------
        // ステートアイコン
        // ----------------------------------------------

        this.drawExpandedStateIcons(actor);
    };

    // ==================================================
    // ステートアイコンの横一列表示
    // ==================================================

    proto.drawExpandedStateIcons = function(actor) {

        // ステート・強化・弱体アイコンを取得
        const icons = actor.allIcons();

        // アイコンがない場合は何もしない
        if (!icons || icons.length === 0) {
            return;
        }

        // ウィンドウ内側のサイズ
        const width = this.innerWidth;
        const height = this.innerHeight;

        // 超過数表示用の幅
        const overflowWidth = 32;

        // ウィンドウ内に収まる最大個数
        const capacity = Math.max(
            0,
            Math.floor(
                (width - overflowWidth) /
                ICON_WIDTH
            )
        );

        // 実際の表示上限
        const limit = Math.min(
            MAX_ICONS,
            capacity
        );

        // 実際に表示する個数
        const displayCount = Math.min(
            icons.length,
            limit
        );

        // 表示しきれない個数
        const remaining =
            icons.length - displayCount;

        // アイコン開始位置
        const startX = 0;

        // 最下段に配置
        const iconY =
            height -
            ImageManager.iconHeight -
            ICON_BOTTOM_MARGIN;

        // ----------------------------------------------
        // アイコン描画
        // ----------------------------------------------

        for (
            let i = 0;
            i < displayCount;
            i++
        ) {

            const iconX =
                startX + i * ICON_WIDTH;

            this.drawIcon(
                icons[i],
                iconX,
                iconY
            );
        }

        // ----------------------------------------------
        // 超過数表示
        // ----------------------------------------------

        if (remaining > 0) {

            const textX =
                startX +
                displayCount * ICON_WIDTH;

            const textWidth =
                width - textX;

            const oldFontSize =
                this.contents.fontSize;

            // 超過数の文字サイズ
            this.contents.fontSize =
                OVERFLOW_FONT_SIZE;

            // システムカラー
            this.changeTextColor(
                ColorManager.systemColor()
            );

            // +1、+2、+3など
            this.drawText(
                "+" + remaining,
                textX,
                iconY - 2,
                textWidth,
                "center"
            );

            // 文字サイズを元に戻す
            this.contents.fontSize =
                oldFontSize;

            this.resetTextColor();
        }
    };

})();