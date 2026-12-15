/*:
 * @target MZ
 * @plugindesc ステートごとの独自スリップダメージ計算式 完全版
 *
 * @command FinishHpZeroEvent
 * @text HP0演出を終了
 * @desc HP1到達時のコモンイベントの最後に実行します。対象をゆっくり消して戦闘不能にします。
 *
 * @help
 * ============================================
 * ■ 基本
 * ============================================
 *
 * ステートのメモ欄に計算式を記述します。
 *
 * --------------------------------------------
 * 【従来形式：HPダメージ】
 * --------------------------------------------
 *
 * <SlipFormula>
 * a.mhp * 0.05
 * </SlipFormula>
 *
 *
 * --------------------------------------------
 * 【従来形式：MPダメージ】
 * --------------------------------------------
 *
 * <SlipType:MP>
 *
 * <SlipFormula>
 * a.mmp * 0.05
 * </SlipFormula>
 *
 *
 * ============================================
 * ■ HPとMPを個別に設定
 * ============================================
 *
 * HPダメージ：
 *
 * <SlipHpFormula>
 * a.level + 30
 * </SlipHpFormula>
 *
 *
 * MPダメージ：
 *
 * <SlipMpFormula>
 * a.level + 20
 * </SlipMpFormula>
 *
 *
 * 両方書けば、HPとMPの両方にダメージを与えます。
 *
 * 例：
 *
 * <SlipHpFormula>
 * a.level + 30
 * </SlipHpFormula>
 *
 * <SlipMpFormula>
 * a.level + 10
 * </SlipMpFormula>
 *
 *
 * ============================================
 * ■ 分散度
 * ============================================
 *
 * <SlipVariance:20>
 *
 * → ツクールMZ標準の「分散度20%」と同じ処理です。
 *
 *
 * ============================================
 * ■ 使用可能な主な値
 * ============================================
 *
 * a        = 対象バトラー
 *
 * a.level  = レベル
 * a.hp     = 現在HP
 * a.mhp    = 最大HP
 * a.mp     = 現在MP
 * a.mmp    = 最大MP
 * a.atk    = 攻撃力
 * a.def    = 防御力
 * a.mat    = 魔法力
 * a.mdf    = 魔法防御
 * a.agi    = 敏捷性
 * a.luk    = 運
 *
 * v[10]    = 変数10
 * s[20]    = スイッチ20
 *
 *
 * ============================================
 * ■ 計算例
 * ============================================
 *
 * 攻撃力＋HP割合＋固定値
 *
 * <SlipFormula>
 * a.atk * 1.5 + a.mhp * 0.05 + 30
 * </SlipFormula>
 *
 *
 * レベル＋防御力参照、最低10
 *
 * <SlipFormula>
 * Math.max(10, a.level * 5 - a.def * 0.5)
 * </SlipFormula>
 *
 *
 * HPとMPへレベル＋固定ダメージ
 *
 * <SlipHpFormula>
 * a.level + 30
 * </SlipHpFormula>
 *
 * <SlipMpFormula>
 * a.level + 20
 * </SlipMpFormula>
 *
 *
 * ============================================
 * ■ HPダメージについて
 * ============================================
 *
 * 致死ダメージを受けると、いったんHP1で処理を止め、
 * コモンイベント1番を実行します。
 * コモンイベントの最後でプラグインコマンド
 * 「HP0演出を終了」を実行すると、対象がゆっくり消え、
 * HP0・戦闘不能になります。
 *
 *
 * ============================================
 * ■ MPダメージについて
 * ============================================
 *
 * MPは0まで減少します。
 * 0未満にはなりません。
 *
 *
 * ============================================
 * ■ SE
 * ============================================
 *
 * ダメージが発生した場合、
 * Damage5 を再生します。
 *
 * 下部の設定から変更できます。
 *
 */

(() => {

    "use strict";

    // =========================================================
    // 設定
    // =========================================================

    const DAMAGE_SE = {
        name: "Damage5",
        volume: 90,
        pitch: 100,
        pan: 0
    };

    // 致死ダメージ時に実行するコモンイベントID
    const HP_ZERO_COMMON_EVENT_ID = 69;

    // 演出対象のアクターIDを代入する変数
    const HP_ZERO_ACTOR_VARIABLE_ID = 147;

    // 演出対象のSRPGイベントIDを代入する変数
    const HP_ZERO_EVENT_VARIABLE_ID = 153;

    // 消えるまでの時間（60フレーム＝約1秒）
    const FADE_OUT_FRAMES = 5;

    // HP0になる予定の対象を順番に保持
    const hpZeroQueue = [];
    let currentHpZeroData = null;
    let fadeData = null;


    // =========================================================
    // SRPGイベントIDを取得
    // =========================================================

    function findSrpgEventId(battler) {

        if (
            !$gameMap ||
            !$gameSystem ||
            !$gameSystem.EventToUnit
        ) {
            return 0;
        }

        for (const event of $gameMap.events()) {

            const data =
                $gameSystem.EventToUnit(
                    event.eventId()
                );

            if (data && data[1] === battler) {
                return event.eventId();
            }
        }

        return 0;
    }


    // =========================================================
    // 次の対象者のコモンイベントを予約
    // =========================================================

    function reserveNextHpZeroEvent() {

        if (
            currentHpZeroData ||
            fadeData ||
            hpZeroQueue.length === 0
        ) {
            return;
        }

        currentHpZeroData =
            hpZeroQueue.shift();

        const battler =
            currentHpZeroData.battler;

        const actorId =
            battler.isActor()
                ? battler.actorId()
                : 0;

        const eventId =
            findSrpgEventId(battler);

        // 対象アクターID
        $gameVariables.setValue(
            HP_ZERO_ACTOR_VARIABLE_ID,
            actorId
        );

        // 対象SRPGイベントID
        $gameVariables.setValue(
            HP_ZERO_EVENT_VARIABLE_ID,
            eventId
        );

        if (HP_ZERO_COMMON_EVENT_ID > 0) {

            $gameTemp.reserveCommonEvent(
                HP_ZERO_COMMON_EVENT_ID
            );

        } else {

            startHpZeroFade();
        }
    }


    // =========================================================
    // 致死ダメージを受けた対象を待機列に追加
    // =========================================================

    function enqueueHpZeroEvent(battler) {

        // 現在処理中の対象なら重複追加しない
        if (
            currentHpZeroData &&
            currentHpZeroData.battler === battler
        ) {
            return;
        }

        // すでに待機列にいる場合も追加しない
        if (
            hpZeroQueue.some(
                data => data.battler === battler
            )
        ) {
            return;
        }

        hpZeroQueue.push({
            battler: battler
        });

        reserveNextHpZeroEvent();
    }


    // =========================================================
    // HP0・戦闘不能処理
    // =========================================================

    function completeHpZero(data) {

        const battler = data.battler;
        const event = data.event;

        // HP0にして戦闘不能を確定
        battler.setHp(0);
        battler.refresh();

        // SRPGマップ上から消去
        if (event) {

            event.setOpacity(0);
            event.erase();
        }

        currentHpZeroData = null;
        fadeData = null;

        // 次の対象者がいれば処理
        reserveNextHpZeroEvent();
    }


    // =========================================================
    // ゆっくり消える処理を開始
    // =========================================================

    function startHpZeroFade() {

        if (
            !currentHpZeroData ||
            fadeData
        ) {
            return;
        }

        const eventId =
            findSrpgEventId(
                currentHpZeroData.battler
            );

        const event =
            eventId > 0
                ? $gameMap.event(eventId)
                : null;

        // 対象イベントが見つからない場合は即座に戦闘不能
        if (
            !event ||
            FADE_OUT_FRAMES <= 0
        ) {

            completeHpZero({
                battler:
                    currentHpZeroData.battler,
                event: event
            });

            return;
        }

        fadeData = {

            battler:
                currentHpZeroData.battler,

            event: event,

            duration:
                FADE_OUT_FRAMES,

            remaining:
                FADE_OUT_FRAMES,

            startOpacity:
                event.opacity()
        };
    }


    // =========================================================
    // プラグインコマンド登録
    // =========================================================

    const pluginName =
        document.currentScript.src.match(
            /([^\/]+)\.js$/
        )[1];

    PluginManager.registerCommand(
        pluginName,
        "FinishHpZeroEvent",
        startHpZeroFade
    );


    // =========================================================
    // フェードアウト更新
    // =========================================================

    const _Game_Map_update_StateSlipFormula =
        Game_Map.prototype.update;

    Game_Map.prototype.update =
        function(sceneActive) {

            _Game_Map_update_StateSlipFormula.call(
                this,
                sceneActive
            );

            if (!fadeData) {
                return;
            }

            fadeData.remaining--;

            const rate = Math.max(
                0,
                fadeData.remaining /
                fadeData.duration
            );

            fadeData.event.setOpacity(
                Math.round(
                    fadeData.startOpacity *
                    rate
                )
            );

            if (fadeData.remaining <= 0) {

                completeHpZero(
                    fadeData
                );
            }
        };


    // =========================================================
    // メモ欄からブロックタグの中身を取得
    // =========================================================

    function getBlockTag(note, tagName) {

        const regexp = new RegExp(
            "<" + tagName +
            ">([\\s\\S]*?)<\\/" +
            tagName + ">",
            "i"
        );

        const match = note.match(regexp);

        if (!match) {
            return null;
        }

        return match[1].trim();
    }


    // =========================================================
    // 計算式を評価
    // =========================================================

    function evaluateFormula(
        battler,
        formula
    ) {

        if (!formula) {
            return 0;
        }

        const a = battler;
        const v = $gameVariables._data;
        const s = $gameSwitches._data;

        try {

            let value = eval(formula);

            value = Number(value);

            if (!Number.isFinite(value)) {
                return 0;
            }

            return Math.floor(value);

        } catch (e) {

            console.error(
                "[StateSlipFormula] 計算式エラー:",
                formula,
                e
            );

            return 0;
        }
    }


    // =========================================================
    // 分散度
    // =========================================================

    function applySlipVariance(
        value,
        variance
    ) {

        variance =
            Number(variance || 0);

        if (variance <= 0) {
            return value;
        }

        variance =
            Math.max(0, variance);

        return Game_Action.prototype.applyVariance(
            value,
            variance
        );
    }


    // =========================================================
    // HPダメージ
    // =========================================================

    function applyHpSlipDamage(
        battler,
        value
    ) {

        if (value <= 0) {
            return false;
        }

        const beforeHp =
            battler.hp;

        // 致死ダメージかどうか
        const lethal =
            value >= beforeHp;

        // 演出が終わるまではHP1で止める
        const damage =
            lethal
                ? Math.max(
                    0,
                    beforeHp - 1
                )
                : value;

        if (damage > 0) {

            battler.gainHp(
                -damage
            );
        }

        if (lethal) {

            enqueueHpZeroEvent(
                battler
            );
        }

        return (
            damage > 0 ||
            lethal
        );
    }


    // =========================================================
    // MPダメージ
    // =========================================================

    function applyMpSlipDamage(
        battler,
        value
    ) {

        if (value <= 0) {
            return false;
        }

        const damage = Math.min(
            value,
            battler.mp
        );

        if (damage <= 0) {
            return false;
        }

        battler.gainMp(
            -damage
        );

        return true;
    }


    // =========================================================
    // 再生処理
    // =========================================================

    const _Game_Battler_regenerateAll =
        Game_Battler.prototype.regenerateAll;

    Game_Battler.prototype.regenerateAll =
        function() {

            // ツクール標準の再生処理
            _Game_Battler_regenerateAll.call(
                this
            );

            if (!this.isAlive()) {
                return;
            }

            let damageOccurred = false;


            // =================================================
            // ステートごとに処理
            // =================================================

            for (
                const state of
                this.states()
            ) {

                if (!state) {
                    continue;
                }

                const note =
                    state.note || "";

                const variance =
                    Number(
                        state.meta
                            .SlipVariance || 0
                    );


                // =============================================
                // 新形式
                // <SlipHpFormula>
                // =============================================

                const hpFormula =
                    getBlockTag(
                        note,
                        "SlipHpFormula"
                    );

                if (hpFormula) {

                    let hpValue =
                        evaluateFormula(
                            this,
                            hpFormula
                        );

                    hpValue =
                        applySlipVariance(
                            hpValue,
                            variance
                        );

                    hpValue =
                        Math.max(
                            0,
                            Math.floor(
                                hpValue
                            )
                        );

                    if (
                        applyHpSlipDamage(
                            this,
                            hpValue
                        )
                    ) {
                        damageOccurred = true;
                    }
                }


                // =============================================
                // 新形式
                // <SlipMpFormula>
                // =============================================

                const mpFormula =
                    getBlockTag(
                        note,
                        "SlipMpFormula"
                    );

                if (mpFormula) {

                    let mpValue =
                        evaluateFormula(
                            this,
                            mpFormula
                        );

                    mpValue =
                        applySlipVariance(
                            mpValue,
                            variance
                        );

                    mpValue =
                        Math.max(
                            0,
                            Math.floor(
                                mpValue
                            )
                        );

                    if (
                        applyMpSlipDamage(
                            this,
                            mpValue
                        )
                    ) {
                        damageOccurred = true;
                    }
                }


                // =============================================
                // 従来形式
                // <SlipFormula>
                //
                // 新形式が設定されている場合は
                // 従来形式を重複実行しない
                // =============================================

                if (
                    !hpFormula &&
                    !mpFormula
                ) {

                    const oldFormula =
                        getBlockTag(
                            note,
                            "SlipFormula"
                        );

                    if (!oldFormula) {
                        continue;
                    }

                    let value =
                        evaluateFormula(
                            this,
                            oldFormula
                        );

                    value =
                        applySlipVariance(
                            value,
                            variance
                        );

                    value =
                        Math.max(
                            0,
                            Math.floor(
                                value
                            )
                        );

                    const slipType =
                        String(
                            state.meta
                                .SlipType ||
                            "HP"
                        ).toUpperCase();


                    // MPダメージ
                    if (
                        slipType === "MP"
                    ) {

                        if (
                            applyMpSlipDamage(
                                this,
                                value
                            )
                        ) {
                            damageOccurred = true;
                        }

                    // HPダメージ
                    } else {

                        if (
                            applyHpSlipDamage(
                                this,
                                value
                            )
                        ) {
                            damageOccurred = true;
                        }
                    }
                }
            }


            // =================================================
            // ダメージが発生した場合
            // =================================================

            if (damageOccurred) {

                AudioManager.playSe(
                    DAMAGE_SE
                );

                this.startDamagePopup();
            }

            this.refresh();
        };

})();