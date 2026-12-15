/*:
 * @target MZ
 * @plugindesc 従業員の敵別記録を選択して初期化する追加画面 v1.0.0

 *
 * @command Open
 * @text 従業員の記録初期化画面を開く
 * @desc 従業員→敵→項目の順に選択。従業員単位の一括初期化も可能。
 *
 * @help
 * EmployeeRecordResetMZ.js
 * ActorEnemyRecordMZ.js の下に配置してください。
 * 元プラグインの変更は不要です。
 *
 * イベントのプラグインコマンドから画面を開きます。
 * マップ上で使用してください。画面を閉じるまでイベントは待機します。
 *
 * 対象は現在加入中の全従業員（控えを含む）です。
 * 対象の回数項目が1以上の敵・項目だけ表示します。
 * 一括初期化は選択した従業員の全敵に対する対象項目を0にします。
 * 他の従業員、最後の敗北方法、直前の敗北記録は変更しません。
 * 変更は通常のセーブ時に保存されます。自動セーブはしません。
 *
 * 表示名・順序・対象項目は下の RECORD_ITEMS で設定します。
 * 敵管理番号と敵IDが異なる場合は ENEMY_NAMES で名前を指定します。
 * 指定がなければ同じIDのデータベース敵名を使用します。
 *
 * 記録対象の最大アクターID・最大敵番号は元プラグインに従います。
 * 最大アクターIDを超える従業員は一覧に表示しますが選択できません。
 */

(() => {
    "use strict";
    const script = document.currentScript;
    const match = script && script.src.match(/([^/]+)\.js(?:\?.*)?$/);
    const pluginName = match ? decodeURIComponent(match[1]) : "EmployeeRecordResetMZ";

    // =============================================================
    // 設定：並べた順に表示します。不要な項目は行ごと削除できます。
    // key は変更せず、name の文章を編集してください。
    // 一括初期化も、ここで指定した回数項目だけが対象です。
    // =============================================================
    const NO_RECORD_MESSAGE = "There are no staff members with memories to erase.";

    const RECORD_ITEMS = [
        {
            key: "workCount",
            name: "Work Count",
            keys: ["enter", "stay", "approach", "leave"]
        },
        {
            key: "uniqueDefeatCount",
            name: "Unique Defeat Count",
            keys: ["stateATalkMiss", "stateCTalkMiss"]
        },
        {
            key: "stateBTalkMiss",
            name: "State B Talk Failure Count",
            keys: ["stateBTalkMiss"]
        }
    ];

    // 例：1: "敵キャラ名", 2: "別の敵キャラ名"
    const ENEMY_NAMES = {
    };

    const api = () => window.EnemyInteractionRecords;
    function targetItems() {
        const types = api().recordTypes();

        // この画面では表示・消去しない項目
        const excluded = [
            "talkMiss",
            "defeat",
            "clearCount",
            "lastDefeatMethod"
        ];

        return RECORD_ITEMS.map(item => ({
            ...item,
            keys: [...new Set(item.keys)].filter(key =>
                types.includes(key) && !excluded.includes(key)
            )
        })).filter(item => item.keys.length > 0);
    }

    // グループ内の記録の合計値を取得
    function itemValue(actorId, enemyNo, item) {
        return item.keys.reduce((sum, key) =>
            sum + api().get(actorId, enemyNo, key), 0
        );
    }

    // 選択したグループ内の記録をまとめて初期化
    function resetItem(actorId, enemyNo, itemKey) {
        const item = targetItems().find(row => row.key === itemKey);
        if (!item) return;

        for (const key of item.keys) {
            api().resetRecord(actorId, enemyNo, key);
        }
    }
    function enemyName(enemyNo) {
        return ENEMY_NAMES[enemyNo] ||
            ($dataEnemies[enemyNo] && $dataEnemies[enemyNo].name) ||
            `Enemy ${enemyNo}`;
    }
    function positiveItems(actorId, enemyNo) {
        return targetItems().filter(item =>
            itemValue(actorId, enemyNo, item) >= 1
        );
    }
    function enemiesWithRecords(actorId) {
        const result = [];
        for (let n = 1; n <= api().settings().maxEnemies; n++) {
            if (positiveItems(actorId, n).length) result.push(n);
        }
        return result;
    }

    function employeesWithRecords() {
        const maxId = api().settings().maxActors;

        return $gameParty.allMembers().filter(actor =>
            actor.actorId() <= maxId &&
            enemiesWithRecords(actor.actorId()).length > 0
        );
    }

    function showNoRecordMessage() {
        $gameMessage.setFaceImage("", 0);
        $gameMessage.setBackground(0);
        $gameMessage.setPositionType(2);
        $gameMessage.add(NO_RECORD_MESSAGE);
    }    

    class Window_RecordResetList extends Window_Command {
        makeCommandList() {
            for (const row of this._rows || []) {
                this.addCommand(row.name, row.symbol, row.enabled !== false, row.ext);
            }
        }
        setRows(rows, index = 0) {
            this._rows = rows;
            this.refresh();
            this.scrollTo(0, 0);
            this.select(Math.max(0, Math.min(index, this.maxItems() - 1)));
        }
        itemTextAlign() {
            return "left";
        }
    }

    class Scene_EmployeeRecordReset extends Scene_MenuBase {
        create() {
            super.create();
            const width = Graphics.boxWidth;
            const top = this.mainAreaTop();
            const helpHeight = this.calcWindowHeight(2, false);
            this._helpWindow = new Window_Help(new Rectangle(0, top, width, helpHeight));
            this.addWindow(this._helpWindow);
            this._listWindow = new Window_RecordResetList(new Rectangle(
                0, top + helpHeight, width,
                this.mainAreaHeight() - helpHeight
            ));
            this._listWindow.setHandler("ok", this.onListOk.bind(this));
            this._listWindow.setHandler("cancel", this.onBack.bind(this));
            this.addWindow(this._listWindow);
            const confirmWidth = Math.min(440, width);
            const confirmHeight = this.calcWindowHeight(2, true);
            this._confirmWindow = new Window_RecordResetList(new Rectangle(
                Math.floor((width - confirmWidth) / 2),
                Math.floor((Graphics.boxHeight - confirmHeight) / 2),
                confirmWidth, confirmHeight
            ));
            this._confirmWindow.setRows([
                { name: "Cancel", symbol: "no" },
                { name: "Reset", symbol: "yes" }
            ]);
            this._confirmWindow.setHandler("ok", this.onConfirm.bind(this));
            this._confirmWindow.setHandler("cancel", this.cancelConfirm.bind(this));
            this._confirmWindow.hide();
            this._confirmWindow.deactivate();
            this.addWindow(this._confirmWindow);
            this._employeeIndex = 0;
            this._enemyIndex = 0;
            this.showEmployees();
        }
        help(text) {
            this._pageHelp = text;
            this._helpWindow.setText(text);
        }
        showEmployees() {
            this._page = "employees";

            this.help(
                "Reset Staff Records\n" +
                "Select a staff member whose records to reset."
            );

            const employees = employeesWithRecords();

            if (!employees.length) {
                this._listWindow.deactivate();
                showNoRecordMessage();
                this.popScene();
                return;
            }

            const rows = employees.map(actor => ({
                name: actor.name(),
                symbol: "employee",
                ext: actor.actorId()
            }));

            rows.push({
                name: "Close",
                symbol: "back"
            });

            this._listWindow.setRows(rows, this._employeeIndex);
            this._listWindow.activate();
        }
        showEnemies() {
            this._page = "enemies";

            const enemies = enemiesWithRecords(this._actorId);

            if (!enemies.length) {
                this.showEmployees();
                return;
            }

            this.help(
                `${$gameActors.actor(this._actorId).name()}: Records by Succubus`
            );

            const rows = [{
                name: "Reset All Records for This Staff Member",
                symbol: "bulk",
                enabled: true
            }];

            for (const n of enemies) {
                rows.push({
                    name: enemyName(n),
                    symbol: "enemy",
                    ext: n
                });
            }

            rows.push({
                name: "Back to Staff Select",
                symbol: "back"
            });

            this._listWindow.setRows(rows, this._enemyIndex);
            this._listWindow.activate();
        }
        showRecords(index = 0) {
            const items = positiveItems(this._actorId, this._enemyNo);

            if (!items.length) {
                this.showEnemies();
                return;
            }

            this._page = "records";

            this.help(
                `${$gameActors.actor(this._actorId).name()} / ` +
                `${enemyName(this._enemyNo)}\n` +
                "Select a memory to erase."
            );

            const rows = items.map(item => ({
                name: item.name,
                symbol: "record",
                ext: item.key
            }));

            rows.push({
                name: "Back to Succubus Select",
                symbol: "back"
            });

            this._listWindow.setRows(rows, index);
            this._listWindow.activate();
        }
        onListOk() {
            const symbol = this._listWindow.currentSymbol();
            const ext = this._listWindow.currentExt();
            if (symbol === "back") return this.onBack();
            if (symbol === "employee") {
                this._employeeIndex = this._listWindow.index();
                this._actorId = ext;
                this._enemyIndex = 0;
                this.showEnemies();
            } else if (symbol === "enemy") {
                this._enemyIndex = this._listWindow.index();
                this._enemyNo = ext;
                this.showRecords();
            } else if (symbol === "bulk" || symbol === "record") {
                this._pending = { bulk: symbol === "bulk", key: ext };
                const item = targetItems().find(row => row.key === ext);
                const text = symbol === "bulk"
                    ? "This will reset all tracked counts against every succubus to 0."
                    : `This will reset "${item.name}" to 0.`;
                this._helpWindow.setText(`${text}\nProceed with reset?`);
                this._confirmWindow.select(0);
                this._confirmWindow.show();
                this._confirmWindow.activate();
            }
        }
        cancelConfirm() {
            this._pending = null;
            this._confirmWindow.hide();
            this._confirmWindow.deactivate();
            this._helpWindow.setText(this._pageHelp);
            this._listWindow.activate();
        }
        onConfirm() {
            if (this._confirmWindow.currentSymbol() !== "yes") {
                this.cancelConfirm();
                return;
            }
            const pending = this._pending;
            const index = this._listWindow.index();
            // 確認時点でも加入状態を確認します。
            const member = $gameParty.allMembers().some(a => a.actorId() === this._actorId);
            if (!pending || !member) {
                this.cancelConfirm();
                this.showEmployees();
                return;
            }
            if (pending.bulk) {
                for (const n of enemiesWithRecords(this._actorId)) {
                    for (const item of positiveItems(this._actorId, n)) {
                        resetItem(this._actorId, n, item.key);
                    }
                }
            } else {
                resetItem(this._actorId, this._enemyNo, pending.key);
            }
            this.cancelConfirm();
            if (pending.bulk) {
                this._enemyIndex = 0;
                this.showEnemies();
            } else {
                this.showRecords(index);
            }
        }
        onBack() {
            if (this._page === "records") this.showEnemies();
            else if (this._page === "enemies") this.showEmployees();
            else this.popScene();
        }
    }

    const waitMode = "employeeRecordReset";
    const _updateWaitMode = Game_Interpreter.prototype.updateWaitMode;

    Game_Interpreter.prototype.updateWaitMode = function() {
        if (this._waitMode === waitMode) {
            if (
                SceneManager._scene instanceof Scene_EmployeeRecordReset ||
                SceneManager._nextScene instanceof Scene_EmployeeRecordReset
            ) {
                return true;
            }

            if ($gameMessage.isBusy()) {
                return true;
            }

            this._waitMode = "";
            return false;
        }

        return _updateWaitMode.call(this);
    };

    PluginManager.registerCommand(pluginName, "Open", function() {
        const recordApi = api();
        if (!recordApi || !["get", "resetRecord", "settings", "recordTypes"].every(
            name => typeof recordApi[name] === "function"
        )) {
            $gameMessage.add("Please check the record plugin.\nPlace ActorEnemyRecordMZ above this plugin.");
            this.setWaitMode("message");
            return;
        }
        if (!(SceneManager._scene instanceof Scene_Map) || SceneManager.isSceneChanging()) {
            console.warn(`[${pluginName}] マップ上で画面切替中でない時に実行してください。`);
            return;
        }
        if (!employeesWithRecords().length) {
            showNoRecordMessage();
            this.setWaitMode("message");
            return;
        }

        SceneManager.push(Scene_EmployeeRecordReset);
        this.setWaitMode(waitMode);
    });
})();