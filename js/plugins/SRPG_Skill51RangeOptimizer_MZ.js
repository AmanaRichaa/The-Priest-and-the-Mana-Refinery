/*:
 * @target MZ
 * @plugindesc v1.0.0 敵スキル51の射程探索・AI座標登録の重複を削減

 * @help
 * SRPG Gear MZ 1.23 + Q / RangeControl公開版を基準に作成。
 * SRPG関連プラグインとSRPG_PullStage40_MZより下に配置。
 * 敵のスキル51のみ対象。ほかのスキルは元の処理へ渡します。
 * 全体射程は元の処理へ渡します。
 * 射程・最小射程・射程通行判定・特殊射程判定は既存設定を使用。
 * 同じ座標でも進行禁止方向が違う経路は別に探索します。
 * スキル選択の優先順位、引き寄せ対象、移動距離は変更しません。
 * パラメータ・プラグインコマンドなし。保存データへの追加なし。
 * 実ゲームで導入前後の確認を行ってください。
 *
 * Based on SRPG_RangeControl_MZ.js, Copyright (c) 2020 SRPG Team.
 * Original and this modification: MIT License.
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 * The above copyright notice and this permission notice shall be included in
 * all copies or substantial portions of the Software.
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */

(() => {
    "use strict";

    const SKILL_ID = 51;
    const original = Game_CharacterBase.prototype.makeRangeTable;

    Game_CharacterBase.prototype.makeRangeTable = function(
        x, y, range, unused, oriX, oriY, skill
    ) {
        const unit = typeof this.eventId === "function"
            ? $gameSystem.EventToUnit(this.eventId()) : null;
        const user = unit && unit[1];

        if (!$gameSystem.isSRPGMode() || !skill || skill.id !== SKILL_ID ||
            !user || !user.isEnemy() || user.isAllRangeSkill(skill) ||
            !Number.isInteger(range) || range < 0) {
            return original.apply(this, arguments);
        }

        const minRange = user.srpgSkillMinRange(skill);
        const registered = new Set();

        // 同一の対象座標・攻撃元座標の組を一度だけ登録する。
        const registerOrigin = (tx, ty) => {
            const key = tx + "," + ty;
            if (registered.has(key)) return;
            registered.add(key);
            const list = $gameTemp.RangeMoveTable(tx, ty);
            if (!list.some(pos => pos.x === x && pos.y === y)) {
                $gameTemp.addRangeMoveTable(tx, ty, x, y);
            }
        };

        if (minRange <= 0 && $gameTemp.RangeTable(x, y)[0] < 0) {
            if ($gameTemp.MoveTable(x, y)[0] < 0) {
                $gameTemp.pushRangeList([x, y, true]);
            }
            $gameTemp.setRangeTable(x, y, range, [0]);
            registerOrigin(x, y);
        }
        $gameMap.makeSrpgLoSTable(this);

        const edges = [];
        const best = new Map();
        if (range > 0) {
            edges.push([x, y, range, [0], 0]);
            best.set(x + "," + y + ",0", range);
        }

        for (let i = 0; i < edges.length; i++) {
            const [cx, cy, remaining, route, blocked] = edges[i];
            const nextRemaining = remaining - 1;

            for (const d of [2, 4, 6, 8]) {
                if (blocked & (1 << d)) continue;
                if (!this.srpgRangeCanPass(cx, cy, d)) continue;

                const nx = $gameMap.roundXWithDirection(cx, d);
                const ny = $gameMap.roundYWithDirection(cy, d);
                const nextRoute = route.concat(d);
                const nextBlocked = blocked | (1 << (10 - d));

                // 座標と禁止方向が同じで、残り射程も増えない探索を省く。
                if (nextRemaining > 0) {
                    const key = nx + "," + ny + "," + nextBlocked;
                    const previous = best.get(key);
                    if (previous === undefined || nextRemaining > previous) {
                        best.set(key, nextRemaining);
                        edges.push([nx, ny, nextRemaining, nextRoute, nextBlocked]);
                    }
                }

                if ($gameMap.distTo(x, y, nx, ny) >= minRange &&
                    this.srpgRangeExtention(nx, ny, x, y, skill, range)) {
                    if ($gameTemp.RangeTable(nx, ny)[0] < 0) {
                        $gameTemp.setRangeTable(nx, ny, nextRemaining, nextRoute);
                        if ($gameTemp.MoveTable(nx, ny)[0] < 0) {
                            $gameTemp.pushRangeList([nx, ny, true]);
                        }
                    }
                    registerOrigin(nx, ny);
                }
            }
        }
    };
})();