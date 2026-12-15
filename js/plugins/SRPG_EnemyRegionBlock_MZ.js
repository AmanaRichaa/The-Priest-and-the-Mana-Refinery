/*:
 * @target MZ
 * @plugindesc v1.0.0 SRPG戦闘中、リージョン1を敵の移動禁止にします。

 * @help
 * ファイル名: SRPG_EnemyRegionBlock_MZ.js
 * SRPGギアMZ 1.23+Qの公開コードに合わせて作成。
 * SRPG_core / RangeControl / MoveMethod / AIControlなどより下に配置。
 *
 * マップのリージョン1を塗ったマスに、敵が通常移動で侵入・通過
 * できなくなります。全マップ共通で適用されます。
 * アクター・非SRPG時・攻撃射程の判定は変更しません。
 * アクターも、元々通行不可の地形は通れません。
 *
 * 移動範囲・経路計算のsrpgMoveCanPassだけを拡張します。
 * イベントの強制移動、ジャンプ、座標変更、ワープ、出現位置は
 * 制限しません。禁止マスに敵を初期配置しないでください。
 * 他プラグインが独自に経路を作る場合は、その経路は対象外です。
 *
 * 番号を変更する場合は BLOCK_REGION_ID = 1 を変更してください。
 * プラグインコマンド・変数・スイッチの使用はありません。
 */

(() => {
    "use strict";

    const BLOCK_REGION_ID = 1;
    const original = Game_CharacterBase.prototype.srpgMoveCanPass;

    if (typeof original !== "function") {
        throw new Error(
            "SRPG_EnemyRegionBlock_MZ: SRPGギア関連プラグインより下に配置してください。"
        );
    }

    Game_CharacterBase.prototype.srpgMoveCanPass = function(x, y, d, tag) {
        if (
            $gameSystem.isSRPGMode() &&
            typeof this.eventId === "function"
        ) {
            // 行動中のユニットではなく、経路を計算する本人を判定。
            const unit = $gameSystem.EventToUnit(this.eventId());


            const blockedActorStates = [
                110, 116, 122, 131, 136, 137, 138, 142, 144, 148, 151, 159, 170, 171, 175
            ];

            const isBlockedUnit = unit && unit[1] && (
                unit[0] === "enemy" ||
                (
                    unit[0] === "actor" &&
                    blockedActorStates.some(stateId =>
                        unit[1].isStateAffected(stateId)
                    )
                )
            );

            if (isBlockedUnit) {

                const nextX = $gameMap.roundXWithDirection(x, d);
                const nextY = $gameMap.roundYWithDirection(y, d);

                if (
                    $gameMap.isValid(nextX, nextY) &&
                    $gameMap.regionId(x, y) === 60 &&
                    $gameMap.regionId(nextX, nextY) === BLOCK_REGION_ID
                ) {
                    return false;
                }
            }
        }

        // 制限対象以外は、元の地形・衝突判定をそのまま使用。
        return original.apply(this, arguments);
    };
})();