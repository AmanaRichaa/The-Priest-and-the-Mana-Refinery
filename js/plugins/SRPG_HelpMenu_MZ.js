/*:
 * @target MZ
 * @plugindesc 通常・SRPG出撃準備・SRPGメニュー共通のヘルプ画面 v1.0.0

 *
 * @param MenuName
 * @text メニューの項目名
 * @type string
 * @default ヘルプ
 *
 * @param HelpEntries
 * @text ヘルプ項目一覧
 * @type struct<HelpEntry>[]
 * @default ["{\"Name\":\"基本操作\",\"VisibleSwitch\":\"0\",\"Pages\":\"[]\"}","{\"Name\":\"入室\",\"VisibleSwitch\":\"0\",\"Pages\":\"[]\"}","{\"Name\":\"残り回数\",\"VisibleSwitch\":\"0\",\"Pages\":\"[]\"}","{\"Name\":\"ステート\",\"VisibleSwitch\":\"0\",\"Pages\":\"[]\"}","{\"Name\":\"調査値\",\"VisibleSwitch\":\"0\",\"Pages\":\"[]\"}"]
 *
 * @param ImageAreaHeight
 * @text 画像ウィンドウの高さ
 * @type number
 * @min 120
 * @max 500
 * @default 270
 * @desc 枠を含む高さ。画面サイズに応じて自動的に制限します。
 *
 * @param TextFontSize
 * @text 説明文の文字サイズ
 * @type number
 * @min 12
 * @max 36
 * @default 20
 *
 * @param TextLineHeight
 * @text 説明文の行の高さ
 * @type number
 * @min 20
 * @max 48
 * @default 28
 *
 * @help
 * ■ 導入
 * ファイル名を SRPG_HelpMenu_MZ.js にしてください。
 *
 * SRPG_core_MZ.js
 * SRPG_BattlePrepare_MZ.js
 * その他のメニュー変更プラグイン
 * より下に配置してください。
 *
 * SRPG_core_MZ.js の srpgMenuCommandList に
 * original を1つ追加してください。
 *
 * 通常メニューと出撃準備メニューでは、
 * addOriginalCommands の位置にヘルプが追加されます。
 *
 * ■ 編集
 * 「ヘルプ項目一覧」に項目を登録します。
 * 各項目の「説明ページ」にページを登録します。
 *
 * ・項目名：項目一覧に表示する名前
 * ・表示条件スイッチ：0なら常時表示
 * ・説明ページ：登録順に表示
 *
 * ページごとに以下を設定できます。
 * ・ページ見出し
 * ・画像
 * ・説明文
 *
 * 画像は img/pictures から選択します。
 * 画像は縦横比を維持し、表示範囲に収めます。
 * 小さい画像は原寸表示し、拡大しません。
 *
 * 画像未指定のページでは、文章エリアを広くします。
 * ページ未登録の項目には案内文を表示します。
 *
 * ■ 操作
 * 項目一覧：
 * 上下／マウス／タッチで選択
 * 決定で説明を表示
 * キャンセルで元のメニューへ戻る
 *
 * 説明画面：
 * 左右キーでページ切り替え
 * 画面下のボタンでも操作可能
 * キャンセルで項目一覧へ戻る
 *
 * ■ 説明文
 * 改行と、標準の文章制御文字に対応します。
 * 例：
 * \C[6]文字色変更\C[0]
 * \I[64] アイコン
 * \V[1] 変数
 * \N[1] アクター名
 *
 * 文章は自動折り返ししません。
 * 適宜改行し、長い説明は複数ページに分けてください。
 *
 * メッセージイベントではないため、
 * ウェイト・決定待ち・文章の表示速度などの
 * メッセージ専用制御文字には対応しません。
 *
 * ■ 内部仕様
 * 通常のピクチャ番号や $gameScreen は使用しません。
 * $gameMessage やコモンイベント予約も使用しません。
 * ヘルプ画面からマップの更新処理は呼びません。
 * SRPGの戦闘フェーズやターン数は変更しません。
 *
 * ■ 注意
 * 本プラグインはメニューの追加処理を拡張します。
 * 後から別のプラグインがメニュー処理を全面置換した場合、
 * 表示されなくなる可能性があります。
 *
 * SRPGの「アクター個別の行動コマンド」には追加しません。
 *
 * ■ 利用
 * 商用・非商用利用可。改変可。クレジット不要。
 */

/*~struct~HelpEntry:
 * @param Name
 * @text 項目名
 * @type string
 * @default 新しいヘルプ
 *
 * @param VisibleSwitch
 * @text 表示条件スイッチ
 * @type switch
 * @default 0
 * @desc 0：常時表示。指定時：そのスイッチがONのときだけ表示。
 *
 * @param Pages
 * @text 説明ページ
 * @type struct<HelpPage>[]
 * @default []
 */

/*~struct~HelpPage:
 * @param Title
 * @text ページ見出し
 * @type string
 * @default
 * @desc 未入力の場合は項目名を表示します。
 *
 * @param Picture
 * @text 画像
 * @type file
 * @dir img/pictures/
 * @default
 * @desc 未指定の場合は文章のみのページになります。
 *
 * @param Text
 * @text 説明文
 * @type multiline_string
 * @default ここに説明文を入力してください。
 */

(() => {
    "use strict";

    // --------------------------------------------------
    // パラメータ
    // --------------------------------------------------

    const script = document.currentScript;
    const pluginName = script
        ? decodeURIComponent(script.src)
            .split("/")
            .pop()
            .replace(/\.js(?:\?.*)?$/i, "")
        : "SRPG_HelpMenu_MZ";

    const params = PluginManager.parameters(pluginName);
    const COMMAND_SYMBOL = "srpgHelpMenuOpen";

    function parseJson(value, fallback) {
        if (value === undefined || value === null || value === "") {
            return fallback;
        }

        if (typeof value !== "string") {
            return value;
        }

        try {
            return JSON.parse(value);
        } catch (error) {
            console.warn(
                "[" + pluginName + "] パラメータの読み取りに失敗しました。",
                error
            );
            return fallback;
        }
    }

    function parseStructArray(value) {
        const array = parseJson(value, []);
        if (!Array.isArray(array)) return [];

        return array
            .map(item => parseJson(item, null))
            .filter(item =>
                item &&
                typeof item === "object" &&
                !Array.isArray(item)
            );
    }

    function numberParam(value, fallback, min, max) {
        const number = Number(value);
        const result = Number.isFinite(number) ? number : fallback;
        return Math.max(min, Math.min(max, Math.floor(result)));
    }

    const MENU_NAME = String(params.MenuName || "Help");

    const IMAGE_AREA_HEIGHT = numberParam(
        params.ImageAreaHeight || 270,
        270,
        120,
        500
    );

    const TEXT_FONT_SIZE = numberParam(
        params.TextFontSize || 20,
        20,
        12,
        36
    );

    const TEXT_LINE_HEIGHT = numberParam(
        params.TextLineHeight || 28,
        28,
        20,
        48
    );

    const defaultEntries = [
        { Name: "Basic Controls", VisibleSwitch: "0", Pages: "[]" },
        { Name: "Entering Rooms", VisibleSwitch: "0", Pages: "[]" },
        { Name: "Remaining Uses", VisibleSwitch: "0", Pages: "[]" },
        { Name: "States", VisibleSwitch: "0", Pages: "[]" },
        { Name: "Research Level", VisibleSwitch: "0", Pages: "[]" }
    ];

    const rawEntries = params.HelpEntries === undefined
        ? defaultEntries
        : parseStructArray(params.HelpEntries);

    const HELP_ENTRIES = rawEntries.map(entry => {
        const pages = parseStructArray(entry.Pages).map(page => ({
            title: String(page.Title || ""),
            picture: String(page.Picture || ""),
            text: String(page.Text || "")
        }));

        return {
            name: String(entry.Name || "Help"),
            visibleSwitch: Math.max(
                0,
                Math.floor(Number(entry.VisibleSwitch) || 0)
            ),
            pages: pages
        };
    });

    function visibleEntries() {
        return HELP_ENTRIES.filter(entry =>
            entry.visibleSwitch === 0 ||
            $gameSwitches.value(entry.visibleSwitch)
        );
    }

    // --------------------------------------------------
    // メニューへの追加
    // --------------------------------------------------

    const _Window_MenuCommand_addOriginalCommands =
        Window_MenuCommand.prototype.addOriginalCommands;

    Window_MenuCommand.prototype.addOriginalCommands = function() {
        _Window_MenuCommand_addOriginalCommands.call(this);

        // original が重複設定されていても、ヘルプは1つにする。
        if (this.findSymbol(COMMAND_SYMBOL) < 0) {
            this.addCommand(MENU_NAME, COMMAND_SYMBOL, true);
        }
    };

    const _Scene_Menu_createCommandWindow =
        Scene_Menu.prototype.createCommandWindow;

    Scene_Menu.prototype.createCommandWindow = function() {
        _Scene_Menu_createCommandWindow.call(this);

        this._commandWindow.setHandler(COMMAND_SYMBOL, () => {
            SceneManager.push(Scene_HelpMenuList);
        });
    };

    // --------------------------------------------------
    // タイトルウィンドウ
    // --------------------------------------------------

    class Window_HelpMenuTitle extends Window_Base {
        setTitle(text, pageText = "") {
            this.contents.clear();

            const pageWidth = pageText ? 110 : 0;
            const titleWidth = Math.max(
                0,
                this.innerWidth - pageWidth
            );

            this.resetFontSettings();
            this.drawText(text, 0, 0, titleWidth);

            if (pageText) {
                this.drawText(
                    pageText,
                    titleWidth,
                    0,
                    pageWidth,
                    "right"
                );
            }
        }
    }

    // --------------------------------------------------
    // 項目一覧
    // --------------------------------------------------

    class Window_HelpMenuEntries extends Window_Command {
        makeCommandList() {
            const entries = visibleEntries();

            if (entries.length === 0) {
                this.addCommand(
                    "No help topics available",
                    "empty",
                    false
                );
                return;
            }

            for (const entry of entries) {
                this.addCommand(
                    entry.name,
                    "helpEntry",
                    true,
                    entry
                );
            }
        }
    }

    // --------------------------------------------------
    // 画像ウィンドウ
    // 通常のピクチャ機能は使用しない。
    // --------------------------------------------------

    class Window_HelpMenuPicture extends Window_Base {
        initialize(rect) {
            super.initialize(rect);
            this._sourceBitmap = null;
            this._needsPictureDraw = false;
        }

        setPicture(filename) {
            this.contents.clear();
            this._sourceBitmap = null;
            this._needsPictureDraw = false;

            if (!filename) return;

            this._sourceBitmap = ImageManager.loadPicture(filename);
            this._needsPictureDraw = true;
        }

        update() {
            super.update();

            if (
                this._needsPictureDraw &&
                this._sourceBitmap &&
                this._sourceBitmap.isReady()
            ) {
                this.drawLoadedPicture();
                this._needsPictureDraw = false;
            }
        }

        drawLoadedPicture() {
            this.contents.clear();

            const bitmap = this._sourceBitmap;
            if (!bitmap || bitmap.width <= 0 || bitmap.height <= 0) {
                return;
            }

            const availableWidth = this.innerWidth;
            const availableHeight = this.innerHeight;

            const scale = Math.min(
                availableWidth / bitmap.width,
                availableHeight / bitmap.height,
                1
            );

            const width = Math.max(
                1,
                Math.floor(bitmap.width * scale)
            );

            const height = Math.max(
                1,
                Math.floor(bitmap.height * scale)
            );

            const x = Math.floor((availableWidth - width) / 2);
            const y = Math.floor((availableHeight - height) / 2);

            this.contents.blt(
                bitmap,
                0,
                0,
                bitmap.width,
                bitmap.height,
                x,
                y,
                width,
                height
            );
        }
    }

    // --------------------------------------------------
    // 説明文ウィンドウ
    // --------------------------------------------------

    class Window_HelpMenuText extends Window_Base {
        resetFontSettings() {
            super.resetFontSettings();
            this.contents.fontSize = TEXT_FONT_SIZE;
        }

        lineHeight() {
            return Math.max(
                TEXT_LINE_HEIGHT,
                TEXT_FONT_SIZE + 4
            );
        }

        setText(text) {
            this.contents.clear();
            this.resetFontSettings();

            this.drawTextEx(
                String(text || ""),
                0,
                0,
                this.innerWidth
            );
        }
    }

    // --------------------------------------------------
    // ページ操作ボタン
    // --------------------------------------------------

    class Window_HelpMenuNavigation extends Window_HorzCommand {
        initialize(rect) {
            this._pageIndex = 0;
            this._pageCount = 1;
            super.initialize(rect);
        }

        maxCols() {
            return 3;
        }

        makeCommandList() {
            this.addCommand(
                "◀ Prev",
                "previous",
                this._pageIndex > 0
            );

            this.addCommand(
                "Back to List",
                "back",
                true
            );

            this.addCommand(
                "Next ▶",
                "next",
                this._pageIndex < this._pageCount - 1
            );
        }

        setPageState(index, count) {
            const selected = this.index();

            this._pageIndex = index;
            this._pageCount = count;
            this.refresh();

            this.select(selected >= 0 ? selected : 1);
        }

        // 左右キーは、ボタンの選択移動ではなくページ切替に使う。
        cursorLeft() {
            if (this.isHandled("pagePrevious")) {
                this.callHandler("pagePrevious");
            }
        }

        cursorRight() {
            if (this.isHandled("pageNext")) {
                this.callHandler("pageNext");
            }
        }

        // 上下キーでは操作ボタンを選べるようにする。
        cursorUp() {
            const index = Math.max(0, this.index());
            this.select((index + this.maxItems() - 1) % this.maxItems());
        }

        cursorDown() {
            const index = Math.max(0, this.index());
            this.select((index + 1) % this.maxItems());
        }
    }

    // --------------------------------------------------
    // ヘルプ項目一覧シーン
    // --------------------------------------------------

    class Scene_HelpMenuList extends Scene_MenuBase {
        create() {
            super.create();

            const margin = 12;
            const gap = 8;
            const width = Graphics.boxWidth - margin * 2;
            const titleHeight = this.calcWindowHeight(1, false);

            const titleRect = new Rectangle(
                margin,
                margin,
                width,
                titleHeight
            );

            this._helpTitleWindow = new Window_HelpMenuTitle(titleRect);
            this._helpTitleWindow.setTitle(MENU_NAME);
            this.addWindow(this._helpTitleWindow);

            const listY = margin + titleHeight + gap;

            const listRect = new Rectangle(
                margin,
                listY,
                width,
                Graphics.boxHeight - listY - margin
            );

            this._helpEntriesWindow = new Window_HelpMenuEntries(listRect);

            this._helpEntriesWindow.setHandler(
                "helpEntry",
                this.openEntry.bind(this)
            );

            this._helpEntriesWindow.setHandler(
                "cancel",
                this.popScene.bind(this)
            );

            this.addWindow(this._helpEntriesWindow);
        }

        start() {
            super.start();

            // 説明画面から戻ったときも、一覧を操作可能にする。
            this._helpEntriesWindow.activate();
        }

        openEntry() {
            const entry = this._helpEntriesWindow.currentExt();

            if (!entry) {
                this._helpEntriesWindow.activate();
                return;
            }

            SceneManager.push(Scene_HelpMenuDetail);
            SceneManager.prepareNextScene(entry);
        }
    }

    // --------------------------------------------------
    // ヘルプ説明シーン
    // --------------------------------------------------

    class Scene_HelpMenuDetail extends Scene_MenuBase {
        prepare(entry) {
            this._helpEntry = entry;
            this._helpPageIndex = 0;

            this._helpPages = entry.pages.length > 0
                ? entry.pages
                : [{
                    title: entry.name,
                    picture: "",
                    text:
                        "この項目には、まだ説明ページがありません。\n" +
                        "プラグインパラメータの「説明ページ」から\n" +
                        "画像や文章を登録してください。"
                }];
        }

        create() {
            super.create();

            // 通常は prepare で設定されるが、未設定時にも備える。
            if (!this._helpEntry) {
                this.prepare({
                    name: MENU_NAME,
                    pages: []
                });
            }

            this.createHelpWindows();
            this.refreshHelpPage();
        }

        createHelpWindows() {
            const margin = 12;
            const gap = 8;
            const width = Graphics.boxWidth - margin * 2;

            const titleHeight = this.calcWindowHeight(1, false);
            const navigationHeight = this.calcWindowHeight(1, true);

            const navigationY =
                Graphics.boxHeight - margin - navigationHeight;

            this._helpBodyTop = margin + titleHeight + gap;
            this._helpBodyBottom = navigationY - gap;
            this._helpBodyX = margin;
            this._helpBodyWidth = width;
            this._helpGap = gap;

            this._helpTitleWindow = new Window_HelpMenuTitle(
                new Rectangle(
                    margin,
                    margin,
                    width,
                    titleHeight
                )
            );
            this.addWindow(this._helpTitleWindow);

            // サイズはページ表示時に調整する。
            this._helpPictureWindow = new Window_HelpMenuPicture(
                new Rectangle(
                    margin,
                    this._helpBodyTop,
                    width,
                    120
                )
            );
            this.addWindow(this._helpPictureWindow);

            this._helpTextWindow = new Window_HelpMenuText(
                new Rectangle(
                    margin,
                    this._helpBodyTop,
                    width,
                    this._helpBodyBottom - this._helpBodyTop
                )
            );
            this.addWindow(this._helpTextWindow);

            this._helpNavigationWindow = new Window_HelpMenuNavigation(
                new Rectangle(
                    margin,
                    navigationY,
                    width,
                    navigationHeight
                )
            );

            this._helpNavigationWindow.setHandler(
                "previous",
                () => this.changeHelpPage(-1, false)
            );

            this._helpNavigationWindow.setHandler(
                "next",
                () => this.changeHelpPage(1, false)
            );

            this._helpNavigationWindow.setHandler(
                "pagePrevious",
                () => this.changeHelpPage(-1, true)
            );

            this._helpNavigationWindow.setHandler(
                "pageNext",
                () => this.changeHelpPage(1, true)
            );

            this._helpNavigationWindow.setHandler(
                "back",
                this.popScene.bind(this)
            );

            this._helpNavigationWindow.setHandler(
                "cancel",
                this.popScene.bind(this)
            );

            this.addWindow(this._helpNavigationWindow);
            this._helpNavigationWindow.select(1);
            this._helpNavigationWindow.activate();
        }

        resizeHelpWindow(window, x, y, width, height) {
            const changed =
                window.width !== width ||
                window.height !== height;

            window.move(x, y, width, height);

            if (changed) {
                window.createContents();
            }
        }

        refreshHelpPage() {
            const page = this._helpPages[this._helpPageIndex];

            // 上部の見出し・ページ番号
            const title = page.title || this._helpEntry.name;
            const pageText =
                (this._helpPageIndex + 1) +
                " / " +
                this._helpPages.length;

            this._helpTitleWindow.setTitle(title, pageText);

            // 文章欄は非表示
            this._helpTextWindow.setText("");
            this._helpTextWindow.hide();

            // 見出しと操作ボタンの間を、すべて画像欄にする
            const x = this._helpBodyX;
            const y = this._helpBodyTop;
            const width = this._helpBodyWidth;
            const height = this._helpBodyBottom - y;

            this.resizeHelpWindow(
                this._helpPictureWindow,
                x,
                y,
                width,
                height
            );

            this._helpPictureWindow.show();
            this._helpPictureWindow.setPicture(page.picture);

            // ページ操作ボタン
            this._helpNavigationWindow.setPageState(
                this._helpPageIndex,
                this._helpPages.length
            );
        }

        changeHelpPage(direction, playSound) {
            const nextIndex = this._helpPageIndex + direction;

            if (
                nextIndex < 0 ||
                nextIndex >= this._helpPages.length
            ) {
                this._helpNavigationWindow.activate();
                return;
            }

            if (playSound) {
                SoundManager.playCursor();
            }

            this._helpPageIndex = nextIndex;
            this.refreshHelpPage();
            this._helpNavigationWindow.activate();
        }
    }
})();