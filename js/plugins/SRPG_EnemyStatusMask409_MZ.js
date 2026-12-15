/*:
 * @target MZ
 * @plugindesc スイッチ409がONの間、選択した敵のステータス画面で名前と顔を隠します。
 *
 * @param defaultFace
 * @text 共通の差し替え顔画像
 * @type file
 * @dir img/faces/
 * @desc 敵のメモ欄に個別指定がない場合に使用する顔画像です。
 *
 * @help
 * プラグイン管理で「共通の差し替え顔画像」を選択してください。
 *
 * 敵ごとに別の画像を使用する場合は、敵のメモ欄に記載します。
 * <maskedFaceName:UnknownFace2>
 *
 * 顔画像の番号には、元の敵の <faceIndex:番号> を使用します。
 *
 * スイッチ409の変更は、次に敵情報を開いたときに反映されます。
 * fullscrean および敵の顔画像を切り替えるプラグインより下に
 * 配置してください。
 */

(() => {
    "use strict";

    const SWITCH_ID = 409;
    const pluginName = "SRPG_EnemyStatusMask409_MZ";
    const defaultFace = String(
        PluginManager.parameters(pluginName).defaultFace || ""
    ).trim();

    const status = Window_SrpgStatus.prototype;

    // マップ上でユニットを選択して開いたステータス画面だけを対象にする。
    function shouldMask(win, battler) {
        const scene = SceneManager._scene;
        return battler &&
            battler.isEnemy() &&
            scene instanceof Scene_Map &&
            scene._mapSrpgStatusWindow === win &&
            $gameSystem.isSubBattlePhase() === "status_window" &&
            $gameSwitches.value(SWITCH_ID);
    }

    // 敵の名前
    const originalDrawActorName = status.drawActorName;
    status.drawActorName = function(battler, x, y, width) {
        if (!shouldMask(this, battler)) {
            return originalDrawActorName.apply(this, arguments);
        }

        this.changeTextColor(ColorManager.hpColor(battler));
        this.drawText("？？？", x, y, width || 168);
    };

    // 敵の顔画像
    const originalDrawEnemyFace = status.drawEnemyFace;
    status.drawEnemyFace = function(enemy, x, y, width, height) {
        if (!shouldMask(this, enemy)) {
            return originalDrawEnemyFace.apply(this, arguments);
        }

        const meta = enemy.enemy().meta;
        const individualFace = typeof meta.maskedFaceName === "string"
            ? meta.maskedFaceName.trim()
            : "";
        const faceName = individualFace || defaultFace;

        // 差し替え画像が未設定の場合は、元の顔を表示せず空欄にする。
        if (!faceName) return;

        const faceIndex = Number(meta.faceIndex || 0);
        const bitmap = ImageManager.loadFace(faceName);

        if (bitmap.isReady()) {
            this.drawFace(faceName, faceIndex, x, y, width, height);
            return;
        }

        // 初回ロード中に別の敵へ切り替わった場合の描き残しを防ぐ。
        const contents = this.contents;
        bitmap.addLoadListener(() => {
            if (this.contents === contents &&
                this.battler() === enemy &&
                shouldMask(this, enemy)) {
                this.refresh();
            }
        });
    };

    // 現在の fullscrean の drawParameters は <face:画像名> の
    // 追加顔だけを描く。409がONのときは元の顔の二重表示を防ぐ。
    const originalDrawParameters = status.drawParameters;
    status.drawParameters = function(x, y) {
        if (shouldMask(this, this.battler())) return;
        return originalDrawParameters.apply(this, arguments);
    };
})();