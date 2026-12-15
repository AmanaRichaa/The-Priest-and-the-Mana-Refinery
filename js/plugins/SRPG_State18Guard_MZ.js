/*:
 * @target MZ
 * @plugindesc 指定マスの敵をステート18が付くまで攻撃対象から除外
 * @help
 * SRPG_core_MZ、AoE、AIControl、UX_Cursorなどの下に配置。
 * 対象マップと座標は下記の定数で変更できます。
 */
(() => {
    "use strict";

    const maps = new Set([
        9, 17, 19, 26, 46, 47, 48, 49, 50, 51,
        52, 53, 54, 55, 56, 68, 71, 85, 86, 93
    ]);

    const xs = [9, 15, 21, 33, 39, 45];

    const ys = [3, 17];

    const stateId = 18;

    function enabled() {
        return $gameSystem.isSRPGMode() &&
            maps.has($gameMap.mapId());
    }

    function blocked(e) {

        if (
            !e ||
            !xs.includes(e.x) ||
            !ys.includes(e.y)
        ) {
            return false;
        }

        if (e.isErased() || e.isType() !== "enemy") {
            return false;
        }

        const unit = $gameSystem.EventToUnit(e.eventId());

        return !!(
            unit &&
            unit[0] === "enemy" &&
            unit[1] &&
            !unit[1].isStateAffected(stateId)
        );
    }

    function blockedAt(x, y) {
        return $gameMap.eventsXy(x, y).some(blocked);
    }

    function targeting() {

        if (
            !enabled() ||
            $gameSystem.isBattlePhase() !== "actor_phase" ||
            $gameSystem.isSubBattlePhase() !== "actor_target"
        ) {
            return false;
        }

        const e = $gameTemp.activeEvent();

        const unit = e &&
            $gameSystem.EventToUnit(e.eventId());

        const a = unit &&
            unit[0] === "actor" &&
            unit[1].currentAction();

        return a && a.item() && a.isForOpponent();
    }

    // 同じフレームでのブザーの重複を防ぐ

    let lastBuzz = -1;

    function buzz() {

        if (lastBuzz !== Graphics.frameCount) {

            lastBuzz = Graphics.frameCount;

            SoundManager.playBuzzer();
        }
    }

    // 導入済みの機能だけを拡張

    function wrap(proto, name, build) {

        if (typeof proto[name] === "function") {
            proto[name] = build(proto[name]);
        }
    }

    // 決定時のみ判定。カーソル移動時は鳴らさない

    wrap(
        Game_Player.prototype,
        "triggerAction",
        old => function() {

            if (
                (
                    Input.isTriggered("ok") ||
                    TouchInput.isTriggered()
                ) &&
                targeting() &&
                blockedAt(this.x, this.y)
            ) {

                buzz();

                return true;
            }

            return old.apply(this, arguments);
        }
    );

    wrap(
        Game_Player.prototype,
        "startMapEvent",
        old => function(x, y, triggers) {

            if (
                targeting() &&
                blockedAt(x, y) &&
                !(
                    $gameTemp.isSkillAoE &&
                    $gameTemp.isSkillAoE()
                )
            ) {

                if (
                    Array.isArray(triggers) &&
                    triggers.includes(0)
                ) {
                    buzz();
                }

                return;
            }

            return old.apply(this, arguments);
        }
    );

    // 範囲攻撃は人数制限を適用する前に除外

    const temp = Game_Temp.prototype;

    let areaCheck = null;

    wrap(
        temp,
        "selectArea",
        old => function(user, action) {

            const previous = areaCheck;

            areaCheck =
                enabled() &&
                user &&
                user.isActor() &&
                action &&
                action.isForOpponent()
                    ? { skipped: false }
                    : null;

            try {

                const ok = old.apply(this, arguments);

                if (
                    !ok &&
                    areaCheck &&
                    areaCheck.skipped &&
                    targeting()
                ) {
                    buzz();
                }

                return ok;

            } finally {

                areaCheck = previous;
            }
        }
    );

    wrap(
        temp,
        "inArea",
        old => function(e) {

            const inside = old.apply(this, arguments);

            if (
                inside &&
                areaCheck &&
                blocked(e)
            ) {

                areaCheck.skipped = true;

                return false;
            }

            return inside;
        }
    );

    // 自動戦闘。単体は優先対象からも外し、
    // 範囲は評価に加えない

    wrap(
        Game_CharacterBase.prototype,
        "targetScore",
        old => function(user, a) {

            if (
                enabled() &&
                user &&
                user.isActor() &&
                a &&
                a.isForOpponent() &&
                blocked(this)
            ) {

                return a.area && a.area() > 0
                    ? 0
                    : -1;
            }

            return old.apply(this, arguments);
        }
    );

    function filterAI(name, index) {

        wrap(
            Scene_Map.prototype,
            name,
            old => function() {

                const list = old.apply(this, arguments);

                const user = arguments[index];

                if (
                    enabled() &&
                    user &&
                    user.isActor() &&
                    Array.isArray(list)
                ) {

                    return list.filter(e => !blocked(e));
                }

                return list;
            }
        );
    }

    filterAI(
        "srpgMakeCanAttackTargets",
        0
    );

    filterAI(
        "srpgMakeCanAttackTargetsFromBestSearchRoute",
        1
    );

    // UX_Cursorの対象切替とクイック攻撃

    wrap(
        Game_System.prototype,
        "eventIsValidTarget",
        old => function(e) {

            if (
                enabled() &&
                this.isBattlePhase() === "actor_phase" &&
                blocked(e)
            ) {
                return false;
            }

            return old.apply(this, arguments);
        }
    );

    wrap(
        Game_System.prototype,
        "quickAttack",
        old => function(x, y) {

            if (
                enabled() &&
                this.isBattlePhase() === "actor_phase" &&
                blockedAt(x, y)
            ) {

                buzz();

                return true;
            }

            return old.apply(this, arguments);
        }
    );

})();