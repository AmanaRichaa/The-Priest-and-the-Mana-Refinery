/*:
 * @target MZ
 * @plugindesc SRPG用：指定座標の蓄積・部屋抽選・残りターン管理 v1.1.0
 *
 * @help
 * ■概要
 * 指定した15部屋の座標にアクターが停止すると変数17を加算します。
 * 同じ部屋に連続して停止しても加算されず、一度その座標を離れてから
 * 戻った場合に再び加算されます。
 *
 * 変数17が10になると演出後に部屋を重複なしで抽選します。
 * 抽選数は変数368（初回1）で管理され、抽選のたびに1ずつ増えます。
 * 抽選中の部屋はスイッチ21～35、残り数は変数241～255です。
 *
 * 敵ターン開始時に残り数を減らし、0になると部屋ごとの失敗スイッチ
 * （部屋1=202,203／以降11ずつ加算）をONにします。
 * 203,214,...,357がONの部屋は以後の抽選対象外です。
 *
 * 変数201～215を部屋1～15の敵IDとして参照できます。
 * 「抽選除外敵ID」に登録した敵がいる部屋は抽選されません。
 *
 * 「特殊0処理敵ID」に登録した敵の残り数が0になった場合は、
 * 通常の失敗・除外スイッチをONにせず、
 * 指定したコモンイベントを実行します。
 *
 * 複数の部屋が同時に0になった場合も、
 * コモンイベントを1件ずつ順番に実行して完了を待ちます。
 *
 * ■導入手順
 * 1. プラグイン管理で「部屋座標」を15個設定してください。
 *
 * 2. 戦闘開始時のイベントで
 *    「システム初期化」を実行してください。
 *
 * 3. アクターの移動・行動終了時イベントで
 *    「アクター停止座標を確認」を実行してください。
 *
 *    イベントIDを0にすると、このプラグインコマンドを
 *    実行したマップイベントを対象にします。
 *
 *    イベントID格納変数を指定した場合は、
 *    その変数に入っているイベントIDを使用します。
 *
 * 4. 毎敵ターン開始時に
 *    「敵ターン開始処理」を1回だけ実行してください。
 *
 * ■部屋と敵ID
 * 初期設定では、以下の変数を使用します。
 *
 * 部屋1 ＝ 変数201
 * 部屋2 ＝ 変数202
 * ...
 * 部屋15＝ 変数215
 *
 * それぞれの変数には、その部屋に配置されている敵IDを
 * 入れてください。
 *
 * ■抽選除外敵ID
 * 「抽選除外敵ID」に登録されている敵IDが部屋敵ID変数に
 * 入っている場合、その部屋は抽選候補から除外されます。
 *
 * 例：
 * 抽選除外敵IDに敵ID16を登録していて、
 * 変数203が16の場合、部屋3は抽選されません。
 *
 * ■特殊0処理
 * 「特殊0処理敵ID」に登録された敵の部屋が0になった場合、
 * 通常の失敗スイッチと抽選除外スイッチはONになりません。
 *
 * 代わりに、特殊0処理コモンイベントを実行します。
 *
 * 初期設定では、実行直前に以下を代入します。
 *
 * 変数379＝0になった部屋番号
 * 変数380＝その部屋の敵ID
 *
 * コモンイベント内では、変数380の敵IDに応じて、
 * ダメージ、ステート、文章、ピクチャなどを処理してください。
 *
 * ■複数同時発生
 * 複数の部屋が同じ敵ターンに0になった場合は、
 * 特殊処理を待ち行列に追加します。
 *
 * 1件目のコモンイベントが完了してから、
 * 次の部屋番号と敵IDを変数へ代入し、
 * もう一度コモンイベントを実行します。
 *
 * ■残り数の表示
 * 各部屋のマップイベントを、対応スイッチ21～35が
 * ONのページに切り替え、変数241～255を表示してください。
 *
 * スイッチは達成・失敗時にOFFになります。
 *
 * ■注意
 * 「アクター停止座標を確認」は、部屋以外へ移動した場合にも
 * 必ず実行してください。
 *
 * これによって「一度部屋から離れた」ことを記録します。
 *
 * 同じ敵IDを「抽選除外敵ID」と「特殊0処理敵ID」の両方に
 * 登録した場合、その部屋は通常抽選されないため、
 * このプラグインによる0到達も基本的には発生しません。
 *
 * @param RoomCoordinates
 * @text 部屋座標
 * @desc 部屋1～15の座標を登録します。部屋番号の重複は避けてください。
 * @type struct<RoomCoordinate>[]
 * @default []
 *
 * @param CounterVariableId
 * @text 蓄積値の変数
 * @type variable
 * @default 17
 *
 * @param DrawCountVariableId
 * @text 今回の抽選数の変数
 * @type variable
 * @default 368
 *
 * @param ElapsedVariableId
 * @text 経過ターン数の変数
 * @type variable
 * @default 369
 *
 * @param RemainVariableStart
 * @text 残り数変数の先頭
 * @desc 部屋1に対応する変数。部屋15まで連番で使用します。
 * @type variable
 * @default 241
 *
 * @param InitialRemain
 * @text 残り数の初期値
 * @type number
 * @min 1
 * @default 4
 *
 * @param CycleLimit
 * @text 抽選後の制限ターン
 * @type number
 * @min 1
 * @default 5
 *
 * @param RoomEnemyVariableStart
 * @text 部屋敵ID変数の先頭
 * @desc 部屋1の敵IDを格納する変数。部屋15まで連番で参照します。
 * @type variable
 * @default 201
 *
 * @param LotteryExcludedEnemyIds
 * @text 抽選除外敵ID
 * @desc ここに登録した敵IDがいる部屋を抽選候補から除外します。
 * @type number[]
 * @min 1
 * @default []
 *
 * @param SpecialZeroEnemyIds
 * @text 特殊0処理敵ID
 * @desc 残り数0で通常スイッチをONにせず、特殊コモンを実行する敵IDです。
 * @type number[]
 * @min 1
 * @default []
 *
 * @param SpecialZeroCommonEventId
 * @text 特殊0処理コモン
 * @desc 特殊対象が0になったときに実行します。0なら実行しません。
 * @type common_event
 * @default 315
 *
 * @param SpecialRoomVariableId
 * @text 特殊処理・部屋番号変数
 * @desc 特殊コモン実行前に部屋番号を代入します。0なら代入しません。
 * @type variable
 * @default 379
 *
 * @param SpecialEnemyVariableId
 * @text 特殊処理・敵ID変数
 * @desc 特殊コモン実行前に敵IDを代入します。0なら代入しません。
 * @type variable
 * @default 380
 *
 * @param PictureId
 * @text ピクチャ番号
 * @type number
 * @min 1
 * @default 38
 *
 * @param GaugePictureFormat
 * @text 通常画像名
 * @desc %1が変数17の値に置換されます。拡張子は不要です。
 * @type string
 * @default UI/gauge/gauge_%1
 *
 * @param TriggerPictureName
 * @text 10到達時の点滅画像
 * @desc 空欄の場合は通常画像の値10を使用します。拡張子は不要です。
 * @type file
 * @dir img/pictures
 * @default
 *
 * @param FlashInterval
 * @text 点滅間隔
 * @desc 1回の表示・非表示に使用するフレーム数です。
 * @type number
 * @min 1
 * @default 60
 *
 * @param FlashCount
 * @text 点滅回数
 * @type number
 * @min 1
 * @default 3
 *
 * @param TriggerSe
 * @text 10到達時のSE
 * @type file
 * @dir audio/se
 * @default Siren
 *
 * @param SeVolume
 * @text SE音量
 * @type number
 * @min 0
 * @max 100
 * @default 50
 *
 * @param SePitch
 * @text SEピッチ
 * @type number
 * @min 50
 * @max 150
 * @default 80
 *
 * @param SePan
 * @text SE位相
 * @type number
 * @min -100
 * @max 100
 * @default 0
 *
 * @command InitializeSystem
 * @text システム初期化
 * @desc 戦闘開始時に実行します。抽選数を1、蓄積値などを0にします。
 *
 * @command CheckActorPosition
 * @text アクター停止座標を確認
 * @desc アクターの移動・行動終了時に実行してください。
 *
 * @arg EventId
 * @text アクターのイベントID
 * @desc 0なら、このプラグインコマンドを実行したイベントを使用します。
 * @type number
 * @min 0
 * @default 0
 *
 * @arg EventIdVariable
 * @text イベントID格納変数
 * @desc 指定した場合はこちらを優先します。使用しない場合は0。
 * @type variable
 * @default 0
 *
 * @command EnemyTurnStart
 * @text 敵ターン開始処理
 * @desc 毎敵ターン開始時に1回だけ実行してください。
 *
 * @command ApplyRoomPause
 * @text 部屋の停止状態を反映
 * @desc 停止スイッチがONの部屋を、今回の抽選からペナルティなしで解除します。
 * 
 * @command RefreshPicture
 * @text ピクチャ38を更新
 * @desc 現在の蓄積値に対応した画像へ更新します。
 */

/*~struct~RoomCoordinate:
 * @param RoomId
 * @text 部屋番号
 * @type number
 * @min 1
 * @max 15
 * @default 1
 *
 * @param X
 * @text X座標
 * @type number
 * @min 0
 * @default 0
 *
 * @param Y
 * @text Y座標
 * @type number
 * @min 0
 * @default 0
 */

(() => {
    "use strict";

    const pluginName =
        document.currentScript.src.match(
            /([^/]+)\.js$/
        )[1];

    const p =
        PluginManager.parameters(
            pluginName
        );

    /*
     * プラグインパラメータの敵ID配列を
     * 数値配列として読み込みます。
     */
    const parseNumberArray = value => {
        try {
            return JSON.parse(
                value || "[]"
            )
                .map(Number)
                .filter(id => {
                    return (
                        Number.isInteger(id) &&
                        id > 0
                    );
                });
        } catch (e) {
            console.error(
                `[${pluginName}] ` +
                "敵IDリストの読み込みに失敗しました。",
                e
            );

            return [];
        }
    };

    const CFG = {
        counterVar: Number(
            p.CounterVariableId || 17
        ),

        drawCountVar: Number(
            p.DrawCountVariableId || 368
        ),

        elapsedVar: Number(
            p.ElapsedVariableId || 369
        ),

        remainStart: Number(
            p.RemainVariableStart || 241
        ),

        initialRemain: Number(
            p.InitialRemain || 4
        ),

        cycleLimit: Number(
            p.CycleLimit || 5
        ),

        roomEnemyVarStart: Number(
            p.RoomEnemyVariableStart || 201
        ),

        lotteryExcludedEnemyIds:
            new Set(
                parseNumberArray(
                    p.LotteryExcludedEnemyIds
                )
            ),

        specialZeroEnemyIds:
            new Set(
                parseNumberArray(
                    p.SpecialZeroEnemyIds
                )
            ),

        specialZeroCommonEventId:
            p.SpecialZeroCommonEventId !== undefined
                ? Number(
                    p.SpecialZeroCommonEventId
                )
                : 315,

        specialRoomVar:
            p.SpecialRoomVariableId !== undefined
                ? Number(
                    p.SpecialRoomVariableId
                )
                : 379,

        specialEnemyVar:
            p.SpecialEnemyVariableId !== undefined
                ? Number(
                    p.SpecialEnemyVariableId
                )
                : 380,

        pictureId: Number(
            p.PictureId || 38
        ),

        gaugeFormat: String(
            p.GaugePictureFormat ||
            "UI/gauge/gauge_%1"
        ),

        triggerPicture: String(
            p.TriggerPictureName || ""
        ),

        flashInterval: Number(
            p.FlashInterval || 8
        ),

        flashCount: Number(
            p.FlashCount || 3
        ),

        seName: String(
            p.TriggerSe || ""
        ),

        seVolume: Number(
            p.SeVolume || 90
        ),

        sePitch: Number(
            p.SePitch || 100
        ),

        sePan: Number(
            p.SePan || 0
        )
    };

    /*
     * 部屋座標を読み込みます。
     */
    const parseRooms = () => {
        try {
            const source = JSON.parse(
                p.RoomCoordinates || "[]"
            );

            return source
                .map(text => {
                    const data =
                        JSON.parse(text);

                    return {
                        id: Number(
                            data.RoomId || 0
                        ),

                        x: Number(
                            data.X || 0
                        ),

                        y: Number(
                            data.Y || 0
                        )
                    };
                })
                .filter(room => {
                    return (
                        room.id >= 1 &&
                        room.id <= 15
                    );
                });
        } catch (e) {
            console.error(
                `[${pluginName}] ` +
                "部屋座標の読み込みに失敗しました。",
                e
            );

            return [];
        }
    };

    const ROOMS = parseRooms();

    /*
     * 部屋1～15に対応する抽選中スイッチです。
     * 部屋1＝21、部屋15＝35
     */
    const activeSwitchId = roomId => {
        return 20 + roomId;
    };

    /*
     * 部屋1～15の存在スイッチです。
     * 部屋1＝161、部屋15＝175
     */
    const existenceSwitchId = roomId => {
        return 160 + roomId;
    };

    /*
     * 部屋1～15の残り数変数です。
     * 初期設定では部屋1＝241、部屋15＝255
     */
    const remainVariableId = roomId => {
        return (
            CFG.remainStart +
            roomId -
            1
        );
    };

    /*
     * 部屋に設定されている敵IDを取得します。
     * 初期設定では部屋1＝変数201、
     * 部屋15＝変数215です。
     */
    const enemyIdForRoom = roomId => {
        if (
            roomId < 1 ||
            roomId > 15
        ) {
            return 0;
        }

        return Number(
            $gameVariables.value(
                CFG.roomEnemyVarStart +
                roomId -
                1
            )
        ) || 0;
    };

    /*
     * 通常の失敗結果スイッチです。
     *
     * 部屋1＝202
     * 部屋2＝213
     * 部屋3＝224
     * 以降11ずつ増加
     */
    const resultSwitchA = roomId => {
        return (
            202 +
            (roomId - 1) * 11
        );
    };

    /*
     * 通常の抽選除外スイッチです。
     *
     * 部屋1＝203
     * 部屋2＝214
     * 部屋3＝225
     * 以降11ずつ増加
     */
    const exclusionSwitchId = roomId => {
        return (
            203 +
            (roomId - 1) * 11
        );
    };

    const gaugeName = value => {
        return CFG.gaugeFormat.replace(
            /%1/g,
            String(value)
        );
    };

    /*
     * セーブデータ用の状態を準備します。
     */
    const ensureState = () => {
        if (
            !$gameSystem
                ._srpgRoomLotteryState
        ) {
            $gameSystem
                ._srpgRoomLotteryState = {
                    actorRooms: {},
                    lotteryActive: false,
                    effectRunning: false
                };
        }

        return $gameSystem
            ._srpgRoomLotteryState;
    };

    /*
     * 現在表示中のピクチャ位置などを保ったまま、
     * 画像だけを更新します。
     */
    const showPicturePreservingPosition = (
        name,
        opacity = 255
    ) => {
        if (!name) {
            return;
        }

        const old =
            $gameScreen.picture(
                CFG.pictureId
            );

        if (old) {
            $gameScreen.showPicture(
                CFG.pictureId,
                name,
                old.origin(),
                old.x(),
                old.y(),
                old.scaleX(),
                old.scaleY(),
                opacity,
                old.blendMode()
            );
        } else {
            $gameScreen.showPicture(
                CFG.pictureId,
                name,
                0,
                0,
                0,
                100,
                100,
                opacity,
                0
            );
        }
    };

    const setPictureOpacity = opacity => {
        const picture =
            $gameScreen.picture(
                CFG.pictureId
            );

        if (!picture) {
            return;
        }

        $gameScreen.movePicture(
            CFG.pictureId,
            picture.origin(),
            picture.x(),
            picture.y(),
            picture.scaleX(),
            picture.scaleY(),
            opacity,
            picture.blendMode(),
            0,
            0
        );
    };

    const refreshPicture = () => {
        const value = Math.max(
            0,
            Math.min(
                10,
                $gameVariables.value(
                    CFG.counterVar
                )
            )
        );

        showPicturePreservingPosition(
            gaugeName(value),
            255
        );
    };

    /*
     * 存在スイッチがONになっている
     * 部屋番号を取得します。
     */
    const existingRooms = () => {
        const result = [];

        for (
            let id = 1;
            id <= 15;
            id++
        ) {
            if (
                $gameSwitches.value(
                    existenceSwitchId(id)
                )
            ) {
                result.push(id);
            }
        }

        return result;
    };

    /*
     * 現在抽選可能な部屋を取得します。
     *
     * 次の部屋は除外されます。
     *
     * ・通常の抽選除外スイッチがON
     * ・配置されている敵IDが抽選除外対象
     */
    const availableRooms = () => {
        return existingRooms().filter(id => {
            // 停止中の部屋は抽選しない
            if (isRoomPaused(id)) {
                return false;
            }

            // 通常の失敗による抽選除外
            if (
                $gameSwitches.value(
                    exclusionSwitchId(id)
                )
            ) {
                return false;
            }

            // 設定された敵IDによる抽選除外
            const enemyId = enemyIdForRoom(id);

            if (
                CFG.lotteryExcludedEnemyIds.has(
                    enemyId
                )
            ) {
                return false;
            }

            return true;
        });
    };

    /*
     * 配列の内容をランダムに並べ替えます。
     */
    const shuffle = array => {
        for (
            let i = array.length - 1;
            i > 0;
            i--
        ) {
            const j =
                Math.randomInt(i + 1);

            [
                array[i],
                array[j]
            ] = [
                array[j],
                array[i]
            ];
        }

        return array;
    };

    /*
     * 現在の抽選サイクルを終了します。
     */
    const finishCycle = () => {
        const state = ensureState();

        state.lotteryActive = false;
        state.effectRunning = false;

        $gameVariables.setValue(
            CFG.counterVar,
            0
        );

        $gameVariables.setValue(
            CFG.elapsedVar,
            0
        );

        for (
            let id = 1;
            id <= 15;
            id++
        ) {
            $gameSwitches.setValue(
                activeSwitchId(id),
                false
            );

            $gameVariables.setValue(
                remainVariableId(id),
                0
            );
        }

        refreshPicture();
    };

    /*
     * 抽選中スイッチ21～35が
     * すべてOFFか確認します。
     */
    const allSelectedRoomsOff = () => {
        for (
            let id = 1;
            id <= 15;
            id++
        ) {
            if (
                $gameSwitches.value(
                    activeSwitchId(id)
                )
            ) {
                return false;
            }
        }

        return true;
    };

    // =========================================================================
    // 部屋の停止・終了中判定
    // 停止スイッチ、対応スイッチA・BのどれかがONなら停止扱い
    // =========================================================================
    const isRoomPaused = roomId => {
        return (
            $gameSwitches.value(
                210 + (roomId - 1) * 11
            ) ||
            $gameSwitches.value(
                resultSwitchA(roomId)
            ) ||
            $gameSwitches.value(
                exclusionSwitchId(roomId)
            )
        );
    };

    // =========================================================================
    // 停止中の部屋を、今回の抽選からペナルティなしで解除
    // 戻り値：この処理で抽選サイクルが終了した場合はtrue
    // =========================================================================
    const applyRoomPause = () => {
        const state = ensureState();

        for (let id = 1; id <= 15; id++) {
            if (
                !isRoomPaused(id) ||
                !$gameSwitches.value(activeSwitchId(id))
            ) {
                continue;
            }

            // 先に抽選中フラグを解除する
            $gameSwitches.setValue(
                activeSwitchId(id),
                false
            );

            // 減算処理を通さず、表示用の残り数を0にする
            // 失敗スイッチ・特殊0処理は実行しない
            $gameVariables.setValue(
                remainVariableId(id),
                0
            );
        }

        if (
            state.lotteryActive &&
            allSelectedRoomsOff()
        ) {
            finishCycle();
            return true;
        }

        return false;
    };    

    /*
     * 部屋を抽選します。
     */
    const runLottery = () => {
        const state = ensureState();

        const existing =
            existingRooms();

        const candidates = shuffle(
            availableRooms().slice()
        );

        // 候補が0なら、次回の抽選数を増やさず終了
        // 蓄積値と抽選状態は通常の終了処理で初期化する
        if (candidates.length === 0) {
            finishCycle();
            return;
        }        

        const requested = Math.max(
            1,
            $gameVariables.value(
                CFG.drawCountVar
            ) || 1
        );

        const count = Math.min(
            requested,
            candidates.length
        );

        const selected =
            candidates.slice(
                0,
                count
            );

        /*
         * 前回の抽選状態をリセットします。
         */
        for (
            let id = 1;
            id <= 15;
            id++
        ) {
            $gameSwitches.setValue(
                activeSwitchId(id),
                false
            );

            $gameVariables.setValue(
                remainVariableId(id),
                0
            );
        }

        /*
         * 今回選ばれた部屋を有効化します。
         */
        for (const id of selected) {
            $gameSwitches.setValue(
                activeSwitchId(id),
                true
            );

            $gameVariables.setValue(
                remainVariableId(id),
                CFG.initialRemain
            );
        }

        const cap = Math.max(
            1,
            existing.length
        );

        /*
         * 次回の抽選数を1増加します。
         */
        $gameVariables.setValue(
            CFG.drawCountVar,
            Math.min(
                requested + 1,
                cap
            )
        );

        $gameVariables.setValue(
            CFG.elapsedVar,
            0
        );

        // 抽選確定時点の各アクターの現在地を記録
        snapshotActorRooms();

        state.lotteryActive =
            selected.length > 0;

        state.effectRunning = false;

        /*
         * 候補が1つもなかった場合は、
         * そのまま抽選サイクルを終了します。
         */
        if (selected.length === 0) {
            finishCycle();
        }
    };

    /*
     * 変数17が10になった際の
     * 点滅演出を開始します。
     */
    const startTriggerEffect = (
        interpreter
    ) => {
        const state = ensureState();

        if (
            state.effectRunning ||
            state.lotteryActive
        ) {
            return;
        }

        // 抽選候補がない場合は点滅・SEを開始しない
        if (availableRooms().length === 0) {
            finishCycle();
            return;
        }        

        state.effectRunning = true;

        const name =
            CFG.triggerPicture ||
            gaugeName(10);

        showPicturePreservingPosition(
            name,
            255
        );

        if (CFG.seName) {
            AudioManager.playSe({
                name: CFG.seName,
                volume: CFG.seVolume,
                pitch: CFG.sePitch,
                pan: CFG.sePan
            });
        }

        interpreter
            ._srpgRoomLotteryEffect = {
                frame: 0,
                toggles:
                    CFG.flashCount * 2,
                name: name
            };

        interpreter.setWaitMode(
            "srpgRoomLotteryEffect"
        );
    };

    /*
     * 同じ部屋として扱うY座標の差分。
     *
     *  0：プラグインパラメータで設定した座標
     * -1：設定した座標の1マス上
     *
     * 例：設定座標が（21,5）の場合、
     *     （21,5）と（21,4）を同じ部屋として扱います。
     */
    const ROOM_Y_OFFSETS = [0, -1];

    /*
     * 指定座標がどの部屋かを取得します。
     */
    const roomAt = (x, y) => {
        return ROOMS.find(room => {
            return (
                room.x === x &&
                ROOM_Y_OFFSETS.some(offset => {
                    return room.y + offset === y;
                })
            );
        }) || null;
    };

    /*
     * マップイベントに対応する
     * アクターバトラーを取得します。
     */
    const battlerForEvent = eventId => {
        if (
            !$gameSystem.EventToUnit
        ) {
            return null;
        }

        const unit =
            $gameSystem.EventToUnit(
                eventId
            );

        if (
            !unit ||
            unit[0] !== "actor"
        ) {
            return null;
        }

        return unit[1];
    };

    /*
     * 抽選確定時の各アクターの現在地を記録します。
     *
     * 抽選前から部屋にいるアクターが、
     * その場で待機して達成扱いになることを防ぎます。
     */
    const snapshotActorRooms = () => {
        const state = ensureState();
        const actorRooms = {};

        for (const event of $gameMap.events()) {
            // 消去済みイベントは対象外
            if (event._erased) {
                continue;
            }

            const eventId = event.eventId();
            const battler = battlerForEvent(eventId);

            if (!battler) {
                continue;
            }

            const actorKey = battler.actorId
                ? String(battler.actorId())
                : `event_${eventId}`;

            const room = roomAt(event.x, event.y);

            actorRooms[actorKey] = room ? room.id : 0;
        }

        state.actorRooms = actorRooms;
    };    

    /*
     * アクターの停止座標を確認します。
     */
    const checkActorPosition = (
        eventId,
        interpreter
    ) => {
        const event =
            $gameMap.event(eventId);

        const battler =
            battlerForEvent(eventId);

        if (
            !event ||
            !battler
        ) {
            return;
        }

        const state = ensureState();

        const actorKey =
            battler.actorId
                ? String(
                    battler.actorId()
                )
                : `event_${eventId}`;

        const room = roomAt(
            event.x,
            event.y
        );

        const previousRoomId =
            Number(
                state.actorRooms[
                    actorKey
                ] || 0
            );

        const currentRoomId =
            room
                ? room.id
                : 0;

        /*
         * 現在地を必ず保存します。
         *
         * 部屋外なら0になり、
         * 「一度離れた」扱いになります。
         */
        // 停止中でも現在地の履歴は更新する
        state.actorRooms[
            actorKey
        ] = currentRoomId;

        // 停止部屋を今回の抽選から解除
        const cycleFinishedByPause =
            applyRoomPause();

        // この確認でサイクルが終了した場合、
        // 同じ確認で次サイクルの蓄積を加算しない
        if (cycleFinishedByPause) {
            return;
        }

        if (!room) {
            return;
        }

        // 停止中の部屋では、蓄積値17の加算も
        // 到着による通常の達成判定も行わない
        if (isRoomPaused(room.id)) {
            return;
        }

        /*
         * 抽選中、または変数17が10の場合、
         * 別の場所から対象部屋へ到着したときだけ解除します。
         */
        if (
            state.lotteryActive ||
            $gameVariables.value(
                CFG.counterVar
            ) >= 10
        ) {
            /*
             * 前回と同じ部屋なら解除しません。
             *
             * 同じ部屋に属する複数座標間の移動も、
             * 同じ部屋に居続けたものとして扱います。
             */
            if (previousRoomId === currentRoomId) {
                return;
            }

            if (
                $gameSwitches.value(
                    activeSwitchId(
                        room.id
                    )
                )
            ) {
                $gameSwitches.setValue(
                    activeSwitchId(
                        room.id
                    ),
                    false
                );

                $gameVariables.setValue(
                    remainVariableId(
                        room.id
                    ),
                    0
                );

                if (
                    state.lotteryActive &&
                    allSelectedRoomsOff()
                ) {
                    finishCycle();
                }
            }

            return;
        }

        /*
         * 同じ部屋から動いていない場合は
         * 変数17を加算しません。
         */
        if (
            previousRoomId ===
            currentRoomId
        ) {
            return;
        }

        // スイッチ417がONの間は、入室による蓄積を止める
        if ($gameSwitches.value(417)) {
            return;
        }        

        const next = Math.min(
            10,
            $gameVariables.value(
                CFG.counterVar
            ) + 1
        );

        $gameVariables.setValue(
            CFG.counterVar,
            next
        );

        refreshPicture();

        if (next >= 10) {
            startTriggerEffect(
                interpreter
            );
        }
    };

    /*
     * 戦闘開始時の初期化処理です。
     */
    const initializeSystem = () => {
        $gameSystem
            ._srpgRoomLotteryState = {
                actorRooms: {},
                lotteryActive: false,
                effectRunning: false
            };

        $gameVariables.setValue(
            CFG.counterVar,
            0
        );

        $gameVariables.setValue(
            CFG.drawCountVar,
            1
        );

        $gameVariables.setValue(
            CFG.elapsedVar,
            0
        );

        for (
            let id = 1;
            id <= 15;
            id++
        ) {
            $gameSwitches.setValue(
                activeSwitchId(id),
                false
            );

            $gameVariables.setValue(
                remainVariableId(id),
                0
            );
        }

        refreshPicture();
    };

    /*
     * 特殊0処理の待ち行列を開始します。
     */
    const startSpecialZeroQueue = (
        interpreter,
        jobs
    ) => {
        if (
            !interpreter ||
            jobs.length === 0 ||
            CFG
                .specialZeroCommonEventId
                <= 0
        ) {
            return;
        }

        interpreter
            ._srpgSpecialZeroQueue =
                jobs.slice();

        interpreter.setWaitMode(
            "srpgSpecialZeroQueue"
        );

        runNextSpecialZero(
            interpreter
        );
    };

    /*
     * 特殊0処理を1件実行します。
     *
     * コモンイベントが完了した後、
     * 次の待ち行列を実行します。
     */
    const runNextSpecialZero = (
        interpreter
    ) => {
        const queue =
            interpreter
                ._srpgSpecialZeroQueue;

        while (
            queue &&
            queue.length > 0
        ) {
            const job =
                queue.shift();

            /*
             * コモンイベント用の
             * 部屋番号を代入します。
             */
            if (
                CFG.specialRoomVar > 0
            ) {
                $gameVariables.setValue(
                    CFG.specialRoomVar,
                    job.roomId
                );
            }

            /*
             * コモンイベント用の
             * 敵IDを代入します。
             */
            if (
                CFG.specialEnemyVar > 0
            ) {
                $gameVariables.setValue(
                    CFG.specialEnemyVar,
                    job.enemyId
                );
            }

            const commonEvent =
                $dataCommonEvents[
                    CFG
                        .specialZeroCommonEventId
                ];

            if (
                commonEvent &&
                commonEvent.list
            ) {
                interpreter.setupChild(
                    commonEvent.list,
                    0
                );

                return true;
            }

            console.warn(
                `[${pluginName}] ` +
                "特殊0処理コモンイベント" +
                `${
                    CFG
                        .specialZeroCommonEventId
                }が見つかりません。`
            );
        }

        interpreter
            ._srpgSpecialZeroQueue =
                null;

        return false;
    };

    // ============================================================
    // 残り回数0到達時の敵ステート付与
    // ============================================================

    // 付与するステートID
    const ROOM_ZERO_STATE_ID = 18;

    // ステート付与対象外の敵ID
    const ROOM_ZERO_EXCLUDED_ENEMY_IDS =
        new Set([15, 16, 23]);

    // 部屋1に対応する敵イベントID
    const ROOM_ZERO_EVENT_BASE = 27;

    const applyRoomZeroEnemyState = (
        roomId,
        enemyId
    ) => {

        // 部屋番号の確認
        if (
            !Number.isInteger(roomId) ||
            roomId < 1 ||
            roomId > 15
        ) {
            return;
        }

        // 敵IDの確認
        if (
            !Number.isInteger(enemyId) ||
            enemyId <= 0
        ) {
            return;
        }

        // 除外対象の敵
        if (
            ROOM_ZERO_EXCLUDED_ENEMY_IDS.has(enemyId)
        ) {
            return;
        }

        // 敵35はスイッチ177がONのときのみ付与
        if (
            enemyId === 35 &&
            !$gameSwitches.value(177)
        ) {
            return;
        }

        // ステートデータの存在確認
        if (
            !$dataStates ||
            !$dataStates[ROOM_ZERO_STATE_ID]
        ) {
            return;
        }

        // SRPG戦闘中のみ処理
        if (
            !$gameSystem ||
            !$gameMap ||
            typeof $gameSystem.isSRPGMode !== "function" ||
            !$gameSystem.isSRPGMode() ||
            typeof $gameSystem.EventToUnit !== "function"
        ) {
            return;
        }

        // 部屋番号から敵イベントIDを取得
        const eventId =
            ROOM_ZERO_EVENT_BASE + roomId - 1;

        const event = $gameMap.event(eventId);

        // イベントが存在しない、または消去済み
        if (!event || event._erased) {
            return;
        }

        // SRPGユニットを取得
        const unit =
            $gameSystem.EventToUnit(eventId);

        // 敵ユニット以外は除外
        if (
            !unit ||
            unit[0] !== "enemy" ||
            !unit[1]
        ) {
            return;
        }

        const enemy = unit[1];

        // 敵であることを確認
        if (
            typeof enemy.isEnemy !== "function" ||
            !enemy.isEnemy()
        ) {
            return;
        }

        // 登録された敵IDと実際の敵IDを照合
        if (enemy.enemyId() !== enemyId) {

            console.warn(
                "[SRPG_RoomLotterySystem] 敵ID不一致",
                {
                    roomId: roomId,
                    eventId: eventId,
                    expectedEnemyId: enemyId,
                    actualEnemyId: enemy.enemyId()
                }
            );

            return;
        }

        // 戦闘不能の場合は付与しない
        if (enemy.isDead()) {
            return;
        }

        // 付与済みの場合は再付与しない
        if (
            enemy.isStateAffected(ROOM_ZERO_STATE_ID)
        ) {
            return;
        }

        // ステート18を付与
        enemy.addState(ROOM_ZERO_STATE_ID);
    };    

    /*
     * 敵ターン開始時の処理です。
     */
    const enemyTurnStart = (
        interpreter
    ) => {
        // 減算する前に停止部屋を抽選から解除する
        applyRoomPause();

        const state = ensureState();

        /*
         * この敵ターンに発生した
         * 特殊0処理を格納します。
         */
        const specialJobs = [];

        if (!state.lotteryActive) {
            return;
        }

        const elapsed =
            $gameVariables.value(
                CFG.elapsedVar
            ) + 1;

        $gameVariables.setValue(
            CFG.elapsedVar,
            elapsed
        );

        for (
            let id = 1;
            id <= 15;
            id++
        ) {
            /*
             * 抽選中ではない部屋は
             * 処理しません。
             */
            if (
                !$gameSwitches.value(
                    activeSwitchId(id)
                )
            ) {
                continue;
            }

            const variableId =
                remainVariableId(id);

            // 減算前の残り回数を記録
            const previousRemain =
                Number(
                    $gameVariables.value(variableId)
                );

            const remain = Math.max(
                0,
                previousRemain - 1
            );

            $gameVariables.setValue(
                variableId,
                remain
            );

            if (remain <= 0) {
                const enemyId =
                    enemyIdForRoom(id);

                // 今回の減算で0になった場合のみ
                // 対象の敵にステート18を付与
                if (previousRemain > 0) {
                    applyRoomZeroEnemyState(
                        id,
                        enemyId
                    );
                }

                /*
                 * 特殊0処理対象の場合。
                 *
                 * 通常の失敗スイッチと
                 * 抽選除外スイッチは
                 * ONにしません。
                 */
                if (
                    CFG.specialZeroEnemyIds.has(enemyId) &&
                    !(enemyId === 35 && $gameSwitches.value(177))
                ) {
                    specialJobs.push({
                        roomId: id,
                        enemyId: enemyId
                    });
                } else {
                    /*
                     * 通常の0到達処理です。
                     */
                    $gameSwitches.setValue(
                        resultSwitchA(id),
                        true
                    );

                    $gameSwitches.setValue(
                        exclusionSwitchId(id),
                        true
                    );
                }

                /*
                 * 通常・特殊のどちらでも、
                 * 抽選中スイッチはOFFにします。
                 */
                $gameSwitches.setValue(
                    activeSwitchId(id),
                    false
                );
            }
        }

        /*
         * 抽選対象がすべて終了した場合、
         * または制限ターンに達した場合は
         * サイクルを終了します。
         */
        if (
            allSelectedRoomsOff() ||
            elapsed >= CFG.cycleLimit
        ) {
            finishCycle();
        }

        /*
         * 特殊0処理を順番に実行します。
         */
        startSpecialZeroQueue(
            interpreter,
            specialJobs
        );
    };

    /*
     * 独自のウェイト処理を追加します。
     */
    const _Game_Interpreter_updateWaitMode =
        Game_Interpreter.prototype
            .updateWaitMode;

    Game_Interpreter.prototype
        .updateWaitMode =
    function() {
        /*
         * 特殊0処理コモンイベントの
         * 待ち行列処理です。
         */
        if (
            this._waitMode ===
            "srpgSpecialZeroQueue"
        ) {
            if (
                runNextSpecialZero(this)
            ) {
                return true;
            }

            this._waitMode = "";

            return false;
        }

        /*
         * 変数17が10になった際の
         * 点滅演出処理です。
         */
        if (
            this._waitMode ===
            "srpgRoomLotteryEffect"
        ) {
            const effect =
                this
                    ._srpgRoomLotteryEffect;

            if (!effect) {
                this._waitMode = "";

                return false;
            }

            effect.frame++;

            if (
                effect.frame %
                CFG.flashInterval === 0
            ) {
                const step =
                    effect.frame /
                    CFG.flashInterval;

                if (
                    step <=
                    effect.toggles
                ) {
                    setPictureOpacity(
                        step % 2 === 1
                            ? 0
                            : 255
                    );
                } else {
                    showPicturePreservingPosition(
                        effect.name,
                        255
                    );

                    runLottery();

                    this
                        ._srpgRoomLotteryEffect =
                            null;

                    this._waitMode = "";

                    return false;
                }
            }

            return true;
        }

        return (
            _Game_Interpreter_updateWaitMode
                .call(this)
        );
    };

    /*
     * プラグインコマンド：
     * システム初期化
     */
    PluginManager.registerCommand(
        pluginName,
        "InitializeSystem",
        () => {
            initializeSystem();
        }
    );

    /*
     * プラグインコマンド：
     * アクター停止座標を確認
     */
    PluginManager.registerCommand(
        pluginName,
        "CheckActorPosition",
        function(args) {
            const variableId = Number(
                args.EventIdVariable || 0
            );

            const directId = Number(
                args.EventId || 0
            );

            const eventId =
                variableId > 0
                    ? $gameVariables.value(
                        variableId
                    )
                    : (
                        directId ||
                        this.eventId()
                    );

            checkActorPosition(
                Number(eventId),
                this
            );
        }
    );

    /*
     * プラグインコマンド：
     * 敵ターン開始処理
     */
    PluginManager.registerCommand(
        pluginName,
        "EnemyTurnStart",
        function() {
            enemyTurnStart(this);
        }
    );

    /*
     * プラグインコマンド：
     * ピクチャを更新
     */
    PluginManager.registerCommand(
        pluginName,
        "RefreshPicture",
        () => {
            refreshPicture();
        }
    );

    PluginManager.registerCommand(
        pluginName,
        "ApplyRoomPause",
        () => {
            applyRoomPause();
        }
    ); 
    
    /*
     * スイッチ417がONのとき、イベントコマンド「変数の操作」で
     * 蓄積値が10未満から10以上になったら、既存の抽選演出を開始する。
     */
    const _Game_Interpreter_command122 =
        Game_Interpreter.prototype.command122;

    Game_Interpreter.prototype.command122 = function(params) {
        const counterId = CFG.counterVar;

        // params[0]～params[1] は「変数の操作」の対象変数ID範囲
        const checkLottery =
            $gameSwitches.value(417) &&
            params[0] <= counterId &&
            counterId <= params[1];

        const before = checkLottery
            ? $gameVariables.value(counterId)
            : 0;

        const result = _Game_Interpreter_command122.call(this, params);

        if (
            checkLottery &&
            before < 10 &&
            $gameVariables.value(counterId) >= 10
        ) {
            startTriggerEffect(this);
        }

        return result;
    }; 
    
    // スイッチ417がONの間、変数17が10から0になったら
    // スイッチ448をONにする
    const _Game_Variables_setValue = Game_Variables.prototype.setValue;

    Game_Variables.prototype.setValue = function(variableId, value) {
        const wasAtTen =
            variableId === CFG.counterVar &&
            $gameSwitches.value(417) &&
            this.value(variableId) === 10;

        _Game_Variables_setValue.call(this, variableId, value);

        if (wasAtTen && this.value(variableId) === 0) {
            $gameSwitches.setValue(448, true);
        }
    };    

})();