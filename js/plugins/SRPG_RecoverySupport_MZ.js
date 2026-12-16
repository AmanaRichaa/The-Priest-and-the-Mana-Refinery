/*:
 * @target MZ
 * @plugindesc v1.00 SRPGギア専用 救護支援メニュー
 *
 * @orderAfter SRPG_core_MZ
 * @orderAfter SRPG_BattlePrepare_MZ
 * @orderAfter SRPG_MenuInputGuard_MZ
 *
 * @param commandName
 * @text コマンド名
 * @type string
 * @default 救護支援
 *
 * @param remainingVariableId
 * @text 残り回数変数ID
 * @type variable
 * @default 611
 *
 * @param maximumVariableId
 * @text 最大回数変数ID
 * @type variable
 * @default 612
 *
 * @param usedVariableId
 * @text 使用済み回数変数ID
 * @type variable
 * @default 613
 *
 * @param hpRate
 * @text HP回復率（%）
 * @type number
 * @min 1
 * @max 100
 * @default 40
 *
 * @param mpRate
 * @text MP回復率（%）
 * @type number
 * @min 1
 * @max 100
 * @default 30
 *
 * @param actorsPerUse
 * @text 1回あたりの出撃人数
 * @type number
 * @min 1
 * @default 3
 *
 * @param maximumUses
 * @text 最大使用回数
 * @type number
 * @min 1
 * @default 4
 *
 * @param hpAnimationId
 * @text HP回復アニメーション
 * @type animation
 * @default 0
 *
 * @param mpAnimationId
 * @text MP回復アニメーション
 * @type animation
 * @default 0
 *
 * @param recoverySe
 * @text 回復時SE
 * @type file
 * @dir audio/se/
 * @default Recovery1
 *
 * @param seVolume
 * @text SE音量
 * @type number
 * @min 0
 * @max 100
 * @default 90
 *
 * @param disableSwitchId
 * @text 使用禁止スイッチ
 * @type switch
 * @default 0
 * @desc ONの間、救護支援を使用できません。0で無効。
 *
 * @command initializeRecovery
 * @text 救護支援回数の初期化
 * @desc 現在の出撃人数から使用回数を再設定します。
 *
 * @command addRecovery
 * @text 救護支援回数の増減
 *
 * @arg amount
 * @text 増減量
 * @type number
 * @min -999
 * @max 999
 * @default 1
 *
 * @help
 * ■概要
 *
 * SRPG戦闘中の味方ターンに、
 * 救護支援コマンドを追加します。
 *
 * 出撃中の生存アクターを選択し、
 * HPまたはMPを回復できます。
 *
 * ■初期設定
 *
 * HP回復率：40%
 * MP回復率：30%
 *
 * 出撃人数1～3人：1回
 * 出撃人数4～6人：2回
 * 出撃人数7～9人：3回
 * 出撃人数10人以上：4回
 *
 * ■使用変数
 *
 * 611：残り回数
 * 612：最大回数
 * 613：使用済み回数
 *
 * ■注意事項
 *
 * SRPG_core_MZ.jsより下に配置してください。
 * SRPG_BattlePrepare_MZ.jsを使用する場合は
 * その下に配置してください。
 *
 * 使用する変数は専用のものを確保してください。
 *
 * 回復アニメーションIDが0の場合は
 * アニメーションを表示しません。
 *
 * 戦闘開始後、最初の味方ターン開始時に
 * 回復回数を自動設定します。
 *
 * ■利用
 *
 * 商用利用・改変可能。
 */

(() => {

    "use strict";

    //==================================================
    // プラグインパラメータ
    //==================================================

    const pluginName = "SRPG_RecoverySupport_MZ";

    const params =
        PluginManager.parameters(pluginName);

    const COMMAND_NAME =
        params.commandName || "Medical Support";

    const REMAINING_ID =
        Number(params.remainingVariableId || 611);

    const MAXIMUM_ID =
        Number(params.maximumVariableId || 612);

    const USED_ID =
        Number(params.usedVariableId || 613);

    const HP_RATE =
        Number(params.hpRate || 40);

    const MP_RATE =
        Number(params.mpRate || 30);

    const ACTORS_PER_USE =
        Math.max(1, Number(params.actorsPerUse || 3));

    const MAXIMUM_USES =
        Math.max(1, Number(params.maximumUses || 4));

    const HP_ANIMATION_ID =
        Number(params.hpAnimationId || 0);

    const MP_ANIMATION_ID =
        Number(params.mpAnimationId || 0);

    const RECOVERY_SE =
        params.recoverySe !== undefined
            ? params.recoverySe
            : "Recovery1";

    const SE_VOLUME =
        Number(params.seVolume || 90);

    const DISABLE_SWITCH_ID =
        Number(params.disableSwitchId || 0);

    const COMMAND_SYMBOL =
        "srpgRecoverySupport";

    //==================================================
    // 共通処理
    //==================================================

    const RecoverySupport = {};

    // SRPG戦闘中か
    RecoverySupport.isSrpg = function() {

        return !!(
            $gameSystem &&
            typeof $gameSystem.isSRPGMode === "function" &&
            $gameSystem.isSRPGMode()
        );

    };

    RecoverySupport.isActorPhase = function() {

        if (!this.isSrpg()) {
            return false;
        }

        // スイッチ165がOFFの場合は使用不可
        if (!$gameSwitches.value(165)) {
            return false;
        }

        return (
            $gameSystem.isBattlePhase() === "actor_phase" &&
            $gameSystem.isSubBattlePhase() === "normal"
        );

    };    

    // 使用可能なタイミングか
    RecoverySupport.isTimingAllowed = function() {

        if (!this.isActorPhase()) {
            return false;
        }

        if ($gameMap.isEventRunning()) {
            return false;
        }

        if ($gameMessage.isBusy()) {
            return false;
        }

        if (
            typeof $gameSystem.srpgWaitMoving === "function" &&
            $gameSystem.srpgWaitMoving()
        ) {
            return false;
        }

        if (
            DISABLE_SWITCH_ID > 0 &&
            $gameSwitches.value(DISABLE_SWITCH_ID)
        ) {
            return false;
        }

        return true;

    };

    //==================================================
    // 使用回数
    //==================================================

    RecoverySupport.remaining = function() {

        return Math.max(
            0,
            Number($gameVariables.value(REMAINING_ID)) || 0
        );

    };

    RecoverySupport.maximum = function() {

        return Math.max(
            0,
            Number($gameVariables.value(MAXIMUM_ID)) || 0
        );

    };

    RecoverySupport.used = function() {

        return Math.max(
            0,
            Number($gameVariables.value(USED_ID)) || 0
        );

    };

    //==================================================
    // 出撃中のアクター取得
    // イベントID7～18限定
    //==================================================

    RecoverySupport.members = function() {

        const result = [];

        const checked = new Set();

        if (!this.isSrpg()) {
            return result;
        }

        for (
            let eventId = 7;
            eventId <= 18;
            eventId++
        ) {

            const event = $gameMap.event(eventId);

            if (!event || event.isErased()) {
                continue;
            }

            const unit =
                $gameSystem.EventToUnit(eventId);

            if (!unit || unit[0] !== "actor") {
                continue;
            }

            const actor = unit[1];

            if (!actor || !actor.isActor()) {
                continue;
            }

            if (!actor.isAlive()) {
                continue;
            }

            const actorId = actor.actorId();

            if (checked.has(actorId)) {
                continue;
            }

            checked.add(actorId);

            result.push({

                actor: actor,

                actorId: actorId,

                eventId: eventId

            });

        }

        // イベントID順で表示
        return result;

    };

    //==================================================
    // 回復回数の初期化
    //==================================================

    RecoverySupport.initializeUses = function() {

        if (!this.isSrpg()) {
            return;
        }

        const count = this.members().length;

        const maxCount = Math.min(

            MAXIMUM_USES,

            Math.ceil(count / ACTORS_PER_USE)

        );

        $gameVariables.setValue(
            REMAINING_ID,
            maxCount
        );

        $gameVariables.setValue(
            MAXIMUM_ID,
            maxCount
        );

        $gameVariables.setValue(
            USED_ID,
            0
        );

        $gameSystem._recoverySupportInitialized = true;

    };

    //==================================================
    // SRPG戦闘開始時
    //==================================================

    const _Game_System_startSRPG =
        Game_System.prototype.startSRPG;

    Game_System.prototype.startSRPG = function() {

        this._recoverySupportInitialized = false;

        $gameTemp._recoverySupportAnimation = null;

        _Game_System_startSRPG.apply(
            this,
            arguments
        );

    };

    //==================================================
    // 最初の味方ターン開始時
    //==================================================

    const _Game_System_srpgStartActorTurn =
        Game_System.prototype.srpgStartActorTurn;

    Game_System.prototype.srpgStartActorTurn =
        function() {

        _Game_System_srpgStartActorTurn.apply(
            this,
            arguments
        );

        if (
            this.isSRPGMode() &&
            !this._recoverySupportInitialized
        ) {

            RecoverySupport.initializeUses();

        }

    };

    //==================================================
    // SRPG戦闘終了時
    //==================================================

    const _Game_System_endSRPG =
        Game_System.prototype.endSRPG;

    Game_System.prototype.endSRPG = function() {

        this._recoverySupportInitialized = false;

        $gameTemp._recoverySupportAnimation = null;

        _Game_System_endSRPG.apply(
            this,
            arguments
        );

    };

    //==================================================
    // 回復可能判定
    //==================================================

    RecoverySupport.canRecoverHp = function(actor) {

        return !!(
            actor &&
            actor.isAlive() &&
            actor.hp < actor.mhp
        );

    };

    RecoverySupport.canRecoverMp = function(actor) {

        return !!(
            actor &&
            actor.isAlive() &&
            actor.mmp > 0 &&
            actor.mp < actor.mmp
        );

    };

    RecoverySupport.canRecover = function(actor) {

        return (
            this.canRecoverHp(actor) ||
            this.canRecoverMp(actor)
        );

    };

    RecoverySupport.canUse = function() {

        if (!this.isTimingAllowed()) {
            return false;
        }

        if (!$gameSystem._recoverySupportInitialized) {
            return false;
        }

        if (this.remaining() <= 0) {
            return false;
        }

        if (
            typeof $gameTemp.isTurnEndFlag === "function" &&
            $gameTemp.isTurnEndFlag()
        ) {
            return false;
        }

        // 全員満タンでも位置確認可能
        return this.members().length > 0;

    };

    //==================================================
    // 回復量計算
    //==================================================

    RecoverySupport.hpAmount = function(actor) {

        return Math.max(

            1,

            Math.floor(actor.mhp * HP_RATE / 100)

        );

    };

    RecoverySupport.mpAmount = function(actor) {

        return Math.max(

            1,

            Math.floor(actor.mmp * MP_RATE / 100)

        );

    };

    RecoverySupport.afterHp = function(actor) {

        return Math.min(

            actor.mhp,

            actor.hp + this.hpAmount(actor)

        );

    };

    RecoverySupport.afterMp = function(actor) {

        return Math.min(

            actor.mmp,

            actor.mp + this.mpAmount(actor)

        );

    };

    //==================================================
    // 回復実行処理
    //==================================================

    RecoverySupport.execute = function(
        actorId,
        type
    ) {

        if (!this.isTimingAllowed()) {
            return false;
        }

        if (!$gameSystem._recoverySupportInitialized) {
            return false;
        }

        if (this.remaining() <= 0) {
            return false;
        }

        // 対象が現在も出撃中か再確認
        const data = this.members().find(member => {

            return member.actorId === actorId;

        });

        if (!data) {
            return false;
        }

        const actor = data.actor;

        let success = false;

        let animationId = 0;

        // HP回復
        if (type === "hp") {

            if (!this.canRecoverHp(actor)) {
                return false;
            }

            const beforeHp = actor.hp;

            actor.gainHp(
                this.hpAmount(actor)
            );

            success = actor.hp > beforeHp;

            animationId = HP_ANIMATION_ID;

        }

        // MP回復
        else if (type === "mp") {

            if (!this.canRecoverMp(actor)) {
                return false;
            }

            const beforeMp = actor.mp;

            actor.gainMp(
                this.mpAmount(actor)
            );

            success = actor.mp > beforeMp;

            animationId = MP_ANIMATION_ID;

        }

        else {

            return false;

        }

        // 実際に回復しなかった場合
        if (!success) {

            return false;

        }

        // 回数消費
        $gameVariables.setValue(

            REMAINING_ID,

            Math.max(0, this.remaining() - 1)

        );

        // 使用済み回数加算
        $gameVariables.setValue(

            USED_ID,

            this.used() + 1

        );

        // 回復SE
        if (RECOVERY_SE) {

            AudioManager.playSe({

                name: RECOVERY_SE,

                volume: SE_VOLUME,

                pitch: 100,

                pan: 0

            });

        } else {

            SoundManager.playRecovery();

        }

        // マップ復帰後のアニメーション予約
        if (
            animationId > 0 &&
            $dataAnimations[animationId]
        ) {

            $gameTemp._recoverySupportAnimation = {

                mapId: $gameMap.mapId(),

                eventId: data.eventId,

                actorId: actorId,

                animationId: animationId

            };

        }

        return true;

    };

    //==================================================
    // 救護支援メニュー v2.00
    // 戦闘マップ上での回復対象選択
    //==================================================

    //==================================================
    // 画面設定
    //==================================================

    const RS_LIST_WIDTH = 218;

    const RS_DETAIL_HEIGHT = 126;

    const RS_MARKER_COLOR = "#ffdf40";

    const RS_MARKER_SIZE = 32;

    const RS_LIST_FONT_SIZE = 19;

    const RS_DETAIL_FONT_SIZE = 22;

    //==================================================
    // メニューコマンド追加
    //==================================================

    const _RS_MenuCommand_makeCommandList =
        Window_MenuCommand.prototype.makeCommandList;

    Window_MenuCommand.prototype.makeCommandList =
        function() {

        _RS_MenuCommand_makeCommandList.apply(
            this,
            arguments
        );

        if (!RecoverySupport.isActorPhase()) {
            return;
        }

        if (
            this._list.some(
                item => item.symbol === COMMAND_SYMBOL
            )
        ) {
            return;
        }

        const text =
            COMMAND_NAME +
            " " +
            RecoverySupport.remaining() +
            "/" +
            RecoverySupport.maximum();

        const command = {

            name: text,

            symbol: COMMAND_SYMBOL,

            enabled: RecoverySupport.canUse(),

            ext: null

        };

        const index = this._list.findIndex(
            item => item.symbol === "turnEnd"
        );

        if (index >= 0) {

            this._list.splice(
                index + 1,
                0,
                command
            );

        } else {

            this._list.push(command);

        }

    };

    //==================================================
    // メニューからマップへ戻る
    //==================================================

    const _RS_SceneMenu_createCommandWindow =
        Scene_Menu.prototype.createCommandWindow;

    Scene_Menu.prototype.createCommandWindow =
        function() {

        _RS_SceneMenu_createCommandWindow.apply(
            this,
            arguments
        );

        if (!RecoverySupport.isSrpg()) {
            return;
        }

        this._commandWindow.setHandler(

            COMMAND_SYMBOL,

            this.commandRecoverySupport.bind(this)

        );

    };

    Scene_Menu.prototype.commandRecoverySupport =
        function() {

        if (!RecoverySupport.canUse()) {

            SoundManager.playBuzzer();

            this._commandWindow.activate();

            return;

        }

        // 元のマップ表示位置を保存
        $gameTemp._rsPending = {

            mapId: $gameMap.mapId(),

            displayX: $gameMap.displayX(),

            displayY: $gameMap.displayY()

        };

        this._commandWindow.deactivate();

        this.popScene();

    };

    //==================================================
    // 共通ゲージ描画
    //==================================================

    function rsDrawGauge(
        window,
        x,
        y,
        width,
        height,
        rate,
        type
    ) {

        const bitmap = window.contents;

        const value = Math.max(
            0,
            Math.min(1, rate || 0)
        );

        let color1;

        let color2;

        if (type === "hp") {

            color1 = ColorManager.hpGaugeColor1();

            color2 = ColorManager.hpGaugeColor2();

        } else {

            color1 = ColorManager.mpGaugeColor1();

            color2 = ColorManager.mpGaugeColor2();

        }

        if (value <= 0.25) {

            color1 = "#ad2525";

            color2 = "#ff6464";

        } else if (value <= 0.50) {

            color1 = "#b08016";

            color2 = "#ffda54";

        }

        bitmap.fillRect(

            x,

            y,

            width,

            height,

            ColorManager.gaugeBackColor()

        );

        const fillWidth = Math.floor(
            (width - 2) * value
        );

        if (fillWidth > 0) {

            bitmap.gradientFillRect(

                x + 1,

                y + 1,

                fillWidth,

                height - 2,

                color1,

                color2

            );

        }

    }

    //==================================================
    // アクター一覧
    //==================================================

    class Window_RSActorList extends Window_Selectable {

        initialize(rect) {

            this._data = [];

            super.initialize(rect);

            this.opacity = 220;

            this.refresh();

            this.select(-1);

            this.deactivate();

        }

        maxItems() {

            return this._data
                ? this._data.length
                : 0;

        }

        maxCols() {

            return 1;

        }

        itemHeight() {

            return 39;

        }

        rowSpacing() {

            return 1;

        }

        currentData() {

            return this._data[this.index()];

        }

        actor() {

            const data = this.currentData();

            return data ? data.actor : null;

        }

        refresh() {

            this._data =
                RecoverySupport.members();

            super.refresh();

        }

        isCurrentItemEnabled() {

            return RecoverySupport.canRecover(
                this.actor()
            );

        }

        drawItem(index) {

            const data = this._data[index];

            if (!data) {
                return;
            }

            const actor = data.actor;

            const rect = this.itemRect(index);

            const x = rect.x + 3;

            const y = rect.y;

            const width = rect.width - 6;

            const nameWidth =
                Math.floor(width * 0.57);

            const gaugeX = x + nameWidth + 2;

            const gaugeWidth =
                width - nameWidth - 4;

            this.contents.fontSize =
                RS_LIST_FONT_SIZE;

            this.changePaintOpacity(
                RecoverySupport.canRecover(actor)
            );

            // 名前の色
            if (actor.hpRate() <= 0.25) {

                this.changeTextColor(
                    "#ff7777"
                );

            } else if (
                actor.mmp > 0 &&
                actor.mpRate() <= 0.25
            ) {

                this.changeTextColor(
                    "#ffdc70"
                );

            } else {

                this.resetTextColor();

            }

            // アクター名
            this.drawText(

                actor.name(),

                x,

                y,

                nameWidth,

                "left"

            );

            // HPゲージ
            rsDrawGauge(

                this,

                gaugeX,

                y + 8,

                gaugeWidth,

                8,

                actor.hpRate(),

                "hp"

            );

            // MPゲージ
            rsDrawGauge(

                this,

                gaugeX,

                y + 22,

                gaugeWidth,

                8,

                actor.mmp > 0
                    ? actor.mpRate()
                    : 0,

                "mp"

            );

            this.changePaintOpacity(true);

            this.resetTextColor();

        }

        // マウスホイールで対象変更
        processWheelScroll() {

            if (!this.active || !this.isOpen()) {
                return;
            }

            if (this.maxItems() <= 1) {
                return;
            }

            const oldIndex = this.index();

            if (TouchInput.wheelY >= 20) {

                this.cursorDown(true);

            } else if (TouchInput.wheelY <= -20) {

                this.cursorUp(true);

            }

            if (oldIndex !== this.index()) {

                SoundManager.playCursor();

                this.ensureCursorVisible(false);

            }

        }

    }

    //==================================================
    // 下部詳細情報
    //==================================================

    class Window_RSDetail extends Window_Base {

        initialize(rect) {

            super.initialize(rect);

            this._actor = null;

            this.opacity = 225;

        }

        setActor(actor) {

            this._actor = actor;

            this.refresh();

        }

        refresh() {

            this.contents.clear();

            const actor = this._actor;

            if (!actor) {
                return;
            }

            const width = this.innerWidth;

            this.contents.fontSize =
                RS_DETAIL_FONT_SIZE;

            // アクター名
            this.resetTextColor();

            this.drawText(

                actor.name(),

                4,

                0,

                230,

                "left"

            );

            // 回復残り回数
            this.changeTextColor(
                ColorManager.systemColor()
            );

            this.drawText(

                COMMAND_NAME +
                "  Left: " +
                RecoverySupport.remaining() +
                " / " +
                RecoverySupport.maximum() +
                "",

                0,

                0,

                width - 4,

                "right"

            );

            // HP
            this.changeTextColor(
                ColorManager.systemColor()
            );

            this.drawText(
                "HP",
                4,
                32,
                42
            );

            const gaugeWidth =
                Math.floor(width * 0.24);

            const hpX = 48;

            rsDrawGauge(

                this,

                hpX,

                60,

                gaugeWidth,

                9,

                actor.hpRate(),

                "hp"

            );

            this.changeTextColor(
                ColorManager.hpColor(actor)
            );

            this.drawText(

                actor.hp + " / " + actor.mhp,

                hpX,

                29,

                gaugeWidth,

                "right"

            );

            // MP
            const mpLabelX =
                Math.floor(width * 0.40);

            const mpX = mpLabelX + 44;

            this.changeTextColor(
                ColorManager.systemColor()
            );

            this.drawText(

                "WP",

                mpLabelX,

                32,

                42

            );

            rsDrawGauge(

                this,

                mpX,

                60,

                gaugeWidth,

                9,

                actor.mmp > 0
                    ? actor.mpRate()
                    : 0,

                "mp"

            );

            if (
                actor.mmp > 0 &&
                actor.mpRate() <= 0.25
            ) {

                this.changeTextColor(
                    "#ff7777"
                );

            } else {

                this.resetTextColor();

            }

            this.drawText(

                actor.mp + " / " + actor.mmp,

                mpX,

                29,

                gaugeWidth,

                "right"

            );

            // ステートアイコン
            const icons = actor.stateIcons();

            const iconWidth =
                ImageManager.iconWidth;

            const iconY = 70;

            const maxIcons = Math.max(

                0,

                Math.floor(
                    (width - 12) / iconWidth
                )

            );

            for (
                let i = 0;
                i < Math.min(icons.length, maxIcons);
                i++
            ) {

                this.drawIcon(

                    icons[i],

                    4 + i * iconWidth,

                    iconY

                );

            }

            this.resetTextColor();

        }

    }

    //==================================================
    // 回復方法・確認ウィンドウ
    //==================================================

    class Window_RSChoice extends Window_Command {

        initialize(rect) {

            this._actor = null;

            this._mode = "";

            this._type = "";

            super.initialize(rect);

            this.hide();

            this.deactivate();

        }

        setupType(actor) {

            this._actor = actor;

            this._mode = "type";

            this.refresh();

            this.scrollTo(0, 0);

            this.select(

                RecoverySupport.canRecoverHp(actor)
                    ? 0
                    : 1

            );

            this.show();

            this.activate();

        }

        setupConfirm(actor, type) {

            this._actor = actor;

            this._mode = "confirm";

            this._type = type;

            this.refresh();

            this.scrollTo(0, 0);

            // 誤操作防止
            this.select(1);

            this.show();

            this.activate();

        }

        makeCommandList() {

            const actor = this._actor;

            if (!actor) {
                return;
            }

            if (this._mode === "type") {

                this.addCommand(

                    "Heal HP " +
                    HP_RATE +
                    "%  " +
                    actor.hp +
                    " → " +
                    RecoverySupport.afterHp(actor),

                    "hp",

                    RecoverySupport.canRecoverHp(actor)

                );

                this.addCommand(

                    "Heal WP " +
                    MP_RATE +
                    "%  " +
                    actor.mp +
                    " → " +
                    RecoverySupport.afterMp(actor),

                    "mp",

                    RecoverySupport.canRecoverMp(actor)

                );

                this.addCommand(

                    "Cancel",

                    "cancel",

                    true

                );

            } else if (this._mode === "confirm") {

                const isHp = this._type === "hp";

                const before = isHp
                    ? actor.hp
                    : actor.mp;

                const after = isHp
                    ? RecoverySupport.afterHp(actor)
                    : RecoverySupport.afterMp(actor);

                this.addCommand(

                    "Yes  " +
                    (isHp ? "HP " : "WP ") +
                    before +
                    " → " +
                    after,

                    "yes",

                    true

                );

                this.addCommand(

                    "No",

                    "cancel",

                    true

                );

            }

        }

        drawItem(index) {

            const rect = this.itemLineRect(index);

            this.contents.fontSize = 21;

            this.resetTextColor();

            this.changePaintOpacity(
                this.isCommandEnabled(index)
            );

            this.drawText(

                this.commandName(index),

                rect.x,

                rect.y,

                rect.width,

                "center"

            );

            this.changePaintOpacity(true);

        }

    }

    //==================================================
    // マップ開始処理
    //==================================================

    const _RS_SceneMap_start =
        Scene_Map.prototype.start;

    Scene_Map.prototype.start = function() {

        _RS_SceneMap_start.apply(
            this,
            arguments
        );

        const pending = $gameTemp._rsPending;

        if (!pending) {
            return;
        }

        $gameTemp._rsPending = null;

        if (
            pending.mapId !== $gameMap.mapId() ||
            !RecoverySupport.canUse()
        ) {
            return;
        }

        this.rsStartRecovery(pending);

    };

    //==================================================
    // 救護支援開始
    //==================================================

    Scene_Map.prototype.rsStartRecovery =
        function(pending) {

        this._rsActive = true;

        this._rsExecuting = false;

        this._rsMode = "list";

        this._rsOriginalPosition = pending;

        this._rsLastEventId = -1;

        this._rsWaitRelease = true;

        this._rsAnimationWait = 0;

        this._rsEndAfterAnimation = false;

        this._rsType = "";

        this._rsHiddenWindows = [];

        // 通常ウィンドウを一時非表示
        if (this._windowLayer) {

            for (const win of this._windowLayer.children) {

                if (win.visible) {

                    this._rsHiddenWindows.push(win);

                    win.visible = false;

                }

            }

        }

        // 通常メニューボタン非表示
        this._rsMenuButtonVisible =
            this._menuButton
                ? this._menuButton.visible
                : false;

        if (this._menuButton) {

            this._menuButton.visible = false;

        }

        // 通常プレイヤーカーソル非表示
        const sprites =
            this._spriteset._characterSprites || [];

        this._rsPlayerSprite = sprites.find(
            sprite => sprite._character === $gamePlayer
        );

        if (this._rsPlayerSprite) {

            this._rsOriginalPlayerOpacity =
                this._rsPlayerSprite.opacity;

            this._rsPlayerSprite.opacity = 0;

        }

        $gameTemp.clearDestination();

        this.rsCreateWindows();

        this.rsCreateMarker();

        this._rsList.refresh();

        if (this._rsList.maxItems() <= 0) {

            this.rsFinishRecovery();

            return;

        }

        // 最初の回復可能者を選択
        const index = this._rsList._data.findIndex(
            data => RecoverySupport.canRecover(data.actor)
        );

        this._rsList.select(
            Math.max(0, index)
        );

        this._rsList.ensureCursorVisible(false);

        this._rsList.activate();

        this.rsFocusActor(true);

    };

    //==================================================
    // ウィンドウ作成
    //==================================================

    Scene_Map.prototype.rsCreateWindows = function() {

        const width = Graphics.boxWidth;

        const height = Graphics.boxHeight;

        const listRect = new Rectangle(

            0,

            0,

            RS_LIST_WIDTH,

            height - RS_DETAIL_HEIGHT

        );

        this._rsList =
            new Window_RSActorList(listRect);

        this._rsList.setHandler(

            "ok",

            this.rsActorOk.bind(this)

        );

        this._rsList.setHandler(

            "cancel",

            this.rsFinishRecovery.bind(this)

        );

        this.addWindow(this._rsList);

        const detailRect = new Rectangle(

            0,

            height - RS_DETAIL_HEIGHT,

            width,

            RS_DETAIL_HEIGHT

        );

        this._rsDetail =
            new Window_RSDetail(detailRect);

        this.addWindow(this._rsDetail);

        const choiceWidth = Math.min(
            440,
            width - 32
        );

        const choiceHeight =
            this.calcWindowHeight(3, true);

        const choiceRect = new Rectangle(

            Math.floor((width - choiceWidth) / 2),

            Math.floor((height - choiceHeight) / 2),

            choiceWidth,

            choiceHeight

        );

        this._rsChoice =
            new Window_RSChoice(choiceRect);

        this._rsChoice.setHandler(

            "hp",

            this.rsSelectHp.bind(this)

        );

        this._rsChoice.setHandler(

            "mp",

            this.rsSelectMp.bind(this)

        );

        this._rsChoice.setHandler(

            "yes",

            this.rsExecuteRecovery.bind(this)

        );

        this._rsChoice.setHandler(

            "cancel",

            this.rsChoiceCancel.bind(this)

        );

        this.addWindow(this._rsChoice);

    };

    //==================================================
    // 選択マーカー作成
    //==================================================

    Scene_Map.prototype.rsCreateMarker = function() {

        const bitmap = new Bitmap(64, 56);

        bitmap.fontSize = RS_MARKER_SIZE;

        bitmap.textColor = RS_MARKER_COLOR;

        bitmap.outlineColor = "#302000";

        bitmap.outlineWidth = 6;

        bitmap.drawText(

            "▼",

            0,

            0,

            64,

            52,

            "center"

        );

        this._rsMarker = new Sprite(bitmap);

        this._rsMarker.anchor.x = 0.5;

        this._rsMarker.anchor.y = 1;

        this._rsMarker.visible = false;

        // ウィンドウより下に表示
        const layerIndex =
            this.getChildIndex(this._windowLayer);

        this.addChildAt(

            this._rsMarker,

            layerIndex

        );

    };

    //==================================================
    // カメラ倍率・位置を取得
    // SRPG_ZoomView_MZ対応
    //==================================================

    Scene_Map.prototype.rsZoomInfo = function() {

        const base = this._spriteset._baseSprite;

        return {

            x: base ? base.x : 0,

            y: base ? base.y : 0,

            scaleX:
                base && base.scale.x
                    ? base.scale.x
                    : 1,

            scaleY:
                base && base.scale.y
                    ? base.scale.y
                    : 1

        };

    };

    //==================================================
    // 選択アクターにカメラ移動
    //==================================================

    Scene_Map.prototype.rsFocusActor =
        function(force) {

        const data = this._rsList.currentData();

        if (!data) {
            return;
        }

        if (
            !force &&
            this._rsLastEventId === data.eventId
        ) {
            return;
        }

        const event =
            $gameMap.event(data.eventId);

        if (!event || event.isErased()) {
            return;
        }

        this._rsLastEventId = data.eventId;

        const zoom = this.rsZoomInfo();

        this._rsLastScaleX = zoom.scaleX;

        this._rsLastScaleY = zoom.scaleY;

        const tileWidth = $gameMap.tileWidth();

        const tileHeight = $gameMap.tileHeight();

        // 左側一覧を除いた領域の中央
        const targetScreenX =

            (Graphics.width + RS_LIST_WIDTH) / 2;

        // 下部情報を除いた領域の中央
        const targetScreenY =

            (Graphics.height - RS_DETAIL_HEIGHT) / 2;

        // ズーム補正
        const targetX =

            (targetScreenX - zoom.x) /
            zoom.scaleX;

        const targetY =

            (targetScreenY - zoom.y) /
            zoom.scaleY;

        const displayX =

            event.x + 0.5 -
            targetX / tileWidth;

        const displayY =

            event.y + 0.5 -
            targetY / tileHeight;

        // カメラのみ移動
        $gameMap.setDisplayPos(

            displayX,

            displayY

        );

        this._rsDetail.setActor(data.actor);

        this.rsUpdateWindowPosition();

        this.rsUpdateMarker();

    };

    //==================================================
    // 画面上のアクター座標取得
    //==================================================

    Scene_Map.prototype.rsActorScreenPosition =
        function() {

        const data = this._rsList.currentData();

        if (!data) {
            return null;
        }

        const event =
            $gameMap.event(data.eventId);

        if (!event || event.isErased()) {
            return null;
        }

        const zoom = this.rsZoomInfo();

        const offsetX =
            (Graphics.width - Graphics.boxWidth) / 2;

        const offsetY =
            (Graphics.height - Graphics.boxHeight) / 2;

        const screenX =
            zoom.x +
            event.screenX() * zoom.scaleX;

        const screenY =
            zoom.y +
            event.screenY() * zoom.scaleY;

        return {

            x: screenX,

            y: screenY,

            boxX: screenX - offsetX,

            boxY: screenY - offsetY,

            scaleY: zoom.scaleY

        };

    };

    //==================================================
    // ウィンドウ位置補正
    //==================================================

    Scene_Map.prototype.rsUpdateWindowPosition =
        function() {

        const pos = this.rsActorScreenPosition();

        if (!pos) {
            return;
        }

        const width = Graphics.boxWidth;

        const height = Graphics.boxHeight;

        // 左側に対象が隠れる場合
        const moveRight =
            pos.boxX < RS_LIST_WIDTH + 32;

        // 下側に対象が隠れる場合
        const moveTop =
            pos.boxY > height - RS_DETAIL_HEIGHT - 12;

        this._rsList.x = moveRight
            ? width - RS_LIST_WIDTH
            : 0;

        this._rsList.y = moveTop
            ? RS_DETAIL_HEIGHT
            : 0;

        this._rsDetail.y = moveTop
            ? 0
            : height - RS_DETAIL_HEIGHT;

    };

    //==================================================
    // 黄色マーカー位置更新
    //==================================================

    Scene_Map.prototype.rsUpdateMarker =
        function() {

        if (!this._rsMarker) {
            return;
        }

        const pos = this.rsActorScreenPosition();

        if (!pos) {

            this._rsMarker.visible = false;

            return;

        }

        const bounce = Math.sin(
            Graphics.frameCount / 10
        ) * 4;

        this._rsMarker.x = Math.round(pos.x);

        this._rsMarker.y = Math.max(

            42,

            Math.round(

                pos.y -

                43 * pos.scaleY +

                bounce

            )

        );

        this._rsMarker.visible = true;

    };

    //==================================================
    // アクター決定
    //==================================================

    Scene_Map.prototype.rsActorOk =
        function() {

        const actor = this._rsList.actor();

        if (
            !actor ||
            !RecoverySupport.canRecover(actor)
        ) {

            SoundManager.playBuzzer();

            this._rsList.activate();

            return;

        }

        this._rsMode = "type";

        this._rsList.deactivate();

        this._rsChoice.setupType(actor);

        this._rsWaitRelease = true;

    };

    //==================================================
    // HP・MP選択
    //==================================================

    Scene_Map.prototype.rsSelectHp = function() {

        this.rsShowConfirm("hp");

    };

    Scene_Map.prototype.rsSelectMp = function() {

        this.rsShowConfirm("mp");

    };

    Scene_Map.prototype.rsShowConfirm =
        function(type) {

        const actor = this._rsList.actor();

        if (!actor) {

            this.rsBackToList();

            return;

        }

        this._rsType = type;

        this._rsMode = "confirm";

        this._rsChoice.setupConfirm(actor, type);

        this._rsWaitRelease = true;

    };

    //==================================================
    // キャンセル処理
    //==================================================

    Scene_Map.prototype.rsChoiceCancel =
        function() {

        if (this._rsMode === "confirm") {

            const actor = this._rsList.actor();

            if (!actor) {

                this.rsBackToList();

                return;

            }

            this._rsMode = "type";

            this._rsChoice.setupType(actor);

            this._rsWaitRelease = true;

        } else {

            this.rsBackToList();

        }

    };

    Scene_Map.prototype.rsBackToList =
        function() {

        this._rsMode = "list";

        this._rsChoice.deactivate();

        this._rsChoice.hide();

        this._rsList.activate();

        this._rsExecuting = false;

        this._rsWaitRelease = true;

    };

    //==================================================
    // 回復実行
    //==================================================

    Scene_Map.prototype.rsExecuteRecovery =
        function() {

        if (this._rsExecuting) {
            return;
        }

        const data = this._rsList.currentData();

        if (!data) {

            this.rsBackToList();

            return;

        }

        this._rsExecuting = true;

        this._rsChoice.deactivate();

        const success = RecoverySupport.execute(

            data.actorId,

            this._rsType

        );

        if (!success) {

            SoundManager.playBuzzer();

            this.rsBackToList();

            return;

        }

        this._rsChoice.hide();

        const oldActorId = data.actorId;

        // 一覧情報再取得
        this._rsList.refresh();

        const index = this._rsList._data.findIndex(
            member => member.actorId === oldActorId
        );

        if (this._rsList.maxItems() <= 0) {

            this.rsFinishRecovery();

            return;

        }

        this._rsList.select(
            Math.max(0, index)
        );

        this._rsDetail.setActor(
            this._rsList.actor()
        );

        // 予約済みアニメーションを即時実行
        const animation =
            $gameTemp._recoverySupportAnimation;

        $gameTemp._recoverySupportAnimation = null;

        let animationRequested = false;

        if (
            animation &&
            animation.mapId === $gameMap.mapId() &&
            $dataAnimations[animation.animationId]
        ) {

            const event =
                $gameMap.event(animation.eventId);

            if (event && !event.isErased()) {

                $gameTemp.requestAnimation(

                    [event],

                    animation.animationId

                );

                animationRequested = true;

            }

        }

        this._rsMode = "animation";

        this._rsAnimationWait =
            animationRequested ? 12 : 8;

        this._rsAnimationTimeout = 600;

        this._rsEndAfterAnimation =
            RecoverySupport.remaining() <= 0;

    };

    //==================================================
    // 回復後の待機
    //==================================================

    Scene_Map.prototype.rsUpdateAnimationWait =
        function() {

        if (this._rsAnimationWait > 0) {

            this._rsAnimationWait--;

            return;

        }

        if (
            this._spriteset.isAnimationPlaying() &&
            this._rsAnimationTimeout > 0
        ) {

            this._rsAnimationTimeout--;

            return;

        }

        if (this._rsEndAfterAnimation) {

            this.rsFinishRecovery();

            return;

        }

        this.rsBackToList();

        this.rsFocusActor(true);

    };

    //==================================================
    // 救護支援専用の更新
    //==================================================

    Scene_Map.prototype.rsUpdateRecovery =
        function() {

        // 画面描画とアニメーションのみ更新
        if (this._spriteset) {

            this._spriteset.update();

        }

        // 通常のカーソルを非表示
        if (this._rsPlayerSprite) {

            this._rsPlayerSprite.opacity = 0;

        }

        // 対象情報がなくなった場合
        if (
            !RecoverySupport.isActorPhase() ||
            !this._rsList ||
            this._rsList.maxItems() <= 0
        ) {

            this.rsFinishRecovery();

            return;

        }

        const zoom = this.rsZoomInfo();

        // ズーム補間中の表示位置補正
        if (
            this._rsLastScaleX !== zoom.scaleX ||
            this._rsLastScaleY !== zoom.scaleY
        ) {

            this.rsFocusActor(true);

        }

        this.rsUpdateMarker();

        // 回復アニメーション中
        if (this._rsMode === "animation") {

            this.rsUpdateAnimationWait();

            return;

        }

        // 連打、長押し対策
        if (this._rsWaitRelease) {

            if (
                Input.isPressed("ok") ||
                Input.isPressed("cancel") ||
                TouchInput.isPressed()
            ) {
                return;
            }

            this._rsWaitRelease = false;

            return;

        }

        if (this._rsMode === "list") {

            this._rsList.update();

            if (!this._rsActive) {
                return;
            }

            this.rsFocusActor(false);

        } else if (
            this._rsMode === "type" ||
            this._rsMode === "confirm"
        ) {

            this._rsChoice.update();

        }

    };

    //==================================================
    // 通常マップ更新の制御
    //==================================================

    const _RS_SceneMap_update =
        Scene_Map.prototype.update;

    Scene_Map.prototype.update = function() {

        if (this._rsActive) {

            this.rsUpdateRecovery();

            return;

        }

        // 回復画面終了後の誤操作防止
        if (this._rsExitWait) {

            if (
                Input.isPressed("ok") ||
                Input.isPressed("cancel") ||
                TouchInput.isPressed()
            ) {

                return;

            }

            this._rsExitWait = false;

            return;

        }

        _RS_SceneMap_update.apply(
            this,
            arguments
        );

    };

    //==================================================
    // 救護支援終了
    //==================================================

    Scene_Map.prototype.rsFinishRecovery =
        function() {

        if (!this._rsActive) {
            return;
        }

        this._rsActive = false;

        this._rsExecuting = false;

        this._rsMode = "";

        // 元のカメラ位置に戻す
        const original = this._rsOriginalPosition;

        if (
            original &&
            original.mapId === $gameMap.mapId()
        ) {

            $gameMap.setDisplayPos(

                original.displayX,

                original.displayY

            );

        }

        // 専用ウィンドウ削除
        const windows = [

            this._rsList,

            this._rsDetail,

            this._rsChoice

        ];

        for (const win of windows) {

            if (!win) {
                continue;
            }

            if (typeof win.deactivate === "function") {

                win.deactivate();

            }

            win.hide();

            if (win.parent) {

                win.parent.removeChild(win);

            }

            win.destroy();

        }

        this._rsList = null;

        this._rsDetail = null;

        this._rsChoice = null;

        // マーカー削除
        if (this._rsMarker) {

            if (this._rsMarker.parent) {

                this._rsMarker.parent.removeChild(
                    this._rsMarker
                );

            }

            if (this._rsMarker.bitmap) {

                this._rsMarker.bitmap.destroy();

            }

            this._rsMarker.destroy();

            this._rsMarker = null;

        }

        // 通常ウィンドウを復元
        if (this._rsHiddenWindows) {

            for (const win of this._rsHiddenWindows) {

                win.visible = true;

            }

        }

        this._rsHiddenWindows = [];

        // メニューボタン復元
        if (this._menuButton) {

            this._menuButton.visible =
                this._rsMenuButtonVisible;

        }

        // 通常カーソル復元
        if (this._rsPlayerSprite) {

            this._rsPlayerSprite.opacity =
                this._rsOriginalPlayerOpacity;

        }

        this._rsPlayerSprite = null;

        this._rsOriginalPosition = null;

        this._rsExitWait = true;

        $gameTemp.clearDestination();

        $gameTemp._recoverySupportAnimation = null;

    };

    //==================================================
    // プラグインコマンド
    // 回復回数の初期化
    //==================================================

    PluginManager.registerCommand(

        pluginName,

        "initializeRecovery",

        function() {

            if (!RecoverySupport.isSrpg()) {
                return;
            }

            RecoverySupport.initializeUses();

        }

    );

    //==================================================
    // プラグインコマンド
    // 回復回数の増減
    //==================================================

    PluginManager.registerCommand(

        pluginName,

        "addRecovery",

        function(args) {

            if (!RecoverySupport.isSrpg()) {
                return;
            }

            const amount = Number(args.amount || 0);

            const current = RecoverySupport.remaining();

            const maximum = RecoverySupport.maximum();

            const result = Math.max(

                0,

                Math.min(maximum, current + amount)

            );

            $gameVariables.setValue(

                REMAINING_ID,

                result

            );

        }

    );

})();