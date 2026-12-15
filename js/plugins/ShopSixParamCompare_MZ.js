/*:
 * @target MZ
 * @plugindesc ショップ装備比較6能力表示 Ver1.0
 *
 * @help
 * ShopSixParamCompare_MZ.js
 *
 * ■概要
 * ショップの装備比較画面を変更します。
 *
 * 以下の6種類の能力値を比較します。
 *
 * ・最大HP
 * ・最大MP
 * ・攻撃力
 * ・防御力
 * ・魔法力
 * ・魔法防御力
 *
 * ■仕様
 *
 * ・1ページ3人表示
 * ・パーティ所属アクター全員を表示
 * ・現在の装備品名を表示
 * ・能力値上昇は緑色
 * ・能力値低下は赤色
 * ・変化なしは灰色
 * ・装備不可の場合は半透明表示
 * ・未装備の場合は能力値0として比較
 * ・標準のページ切り替え機能を利用
 *
 * ■比較方法
 *
 * 装備品のparamsを直接比較します。
 *
 * 特徴による能力値倍率やステートによる補正は
 * 比較結果に含まれません。
 *
 * アクターの装備変更や仮装備は行いません。
 *
 * ■導入方法
 *
 * js/pluginsフォルダに保存して、
 * プラグイン管理からONにしてください。
 *
 * ■注意
 *
 * ショップの装備比較画面を変更する
 * 他のプラグインとは競合する可能性があります。
 *
 * ■プラグインコマンド
 * ありません。
 *
 * ■プラグインパラメータ
 * ありません。
 *
 * ■利用規約
 * 商用利用可能
 * 改変可能
 * クレジット表記不要
 */

(() => {

    "use strict";

    //==================================================
    // 設定
    //==================================================

    // 1ページに表示するアクター人数
    const ACTORS_PER_PAGE = 3;

    // アクター名の文字サイズ
    const ACTOR_FONT_SIZE = 21;

    // 職業名の文字サイズ
    const CLASS_FONT_SIZE = 17;    

    // 装備品名の文字サイズ
    const EQUIP_FONT_SIZE = 17;

    // 能力値の文字サイズ
    const PARAM_FONT_SIZE = 17;

    // ページ番号の文字サイズ
    const PAGE_FONT_SIZE = 16;

    // 能力値の表示名称

    const PARAM_NAMES = [
        "HP",
        "WP",
        "ATK",
        "DEF",
        "MAT",
        "MDF"
    ];

    // 表示する能力値ID
    const DISPLAY_PARAMS = [0, 1, 2, 4];

    // 能力値上昇時の色
    const PLUS_COLOR = "#80ff80";

    // 能力値低下時の色
    const MINUS_COLOR = "#ff8080";

    // 変化なしの色
    const ZERO_COLOR = "#aaaaaa";

    // 区切り線の色
    const LINE_COLOR = "rgba(255,255,255,0.30)";

    //==================================================
    // ページごとの表示人数
    //==================================================

    Window_ShopStatus.prototype.pageSize = function() {

        return ACTORS_PER_PAGE;

    };

    //==================================================
    // 最大ページ数
    //==================================================

    Window_ShopStatus.prototype.maxPages = function() {

        const members = $gameParty.allMembers();

        return Math.max(
            1,
            Math.ceil(members.length / ACTORS_PER_PAGE)
        );

    };

    //==================================================
    // 現在の装備品を取得
    //==================================================

    function getCurrentEquip(actor, item) {

        if (!actor || !item) {

            return null;

        }

        const slots = actor.equipSlots();

        const equips = actor.equips();

        const candidates = [];

        for (let i = 0; i < slots.length; i++) {

            // 装備タイプが一致する場合
            if (slots[i] === item.etypeId) {

                candidates.push(equips[i] || null);

            }

        }

        // 該当する装備枠が存在しない
        if (candidates.length === 0) {

            return null;

        }

        // 同じ装備タイプの空き枠がある場合は
        // 未装備として比較する
        if (candidates.includes(null)) {

            return null;

        }

        // 装備枠が1つの場合
        if (candidates.length === 1) {

            return candidates[0];

        }

        // 同じ装備タイプが複数ある場合は
        // 標準ショップと同様に、
        // 武器なら攻撃力、防具なら防御力が
        // 最も低い装備を比較対象にする

        const paramId = DataManager.isWeapon(item) ? 2 : 3;

        let currentEquip = candidates[0];

        for (let i = 1; i < candidates.length; i++) {

            const equip = candidates[i];

            if (
                getParamValue(equip, paramId) <
                getParamValue(currentEquip, paramId)
            ) {

                currentEquip = equip;

            }

        }

        return currentEquip;

    }

    //==================================================
    // 装備品の能力値取得
    //==================================================

    function getParamValue(item, paramId) {

        if (!item || !item.params) {

            return 0;

        }

        const value = Number(item.params[paramId]);

        return Number.isFinite(value) ? value : 0;

    }

    //==================================================
    // 能力値の色を取得
    //==================================================

    function getChangeColor(value) {

        if (value > 0) {

            return PLUS_COLOR;

        }

        if (value < 0) {

            return MINUS_COLOR;

        }

        return ZERO_COLOR;

    }

    //==================================================
    // 能力値の表示文字列を取得
    //==================================================

    function getChangeText(value) {

        if (value > 0) {

            return "+" + value;

        }

        return String(value);

    }

    //==================================================
    // 装備比較欄の描画
    //==================================================

    Window_ShopStatus.prototype.drawEquipInfo = function(x, y) {

        const item = this._item;

        if (!item) {

            return;

        }

        if (
            !DataManager.isWeapon(item) &&
            !DataManager.isArmor(item)
        ) {

            return;

        }

        const members = $gameParty.allMembers();

        const maxPages = this.maxPages();

        const pageIndex = Math.max(
            0,
            Math.min(this._pageIndex || 0, maxPages - 1)
        );

        const startIndex = pageIndex * ACTORS_PER_PAGE;

        // 左右の余白
        const left = this.itemPadding();

        const width = this.contentsWidth() - left * 2;

        // 所持数表示の下から描画開始
        const top = this.lineHeight();

        // ページ番号表示領域
        const pageHeight = 28;

        // アクター表示開始位置
        const actorTop = top + pageHeight;

        // 表示可能な高さ
        const availableHeight =
            Math.min(this.innerHeight, this.contentsHeight())
            - actorTop - 8;


        // アクター1人分の高さ
        const actorHeight = Math.floor(
            availableHeight / ACTORS_PER_PAGE
        );

        if (width <= 0 || actorHeight <= 0) {

            return;

        }

        // 描画状態を保存
        const bitmap = this.contents;

        const oldFontSize = bitmap.fontSize;

        const oldTextColor = bitmap.textColor;

        const oldPaintOpacity = bitmap.paintOpacity;

        const oldOutlineWidth = bitmap.outlineWidth;

        try {

            this.changePaintOpacity(true);

            bitmap.outlineWidth = 3;

            //==========================================
            // ページ番号
            //==========================================

            if (maxPages > 1) {

                bitmap.fontSize = PAGE_FONT_SIZE;

                this.changeTextColor(
                    ColorManager.systemColor()
                );

                const pageText =
                    (pageIndex + 1) + " / " + maxPages;

                bitmap.drawText(
                    pageText,
                    left,
                    top,
                    width,
                    pageHeight,
                    "right"
                );

            }

            //==========================================
            // アクターごとの描画
            //==========================================

            for (let i = 0; i < ACTORS_PER_PAGE; i++) {

                const actor = members[startIndex + i];

                if (!actor) {

                    continue;

                }

                const actorY = actorTop + actorHeight * i;

                drawActorInfo(
                    this,
                    actor,
                    item,
                    left,
                    actorY,
                    width,
                    actorHeight
                );

                // 最後のアクターの下に横線を追加
                if (
                    i === ACTORS_PER_PAGE - 1 ||
                    startIndex + i === members.length - 1
                ) {

                    this.changePaintOpacity(true);

                    bitmap.fillRect(
                        left,
                        actorY + actorHeight - 1,
                        width,
                        1,
                        LINE_COLOR
                    );

                }


            }

        } finally {

            // 描画状態を元に戻す
            bitmap.fontSize = oldFontSize;

            bitmap.textColor = oldTextColor;

            bitmap.paintOpacity = oldPaintOpacity;

            bitmap.outlineWidth = oldOutlineWidth;

        }

    };

    //==================================================
    // アクター1人分の描画
    //==================================================

    function drawActorInfo(
        window,
        actor,
        item,
        x,
        y,
        width,
        height
    ) {

        const bitmap = window.contents;

        // 現在の装備品
        const currentEquip = getCurrentEquip(actor, item);

        // 装備可能判定
        const canEquip =
            actor.canEquip(item) &&
            actor.equipSlots().includes(item.etypeId);

        // 装備名
        const equipName = currentEquip
            ? currentEquip.name
            : "None";

        // 区切り線
        window.changePaintOpacity(true);

        bitmap.fillRect(
            x,
            y,
            width,
            1,
            LINE_COLOR
        );

        // 装備不可の場合は半透明
        window.changePaintOpacity(canEquip);

        // 上下の余白
        const padding = 3;

        // 4行分の高さを計算
        const usableHeight = height - padding * 2;

        const rowHeight = Math.floor(
            usableHeight / 3
        );

        if (rowHeight <= 0) {

            window.changePaintOpacity(true);

            return;

        }

        const startY = y + padding;

        //==============================================
        // 1行目：アクター名＋職業名
        //==============================================

        // 現在の職業を取得
        const currentClass = actor.currentClass();

        // 職業が存在する場合のみ名前を取得
        const className = currentClass
            ? currentClass.name
            : "";

        // アクター名と職業名の間隔
        const nameGap = 10;

        // 職業名の文字サイズ
        bitmap.fontSize = Math.max(
            12,
            Math.min(CLASS_FONT_SIZE, rowHeight - 2)
        );

        // 職業名の表示幅を取得
        // 最大で全体の50％まで使用
        const classWidth = className
            ? Math.min(
                Math.ceil(bitmap.measureTextWidth(className)) + 4,
                Math.floor(width * 0.5)
            )
            : 0;

        // アクター名の表示幅
        const actorNameWidth = className
            ? Math.max(1, width - classWidth - nameGap)
            : width;

        //----------------------------------------------
        // アクター名（左寄せ）
        //----------------------------------------------

        bitmap.fontSize = Math.max(
            12,
            Math.min(ACTOR_FONT_SIZE, rowHeight - 2)
        );

        window.resetTextColor();

        bitmap.drawText(
            actor.name(),
            x,
            startY,
            actorNameWidth,
            rowHeight,
            "left"
        );

        //----------------------------------------------
        // 職業名（右寄せ）
        //----------------------------------------------

        if (className) {

            bitmap.fontSize = Math.max(
                12,
                Math.min(CLASS_FONT_SIZE, rowHeight - 2)
            );

            window.changeTextColor(
                ColorManager.systemColor()
            );

            bitmap.drawText(
                className,
                x + width - classWidth,
                startY,
                classWidth,
                rowHeight,
                "right"
            );

            window.resetTextColor();

        }


        //==============================================
        // 2行目：現在の装備名
        //==============================================

        bitmap.fontSize = Math.max(
            12,
            Math.min(EQUIP_FONT_SIZE, rowHeight - 2)
        );

        window.changeTextColor(
            ColorManager.systemColor()
        );

        const equipLabel = "Equip: ";

        const labelWidth = Math.ceil(
            bitmap.measureTextWidth(equipLabel)
        ) + 2;

        bitmap.drawText(
            equipLabel,
            x,
            startY + rowHeight,
            labelWidth,
            rowHeight,
            "left"
        );

        window.resetTextColor();

        bitmap.drawText(
            equipName,
            x + labelWidth,
            startY + rowHeight,
            Math.max(1, width - labelWidth),
            rowHeight,
            "left"
        );

        //==============================================
        // 装備不可の場合
        //==============================================

        if (!canEquip) {

            bitmap.fontSize = Math.max(
                12,
                Math.min(19, rowHeight)
            );

            window.resetTextColor();

            bitmap.drawText(
                "Cannot Equip",
                x,
                startY + rowHeight * 2,
                width,
                rowHeight,
                "center"
            );

            window.changePaintOpacity(true);

            return;

        }


        //==============================================
        // 3行目：能力値比較（横4項目）
        //==============================================

        const columnWidth = Math.floor(
            width / DISPLAY_PARAMS.length
        );

        for (let i = 0; i < DISPLAY_PARAMS.length; i++) {

            const paramId = DISPLAY_PARAMS[i];

            const paramX = x + i * columnWidth;

            const paramY = startY + rowHeight * 2;

            // 購入候補の能力値
            const newValue = getParamValue(
                item,
                paramId
            );

            // 現在装備している能力値
            const oldValue = getParamValue(
                currentEquip,
                paramId
            );

            // 差分計算
            const difference = newValue - oldValue;

            drawParamChange(
                window,
                paramId,
                difference,
                paramX,
                paramY,
                columnWidth,
                rowHeight
            );

        }        

        window.changePaintOpacity(true);

        window.resetTextColor();

    }

    //==================================================
    // 能力値1項目分の描画
    //==================================================

    function drawParamChange(
        window,
        paramId,
        difference,
        x,
        y,
        width,
        height
    ) {

        const bitmap = window.contents;

        bitmap.fontSize = Math.max(
            12,
            Math.min(PARAM_FONT_SIZE, height - 2)
        );

        const name = PARAM_NAMES[paramId];

        const valueText = getChangeText(difference);

        // 各列の右余白
        const margin = 6;

        // 能力名と数値の間隔
        const gap = 3;

        // 能力名の表示幅
        const nameWidth = Math.ceil(
            bitmap.measureTextWidth(name)
        );

        // 数値の表示幅
        const valueWidth = Math.max(
            1,
            width - nameWidth - margin - gap
        );

        // 能力名
        window.changeTextColor(
            ColorManager.systemColor()
        );

        bitmap.drawText(
            name,
            x,
            y,
            nameWidth,
            height,
            "left"
        );

        // 増減値
        window.changeTextColor(
            getChangeColor(difference)
        );

        bitmap.drawText(
            valueText,
            x + nameWidth + gap,
            y,
            valueWidth,
            height,
            "right"
        );

        window.resetTextColor();

    }

})();