/*:
 * @target MZ
 * @plugindesc v1.0 敵図鑑・調査情報のセーブ間共有（EnemyResearchDisplay連携）
 *
 * @param MenuName
 * @text メニュー名
 * @default 敵図鑑
 * @param EnemyIds
 * @text 掲載する敵ID（表示順）
 * @desc 1-50 または 1-10,15,20-25。共有先の敵は代表IDに統合します。
 * @default 1-50
 * @param RegisterLevel
 * @text 登録に必要な調査値
 * @type number
 * @min 1
 * @max 10
 * @default 1
 * @param ShowInSrpg
 * @text SRPG中のメニューにも追加
 * @type boolean
 * @default false
 * @param VariantEnemyId
 * @text 形態変化する敵ID
 * @type enemy
 * @default 35
 * @param VariantSwitchId
 * @text 形態解放スイッチ
 * @type switch
 * @default 177
 * @param VariantFaceName
 * @text 変化後の顔画像
 * @type file
 * @dir img/faces
 * @desc 空欄なら敵メモの顔画像を使います。
 * @default
 * @param VariantFaceIndex
 * @text 変化後の顔画像位置（0～7）
 * @type number
 * @min 0
 * @max 7
 * @default 4
 * @param BeforeName
 * @text 変化前の表示名
 * @default 変化前
 * @param AfterName
 * @text 変化後の表示名
 * @default 変化後
 * @param FontSize
 * @text 説明文の標準文字サイズ
 * @type number
 * @min 12
 * @max 36
 * @default 22
 * @param StorageKey
 * @text 共通記録の保存名
 * @desc 公開後は変更しないでください。別作品では別名にします。
 * @default EnemyEncyclopediaMZ_v1
 *
 * @command Open
 * @text 敵図鑑を開く
 * @command ResetSharedForTest
 * @text 【テスト専用】共通図鑑記録の初期化
 * @arg Confirmation
 * @text RESET と入力
 * @default
 *
 * @help
 * ■導入
 * EnemyEncyclopediaMZ.js として保存し、プラグイン管理でONにします。
 * SRPG_core_MZ / fullscrean / EnemyResearchDisplay / メニュー変更系
 * より下に配置。元の2ファイルは変更不要です。
 * EnemyResearchDisplayのvalue/set/addを利用します。
 *
 * ■表示
 * 通常メニューに「敵図鑑」。既定ではSRPGモード中には追加しません。
 * 敵1～50、調査値1以上で登録。空の敵データは除外します。
 * EnemyResearchIdで共有する敵は代表IDの1項目にまとめます。
 * SRPG_MESSAGEとSRPG_LEFT_MESSAGEを別ページに表示します。
 * 顔画像はメモの <face:名前> を優先、なければ <faceName:名前>。
 * 位置は <faceIndex:0>。0～7です。画像の拡張子は不要です。
 * 敵35はスイッチ177を記録すると変化前後を切り替えられます。
 * 変化後は *_S177 タグを優先。タグがなければ通常文を使います。
 * 変化後の顔は同じファイルの位置4が初期設定です。
 *
 * ■操作
 * 上下：敵選択／左右：説明ページ／Shift：形態切替／取消：戻る
 * 決定：次ページ／ゲームパッドX：形態切替（標準設定）
 * 画面下のボタンはクリック・タッチでも操作できます。
 * 文章は自動折り返し・自動ページ分割。手動改行も使用可能です。
 * 図鑑内で対応する書式：\I[n]、\C[n]、\FS[n]、\{、\}、\UL[文字]。
 * \V[n]等は現在のセーブの値で展開されます。
 * 他プラグイン独自の制御文字は別途対応が必要です。
 *
 * ■保存
 * 調査値の最高値・解放済みスイッチを図鑑専用に記録します。
 * ゲーム進行用の調査値やスイッチを共通記録から書き換えません。
 * 通常セーブ（オートセーブを含む）成功後に共通記録を更新します。
 * 保存前の解放はそのプレイ中だけ有効です。
 * 古いセーブはロード→再セーブすると共通記録に追加されます。
 * 保存済みの共通記録は古いセーブやニューゲームでも減りません。
 * 記録は2枠を交互に保存し、新しい正常な記録を読み込みます。
 * 共通保存失敗時は図鑑上部に表示。再セーブで再試行できます。
 * 読込不能時は既存の共通記録を上書きしません。
 * 別PC共有・複数ゲームウィンドウでの同時プレイには非対応です。
 *
 * ■テスト初期化
 * テストプレイのニューゲームで、イベントのコマンド
 * 「共通図鑑記録の初期化」に RESET と入力して実行します。
 * 共通記録と現在の図鑑履歴だけを消します。通常の調査値は消しません。
 * 調査済みセーブをロードして再保存すると再び共通記録に登録されます。
 * 配布物にテスト時のsaveフォルダーを含めないでください。
 *
 * ■互換性
 * 戦闘中の2種類の文章取得だけを共通解析処理へ接続します。
 * 戦闘画面は現在のセーブの調査値・スイッチを参照し続けます。
 * 解放タグの入れ子、文章内の区切り文字 | は非対応（従来同様）。
 */
(() => {
    "use strict";

    const script = document.currentScript;
    const pluginName = script
        ? decodeURIComponent(
            script.src.split('/').pop().replace(/\.js$/i, '')
        )
        : 'EnemyEncyclopediaMZ';

    const p = PluginManager.parameters(pluginName);

    const num = (v, d, min, max) =>
        Number.isFinite(Number(v)) && v !== '' && v !== undefined
            ? Math.max(min, Math.min(max, Math.floor(Number(v))))
            : d;

    const cfg = {
        menu: p.MenuName || 'Succubus Compendium',
        ids: p.EnemyIds || '1-50',
        threshold: num(p.RegisterLevel, 1, 1, 10),
        srpg: p.ShowInSrpg === 'true',
        enemy: num(p.VariantEnemyId, 35, 1, 99999),
        sw: num(p.VariantSwitchId, 177, 1, 99999),
        face: p.VariantFaceName || '',
        faceIndex: num(p.VariantFaceIndex, 4, 0, 7),
        before: p.BeforeName || 'Before',
        after: p.AfterName || 'After',
        font: num(p.FontSize, 22, 12, 36),
        key: p.StorageKey || 'EnemyEncyclopediaMZ_v1'
    };

    const api = window.EnemyResearch;

    if (!api || !api.value || !api.set || !api.add) {
        throw new Error(
            'EnemyEncyclopediaMZはEnemyResearchDisplayより下に配置してください。'
        );
    }

    const HISTORY = '_enemyEncyclopediaHistoryV1';
    const SYMBOL = 'enemyEncyclopediaMZ';

    const empty = () => ({
        version: 1,
        levels: {},
        switches: {}
    });

    const copy = data => JSON.parse(JSON.stringify(data));
    const level = v => num(v, 0, 0, 10);

    const valid = id =>
        Number.isInteger(id) &&
        id > 0 &&
        $dataEnemies &&
        $dataEnemies[id];

    function representative(id) {
        if (!valid(id)) return 0;

        const m = String($dataEnemies[id].note || '').match(
            /<EnemyResearchId\s*:\s*(\d+)\s*>/i
        );

        return m && valid(Number(m[1]))
            ? Number(m[1])
            : id;
    }

    function ids() {
        const result = [];

        for (const item of cfg.ids.split(/[,、\s]+/)) {
            const m = item.match(/^(\d+)(?:[-～〜](\d+))?$/);
            if (!m) continue;

            const start = Number(m[1]);
            const end = Number(m[2] || m[1]);

            for (
                let n = start;
                n <= Math.min(end, $dataEnemies.length - 1);
                n++
            ) {
                const id = representative(n);

                if (
                    id &&
                    $dataEnemies[id].name &&
                    !result.includes(id)
                ) {
                    result.push(id);
                }
            }
        }

        return result;
    }

    function normalize(data) {
        if (
            !data ||
            data.version !== 1 ||
            !data.levels ||
            !data.switches ||
            typeof data.levels !== 'object' ||
            typeof data.switches !== 'object' ||
            Array.isArray(data.levels) ||
            Array.isArray(data.switches)
        ) {
            throw new Error('図鑑記録の形式が不正です');
        }

        const out = empty();

        for (const [id, value] of Object.entries(data.levels)) {
            if (/^[1-9]\d*$/.test(id) && Number.isFinite(value)) {
                out.levels[id] = level(value);
            }
        }

        for (const [key, value] of Object.entries(data.switches)) {
            if (
                /^[1-9]\d*:[1-9]\d*$/.test(key) &&
                value === true
            ) {
                out.switches[key] = true;
            }
        }

        return out;
    }

    function merge(a, b) {
        const out = copy(a);

        for (const [id, n] of Object.entries(b.levels)) {
            out.levels[id] = Math.max(
                level(out.levels[id]),
                level(n)
            );
        }

        Object.assign(out.switches, b.switches);
        return out;
    }

    function history() {
        if (!$gameSystem[HISTORY]) {
            $gameSystem[HISTORY] = empty();
        }

        return $gameSystem[HISTORY];
    }

    const switchCache = new Map();

    function switchesFor(id) {
        const note = String($dataEnemies[id].note || '');
        const cached = switchCache.get(id);

        if (cached && cached.note === note) {
            return cached.ids;
        }

        const values = new Set();

        const blockPattern =
            /<(SRPG_(?:MESSAGE|LEFT_MESSAGE(?:_\d+)?)(?:_S\d+)?)>([\s\S]*?)<\/\1>/gi;

        for (const match of note.matchAll(blockPattern)) {
            const tag = match[1];
            const body = match[2];

            // 例：SRPG_LEFT_MESSAGE_2_S177
            const variant = tag.match(/_S(\d+)$/i);
            if (variant) values.add(Number(variant[1]));

            // 例：[[S209|開放後の文章]]
            for (const condition of body.matchAll(/\[\[S(\d+)\|/gi)) {
                values.add(Number(condition[1]));
            }
        }

        if (id === representative(cfg.enemy)) {
            values.add(cfg.sw);
        }

        const result = [...values].filter(n => n > 0);
        switchCache.set(id, { note, ids: result });

        return result;
    }

    function capture() {
        if (!$gameSystem || !$gameSwitches || !$dataEnemies) {
            return empty();
        }

        const h = history();

        for (const id of ids()) {
            h.levels[id] = Math.max(
                level(h.levels[id]),
                level(api.value(id))
            );

            if (h.levels[id] < cfg.threshold) continue;

            for (const sid of switchesFor(id)) {
                if ($gameSwitches.value(sid)) {
                    h.switches[id + ':' + sid] = true;
                }
            }
        }

        return h;
    }

    // set/addの両方を接続します。
    // 元プラグインのaddは内部setを直接呼ぶためです。
    for (const name of ['set', 'add']) {
        const original = api[name];

        api[name] = function() {
            capture();
            const value = original.apply(this, arguments);
            capture();
            return value;
        };
    }

    const setSwitch = Game_Switches.prototype.setValue;

    Game_Switches.prototype.setValue = function(id, value) {
        const tracked =
            $dataEnemies &&
            $gameSystem &&
            ids().some(e =>
                switchesFor(e).includes(Number(id))
            );

        if (tracked) capture();
        setSwitch.apply(this, arguments);
        if (tracked) capture();
    };

    // 文章解析は戦闘画面と図鑑で共通。
    // 条件の参照先だけを変えます。
    function reveal(text, lv, switchValue) {
        return String(text).replace(
            /\[\[(段階|S\d+|\d+)\|([\s\S]*?)\]\](?!\])/gi,
            (match, required, body) => {
                if (required === '段階') {
                    let result = '？？？';
                    let selected = -1;

                    for (const entry of body.split('|')) {
                        const m = entry.match(
                            /^\s*(\d+)\s*:([\s\S]*)$/
                        );

                        if (!m) return match;

                        const n = Number(m[1]);

                        if (lv >= n && n > selected) {
                            selected = n;
                            result = m[2];
                        }
                    }

                    return result;
                }

                const unlocked = /^S/i.test(required)
                    ? switchValue(Number(required.slice(1)))
                    : lv >= Number(required);

                const split = body.indexOf('|');

                return split >= 0
                    ? (
                        unlocked
                            ? body.slice(split + 1)
                            : body.slice(0, split)
                    )
                    : (
                        unlocked
                            ? body
                            : '？？？'
                    );
            }
        );
    }

    function message(
        id,
        tag,
        lv,
        switchValue,
        variantSwitch = 177,
        useMask409 = true
    ) {
        if (!valid(id)) return '';

        const note = String($dataEnemies[id].note || '');

        const find = name => note.match(
            new RegExp(
                '<' + name + '>([\\s\\S]*?)</' + name + '>',
                'i'
            )
        );

        const m =
            (
                useMask409 &&
                switchValue(409) &&
                find(tag + '_S409')
            ) ||
            (
                switchValue(variantSwitch) &&
                find(tag + '_S' + variantSwitch)
            ) ||
            find(tag);

        return m
            ? reveal(m[1].trim(), lv, switchValue)
            : '';
    }

    if (typeof Window_SrpgStatus !== 'undefined') {
        for (
            const [method, tag] of [
                ['enemyMessage', 'SRPG_MESSAGE'],
                ['leftBottomMessage', 'SRPG_LEFT_MESSAGE']
            ]
        ) {
            Window_SrpgStatus.prototype[method] = function(battler) {
                if (
                    !battler ||
                    !battler.isEnemy ||
                    !battler.isEnemy()
                ) {
                    return '';
                }

                const id = representative(battler.enemyId());

                return message(
                    id,
                    tag,
                    api.value(id),
                    sid => $gameSwitches.value(sid)
                );
            };
        }
    }

    // =========================================================
    // 戦闘マップ・淫魔目録 共通：下段の追加ページ
    // =========================================================

    // 敵のメモ欄から _2、_3… を番号順に取得する。
    // 通常版と _S177 版が両方あっても、同じ1ページとして扱う。
    function extraLeftTags(id) {
        if (!valid(id)) return [];

        const note = String($dataEnemies[id].note || "");
        const numbers = new Set();
        const pattern = /<SRPG_LEFT_MESSAGE_([1-9]\d*)(?:_S\d+)?>/gi;

        for (const match of note.matchAll(pattern)) {
            const number = Number(match[1]);
            if (number >= 2) numbers.add(number);
        }

        return [...numbers]
            .sort((a, b) => a - b)
            .map(number => "SRPG_LEFT_MESSAGE_" + number);
    }

    // =========================================================
    // 戦闘マップ：下段のページ表示
    // =========================================================

    const statusProto = Window_SrpgStatus.prototype;
    const firstLeftMessage = statusProto.leftBottomMessage;

    function isMapEnemyStatus(win) {
        const scene = SceneManager._scene;
        return scene instanceof Scene_Map &&
            scene._mapSrpgStatusWindow === win &&
            $gameSystem.isSRPGMode() &&
            $gameSystem.isSubBattlePhase() === "status_window";
    }

    // この敵情報を閉じた時点でページ位置を破棄する。
    const originalClearBattler = statusProto.clearBattler;
    statusProto.clearBattler = function() {
        this._enemyInfoPage = 0;
        this._enemyInfoTexts = [];
        this._enemyInfoOwner = null;
        return originalClearBattler.apply(this, arguments);
    };

    statusProto.leftBottomMessage = function(battler) {
        const first = firstLeftMessage.call(this, battler);

        if (!battler || !battler.isEnemy() || !isMapEnemyStatus(this)) {
            this._enemyInfoTexts = [];
            this._enemyInfoPage = 0;
            this._enemyInfoOwner = null;
            return first;
        }

        if (this._enemyInfoOwner !== battler) {
            this._enemyInfoOwner = battler;
            this._enemyInfoPage = 0;
        }

        const id = representative(battler.enemyId());
        const research = api.value(id);
        const switchValue = sid => $gameSwitches.value(sid);
        const texts = [first];

        for (const tag of extraLeftTags(id)) {
            // 既存の戦闘マップと同じ伏字・形態差分の処理を使う。
            const text = message(id, tag, research, switchValue);
            if (text) texts.push(text);
        }

        this._enemyInfoTexts = texts;
        this._enemyInfoPage = Math.min(this._enemyInfoPage || 0, texts.length - 1);
        return texts[this._enemyInfoPage];
    };

    // ページボタンの位置。描画とクリック判定で同じ座標を使う。
    function enemyPageBar(win) {
        const buttonW = 60;
        const numberW = 100;
        const height = 40;
        const width = buttonW * 2 + numberW;
        const x = Math.floor((win.innerWidth - width) / 2);
        const y = win.innerHeight - height;

        return { x, y, buttonW, numberW, height, width };
    }

    const drawOriginalLeft = statusProto.drawLeftBottomMessage;
    statusProto.drawLeftBottomMessage = function(text) {
        const count = this._enemyInfoTexts ? this._enemyInfoTexts.length : 0;
        if (count < 2 || !isMapEnemyStatus(this)) {
            return drawOriginalLeft.call(this, text);
        }

        const bar = enemyPageBar(this);
        const ctx = this.contents.context;

        // 本文とページボタンが重ならないよう、最下段を確保する。
        ctx.save();
        try {
            ctx.beginPath();
            ctx.rect(0, 0, this.innerWidth, bar.y);
            ctx.clip();
            drawOriginalLeft.call(this, text);
        } finally {
            ctx.restore();
        }

        this.resetFontSettings();
        this.contents.fillRect(
            bar.x, bar.y, bar.width, bar.height, "rgba(0, 0, 0, 0.85)"
        );

        const numberX = bar.x + bar.buttonW;
        const rightX = numberX + bar.numberW;
        const label = (this._enemyInfoPage + 1) + " / " + count;

        this.drawText("◀", bar.x, bar.y, bar.buttonW, "center");
        this.drawText(label, numberX, bar.y, bar.numberW, "center");
        this.drawText("▶", rightX, bar.y, bar.buttonW, "center");
    };

    function pageButtonAt(win) {
        const bar = enemyPageBar(win);
        const point = win.worldTransform.applyInverse(
            new Point(TouchInput.x, TouchInput.y)
        );
        const x = point.x - win.padding - bar.x;
        const y = point.y - win.padding - bar.y;

        if (y < 0 || y >= bar.height || x < 0 || x >= bar.width) return 0;
        if (x < bar.buttonW) return -1;
        if (x >= bar.buttonW + bar.numberW) return 1;
        return 0;
    }

    // =========================================================
    // 戦闘マップ：左右キー・矢印クリック
    // =========================================================

    const originalMapUpdate = Scene_Map.prototype.update;
    Scene_Map.prototype.update = function() {
        // 押し始めから離したフレームまで、そのクリックをマップに渡さない。
        this._enemyPageTouchFrame = !!this._enemyPageTouchHeld;
        if (!TouchInput.isPressed()) this._enemyPageTouchHeld = false;

        const win = this._mapSrpgStatusWindow;
        if (win && this.isActive() && isMapEnemyStatus(win) &&
            win.visible && win.isOpen() && !win.isClosing() &&
            !$gameMap.isEventRunning() && !$gameMessage.isBusy() &&
            !$gameTemp.isTurnEndFlag() &&
            !this._srpgGuardBlockFrame && !this._srpgGuardWaitRelease) {

            const count = win._enemyInfoTexts ? win._enemyInfoTexts.length : 0;
            if (count >= 2) {
                let delta = 0;

                if (TouchInput.isTriggered()) {
                    delta = pageButtonAt(win);
                    if (delta) {
                        this._enemyPageTouchHeld = true;
                        this._enemyPageTouchFrame = true;
                        this._touchCount = 0;
                        $gameTemp.clearDestination();
                    }
                } else if (
                    Input.isTriggered("right") ||
                    Input.isTriggered("down")
                ) {
                    delta = 1;
                } else if (
                    Input.isTriggered("left") ||
                    Input.isTriggered("up")
                ) {
                    delta = -1;
                } else if (TouchInput.wheelY !== 0) {
                    // ホイールを速く回したときのページの飛びすぎを抑える。
                    const frame = Graphics.frameCount;
                    const nextFrame = win._enemyInfoNextWheelFrame || 0;

                    if (frame >= nextFrame) {
                        delta = TouchInput.wheelY > 0 ? 1 : -1;
                        win._enemyInfoNextWheelFrame = frame + 8;
                    }
                }

                if (delta) {
                    win._enemyInfoPage = (win._enemyInfoPage + delta + count) % count;
                    SoundManager.playCursor();
                    win.refresh();
                }
            }
        }

        return originalMapUpdate.apply(this, arguments);
    };

    const originalProcessMapTouch = Scene_Map.prototype.processMapTouch;
    Scene_Map.prototype.processMapTouch = function() {
        if (this._enemyPageTouchFrame) return;
        return originalProcessMapTouch.apply(this, arguments);
    };

    const originalTriggerAction = Game_Player.prototype.triggerAction;
    Game_Player.prototype.triggerAction = function() {
        const scene = SceneManager._scene;
        if (scene instanceof Scene_Map && scene._enemyPageTouchFrame) {
            return false;
        }
        return originalTriggerAction.apply(this, arguments);
    };    

    // 共通ファイルは通常セーブと分離。
    // 2枠を交互に書きます。
    let shared = empty();
    let pending = empty();
    let generation = 0;
    let slot = -1;
    let loadPromise = null;

    let loaded = false;
    let notice = '';
    let readWarning = '';
    let queue = Promise.resolve();

    const enqueue = task => {
        const result = queue.then(task);
        queue = result.catch(() => {});
        return result;
    };

    function checksum(text) {
        let n = 2166136261;

        for (let i = 0; i < text.length; i++) {
            n = Math.imul(
                n ^ text.charCodeAt(i),
                16777619
            );
        }

        return (n >>> 0).toString(16);
    }

    function pack(data, gen) {
        const payload = JSON.stringify(data);

        return {
            version: 1,
            generation: gen,
            payload,
            checksum: checksum(gen + ':' + payload)
        };
    }

    function unpack(raw) {
        if (raw && raw.version > 1) {
            throw new Error('新しいバージョンの図鑑記録です');
        }

        if (
            !raw ||
            raw.version !== 1 ||
            !Number.isSafeInteger(raw.generation) ||
            raw.generation < 0 ||
            typeof raw.payload !== 'string' ||
            raw.checksum !== checksum(
                raw.generation + ':' + raw.payload
            )
        ) {
            throw new Error('図鑑記録を検証できません');
        }

        return {
            generation: raw.generation,
            data: normalize(JSON.parse(raw.payload))
        };
    }

    async function loadShared() {
        if (!loadPromise) {
            loadPromise = (async () => {
                const good = [];
                const bad = [];

                for (let i = 0; i < 2; i++) {
                    try {
                        if (
                            await StorageManager.exists(
                                cfg.key + '_' + i
                            )
                        ) {
                            good.push({
                                ...unpack(
                                    await StorageManager.loadObject(
                                        cfg.key + '_' + i
                                    )
                                ),
                                slot: i
                            });
                        }
                    } catch (error) {
                        bad.push(error);
                    }
                }

                if (
                    bad.some(e =>
                        String(e.message).includes(
                            '新しいバージョン'
                        )
                    ) ||
                    (!good.length && bad.length)
                ) {
                    throw new Error(
                        '共通記録を読み込めません。既存記録の上書きを停止しました。'
                    );
                }

                if (good.length) {
                    good.sort(
                        (a, b) => b.generation - a.generation
                    );

                    shared = good[0].data;
                    generation = good[0].generation;
                    slot = good[0].slot;
                }

                if (bad.length) {
                    readWarning =
                        'Using backup shared record. Please save again.';
                }

                loaded = true;
            })().catch(error => {
                notice =
                    'Failed to load shared record: showing this playthrough only';

                console.error(
                    '[EnemyEncyclopediaMZ]',
                    error
                );

                throw error;
            });
        }

        return loadPromise;
    }

    async function writeShared(data) {
        const nextSlot = slot === 0 ? 1 : 0;

        await StorageManager.saveObject(
            cfg.key + '_' + nextSlot,
            pack(data, generation + 1)
        );

        generation++;
        slot = nextSlot;
        shared = data;
        notice = '';
        readWarning = '';
    }

    const saveGame = DataManager.saveGame;

    DataManager.saveGame = function(savefileId) {
        const snapshot = copy(capture());
        const saved = saveGame.apply(this, arguments);

        return Promise.resolve(saved).then(async result => {
            if (result === false) return result;

            await enqueue(async () => {
                pending = merge(pending, snapshot);

                try {
                    await loadShared();
                    await writeShared(
                        merge(shared, pending)
                    );
                    pending = empty();
                } catch (error) {
                    if (loaded) {
                        notice =
                            'Failed to save shared record: please save again';
                    }

                    console.error(
                        '[EnemyEncyclopediaMZ] 通常セーブは成功、共通記録は未更新',
                        error
                    );
                }
            });

            return result;
        });
    };

    function viewData() {
        return merge(
            merge(shared, pending),
            capture()
        );
    }

    function variantUnlocked(id, data) {
        return (
            id === representative(cfg.enemy) &&
            !!data.switches[id + ':' + cfg.sw]
        );
    }

    function bookMessage(id, tag, data, after) {
        const isVariant =
            id === representative(cfg.enemy);

        const switchValue = sid =>
            isVariant && sid === cfg.sw
                ? after
                : !!data.switches[id + ':' + sid];

        return message(
            id,
            tag,
            level(data.levels[id]),
            switchValue,
            isVariant ? cfg.sw : 177,
            false
        );
    }

    function noteValue(id, name) {
        const m = String(
            $dataEnemies[id].note || ''
        ).match(
            new RegExp(
                '<' + name + '\\s*:\\s*([^>]+)>',
                'i'
            )
        );

        return m ? m[1].trim() : '';
    }

    // 制御文字を保持して折り返し、
    // 画面の高さでページを分割します。
    class BookText extends Window_Base {
        resetFontSettings() {
            super.resetFontSettings();
            this.contents.fontSize = cfg.font;
        }

        layout(
            text,
            maxW = this.innerWidth - 12,
            maxH = this.innerHeight - 8
        ) {
            text = this.convertEscapeCharacters(
                String(text)
            ).replace(/\r/g, '');

            let size = cfg.font;
            let color = ColorManager.normalColor();
            let underline = false;

            let line = [];
            let width = 0;
            let height = 0;
            let page = [];
            let y = 0;

            const pages = [];

            const flushLine = () => {
                const h = Math.max(height, size + 8);

                if (y + h > maxH && page.length) {
                    pages.push(page);
                    page = [];
                    y = 0;
                }

                page.push({
                    runs: line,
                    y,
                    height: h
                });

                y += h;
                line = [];
                width = 0;
                height = 0;
            };

            const add = (textValue, icon = null) => {
                this.contents.fontSize = size;

                const w = icon === null
                    ? this.textWidth(textValue)
                    : ImageManager.iconWidth + 4;

                if (width + w > maxW && line.length) {
                    flushLine();
                }

                line.push({
                    text: textValue,
                    icon,
                    x: width,
                    size,
                    color,
                    underline,
                    width: w
                });

                width += w;

                height = Math.max(
                    height,
                    icon === null
                        ? size + 8
                        : ImageManager.iconHeight + 4
                );
            };

            const walk = str => {
                for (let i = 0; i < str.length;) {
                    const ch = str[i];

                    if (ch === '\n') {
                        flushLine();
                        i++;
                        continue;
                    }

                    if (ch === '\f') {
                        if (line.length) flushLine();
                        if (page.length) pages.push(page);

                        page = [];
                        y = 0;
                        i++;
                        continue;
                    }

                    if (ch === '\x1b') {
                        const m = str.slice(i).match(
                            /^\x1b(FS|I|C)\[(\d+)\]/i
                        );

                        if (m) {
                            const code = m[1].toUpperCase();
                            const value = Number(m[2]);

                            if (code === 'FS') {
                                size = Math.max(
                                    12,
                                    Math.min(64, value)
                                );
                            }

                            if (code === 'C') {
                                color = ColorManager.textColor(
                                    value
                                );
                            }

                            if (code === 'I') {
                                add('', value);
                            }

                            i += m[0].length;
                            continue;
                        }

                        const ul = str.slice(i).match(
                            /^\x1bUL\[([^\]]*)\]/i
                        );

                        if (ul) {
                            const old = underline;
                            underline = true;
                            walk(ul[1]);
                            underline = old;
                            i += ul[0].length;
                            continue;
                        }

                        if (
                            str[i + 1] === '{' ||
                            str[i + 1] === '}'
                        ) {
                            size = Math.max(
                                12,
                                Math.min(
                                    64,
                                    size + (
                                        str[i + 1] === '{'
                                            ? 12
                                            : -12
                                    )
                                )
                            );

                            i += 2;
                            continue;
                        }

                        add('\\');
                        i++;
                        continue;
                    }

                    const char = String.fromCodePoint(
                        str.codePointAt(i)
                    );

                    add(char);
                    i += char.length;
                }
            };

            walk(text);

            if (line.length || !page.length) {
                flushLine();
            }

            if (page.length) {
                pages.push(page);
            }

            this.resetFontSettings();
            return pages;
        }

        showPage(
            page,
            offsetX = 0,
            offsetY = 0,
            clear = true
        ) {
            if (clear) {
                this.contents.clear();
            }

            for (const row of page || []) {
                for (const run of row.runs) {
                    const x = run.x + 6 + offsetX;
                    const y = row.y + 4 + offsetY;

                    if (run.icon !== null) {
                        this.drawIcon(
                            run.icon,
                            x,
                            y + Math.floor(
                                (
                                    row.height -
                                    ImageManager.iconHeight
                                ) / 2
                            )
                        );
                    } else {
                        this.contents.fontSize = run.size;
                        this.changeTextColor(run.color);

                        this.contents.drawText(
                            run.text,
                            x,
                            y,
                            run.width + 4,
                            row.height,
                            'left'
                        );

                        if (run.underline) {
                            this.contents.fillRect(
                                x,
                                y + row.height - 5,
                                run.width,
                                1,
                                run.color
                            );
                        }
                    }
                }
            }

            this.resetFontSettings();
        }
    }

    class BookList extends Window_Selectable {
        initialize(rect) {
            super.initialize(rect);
            this._ids = [];
            this._data = empty();
        }

        // マウスを重ねただけでは選択を変更しない。
        // クリック・タッチしたときだけ選択する。
        onTouchSelect(trigger) {
            if (trigger) {
                super.onTouchSelect(trigger);
            }
        }        

        setData(list, data) {
            this._ids = list;
            this._data = data;
            this.refresh();
        }

        maxItems() {
            return this._ids ? this._ids.length : 0;
        }

        itemHeight() {
            return 40;
        }

        enemyId() {
            return this._ids[this.index()] || 0;
        }

        drawItem(index) {
            const id = this._ids[index];
            const rect = this.itemLineRect(index);
            const known =
                level(this._data.levels[id]) >= cfg.threshold;

            this.contents.fontSize = 20;
            this.changeTextColor(
                ColorManager.normalColor()
            );
            this.changePaintOpacity(known);

            this.drawText(
                known
                    ? $dataEnemies[id].name
                    : '？？？',
                rect.x,
                rect.y,
                rect.width
            );

            this.changePaintOpacity(true);
            this.resetFontSettings();
        }
    }

    class Scene_EnemyEncyclopedia extends Scene_MenuBase {
        needsCancelButton() {
            return false;
        }

        create() {
            super.create();

            this._ready = false;
            this._id = -1;
            this._after = false;
            this._page = 0;
            this._faceToken = 0;

            const w = Graphics.boxWidth;
            const h = Graphics.boxHeight;
            const left = Math.min(
                230,
                Math.floor(w * 0.29)
            );

            this._top = new Window_Base(
                new Rectangle(0, 0, w, 64)
            );

            this._list = new BookList(
                new Rectangle(
                    0,
                    64,
                    left,
                    h - 136
                )
            );

            // 上段：顔画像・名前・調査段階・基本情報
            this._head = new BookText(
                new Rectangle(
                    left,
                    64,
                    w - left,
                    240
                )
            );

            // 下段：SRPG_LEFT_MESSAGE
            this._body = new BookText(
                new Rectangle(
                    left,
                    304,
                    w - left,
                    h - 376
                )
            );
            this._footer = new Window_Base(
                new Rectangle(
                    0,
                    h - 72,
                    w,
                    72
                )
            );

            for (
                const win of [
                    this._top,
                    this._list,
                    this._head,
                    this._body,
                    this._footer
                ]
            ) {
                this.addWindow(win);
            }

            this._list.setHandler(
                'cancel',
                this.popScene.bind(this)
            );

            this._list.setHandler('ok', () => {
                if (this._id !== this._list.enemyId()) {
                    // 別の敵を選んだ場合は、その敵の最初のページ。
                    this.refreshEnemy();
                } else {
                    // 現在表示している敵を押した場合は、次のページ。
                    this.turnPage(1);
                }

                this._list.activate();
            });

            this.drawTop('Loading shared record...');

            loadShared().catch(() => {}).then(() => {
                if (this._disposed) return;

                this._data = viewData();
                this._list.setData(ids(), this._data);

                this._list.select(
                    this._list.maxItems() ? 0 : -1
                );

                this._list.activate();
                this._ready = true;

                this.drawTop();
                this.refreshEnemy();
            });
        }

        drawTop(loading) {
            this._top.contents.clear();
            this._top.contents.fontSize = 22;

            this._top.drawText(
                cfg.menu,
                4,
                0,
                160
            );

            this._top.contents.fontSize = 16;

            this._top.drawText(
                loading ||
                notice ||
                readWarning ||
                'Up/Down: Select  Left/Right: Page  Shift: Switch Form',
                170,
                0,
                this._top.innerWidth - 174
            );
        }

        refreshEnemy() {
            this._id = this._list.enemyId();
            this._after = false;
            this._page = 0;
            this.refreshContent();
        }

        refreshContent() {
            const id = this._id;
            const head = this._head;
            const token = ++this._faceToken;

            head.contents.clear();
            head.resetFontSettings();

            this._summaryPages = [];
            this._pages = [];
            this._labels = [];

            if (!id || level(this._data.levels[id]) < cfg.threshold) {
                head.drawText(
                    id ? '???' : 'No enemies listed',
                    6,
                    0,
                    head.innerWidth - 12
                );

                const text = id
                    ? 'Progress your research to register this entry.'
                    : 'Please check the listed enemy IDs.';

                this._pages = this._body.layout(text);
                this._labels = this._pages.map(() => 'Unregistered');
                this._pageCount = this._pages.length;
                this.showPage();
                return;
            }

            // 顔画像
            let faceName =
                noteValue(id, 'face') ||
                noteValue(id, 'faceName');

            let faceIndex = num(
                noteValue(id, 'faceIndex'),
                0,
                0,
                7
            );

            if (
                this._after &&
                id === representative(cfg.enemy)
            ) {
                faceName = cfg.face || faceName;
                faceIndex = cfg.faceIndex;
            }

            if (faceName) {
                const bitmap = ImageManager.loadFace(
                    faceName
                );

                bitmap.addLoadListener(() => {
                    if (
                        this._disposed ||
                        token !== this._faceToken ||
                        !head.contents
                    ) {
                        return;
                    }

                    const pw = ImageManager.faceWidth;
                    const ph = ImageManager.faceHeight;

                    head.contents.blt(
                        bitmap,
                        (faceIndex % 4) * pw,
                        Math.floor(faceIndex / 4) * ph,
                        pw,
                        ph,
                        4,
                        4
                    );
                });
            } else {
                head.drawText(
                    'No Image',
                    4,
                    50,
                    144
                );
            }

            // 敵35の形態名は顔画像の下に表示
            if (id === representative(cfg.enemy)) {
                head.contents.fontSize = 18;

                head.drawText(
                    this._after
                        ? cfg.after
                        : cfg.before,
                    4,
                    152,
                    144,
                    'center'
                );
            }

            // 名前と調査段階を横並びに表示
            const x = 160;
            const availableWidth = head.innerWidth - x;
            const gap = 12;

            const researchText =
                'Research Lv: ' +
                level(this._data.levels[id]) +
                '/10';

            head.contents.fontSize = 18;

            const researchWidth = Math.ceil(
                head.textWidth(researchText)
            ) + 4;

            const nameWidth = Math.max(
                1,
                availableWidth - researchWidth - gap
            );

            const enemyName = $dataEnemies[id].name;

            head.contents.fontSize = 24;

            const actualNameWidth = Math.min(
                Math.ceil(head.textWidth(enemyName)),
                nameWidth
            );

            head.drawText(
                enemyName,
                x,
                0,
                nameWidth
            );

            head.contents.fontSize = 18;

            head.drawText(
                researchText,
                x + actualNameWidth + gap,
                0,
                researchWidth
            );

            // 上段：SRPG_MESSAGE
            const summaryText = bookMessage(
                id,
                'SRPG_MESSAGE',
                this._data,
                this._after
            );

            this._summaryPages = head.layout(
                summaryText || 'No description registered.',
                head.innerWidth - x - 12,
                head.innerHeight - 48
            );

            // 下段：SRPG_LEFT_MESSAGE
            // 下段：通常の詳細に続けて、_2、_3…を番号順に表示する。
            const tags = ['SRPG_LEFT_MESSAGE', ...extraLeftTags(id)];

            for (const tag of tags) {
                let text = bookMessage(id, tag, this._data, this._after);

                // 現在の形態に本文がない追加ページは表示しない。
                if (!text && tag !== 'SRPG_LEFT_MESSAGE') continue;

                // 既存仕様：「個別情報」の見出しの前で改ページする。
                text = text.replace(
                    /[ \t\r\n]*((?:\\FS\[\d+\][ \t]*)?\\UL\[(?:個別情報|Individual Info)\])/g,
                    '\f$1'
                );

                const pages = this._body.layout(
                    text || 'No description registered.'
                );

                this._pages.push(...pages);
                this._labels.push(...pages.map(() => 'Details'));
            }

            // 上段が長文の場合も、切り捨てずにページ化。
            this._pageCount = Math.max(
                this._summaryPages.length,
                this._pages.length
            );

            this.showPage();
        }

        showPage() {

            // IconDescription用の判定情報を初期化
            this._head.clearIconMap?.();
            this._body.clearIconMap?.();

            // 表示中のアイコン説明を消去
            SceneManager.removeIconCaption?.();

            const pageCount = Math.max(
                1,
                this._pageCount || this._pages.length
            );

            this._page = Math.max(
                0,
                Math.min(
                    this._page,
                    pageCount - 1
                )
            );

            // 下段の表示ページ
            const detailIndex = Math.min(
                this._page,
                this._pages.length - 1
            );

            this._body.showPage(
                this._pages[detailIndex]
            );

            // 上段の説明部分だけを描画し直す。
            // 顔画像・名前・調査段階は消さない。
            const summaryPages = this._summaryPages || [];
            let summaryIndex = 0;

            if (summaryPages.length > 0) {
                summaryIndex = Math.min(
                    this._page,
                    summaryPages.length - 1
                );

                this._head.contents.clearRect(
                    160,
                    40,
                    this._head.innerWidth - 160,
                    this._head.innerHeight - 40
                );

                this._head.showPage(
                    summaryPages[summaryIndex],
                    160,
                    40,
                    false
                );
            }

            // 操作ボタン
            const footer = this._footer;

            footer.contents.clear();
            footer.contents.fontSize = 18;

            this._buttons = [
                'Prev Page',
                'Next Page',
                'Switch Form',
                'Back'
            ];

            const width = Math.floor(
                footer.innerWidth / 4
            );

            for (let i = 0; i < 4; i++) {
                const enabled =
                    i !== 2 || this.canToggle();

                footer.changePaintOpacity(enabled);

                footer.contents.fillRect(
                    i * width + 4,
                    0,
                    width - 8,
                    26,
                    'rgba(100,140,180,0.25)'
                );

                footer.drawText(
                    this._buttons[i],
                    i * width,
                    -4,
                    width,
                    'center'
                );
            }

            footer.changePaintOpacity(true);
            footer.contents.fontSize = 14;

            const pageText = summaryPages.length > 0
                ? (
                    'Top ' +
                    (summaryIndex + 1) +
                    '/' +
                    summaryPages.length +
                    '    Bottom ' +
                    (detailIndex + 1) +
                    '/' +
                    this._pages.length
                )
                : (
                    'Unregistered  ' +
                    (detailIndex + 1) +
                    '/' +
                    this._pages.length
                );

            footer.drawText(
                pageText,
                0,
                23,
                footer.innerWidth,
                'center'
            );
        }

        canToggle() {
            return (
                this._id > 0 &&
                level(this._data.levels[this._id]) >=
                    cfg.threshold &&
                variantUnlocked(this._id, this._data)
            );
        }

        turnPage(delta) {
            const pageCount =
                this._pageCount || this._pages.length;

            if (pageCount < 2) return;

            this._page = (
                this._page +
                delta +
                pageCount
            ) % pageCount;

            SoundManager.playCursor();
            this.showPage();
        }

        toggle() {
            if (!this.canToggle()) {
                SoundManager.playBuzzer();
                return;
            }

            this._after = !this._after;
            this._page = 0;

            SoundManager.playCursor();
            this.refreshContent();
        }

        update() {
            super.update();

            if (!this._ready || !this.isActive()) {
                return;
            }

            if (this._id !== this._list.enemyId()) {
                this.refreshEnemy();
            }

            if (Input.isRepeated('left')) {
                this.turnPage(-1);
            }

            if (Input.isRepeated('right')) {
                this.turnPage(1);
            }

            if (Input.isTriggered('shift')) {
                this.toggle();
            }

            if (TouchInput.isTriggered()) {
                const f = this._footer;

                const point = f.worldTransform.applyInverse(
                    new Point(
                        TouchInput.x,
                        TouchInput.y
                    )
                );

                const x = point.x - f.padding;
                const y = point.y - f.padding;

                if (
                    x >= 0 &&
                    x < f.innerWidth &&
                    y >= 0 &&
                    y < 28
                ) {
                    const i = Math.floor(
                        x / (f.innerWidth / 4)
                    );

                    if (i === 0) this.turnPage(-1);
                    if (i === 1) this.turnPage(1);
                    if (i === 2) this.toggle();
                    if (i === 3) this.popScene();
                }
            }
        }

        terminate() {
            this._disposed = true;
            this._faceToken++;
            super.terminate();
        }
    }

    const makeCommands =
        Window_MenuCommand.prototype.makeCommandList;

    Window_MenuCommand.prototype.makeCommandList = function() {
        makeCommands.apply(this, arguments);

        const inSrpg =
            $gameSystem &&
            $gameSystem.isSRPGMode &&
            $gameSystem.isSRPGMode();

        if (
            (cfg.srpg || !inSrpg) &&
            this.findSymbol(SYMBOL) < 0
        ) {
            // いったん末尾に項目を作成。
            this.addCommand(
                cfg.menu,
                SYMBOL,
                true
            );

            // 作成した項目を取り出す。
            const command = this._list.pop();

            // オプションの位置を取得。
            const optionsIndex = this.findSymbol('options');

            if (optionsIndex >= 0) {
                // オプションの直前へ挿入。
                this._list.splice(
                    optionsIndex,
                    0,
                    command
                );
            } else {
                // オプションがない場合は末尾に表示。
                this._list.push(command);
            }
        }
    };

    const createCommandWindow =
        Scene_Menu.prototype.createCommandWindow;

    Scene_Menu.prototype.createCommandWindow = function() {
        createCommandWindow.apply(this, arguments);

        this._commandWindow.setHandler(
            SYMBOL,
            () => SceneManager.push(
                Scene_EnemyEncyclopedia
            )
        );
    };

    PluginManager.registerCommand(
        pluginName,
        'Open',
        () => {
            if (
                !$gameParty.inBattle() &&
                !$gameMessage.isBusy() &&
                (
                    SceneManager._scene instanceof Scene_Map ||
                    SceneManager._scene instanceof Scene_Menu
                )
            ) {
                SceneManager.push(
                    Scene_EnemyEncyclopedia
                );
            } else {
                SoundManager.playBuzzer();
            }
        }
    );

    const updateWaitMode =
        Game_Interpreter.prototype.updateWaitMode;

    Game_Interpreter.prototype.updateWaitMode = function() {
        if (
            this._waitMode === 'enemyEncyclopediaReset'
        ) {
            if (this._encyclopediaPending) {
                return true;
            }

            this._waitMode = '';
            return false;
        }

        return updateWaitMode.apply(this, arguments);
    };

    PluginManager.registerCommand(
        pluginName,
        'ResetSharedForTest',
        function(args) {
            if (
                !Utils.isOptionValid('test') ||
                args.Confirmation !== 'RESET'
            ) {
                return;
            }

            this._encyclopediaPending = true;
            this.setWaitMode('enemyEncyclopediaReset');

            enqueue(async () => {
                await loadShared();
                await writeShared(empty());

                pending = empty();
                $gameSystem[HISTORY] = empty();

                // 予備枠にも空の新版を保存。
                // 古い履歴が予備から復活しないようにします。
                await writeShared(empty());
            }).catch(error => {
                notice = 'Failed to initialize shared record';

                console.error(
                    '[EnemyEncyclopediaMZ]',
                    error
                );
            }).finally(() => {
                this._encyclopediaPending = false;
            });
        }
    );
})();