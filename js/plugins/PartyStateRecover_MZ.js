/*:
 * @target MZ
 * @plugindesc パーティーメンバーを選択してステートを段階回復します。

 *
 * @help
 * ■概要
 * 現在のパーティーメンバーからアクターを選択し、
 * ステートを選択して1段階ずつ回復します。
 *
 * 既存のStateRecover.jsは変更せず、そのまま併用できます。
 * 変数147は参照・変更しません。
 *
 * ■使い方
 * プラグインコマンド「パーティーのステート回復」を実行します。
 *
 * 回復回数上限：
 *   3 → 画面全体で合計3回まで
 *   0 → 無制限
 *
 * アクターを切り替えても残り回数は引き継ぎます。
 * 再度コマンドを実行すると、回数は初期値に戻ります。
 *
 * ■操作
 * メンバーを選択 → 回復するステートを選択
 * ステート一覧のキャンセル → メンバー一覧へ戻る
 * メンバー一覧のキャンセル → 終了
 *
 * ■終了条件
 * ・回復回数が上限に達したとき
 * ・全員の回復対象ステートがなくなったとき
 * ・メンバー一覧でキャンセルしたとき
 *
 * ■注意
 * マップイベントから使用してください。
 * 通常戦闘中・SRPG戦闘中は、このコマンドを実行できません。
 *
 * 回復対象や非表示ステートを変更する場合は、
 * このファイルの「設定」を編集してください。
 * 既存StateRecover.jsの設定とは自動同期しません。
 *
 * @command OpenPartyRecovery
 * @text パーティーのステート回復
 * @desc メンバーを選択してステートを回復します。
 *
 * @arg RecoveryLimit
 * @text 回復回数上限
 * @desc 画面全体の回復回数。0は無制限です。
 * @type number
 * @min 0
 * @default 3
 */

(() => {
    "use strict";

    const pluginName = decodeURIComponent(
        document.currentScript.src
            .split("/")
            .pop()
            .replace(/\.js(?:\?.*)?$/i, "")
    );

    // =========================================================
    // 設定
    // =========================================================

    // 回復一覧に表示しないステート
    const IGNORE_STATES = new Set([
        1,
        2,
        19,
        21,
        22,
        149,
        172,
        174,
        176,
        301,
        302,
        303,
        501,
        502,
        503
    ]);

    // 段階回復の設定
    // min～maxの範囲で、1つ前のステートへ戻します。
    // minのステートを回復した場合は解除します。
    //
    // 添付プラグインと同じ順序・設定です。
    // 125は先にある123～125に一致するため、124へ戻ります。
    const RECOVER_GROUPS = [
        { min: 25, max: 27 },
        { min: 28, max: 30 },
        { min: 31, max: 33 },
        { min: 34, max: 36 },
        { min: 37, max: 39 },
        { min: 40, max: 42 },
        { min: 43, max: 45 },
        { min: 46, max: 48 },
        { min: 49, max: 51 },
        { min: 77, max: 77 },
        { min: 78, max: 78 },

        { min: 101, max: 101 },
        { min: 102, max: 104 },
        { min: 105, max: 107 },
        { min: 108, max: 110 },
        { min: 111, max: 113 },
        { min: 114, max: 116 },
        { min: 117, max: 119 },
        { min: 120, max: 122 },
        { min: 123, max: 125 },
        { min: 129, max: 131 },
        { min: 132, max: 132 },        
        { min: 133, max: 135 },
        { min: 136, max: 136 },
        { min: 137, max: 137 },
        { min: 138, max: 138 },
        { min: 139, max: 141 },
        { min: 142, max: 142 },
        { min: 143, max: 143 },
        { min: 144, max: 144 },
        { min: 145, max: 145 },
        { min: 146, max: 146 },
        { min: 147, max: 148 },
        { min: 150, max: 150 },
        { min: 151, max: 151 },
        { min: 156, max: 159 },
        { min: 160, max: 162 },
        { min: 163, max: 167 },
        { min: 168, max: 170 },
        { min: 171, max: 171 },
        { min: 173, max: 173 },
        { min: 175, max: 175 },
        { min: 183, max: 183 }
    ];

    // =========================================================
    // 共通処理
    // =========================================================

    function findRecoverGroup(stateId) {
        return RECOVER_GROUPS.find(group =>
            stateId >= group.min && stateId <= group.max
        );
    }

    function recoverableStates(actor) {
        if (!actor) {
            return [];
        }

        return actor.states().filter(state =>
            !IGNORE_STATES.has(state.id) &&
            !!findRecoverGroup(state.id)
        );
    }

    function partyHasRecoverableStates() {
        return $gameParty.allMembers().some(actor =>
            recoverableStates(actor).length > 0
        );
    }

    function normalizeLimit(value) {
        const number = Number(value);

        if (!Number.isFinite(number) || number < 0) {
            return 3;
        }

        return Math.floor(number);
    }

    function recoverState(actor, stateId) {
        if (
            !actor ||
            IGNORE_STATES.has(stateId) ||
            !actor.isStateAffected(stateId)
        ) {
            return false;
        }

        const group = findRecoverGroup(stateId);

        if (!group) {
            return false;
        }

        // 解除時の処理は既存プラグインと同じ。
        actor.removeState(stateId);

        // 他プラグインなどによって解除されなかった場合は
        // 回復成功として扱わない。
        if (actor.isStateAffected(stateId)) {
            return false;
        }

        if (stateId > group.min) {
            const lowerStateId = stateId - 1;

            // 回復による下位ステート付与の識別用。
            // 添付プラグインと同じ目印を使用する。
            const key = "_stateRecoverMapFixedExcludedStateId";

            const hadOwnProperty =
                Object.prototype.hasOwnProperty.call(actor, key);

            const previousValue = actor[key];

            actor[key] = lowerStateId;

            try {
                actor.addState(lowerStateId);
            } finally {
                if (hadOwnProperty) {
                    actor[key] = previousValue;
                } else {
                    delete actor[key];
                }
            }
        }

        return true;
    }

    // =========================================================
    // メンバー一覧
    // =========================================================

    class Window_PartyRecoveryActors extends Window_Command {
        makeCommandList() {
            for (const actor of $gameParty.allMembers()) {
                const count = recoverableStates(actor).length;

                const label = count > 0
                    ? actor.name()
                    : actor.name() + " (No curable states)";

                this.addCommand(
                    label,
                    "actor",
                    count > 0,
                    actor.actorId()
                );
            }

            this.addCommand("Close", "close");
        }

        itemHeight() {
            return 48;
        }
    }

    // =========================================================
    // ステート一覧
    // =========================================================

    class Window_PartyRecoveryStates extends Window_Command {
        setActor(actor) {
            this._actor = actor;
            this.refresh();
            this.scrollTo(0, 0);
            this.select(0);
        }

        actor() {
            return this._actor;
        }

        makeCommandList() {
            for (const state of recoverableStates(this._actor)) {
                this.addCommand(
                    state.name,
                    "state",
                    true,
                    state.id
                );
            }

            this.addCommand("Back to List", "back");
        }

        itemHeight() {
            return 48;
        }

        drawItem(index) {
            const rect = this.itemLineRect(index);

            this.resetTextColor();
            this.changePaintOpacity(
                this.isCommandEnabled(index)
            );

            if (this.commandSymbol(index) === "state") {
                const state = $dataStates[
                    this._list[index].ext
                ];

                if (state) {
                    const iconY = rect.y + Math.floor(
                        (this.lineHeight() -
                            ImageManager.iconHeight) / 2
                    );

                    this.drawIcon(
                        state.iconIndex,
                        rect.x,
                        iconY
                    );

                    const textX =
                        rect.x + ImageManager.iconWidth + 8;

                    this.drawText(
                        state.name,
                        textX,
                        rect.y,
                        rect.width -
                            ImageManager.iconWidth - 8
                    );
                }
            } else {
                this.drawText(
                    this.commandName(index),
                    rect.x,
                    rect.y,
                    rect.width,
                    "center"
                );
            }

            this.changePaintOpacity(true);
        }
    }

    // =========================================================
    // 回復画面
    // =========================================================

    class Scene_PartyStateRecovery extends Scene_MenuBase {
        initialize() {
            super.initialize();

            this._recoveryLimit = 3;
            this._recoveryCount = 0;
        }

        prepare(limit) {
            this._recoveryLimit = normalizeLimit(limit);
        }

        create() {
            super.create();

            this.createRecoveryHelpWindow();
            this.createActorWindow();
            this.createStateWindow();

            this.showActorList();
        }

        createRecoveryHelpWindow() {
            const margin = 32;
            const height = this.calcWindowHeight(2, false);

            const rect = new Rectangle(
                margin,
                24,
                Graphics.boxWidth - margin * 2,
                height
            );

            this._recoveryHelpWindow = new Window_Help(rect);
            this.addWindow(this._recoveryHelpWindow);
        }

        recoveryListRect() {
            const margin = 32;

            const y =
                this._recoveryHelpWindow.y +
                this._recoveryHelpWindow.height + 12;

            return new Rectangle(
                margin,
                y,
                Graphics.boxWidth - margin * 2,
                Graphics.boxHeight - y - 24
            );
        }

        createActorWindow() {
            this._actorWindow =
                new Window_PartyRecoveryActors(
                    this.recoveryListRect()
                );

            this._actorWindow.setHandler(
                "actor",
                this.onActorOk.bind(this)
            );

            this._actorWindow.setHandler(
                "close",
                this.popScene.bind(this)
            );

            this._actorWindow.setHandler(
                "cancel",
                this.popScene.bind(this)
            );

            this.addWindow(this._actorWindow);
        }

        createStateWindow() {
            this._stateWindow =
                new Window_PartyRecoveryStates(
                    this.recoveryListRect()
                );

            this._stateWindow.setHandler(
                "state",
                this.onStateOk.bind(this)
            );

            this._stateWindow.setHandler(
                "back",
                this.showActorList.bind(this)
            );

            this._stateWindow.setHandler(
                "cancel",
                this.showActorList.bind(this)
            );

            this._stateWindow.deactivate();
            this._stateWindow.hide();

            this.addWindow(this._stateWindow);
        }

        remainingText() {
            if (this._recoveryLimit === 0) {
                return "Recoveries Left: Unlimited";
            }

            const remaining = Math.max(
                0,
                this._recoveryLimit - this._recoveryCount
            );

            return "Recoveries Left: " +
                remaining + " / " + this._recoveryLimit;
        }

        showActorList() {
            this._stateWindow.deactivate();
            this._stateWindow.hide();

            const previousIndex = this._actorWindow.index();

            this._actorWindow.refresh();

            const index = Math.max(
                0,
                Math.min(
                    previousIndex,
                    this._actorWindow.maxItems() - 1
                )
            );

            this._actorWindow.select(index);
            this._actorWindow.show();
            this._actorWindow.activate();

            const message = partyHasRecoverableStates()
                ? "Select a staff member to recover."
                : "There are no curable states.";

            this._recoveryHelpWindow.setText(
                message + "\n" + this.remainingText()
            );
        }

        onActorOk() {
            const actorId = this._actorWindow.currentExt();

            const actor = $gameParty.allMembers().find(
                member => member.actorId() === actorId
            );

            if (!actor || recoverableStates(actor).length === 0) {
                SoundManager.playBuzzer();
                this.showActorList();
                return;
            }

            this._actorWindow.deactivate();
            this._actorWindow.hide();

            this._stateWindow.setActor(actor);
            this._stateWindow.show();
            this._stateWindow.activate();

            this.updateStateHelp();
        }

        updateStateHelp() {
            const actor = this._stateWindow.actor();

            this._recoveryHelpWindow.setText(
                actor.name() + "'s Status Ailments\n" +
                this.remainingText()
            );
        }

        onStateOk() {
            const actor = this._stateWindow.actor();
            const stateId = this._stateWindow.currentExt();

            // 回復直前にも、現在のパーティー所属を確認。
            const isPartyMember =
                $gameParty.allMembers().includes(actor);

            if (!isPartyMember) {
                SoundManager.playBuzzer();
                this.showActorList();
                return;
            }

            const previousIndex = this._stateWindow.index();
            const succeeded = recoverState(actor, stateId);

            if (succeeded) {
                this._recoveryCount++;
            } else {
                SoundManager.playBuzzer();
            }

            // 0は無制限なので、回数による終了判定をしない。
            const reachedLimit =
                this._recoveryLimit > 0 &&
                this._recoveryCount >= this._recoveryLimit;

            if (reachedLimit || !partyHasRecoverableStates()) {
                this.popScene();
                return;
            }

            // 選択中のアクターの回復対象がなくなった場合。
            if (recoverableStates(actor).length === 0) {
                this.showActorList();
                return;
            }

            this._stateWindow.refresh();

            const index = Math.max(
                0,
                Math.min(
                    previousIndex,
                    this._stateWindow.maxItems() - 1
                )
            );

            this._stateWindow.select(index);
            this.updateStateHelp();
            this._stateWindow.activate();
        }
    }

    // =========================================================
    // プラグインコマンド
    // =========================================================

    PluginManager.registerCommand(
        pluginName,
        "OpenPartyRecovery",
        function(args) {
            const isSrpgMode =
                typeof $gameSystem.isSRPGMode === "function" &&
                $gameSystem.isSRPGMode();

            if (
                !(SceneManager._scene instanceof Scene_Map) ||
                $gameParty.inBattle() ||
                isSrpgMode
            ) {
                SoundManager.playBuzzer();
                return;
            }

            if (!partyHasRecoverableStates()) {
                // このメッセージだけ、終了時にクリックを消費する。
                $gameMessage._partyRecoveryConsumeInput = true;

                // 名前欄
                $gameMessage.setSpeakerName("Sera");

                // メッセージ本文
                $gameMessage.add(
                    "There are no staff members to recover."
                );

                // メッセージ表示前の移動先を解除する。
                $gameTemp.clearDestination();

                // メッセージを閉じるまでイベントを待機させる。
                this.setWaitMode("message");
                return;
            }

            const limit = normalizeLimit(
                args.RecoveryLimit ?? 3
            );

            SceneManager.push(Scene_PartyStateRecovery);
            SceneManager.prepareNextScene(limit);
        }
    );
    
    // =========================================================
    // 回復対象なしのメッセージ終了時に、入力を消費する
    // =========================================================

    const _Window_Message_terminateMessage =
        Window_Message.prototype.terminateMessage;

    Window_Message.prototype.terminateMessage = function() {
        // 元の終了処理でメッセージが初期化される前に取得する。
        const consumeInput =
            !!$gameMessage._partyRecoveryConsumeInput;

        delete $gameMessage._partyRecoveryConsumeInput;

        _Window_Message_terminateMessage.apply(this, arguments);

        if (consumeInput) {
            // 閉じるために使ったクリック・キー入力を消費する。
            TouchInput.clear();
            Input.clear();

            // クリック位置への移動予約も解除する。
            $gameTemp.clearDestination();
        }
    };    
})();