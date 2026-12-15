/*:
 * @target MZ
 * @plugindesc v1.0.0 敵スキル40: 最大5マス引き寄せ後114→115→116

 * @help
 * SRPG Gear MZ 1.23+Q用。関連SRPGプラグインすべてより下に配置。
 * スキル40: 敵単体 / 必中 / 成功率100 / 連続回数1 / ダメージなし /
 * 使用効果なし。敵の行動パターンに登録。
 * メモ:
 * <srpgRange:10>
 * <srpgMinRange:0>
 * <mapBattle:true>
 * <srpgUncounterable>
 * <doubleAction:false>
 * <aiIgnoreAiming>
 * <aiTarget:1>
 * AoEタグ、特殊射程、srpgLoS、srpgVariableRangeは併用しない。
 * 通常のひし形距離(ループマップでは最短距離)を効果範囲とする。
 * 射線/地形タグ7による射程遮断は効果範囲に適用しない。
 * 発動時に生存アクターを固定。17/116保持者は移動/付与とも対象外。
 * 近い順、同距離はイベントID順。最大5マス、上下左右のみ。
 * 壁/ユニット/通常優先度イベントを通過しない。迂回しない。
 * 全移動完了後、動けなかった対象も1段階付与。
 * srpgImmovable()で移動禁止の場合は移動のみ省略。
 * 次ステートの無効設定を尊重し、付与失敗時は旧段階を保持。
 * 移動したユニットは既存の強制移動フラグを設定するため、
 * 行動終了時のユニットイベント処理の対象になる。
 * 並列イベントによる部屋判定は停止しない。
 * スキル40の通常ダメージ/使用効果は実行しない(本処理で置換)。
 * MP消費/演出/行動終了は既存処理を使用。通常戦闘画面には非対応。
 * 本体を改変せず、マップスキル実行とAI評価を別名保存で拡張。
 * 確認元: Ohisama-Craft/SRPG_GearMZ commit ff36cf3。
 * テスト: 模擬環境による検証。実ゲームでの確認は別途必要。
 */

(() => {
    "use strict";

    // 両スキルで共通の対象外ステート
    const COMMON_EXCLUDED_STATES = [
        1, 17, 110, 116, 122, 131, 135,
        138, 144, 148, 159, 170, 171
    ];

    const SKILL_CONFIGS = {
        40: {
            steps: 5,
            mpDecrease: 40, // 現在MPから減らす固定値
            excludedStates: [...COMMON_EXCLUDED_STATES],
            stages: [114, 115, 116],
            stepByState: []
        },

        51: {
            steps: 7,
            mpDecrease: 80, // 現在MPから減らす固定値
            excludedStates: [...COMMON_EXCLUDED_STATES],
            stages: [156, 157, 158],
            stepByState: [
                { stateId: 158, steps: 14 },
                { stateId: 157, steps: 10 },
                { stateId: 156, steps: 8 }
            ]
        }
    };    
 
    const PHASE = "pullStage40";
    const BEFORE_PHASE = "pullStageBeforeCommon";
    const BEFORE_COMMON_ID = 1288;

    const completed = new WeakSet();    


    // 引き寄せが完了した対象を一時保存する。
    let pendingStageJob = null;

    window.SRPG_PullStage40_Apply = function(interpreter) {
        // コモンイベントの実行元が必要
        if (
            !interpreter ||
            typeof interpreter.setWaitMode !== "function"
        ) {
            console.warn(
                "SRPG_PullStage40_Apply(this); の形で呼び出してください。"
            );
            return;
        }

        const job = pendingStageJob;
        pendingStageJob = null;

        if (!job || $gameMap.mapId() !== job.mapId) return;
        if (!$gameSystem.isSRPGMode()) return;

        const targets = [];
        const groups = new Map();

        for (const t of job.targets) {
            const event = currentTarget(t);
            if (!event) continue;

            // スキル40は、今回116になる対象に72。
            // スキル51は、158保持者も含めて79。
            const animationId = job.skillId === 51
                ? 79
                : t.actor.isStateAffected(115)
                    ? 72
                    : 17;

            targets.push(t);

            // アニメーションが未登録なら演出のみ省略
            if (!$dataAnimations[animationId]) continue;

            if (!groups.has(animationId)) {
                groups.set(animationId, []);
            }

            groups.get(animationId).push(event);
        }

        if (targets.length === 0) return;

        const animationTargets = [];

        for (const [animationId, events] of groups) {
            $gameTemp.requestAnimation(events, animationId);
            animationTargets.push(...events);
        }

        // 再生終了後に付与するため、実行元に保存する
        interpreter._pullStageAnimationJob = {
            mapId: job.mapId,
            skillId: job.skillId,
            targets,
            animationTargets
        };

        interpreter.setWaitMode("pullStageAnimation");
    };

    const _PullStage_updateWaitMode =
        Game_Interpreter.prototype.updateWaitMode;

    Game_Interpreter.prototype.updateWaitMode = function() {
        if (this._waitMode !== "pullStageAnimation") {
            return _PullStage_updateWaitMode.call(this);
        }

        const job = this._pullStageAnimationJob;

        // マップ移動やSRPG終了時は中止
        if (
            !job ||
            $gameMap.mapId() !== job.mapId ||
            !$gameSystem.isSRPGMode()
        ) {
            delete this._pullStageAnimationJob;
            this.setWaitMode("");
            return false;
        }

        // requestAnimation直後は、まだ再生が始まっていないため、
        // 再生待ちキューと再生中の両方を確認する。
        const queue = $gameTemp._animationQueue || [];

        const queued = queue.some(request =>
            request.targets &&
            request.targets.some(target =>
                job.animationTargets.includes(target)
            )
        );

        const playing = job.animationTargets.some(event =>
            event.isAnimationPlaying()
        );

        if (queued || playing) {
            return true;
        }

        // 二重実行を防いでから、対象全員に段階付与・MP減少
        delete this._pullStageAnimationJob;
        this.setWaitMode("");

        const config = SKILL_CONFIGS[job.skillId];
        const value = Number(config ? config.mpDecrease : 0);
        const mpDecrease = Number.isFinite(value)
            ? Math.max(0, Math.floor(value))
            : 0;

        for (const t of job.targets) {
            if (currentTarget(t)) {
                // 先に既存の段階ステート処理を完了させる
                advanceStage(t.actor, job.skillId);

                // 現在MPから固定値を減らす（最低0）
                if (mpDecrease > 0) {
                    t.actor.setMp(
                        Math.max(0, t.actor.mp - mpDecrease)
                    );
                }
            }
        }

        return false;
    };    


    const originalInvoke = Scene_Map.prototype.srpgInvokeMapSkill;
    const originalScore = Game_CharacterBase.prototype.targetScore;

    if (!originalInvoke || !originalScore) {
        throw new Error(
            "SRPG_PullStage40_MZ: SRPG_core / AIControl より下に配置してください。"
        );
    }

    function applies(action, user) {
        return $gameSystem.isSRPGMode() &&
            user &&
            user.isEnemy() &&
            action &&
            action.isSkill() &&
            action.item() &&
            !!SKILL_CONFIGS[action.item().id];
    }

    function actorAt(event, skillId) {
        const config = SKILL_CONFIGS[skillId];

        if (!config || !event || event.isErased()) return null;

        const unit = $gameSystem.EventToUnit(event.eventId());

        if (!unit || unit[0] !== "actor" || !unit[1]) return null;

        const actor = unit[1];

        return actor.isAlive() &&
            !config.excludedStates.some(id => actor.isStateAffected(id))
            ? actor
            : null;
    }

    function pullSteps(actor, config) {
        const rule = config.stepByState.find(
            entry => actor.isStateAffected(entry.stateId)
        );

        return rule ? rule.steps : config.steps;
    }    

    function distance(x, y, cx, cy) {
        return Math.abs($gameMap.deltaX(x, cx)) +
            Math.abs($gameMap.deltaY(y, cy));
    }

    // 移動前のコモンイベントを準備する
    function createBeforeCommonJob(data) {
        const enemy = $gameMap.event(data.user.srpgEventId());
        const common = $dataCommonEvents[BEFORE_COMMON_ID];

        if (
            !enemy ||
            enemy.isErased() ||
            !data.user.isAlive()
        ) {
            return null;
        }

        const unit = $gameSystem.EventToUnit(enemy.eventId());

        if (!unit || unit[1] !== data.user) return null;

        if (!common || !Array.isArray(common.list)) {
            console.warn(
                `SRPG_PullStage40_MZ: コモンイベント${BEFORE_COMMON_ID}が見つかりません。`
            );
            return null;
        }

        const interpreter = new Game_Interpreter();

        // 「このイベント」はスキル使用者の敵イベントを指す
        interpreter.setup(common.list, enemy.eventId());

        return {
            mapId: $gameMap.mapId(),
            enemyId: enemy.eventId(),
            user: data.user,
            interpreter
        };
    }

    // コモンイベント中・終了後に使用者を再確認する
    function isBeforeCommonJobValid(job) {
        if (
            !job ||
            !$gameSystem.isSRPGMode() ||
            $gameMap.mapId() !== job.mapId
        ) {
            return false;
        }

        const enemy = $gameMap.event(job.enemyId);
        const unit = $gameSystem.EventToUnit(job.enemyId);

        return !!(
            enemy &&
            !enemy.isErased() &&
            unit &&
            unit[1] === job.user &&
            job.user.isAlive()
        );
    }    

    function snapshot(data) {
        const skillId = data.action.item().id;
        const config = SKILL_CONFIGS[skillId];
        const enemy = $gameMap.event(data.user.srpgEventId());

        if (
            !config ||
            !enemy ||
            enemy.isErased() ||
            !data.user.isAlive()
        ) {
            return null;
        }

        const radius = Number(data.action.item().meta.srpgRange);

        if (!Number.isFinite(radius) || radius < 0) {
            console.warn(
                `SRPG_PullStage40_MZ: スキル${skillId}のsrpgRangeを確認してください。`
            );
            return null;
        }

        const cx = enemy.x;
        const cy = enemy.y;

        const targets = [];

        for (const event of $gameMap.events()) {
            const actor = actorAt(event, skillId);
            if (!actor) continue;

            const dist = distance(event.x, event.y, cx, cy);
            if (dist > radius) continue;

            targets.push({
                id: event.eventId(),
                actor,
                skillId,
                distance: dist,
                maxSteps: pullSteps(actor, config)
            });
        }

        targets.sort((a, b) =>
            a.distance - b.distance || a.id - b.id
        );

        return {
            mapId: $gameMap.mapId(),
            enemyId: enemy.eventId(),
            user: data.user,
            skillId,
            cx,
            cy,
            targets,
            index: 0,
            steps: 0
        };
    }    

    function currentTarget(t) {
        const event = $gameMap.event(t.id);
        return actorAt(event, t.skillId) === t.actor ? event : null;
    }    

    function canStep(event, dir) {
        const x = $gameMap.roundXWithDirection(event.x, dir);
        const y = $gameMap.roundYWithDirection(event.y, dir);

        if (!$gameMap.isValid(x, y)) return false;

        // SRPG戦闘中のcanPass()は衝突判定を省略するため、
        // ここでは地形とイベントを個別に確認する。
        if (
            !$gameMap.isPassable(event.x, event.y, dir) ||
            !$gameMap.isPassable(x, y, 10 - dir)
        ) {
            return false;
        }

        return !$gameMap.eventsXy(x, y).some(other => {
            if (other === event || other.isErased()) return false;

            const unit = $gameSystem.EventToUnit(other.eventId());

            if (unit && unit[1]) return true;

            if (
                other.isType &&
                other.isType() === "object" &&
                other.characterName()
            ) {
                return true;
            }

            return other.isNormalPriority() && !other.isThrough();
        });
    }

    function nextDirection(event, job) {
        const dx = $gameMap.deltaX(job.cx, event.x);
        const dy = $gameMap.deltaY(job.cy, event.y);

        const horizontal = dx > 0 ? 6 : dx < 0 ? 4 : 0;
        const vertical = dy > 0 ? 2 : dy < 0 ? 8 : 0;

        const dirs = Math.abs(dx) >= Math.abs(dy)
            ? [horizontal, vertical]
            : [vertical, horizontal];

        const before = distance(
            event.x, event.y, job.cx, job.cy
        );

        if (before <= 1) return 0;

        return dirs.find(dir => {
            if (!dir) return false;

            const x = $gameMap.roundXWithDirection(event.x, dir);
            const y = $gameMap.roundYWithDirection(event.y, dir);
            const after = distance(x, y, job.cx, job.cy);

            return after >= 1 &&
                after < before &&
                canStep(event, dir);
        }) || 0;
    }

    function advanceStage(actor, skillId) {
        const config = SKILL_CONFIGS[skillId];

        if (
            !config ||
            !actor.isAlive() ||
            config.excludedStates.some(id => actor.isStateAffected(id))
        ) {
            return;
        }

        const stages = config.stages;
        const last = stages[stages.length - 1];

        // 最終段階は変更しない
        if (actor.isStateAffected(last)) return;

        // 複数段階が付いている場合は、上の段階を優先
        let currentIndex = -1;

        for (let i = stages.length - 2; i >= 0; i--) {
            if (actor.isStateAffected(stages[i])) {
                currentIndex = i;
                break;
            }
        }

        const nextIndex = currentIndex + 1;
        const nextState = stages[nextIndex];

        // 次の段階を付与できた場合だけ、下の段階を解除
        actor.addState(nextState);

        if (actor.isStateAffected(nextState)) {
            for (let i = 0; i < nextIndex; i++) {
                actor.removeState(stages[i]);
            }
        }
    }        


    // 1回の呼び出しで進める処理を制限する。
    // 完了するまでスキルキュー内で待機する。
    function updateJob(job) {
        if (!job || $gameMap.mapId() !== job.mapId) return true;

        const enemy = $gameMap.event(job.enemyId);
        const unit = $gameSystem.EventToUnit(job.enemyId);

        if (
            !enemy ||
            enemy.isErased() ||
            !unit ||
            unit[1] !== job.user ||
            !job.user.isAlive() ||
            enemy.x !== job.cx ||
            enemy.y !== job.cy
        ) {
            return true;
        }

        if (job.index >= job.targets.length) {
            // ここではステートを付与せず、対象を保存する。
            // この後、既存のglobal処理へ進み、
            // スキルの使用効果に設定したコモンイベントを実行する。
            pendingStageJob = job;
            return true;
        }         

        const t = job.targets[job.index];
        const rawEvent = $gameMap.event(t.id);
        const event = currentTarget(t);

        // 5マス目も、見た目の移動が終わるまで待つ。
        if (
            rawEvent &&
            !rawEvent.isErased() &&
            (rawEvent.isMoving() || rawEvent.isJumping())
        ) {
            return false;
        }

        const immovable =
            t.actor.srpgImmovable && t.actor.srpgImmovable();

        const dir = event && !immovable && job.steps < t.maxSteps
            ? nextDirection(event, job)
            : 0;

        if (!dir) {
            job.index++;
            job.steps = 0;
            return false;
        }

        const oldX = event.x;
        const oldY = event.y;

        event.moveStraight(dir);

        if (event.x !== oldX || event.y !== oldY) {
            job.steps++;

            if (event.setForcedMovement) {
                event.setForcedMovement(true);
            }
        } else {
            job.index++;
            job.steps = 0;
        }

        return false;
    }

    Scene_Map.prototype.srpgInvokeMapSkill = function(data) {
        // 新しい発動の開始時・終了時に、
        // 未使用のステート付与情報を消去する。
        if (
            applies(data.action, data.user) &&
            (data.phase === "effect" || data.phase === "end")
        ) {
            pendingStageJob = null;
        }

        // ── 移動前コモンイベント1288の実行・終了待ち ──
        if (data.phase === BEFORE_PHASE) {
            const job = data._pullBeforeCommonJob;

            // マップ変更・使用者消去・戦闘不能などでは中止
            if (!isBeforeCommonJobValid(job)) {
                delete data._pullBeforeCommonJob;
                delete data._pullStage40Job;
                pendingStageJob = null;

                data.phase = "end";
                this._srpgSkillList.unshift(data);
                this.setSkillWait(1);
                return true;
            }

            // 文章・選択肢・ウェイト・子コモンの待機は、
            // Game_Interpreterの通常処理で進める。
            job.interpreter.update();

            // コモン内の処理で状況が変化した場合も再確認
            if (!isBeforeCommonJobValid(job)) {
                delete data._pullBeforeCommonJob;
                delete data._pullStage40Job;
                pendingStageJob = null;

                data.phase = "end";
                this._srpgSkillList.unshift(data);
                this.setSkillWait(1);
                return true;
            }

            if (!job.interpreter.isRunning()) {
                delete data._pullBeforeCommonJob;

                // 1288終了後の状態で、対象・移動距離・敵座標を確定
                data._pullStage40Job = snapshot(data);

                data.phase = data._pullStage40Job
                    ? PHASE
                    : "end";
            }

            this._srpgSkillList.unshift(data);

            // 同じフレームで繰り返し実行されるのを防ぐ
            this.setSkillWait(1);
            return true;
        }

        // ── 対象全員の引き寄せ ──
        if (data.phase === PHASE) {
            if (updateJob(data._pullStage40Job)) {
                delete data._pullStage40Job;

                // 移動後は、スキルの使用効果に登録した
                // コモンイベントを通常のglobal処理で実行
                data.phase = "global";
            }

            this._srpgSkillList.unshift(data);
            this.setSkillWait(1);
            return true;
        }

        // ── 対応スキルの効果処理開始 ──
        if (
            data.phase === "effect" &&
            applies(data.action, data.user)
        ) {
            data.count = 0;

            if (completed.has(data.action)) {
                // 同一アクションでの重複実行を防ぐ
                data.phase = "end";
            } else {
                completed.add(data.action);

                // まず1288を実行する。対象確定はまだ行わない。
                data._pullBeforeCommonJob = createBeforeCommonJob(data);

                data.phase = data._pullBeforeCommonJob
                    ? BEFORE_PHASE
                    : "end";
            }

            this._srpgSkillList.unshift(data);
            this.setSkillWait(1);
            return true;
        }

        return originalInvoke.call(this, data);
    };    

    Game_CharacterBase.prototype.targetScore = function(
        user, action, pos
    ) {
        if (
            applies(action, user) &&
            !actorAt(this, action.item().id)
        ) {
            return 0;
        }

        return originalScore.call(this, user, action, pos);
    };    


})();