
/*:
 * @target MZ
 * @plugindesc SRPG 敵ステータス文章表示
 * @author kikihato
 * 
 * @help
 *
 * 本プラグインは、本作品専用です。
 * 無断転載、再配布、改変物の配布、他作品への流用を禁止します。
 *
 * このプラグイン単体での販売・譲渡を禁止します。
 */

(() => {

    // -------------------------------
    // 移動力・射程 非表示
    // -------------------------------
    Window_SrpgStatus.prototype.drawSrpgParameters = function() {
    };

    // =========================================================
    // 敵ステータスウィンドウ 半透明設定
    // =========================================================
    // 0   = 完全透明
    // 255 = 完全不透明
    const ENEMY_STATUS_OPACITY = 110;

    // -------------------------------
    // 敵表示 差し替え
    // -------------------------------
    Window_SrpgStatus.prototype.drawParameters = function(x, y) {
        const battler = this.battler();
        if (!battler || battler.isActor()) return;

        const enemy = battler.enemy();
        const lh = this.lineHeight();
        let yy = y;

        // ===== 顔グラ（bltで直接描画）=====
        const faceName = enemy.meta.face;
        const faceIndex = Number(enemy.meta.faceIndex || 0);

        if (faceName) {
            const bitmap = ImageManager.loadFace(faceName);
            const pw = ImageManager.faceWidth;
            const ph = ImageManager.faceHeight;
            const sx = (faceIndex % 4) * pw;
            const sy = Math.floor(faceIndex / 4) * ph;

            bitmap.addLoadListener(() => {
                this.contents.blt(bitmap, sx, sy, pw, ph, x, yy);
            });

            yy += ph + 8;
        }

                
    };

})();


(() => {

    // 敵の装備（武器）描画を無効化
    Window_StatusBase.prototype.drawEnemySrpgEqiup = function(enemy, x, y) {
        // 何も描画しない
        return;
    };

})();

(() => {

    // ---------------------------------------------------------------------
    // フルスクリーン Rect
    // ---------------------------------------------------------------------
    
    // 敵ステータスウィンドウの背景透明度
    // 0 = 完全透明、255 = 完全不透明
    const ENEMY_STATUS_OPACITY = 110;

    const _Window_SrpgStatus_setBattler =
        Window_SrpgStatus.prototype.setBattler;    



    Window_SrpgStatus.prototype.setBattler = function(data) {

        _Window_SrpgStatus_setBattler.call(this, data);

        // SRPGギア対応
        const battler = Array.isArray(data) ? data[1] : data;

        // 敵ならフルサイズ
        if (battler instanceof Game_Enemy) {

            this.move(
                0,
                0,
                Graphics.boxWidth,
                Graphics.boxHeight
            );

        } else {

            // アクターは元サイズ
            const rect =
                SceneManager._scene.srpgStatusWindowRect();

            this.move(
                rect.x,
                rect.y,
                rect.width,
                rect.height
            );
        }

        // 敵ステータスウィンドウの背景を半透明にする
        if (battler && battler.isEnemy()) {
            this.backOpacity = ENEMY_STATUS_OPACITY;
        }

        this.createContents();
        this.refresh();
    };


    // ---------------------------------------------------------------------
    // 右上メッセージ描画
    // ---------------------------------------------------------------------
    Window_SrpgStatus.prototype.drawEnemyMessage = function(text) {
        if (!text) return;

        const lineHeight = this.lineHeight();
        const startX = Graphics.boxWidth / 2 + 12;
        const startY = lineHeight * 1 - 28;
        const width  = Graphics.boxWidth / 2 - 24;

        const ctx = this.contents._context;
        const rectX = Graphics.boxWidth / 2 + 6;
        const rectY = 6;
        const rectW = Graphics.boxWidth / 2 - 12;
        const rectH = this.height * 1 / 3 - 24;
        const radius = 0;

        ctx.save();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
        ctx.beginPath();
        ctx.moveTo(rectX + radius, rectY);
        ctx.lineTo(rectX + rectW - radius, rectY);
        ctx.quadraticCurveTo(rectX + rectW, rectY, rectX + rectW, rectY + radius);
        ctx.lineTo(rectX + rectW, rectY + rectH - radius);
        ctx.quadraticCurveTo(rectX + rectW, rectY + rectH, rectX + rectW - radius, rectY + rectH);
        ctx.lineTo(rectX + radius, rectY + rectH);
        ctx.quadraticCurveTo(rectX, rectY + rectH, rectX, rectY + rectH - radius);
        ctx.lineTo(rectX, rectY + radius);
        ctx.quadraticCurveTo(rectX, rectY, rectX + radius, rectY);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        this.resetFontSettings();
        this.drawTextEx(text, startX, startY, width);
    };

    // ---------------------------------------------------------------------
    // 右上メッセージ取得
    // ---------------------------------------------------------------------
    Window_SrpgStatus.prototype.enemyMessage = function(battler) {
        if (!battler || !battler.isEnemy()) return "";
        const note = battler.enemy().note;
        const match = note.match(/<SRPG_MESSAGE>([\s\S]*?)<\/SRPG_MESSAGE>/i);
        return match ? match[1].trim() : "";
    };

    

    // ---------------------------------------------------------------------
    // 下メッセージ取得
    // ---------------------------------------------------------------------
    Window_SrpgStatus.prototype.leftBottomMessage = function(battler) {
        if (!battler || !battler.isEnemy()) return "";
        const note = battler.enemy().note;
        const match = note.match(/<SRPG_LEFT_MESSAGE>([\s\S]*?)<\/SRPG_LEFT_MESSAGE>/i);
        return match ? match[1].trim() : "";
    };

    // ---------------------------------------------------------------------
    // 下メッセージ描画
    // ---------------------------------------------------------------------
    Window_SrpgStatus.prototype.drawLeftBottomMessage = function(text) {
    if (!text) return;

    const ctx = this.contents._context;
    const padding = 6;

    const rectX = 6;
    const rectW = Graphics.boxWidth;
    const rectH = Math.floor(this.height * 2 / 3);
    const rectY = this.height - rectH - padding;
    const radius = 0;

    // 角丸背景
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.beginPath();
    ctx.moveTo(rectX + radius, rectY);
    ctx.lineTo(rectX + rectW - radius, rectY);
    ctx.quadraticCurveTo(rectX + rectW, rectY, rectX + rectW, rectY + radius);
    ctx.lineTo(rectX + rectW, rectY + rectH - radius);
    ctx.quadraticCurveTo(rectX + rectW, rectY + rectH, rectX + rectW - radius, rectY + rectH);
    ctx.lineTo(rectX + radius, rectY + rectH);
    ctx.quadraticCurveTo(rectX, rectY + rectH, rectX, rectY + rectH - radius);
    ctx.lineTo(rectX, rectY + radius);
    ctx.quadraticCurveTo(rectX, rectY, rectX + radius, rectY);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 文字描画：左下のみフォントサイズ半分
    const originalFontSize = this.contents.fontSize;
    this.contents.fontSize = Math.floor(originalFontSize / 2); // 半分サイズ

    const startX = rectX + padding;
    const startY = rectY + padding;
    const width = rectW - padding * 2;

    // drawTextEx で描画（制御文字や日本語改行対応）
    this.drawTextEx(text, startX, startY, width);

    // 描画後に元のサイズに戻す
    this.contents.fontSize = originalFontSize;
};








    // ---------------------------------------------------------------------
    // drawContentsEnemy を拡張
    // ---------------------------------------------------------------------
    const _Window_SrpgStatus_drawContentsEnemy =
        Window_SrpgStatus.prototype.drawContentsEnemy;

    Window_SrpgStatus.prototype.drawContentsEnemy = function() {
        // 左上の既存ステータス描画
        _Window_SrpgStatus_drawContentsEnemy.call(this);

        const battler = this.battler();

        // 右側角丸メッセージ
        const rightMessage = this.enemyMessage(battler);
        this.drawEnemyMessage(rightMessage);

        // 左下角丸メッセージ（高さ2/3、文字サイズ半分）
        const leftMessage = this.leftBottomMessage(battler);
        this.drawLeftBottomMessage(leftMessage);
    };


    
})();



