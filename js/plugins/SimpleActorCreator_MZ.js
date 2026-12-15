/*:
 * @target MZ
 * @plugindesc v1.1 職業説明・スイッチ人数に合わせた連続キャラメイク
 * @author OpenAI
 *
 * @param ActorIds
 * @text 対象アクターID
 * @type actor[]
 * @default ["2","3","4","5","6","7","8","9","10","11","12"]
 *
 * @param Images
 * @text 歩行画像候補
 * @type struct<WalkSet>[]
 * @default ["{\"File\":\"M1\",\"Indices\":\"0,1,2,3,4,5,6,7\"}","{\"File\":\"M2\",\"Indices\":\"0,1,2,3,4,5,6,7\"}","{\"File\":\"M3\",\"Indices\":\"0,1,2,3,4,5,6,7\"}","{\"File\":\"M4\",\"Indices\":\"0,1,2,3,4,5,6,7\"}"]
 *
 * @param Classes
 * @text 選択可能な職業
 * @type class[]
 * @default ["2","3"]
 *
 * @param ClassDescriptions
 * @text 職業の説明
 * @type struct<ClassDescription>[]
 * @default ["{\"ClassId\":\"2\",\"Description\":\"\\\"最大WP、魔法力、魔法防御力が高い。\\\\n最大HP、攻撃力、防御力が低い。\\\"\"}","{\"ClassId\":\"3\",\"Description\":\"\\\"最大HP、攻撃力、防御力が高い。\\\\n最大WP、魔法力、魔法防御力が低い。\\\"\"}"]
 *
 * @param Names
 * @text ランダム名前候補
 * @type string[]
 * @default ["レオン","ノア","ルカ","カイル","アレン","エリオ","セシル","オスカー","ハルト","ユウト","ソウマ","タクミ","ナギ","イツキ","アオイ","ミナト","リュウ","シン","ハオ","ウェイ","ジュン","レイ","ユエ","リン"]
 *
 * @param NameLength
 * @text 名前の最大文字数
 * @type number
 * @min 1
 * @max 12
 * @default 8
 *
 * @command Open
 * @text キャラメイクを開く
 *
 * @arg ActorId
 * @text 対象アクター
 * @type actor
 * @default 2
 *
 * @arg ActorVariable
 * @text アクターIDを入れた変数
 * @desc 0なら対象アクターを使用。1以上なら変数の値を優先。
 * @type variable
 * @default 0
 *
 * @arg ResultSwitch
 * @text 加入成功スイッチ
 * @desc 任意。開始時OFF、加入完了時ON。0なら使用しません。
 * @type switch
 * @default 0
 *
 * @command OpenBatch
 * @text スイッチ人数まで連続作成
 * @desc スイッチ161～172のON数まで、未使用アクターを順番に作成します。
 *
 * @arg ResultSwitch
 * @text 全員加入完了スイッチ
 * @desc 開始時OFF、目標人数達成でON。途中中止はOFF。0なら不使用。
 * @type switch
 * @default 0
 *
 * @help
 * SimpleActorCreator_MZ.js の名前で保存してください。
 * 商用・成人向け利用、改変可。クレジット不要。
 *
 * 通常マップのイベントから実行します。
 * SRPGモード中、通常戦闘中、並列処理イベントからは呼ばないでください。
 * M1.png～M4.pngをimg/charactersへ用意してください。
 * 候補はプラグインパラメータから編集できます。
 * 職業名はデータベースの職業名です。
 * 職業の説明はパラメータから登録。改行可能で4行以内を推奨。
 *
 * 「スイッチ人数まで連続作成」：
 * スイッチ161～172のON数を目標人数にします（全OFF時は1人）。
 * 主人公アクター1が既に加入している状態で実行してください。
 * 現在のパーティー全員（控え含む）との差だけ、未使用枠をID順に作成。
 * 1人を確定すると次の作成へ進み、必要人数に達したら終了します。
 * 途中中止では確定済みの仲間は残ります。再実行で不足分を作成します。
 * 人数が既に足りている場合は何もしません。多い場合も削除しません。
 * 未使用枠が不足する場合は開始せず、メッセージを表示します。
 * 人数制限はこの一括コマンドに適用。単体作成・他イベントは制限しません。
 *
 * 新規・未加入のアクター枠専用です。
 * 名前・歩行画像・職業は最終確定まで本体に反映しません。
 * 確定時：選んだ職業、DBのアクター初期レベル、選択職業の初期スキル、
 * DBの初期装備（装備可能な物）、全回復、パーティー加入を適用します。
 * 元の職業の習得スキルは引き継ぎません。
 * 顔・SV画像は変更しません。この画面では表示もしません。
 * 名前や画像の重複は許可します。職業のランダム選択はありません。
 * 作成済みフラグはアクターに保存され、そのセーブデータ内で有効です。
 * 加入済み、作成済み、無効なIDへの実行は拒否します。
 * 既存セーブで過去に加入・離脱した未フラグの枠は判別できません。
 * 必ず未使用の枠を指定してください。
 *
 * 成功スイッチを使う場合は、コマンドの直後でON/OFFを条件分岐できます。
 * 自動実行イベントでは、成功・キャンセルどちらの分岐でも
 * セルフスイッチ等でイベントの繰り返しを止めてください。
 *
 * 外見の一覧は決定で反映、キャンセルで戻ります。
 * 名前入力は標準MZ方式。名前入力画面の「決定」で作成画面に戻ります。
 * 最終的に「作成をやめる」を選べば、その人の未確定の編集は破棄します。
 *
 * 実プロジェクトでのSRPG・他プラグインとの併用はテストしてください。
 */

/*~struct~WalkSet:
 * @param File
 * @text 歩行画像ファイル
 * @type file
 * @dir img/characters/
 * @require 1
 *
 * @param Indices
 * @text 位置番号
 * @desc カンマ区切り。通常0～7。$で始まる1人用画像は0のみ。
 * @type string
 * @default 0,1,2,3,4,5,6,7
 */

/*~struct~ClassDescription:
 * @param ClassId
 * @text 職業
 * @type class
 * @default 2
 *
 * @param Description
 * @text 説明文
 * @type note
 * @default ""
 */

(() => {
    "use strict";

    const plugin = "SimpleActorCreator_MZ";
    const p = PluginManager.parameters(plugin);

    const parse = (v, fallback) => {
        try {
            return v ? JSON.parse(v) : fallback;
        } catch (e) {
            console.warn(plugin, e);
            return fallback;
        }
    };

    const array = (v, fallback) => {
        const a = parse(v, fallback);
        return Array.isArray(a) ? a : fallback;
    };

    const actors = array(
        p.ActorIds,
        [2,3,4,5,6,7,8,9,10,11,12]
    ).map(Number);

    const classes = [
        ...new Set(array(p.Classes, [2,3]).map(Number))
    ];

    const descriptions = {
        2: "High Max WP, M. Power, and M. Defense.\nLow Max HP, Attack, and Defense.",
        3: "High Max HP, Attack, and Defense.\nLow Max WP, M. Power, and M. Defense."
    };

    for (const entry of array(p.ClassDescriptions, [])) {
        const s = typeof entry === "string"
            ? parse(entry, {})
            : entry;

        if (s && Number(s.ClassId) > 0) {
            descriptions[Number(s.ClassId)] =
                String(parse(s.Description, ""));
        }
    }

    const maxName = Math.max(
        1,
        Math.min(12, Number(p.NameLength) || 8)
    );

    const defaultNames = [
        "Leon","Noah","Luca","Kyle","Allen","Elio",
        "Cecil","Oscar","Haruto","Yuto","Soma","Takumi",
        "Nagi","Itsuki","Aoi","Minato","Ryu","Shin",
        "Hao","Wei","Jun","Rei","Yue","Rin"
    ];

    const names = [
        ...new Set(
            array(p.Names, defaultNames)
                .map(n => String(n).trim().slice(0, maxName))
                .filter(Boolean)
        )
    ];

    const defaults = ["M1","M2","M3","M4"].map(File => ({
        File,
        Indices: "0,1,2,3,4,5,6,7"
    }));

    const looks = [];

    for (const entry of array(p.Images, defaults)) {
        const s = typeof entry === "string"
            ? parse(entry, {})
            : entry;

        if (!s || !s.File) continue;

        const file = String(s.File).trim();

        for (const part of String(s.Indices || "0").split(",")) {
            if (!part.trim()) continue;

            const index = Number(part);

            if (!Number.isInteger(index) || index < 0 || index > 7) {
                continue;
            }

            if (ImageManager.isBigCharacter(file) && index !== 0) {
                continue;
            }

            if (!looks.some(x => x.file === file && x.index === index)) {
                looks.push({ file, index });
            }
        }
    }

    let session = null;

    const pick = a => a[Math.floor(Math.random() * a.length)];

    function available(id) {
        if (!actors.includes(id) || !$dataActors[id]) {
            return false;
        }

        const a = $gameActors.actor(id);

        return !$gameParty.allMembers().includes(a) &&
            !a._sacCreated;
    }

    function makeDraft(id) {
        const a = $gameActors.actor(id);
        const valid = classes.filter(c => $dataClasses[c]);

        return {
            name:
                a.name().trim().slice(0, maxName) ||
                names[0] ||
                "Actor".slice(0, maxName),
            look: looks[0],
            classId: valid.includes(a._classId)
                ? a._classId
                : valid[0]
        };
    }

    function canOpen() {
        const srpg = $gameSystem.isSRPGMode &&
            $gameSystem.isSRPGMode();

        return SceneManager._scene instanceof Scene_Map &&
            !srpg &&
            !$gameParty.inBattle() &&
            looks.length > 0 &&
            classes.some(c => $dataClasses[c]);
    }

    function startCreation(ids, resultSwitch, batch = false) {
        session = {
            actorId: ids[0],
            queue: ids.slice(1),
            resultSwitch,
            batch,
            total: ids.length,
            current: 1,
            cursor: 0,
            draft: makeDraft(ids[0])
        };

        SceneManager.push(CreatorScene);
    }

    function drawWalk(w, look, x, bottom, frame = 1, scale = 1) {
        if (!look) return;

        const b = ImageManager.loadCharacter(look.file);
        if (!b.isReady()) return;

        const big = ImageManager.isBigCharacter(look.file);
        const pw = b.width / (big ? 3 : 12);
        const ph = b.height / (big ? 4 : 8);

        const sx = ((big ? 0 : look.index % 4) * 3 + frame) * pw;
        const sy = (big ? 0 : Math.floor(look.index / 4)) * 4 * ph;

        w.contents.blt(
            b,
            sx,
            sy,
            pw,
            ph,
            x - pw * scale / 2,
            bottom - ph * scale,
            pw * scale,
            ph * scale
        );
    }

    class CreatorCommands extends Window_Command {
        makeCommandList() {
            this.addCommand("Choose Appearance", "look");
            this.addCommand("Enter Name", "name");
            this.addCommand("Choose Class", "class");
            this.addCommand("Random Appearance", "randomLook");
            this.addCommand(
                "Random Name",
                "randomName",
                names.length > 0
            );
            this.addCommand("Recruit", "finish");
            this.addCommand("Cancel", "quit");
        }
    }

    class CreatorPreview extends Window_Base {
        update() {
            super.update();

            if (session && Graphics.frameCount % 15 === 0) {
                this.refresh();
            }
        }

        refresh() {
            this.contents.clear();
            if (!session) return;

            const d = session.draft;
            const width = this.innerWidth;

            this.changeTextColor(ColorManager.systemColor());

            const title = session.batch
                ? `Recruitable Staff ${session.current} / ${session.total}`
                : "New Character";

            this.drawText(title, 0, 12, width, "center");
            this.resetTextColor();

            const b = ImageManager.loadCharacter(d.look.file);
            const big = ImageManager.isBigCharacter(d.look.file);
            const h = b.height / (big ? 4 : 8);
            const w = b.width / (big ? 3 : 12);

            const scale = h && w
                ? Math.min(3, 144 / h, (width - 32) / w)
                : 1;

            const frame = [0,1,2,1][
                Math.floor(Graphics.frameCount / 15) % 4
            ];

            drawWalk(this, d.look, width / 2, 210, frame, scale);

            this.drawText(d.name, 0, 240, width, "center");

            this.drawText(
                $dataClasses[d.classId].name,
                0,
                288,
                width,
                "center"
            );

            this.contents.fontSize = 20;

            this.drawText(
                "Changes are not saved until confirmed",
                0,
                354,
                width,
                "center"
            );

            this.resetFontSettings();
        }
    }

    class CreatorLooks extends Window_Selectable {
        maxCols() {
            return 4;
        }

        maxItems() {
            return looks.length;
        }

        itemHeight() {
            return 100;
        }

        drawItem(index) {
            const r = this.itemRect(index);
            const look = looks[index];
            const b = ImageManager.loadCharacter(look.file);
            const big = ImageManager.isBigCharacter(look.file);
            const h = b.height / (big ? 4 : 8);
            const w = b.width / (big ? 3 : 12);

            const scale = h && w
                ? Math.min(1.5, 66 / h, (r.width - 8) / w)
                : 1;

            drawWalk(
                this,
                look,
                r.x + r.width / 2,
                r.y + 72,
                1,
                scale
            );

            this.contents.fontSize = 18;

            this.drawText(
                String(index + 1),
                r.x,
                r.y + 72,
                r.width,
                "center"
            );

            this.resetFontSettings();
        }

        update() {
            super.update();

            if (this.visible && Graphics.frameCount % 30 === 0) {
                this.refresh();
            }
        }
    }

    class CreatorClasses extends Window_Command {
        makeCommandList() {
            for (const id of classes) {
                if ($dataClasses[id]) {
                    this.addCommand(
                        $dataClasses[id].name,
                        "class",
                        true,
                        id
                    );
                }
            }
        }

        updateHelp() {
            if (this._helpWindow) {
                this._helpWindow.setText(
                    descriptions[this.currentExt()] || ""
                );
            }
        }
    }

    class CreatorClassHelp extends Window_Base {
        setText(text) {
            if (this._text === text) return;

            this._text = text;
            this.contents.clear();
            this.contents.fontSize = 22;

            String(text).split(/\r?\n/).forEach((line, i) => {
                this.drawText(
                    line,
                    8,
                    8 + i * 34,
                    this.innerWidth - 16
                );
            });

            this.resetFontSettings();
        }
    }

    class CreatorConfirm extends Window_Command {
        makeCommandList() {
            this.addCommand("Confirm & Recruit", "yes");
            this.addCommand("Go Back & Edit", "no");
        }
    }

    class CreatorNameEdit extends Window_NameEdit {
        setupDraft(name) {
            this._maxLength = maxName;
            this._name = name.slice(0, maxName);
            this._index = this._name.length;
            this._defaultName = this._name;
            this.refresh();
        }

        faceWidth() {
            return 0;
        }

        drawActorFace() {
        }
    }

    class CreatorNameScene extends Scene_Name {
        prepare() {
        }

        createEditWindow() {
            this._editWindow = new CreatorNameEdit(
                this.editWindowRect()
            );

            this._editWindow.setupDraft(session.draft.name);
            this.addWindow(this._editWindow);
        }

        onInputOk() {
            if (this._leaving) return;

            const name = this._editWindow.name().trim();

            if (!name) {
                SoundManager.playBuzzer();
                return;
            }

            this._leaving = true;
            this._inputWindow.deactivate();
            session.draft.name = name;
            this.popScene();
        }
    }

    class CreatorScene extends Scene_MenuBase {
        create() {
            super.create();

            const h = Graphics.boxHeight - this.mainAreaTop();
            const left = Math.min(
                280,
                Math.floor(Graphics.boxWidth * 0.36)
            );

            const lr = new Rectangle(
                0,
                this.mainAreaTop(),
                left,
                h
            );

            const rr = new Rectangle(
                left,
                this.mainAreaTop(),
                Graphics.boxWidth - left,
                h
            );

            this._menu = new CreatorCommands(lr);
            this.addWindow(this._menu);

            this._preview = new CreatorPreview(rr);
            this.addWindow(this._preview);

            this._looks = new CreatorLooks(rr);
            this.addWindow(this._looks);

            const helpHeight = 196;

            const classRect = new Rectangle(
                left,
                this.mainAreaTop(),
                Graphics.boxWidth - left,
                h - helpHeight
            );

            const helpRect = new Rectangle(
                left,
                this.mainAreaTop() + h - helpHeight,
                Graphics.boxWidth - left,
                helpHeight
            );

            this._classes = new CreatorClasses(classRect);
            this.addWindow(this._classes);

            this._classHelp = new CreatorClassHelp(helpRect);
            this.addWindow(this._classHelp);

            this._classes.setHelpWindow(this._classHelp);
            this._classHelp.hide();

            const cr = new Rectangle(
                left,
                this.mainAreaTop() + 340,
                Graphics.boxWidth - left,
                this.calcWindowHeight(2, true)
            );

            this._confirm = new CreatorConfirm(cr);
            this.addWindow(this._confirm);

            for (const w of [
                this._looks,
                this._classes,
                this._confirm
            ]) {
                w.hide();
                w.deactivate();
                w.setHandler("cancel", () => this.back());
            }

            this._menu.setHandler(
                "look",
                () => this.openLooks()
            );

            this._menu.setHandler(
                "class",
                () => this.openClasses()
            );

            this._menu.setHandler("name", () => {
                session.cursor = this._menu.index();
                SceneManager.push(CreatorNameScene);
            });

            this._menu.setHandler("randomLook", () => {
                session.draft.look = pick(looks);
                this.back();
            });

            this._menu.setHandler("randomName", () => {
                session.draft.name = pick(names);
                this.back();
            });

            this._menu.setHandler("finish", () => {
                this._confirm.show();
                this._confirm.select(1);
                this._confirm.activate();
            });

            this._menu.setHandler("quit", () => this.quit());
            this._menu.setHandler("cancel", () => this.quit());

            this._looks.setHandler("ok", () => {
                session.draft.look = looks[this._looks.index()];
                this.back();
            });

            this._classes.setHandler("class", () => {
                session.draft.classId = this._classes.currentExt();
                this.back();
            });

            this._confirm.setHandler("yes", () => this.commit());
            this._confirm.setHandler("no", () => this.back());

            this._menu.select(session.cursor || 0);
            this._preview.refresh();
        }

        openLooks() {
            this._looks.refresh();
            this._looks.show();

            this._looks.select(
                Math.max(0, looks.indexOf(session.draft.look))
            );

            this._looks.activate();
        }

        openClasses() {
            this._classes.selectExt(session.draft.classId);
            this._classHelp.show();
            this._classes.updateHelp();
            this._classes.show();
            this._classes.activate();
        }

        back() {
            this._classHelp.hide();

            for (const w of [
                this._looks,
                this._classes,
                this._confirm
            ]) {
                w.hide();
                w.deactivate();
            }

            this._preview.refresh();
            this._menu.activate();
        }

        popScene() {
            const modalVisible = [
                this._looks,
                this._classes,
                this._confirm
            ].some(w => w && w.visible);

            if (!this._leaving && modalVisible) {
                this.back();
                return;
            }

            session = null;
            super.popScene();
        }

        onCancel() {
            this.quit();
        }

        quit() {
            if (this._leaving) return;

            this._leaving = true;
            this._menu.deactivate();
            session = null;
            this.popScene();
        }

        commit() {
            if (this._leaving || !session) return;

            const s = session;
            const d = s.draft;

            if (
                !available(s.actorId) ||
                !$dataClasses[d.classId] ||
                !d.name.trim()
            ) {
                SoundManager.playBuzzer();
                this.back();
                return;
            }

            this._leaving = true;
            this._confirm.deactivate();
            this._menu.deactivate();

            const a = $gameActors.actor(s.actorId);

            a.changeClass(d.classId, false);
            a.changeLevel(
                $dataActors[s.actorId].initialLevel,
                false
            );

            a.initSkills();
            a.initEquips($dataActors[s.actorId].equips);
            a.setName(d.name);
            a.setCharacterImage(d.look.file, d.look.index);
            a.recoverAll();

            a._sacCreated = true;

            $gameParty.addActor(s.actorId);
            $gamePlayer.refresh();

            if (s.queue.length > 0) {
                s.actorId = s.queue.shift();
                s.current++;
                s.cursor = 0;
                s.draft = makeDraft(s.actorId);

                SceneManager.goto(CreatorScene);
                return;
            }

            if (s.resultSwitch > 0) {
                $gameSwitches.setValue(s.resultSwitch, true);
            }

            session = null;
            this.popScene();
        }
    }

    PluginManager.registerCommand(plugin, "Open", function(args) {
        if (session) return;

        const resultSwitch = Number(args.ResultSwitch) || 0;

        if (resultSwitch > 0) {
            $gameSwitches.setValue(resultSwitch, false);
        }

        const variable = Number(args.ActorVariable) || 0;

        const id = Number(
            variable > 0
                ? $gameVariables.value(variable)
                : args.ActorId
        );

        if (!canOpen() || !available(id)) {
            console.warn(
                plugin +
                ": 呼び出し条件・対象ID・候補設定を確認してください。",
                id
            );

            SoundManager.playBuzzer();
            return;
        }

        startCreation([id], resultSwitch);
    });

    PluginManager.registerCommand(plugin, "OpenBatch", function(args) {
        if (session) return;

        const resultSwitch = Number(args.ResultSwitch) || 0;

        if (resultSwitch > 0) {
            $gameSwitches.setValue(resultSwitch, false);
        }

        if (!canOpen()) {
            console.warn(
                plugin +
                ": 通常マップ・候補設定を確認してください。"
            );

            SoundManager.playBuzzer();
            return;
        }

        const members = $gameParty.allMembers();

        if (!members.includes($gameActors.actor(1))) {
            $gameMessage.add(
                "Please add the protagonist (Actor 1) to the party first."
            );
            return;
        }

        let target = 0;

        for (let id = 161; id <= 172; id++) {
            if ($gameSwitches.value(id)) {
                target++;
            }
        }

        target = Math.max(1, target);

        const needed = Math.max(
            0,
            target - members.length
        );

        if (needed === 0) {
            if (resultSwitch > 0) {
                $gameSwitches.setValue(resultSwitch, true);
            }
            return;
        }

        const unused = [...new Set(actors)]
            .filter(id => id !== 1 && available(id))
            .sort((a, b) => a - b);

        if (unused.length < needed) {
            $gameMessage.add(
                `Not enough unused actor slots.\n` +
                `Needed: ${needed} / Available: ${unused.length}`
            );
            return;
        }

        startCreation(
            unused.slice(0, needed),
            resultSwitch,
            true
        );
    });
})();