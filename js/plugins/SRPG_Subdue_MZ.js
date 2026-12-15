/*:
 * @target MZ
 * @plugindesc SRPGギア用 制圧コマンド
 * @base SRPG_core_MZ
 * @help
 * 味方単体HPダメージの専用スキルに <Subdue> を設定。
 * <srpgRange:-1> <specialRange:weapon> <noRewards:true>
 * <srpgUncounterable> <doubleAction:false> も設定。
 * スキルの習得は不要。SRPG関連プラグインの下に配置。
 */

(() => {

    "use strict";

    // ========================================
    // 対象ステートID
    // ========================================

    const ids = [
        110, 116, 122, 131,
        138, 144, 148, 159,
        170, 171, 175, 179
    ];

    // ========================================
    // SRPGモード判定
    // ========================================

    const mode = () =>
        $gameSystem &&
        $gameSystem.isSRPGMode();

    // ========================================
    // 対象ステートが付与されているか
    // ========================================

    const marked = a =>
        ids.some(id => a.isStateAffected(id));

    // ========================================
    // 制圧専用スキルか
    // ========================================

    const special = a =>
        a &&
        a.isSkill() &&
        a.item() &&
        a.item().meta.Subdue;

    // ========================================
    // イベントからアクターを取得
    // ========================================

    function actor(e) {

        if (!e || e.isErased()) {
            return null;
        }

        const u =
            $gameSystem.EventToUnit(e.eventId());

        return u && u[0] === "actor"
            ? u[1]
            : null;
    }

    // ========================================
    // 制圧可能な対象か判定
    // ========================================

    function valid(a, b) {

        return (
            a &&
            b &&
            a !== b &&
            a.isActor() &&
            b.isActor() &&
            a.isAlive() &&
            b.isAlive() &&
            !marked(a) &&
            marked(b)
        );
    }

    // ========================================
    // アクターコマンドに制圧を追加
    // ========================================

    const w = Window_ActorCommand.prototype;

    const list = w.makeCommandList;

    w.makeCommandList = function() {

        list.call(this);

        const a = this._actor;

        if (
            !mode() ||
            !a ||
            a !== actor($gameTemp.activeEvent())
        ) {
            return;
        }

        // 出撃中の対象者を検索

        if (
            !$gameMap.events().some(
                e => valid(a, actor(e))
            )
        ) {
            return;
        }

        // 制圧スキルを検索

        const s = $dataSkills.find(
            x => x && x.meta.Subdue
        );

        // スキル設定が正しくない場合は追加しない

        if (
            !s ||
            s.scope !== 7 ||
            s.damage.type !== 1
        ) {
            return;
        }

        // ====================================
        // 制圧コマンド選択時
        // ====================================

        this.setHandler("subdue", () => {

            const scene = SceneManager._scene;

            // 使用可能か再確認

            if (
                !a.action(0) ||
                !a.canUse(s) ||
                !$gameMap.events().some(
                    e => valid(a, actor(e))
                )
            ) {

                SoundManager.playBuzzer();

                this.activate();

                return;
            }

            // 専用スキルを設定

            a.action(0).setSkill(s.id);

            if (scene._deadActorWindow) {

                scene._deadActorWindow.setBack("null");

            }

            // SRPGギア標準の対象選択へ移行

            scene.startActorTargetting();

        });

        // ====================================
        // 攻撃コマンドの直下に追加
        // ====================================

        const i = this._list.findIndex(
            c => c.symbol === "attack"
        );

        this.addCommand(
            "Subdue",
            "subdue",
            a.canUse(s)
        );

        this._list.splice(
            i + 1,
            0,
            this._list.pop()
        );
    };

    // ========================================
    // 制圧スキルの対象選択制限
    // ========================================

    const start =
        Game_Player.prototype.startMapEvent;

    Game_Player.prototype.startMapEvent =
        function(x, y, ...args) {

        if (
            mode() &&
            $gameSystem.isBattlePhase() ===
                "actor_phase" &&
            $gameSystem.isSubBattlePhase() ===
                "actor_target"
        ) {

            const a =
                actor($gameTemp.activeEvent());

            if (
                a &&
                special(a.currentAction())
            ) {

                // 選択座標のアクターを取得

                const units = $gameMap
                    .eventsXy(x, y)
                    .map(actor)
                    .filter(Boolean);

                // 正常な味方・自分・敵などは選択不可

                if (
                    units.length !== 1 ||
                    !valid(a, units[0])
                ) {

                    SoundManager.playBuzzer();

                    return;
                }
            }
        }

        // 射程などの判定はSRPGギアに任せる

        return start.call(
            this,
            x,
            y,
            ...args
        );
    };

    // ========================================
    // 制圧時の応戦・反撃禁止
    // ========================================

    const bp = Game_Battler.prototype;

    const counter = bp.srpgMakeCounterActions;

    if (counter) {

        bp.srpgMakeCounterActions =
            function(user, target, ...args) {

            if (
                mode() &&
                special(user[1].currentAction())
            ) {

                target[1].clearActions();

                target[1]
                    .clearSrpgRangeListForBattle();

                return;
            }

            return counter.call(
                this,
                user,
                target,
                ...args
            );
        };
    }

    // ========================================
    // 制圧スキルの適用直前の対象判定
    // ========================================

    const ap = Game_Action.prototype;

    const test = ap.testApply;

    ap.testApply = function(b) {

        if (
            mode() &&
            special(this)
        ) {

            return !!valid(
                this.subject(),
                b
            );
        }

        return test.call(this, b);
    };

    // ========================================
    // 回復スキル・制圧による
    // 対象ステートの解除を防止
    // ========================================

    let protectedActor = null;

    const apply = ap.apply;

    ap.apply = function(b) {

        const prev = protectedActor;

        protectedActor = null;

        try {

            if (
                mode() &&
                this.isSkill() &&
                b.isActor() &&
                (
                    special(this) ||
                    this.isRecover() ||
                    (
                        this.isForFriend() &&
                        this.item().effects.some(
                            e => [11, 12, 22]
                                .includes(e.code)
                        )
                    )
                )
            ) {

                protectedActor = b;
            }

            return apply.call(this, b);

        } finally {

            protectedActor = prev;
        }
    };

    // ========================================
    // 指定ステートの解除制限
    // ========================================

    const remove = bp.removeState;

    bp.removeState = function(id) {

        if (
            this === protectedActor &&
            this.hp > 0 &&
            ids.includes(id)
        ) {

            return;
        }

        return remove.call(this, id);
    };

})();