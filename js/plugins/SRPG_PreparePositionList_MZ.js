/*:
 * @target MZ
 * @plugindesc v1.2 戦闘準備の「配置」から配置変更リストを開きます。
 * @base SRPG_core_MZ
 * @base SRPG_BattlePrepare_MZ
 * @orderAfter SRPG_BattlePrepare_MZ
 * @orderAfter SRPG_FormationMemory_MZ
 * @orderAfter SRPG_RecoverySupport_MZ
 * @orderAfter SRPG_MenuInputGuard_MZ
 * @help
 * 戦闘準備メニューの「配置」で、味方、移動先の順に選択します。
 * 青枠は選択中の味方、黄枠は移動先です。「戻る」で一段階戻ります。
 * 対象は <type:actor><id:0> の自由配置枠です。
 * 空き枠の番号は現在の座標を上から下、左から右に並べた順です。
 * 配置の保存は既存の配置記憶プラグインが戦闘開始時に行います。
 * 専用の変数・スイッチ・プラグインコマンドは使用しません。
 */
(() => {
    "use strict";

    // マップ表示領域の上端を0、下端を1とした注目マスの縦位置。
    const focusHeightRate = 0.85;

    let pending = null;

    function ready() {
        return $gameSystem.isSRPGMode() &&
            $gameSystem.isBattlePhase() === "battle_prepare" &&
            $gameSystem.isSubBattlePhase() === "normal" &&
            !$gameMap.isEventRunning();
    }

    // 配置記憶と同じ条件で枠を取得。重複時は交換を許可しない。
    function slots() {
        const rows = [];
        const actors = new Set();
        const positions = new Set();

        for (const ev of $gameMap.events()) {
            const data = ev.event();

            if (!data || data.meta.type !== "actor" || Number(data.meta.id) !== 0) {
                continue;
            }

            const unit = $gameSystem.EventToUnit(ev.eventId());
            const actor = unit && unit[0] === "actor" ? unit[1] : null;

            if (ev.isErased() ? !!actor : (!actor || ev.isType() !== "actor")) {
                continue;
            }

            const key = ev.x + "," + ev.y;

            if (positions.has(key) || (actor && actors.has(actor.actorId()))) {
                return [];
            }

            positions.add(key);

            if (actor) {
                actors.add(actor.actorId());
            }

            rows.push({ ev, actor });
        }

        // マップエディタ上の座標に、画像の①～⑫の番号を対応させる。
        const orderByPosition = new Map();

        for (const ev of $gameMap.events()) {
            const data = ev.event();

            if (
                !data ||
                data.meta.type !== "actor" ||
                Number(data.meta.id) !== 0
            ) {
                continue;
            }

            const order = Number(data.meta.PositionOrder);

            if (!Number.isInteger(order) || order < 1 || order > 12) {
                continue;
            }

            // data.x、data.y はエディタで設定した元の座標。
            orderByPosition.set(data.x + "," + data.y, order);
        }

        for (const row of rows) {
            // row.ev.x、row.ev.y は配置交換・配置復元後の現在座標。
            const key = row.ev.x + "," + row.ev.y;
            row.positionOrder = orderByPosition.get(key);
        }

        // 番号付きのマスを①～⑫順に表示。
        // 番号がないマスは、その後ろにイベントID順で表示する。
        rows.sort((a, b) => {
            const orderA = a.positionOrder ?? 13;
            const orderB = b.positionOrder ?? 13;

            return orderA - orderB || a.ev.eventId() - b.ev.eventId();
        });

        for (const row of rows) {
            if (row.actor) {
                row.label = row.actor.name();
            } else if (row.positionOrder !== undefined) {
                row.label = "Empty Slot " + row.positionOrder;
            } else {
                row.label = "Empty Slot";
            }
        }

        return rows;
    }

    const createCommands = Scene_Menu.prototype.createCommandWindow;

    Scene_Menu.prototype.createCommandWindow = function() {
        createCommands.apply(this, arguments);

        if (!ready() || this._commandWindow.findSymbol("position") < 0) {
            return;
        }

        // 「配置」は標準でマップへ戻る。交換先があるときだけ一覧を予約する。
        this._commandWindow.setHandler("position", () => {
            const rows = slots();

            if (rows.length >= 2 && rows.some(row => row.actor)) {
                pending = {
                    map: $gameMap,
                    id: $gameMap.mapId()
                };
            }

            this.popScene();
        });
    };

    class PositionList extends Window_Selectable {
        maxItems() {
            return this.rows ? this.rows.length : 0;
        }

        selectedSlot() {
            return this.rows ? this.rows[this.index()] : undefined;
        }

        showRows(rows, preferred) {
            this.rows = rows;
            this.refresh();

            this.forceSelect(
                Math.max(0, rows.findIndex(r => r.ev === preferred))
            );

            this.activate();
        }

        drawItem(index) {
            const rect = this.itemLineRect(index);

            this.drawText(
                this.rows[index].label,
                rect.x,
                rect.y,
                rect.width
            );
        }

        playOkSound() {
            // 決定音は選択段階ごとに一度だけ鳴らす。
        }

        playCancelSound() {
            // 交換中はSRPGギア側がキャンセル音を鳴らす。
        }
    }

    class PositionStatus extends Window_Base {
        showActor(actor) {
            this.contents.clear();
            this.resetFontSettings();
            this.contents.fontSize = 22;

            if (!actor) {
                return;
            }

            const width = this.innerWidth;

            // 左上にアクター名
            this.resetTextColor();
            this.drawText(actor.name(), 4, 0, width / 2 - 8);

            // 右上にレベル
            this.changeTextColor(ColorManager.systemColor());
            this.drawText(
                "Lv " + actor.level,
                width / 2,
                0,
                width / 2 - 4,
                "right"
            );
            this.resetTextColor();

            const column = Math.floor(width * 0.40);

            this.drawResource(
                "HP",
                4,
                column,
                actor.hp,
                actor.mhp,
                ColorManager.hpGaugeColor1(),
                ColorManager.hpGaugeColor2()
            );

            this.drawResource(
                "WP",
                column + 4,
                column,
                actor.mp,
                actor.mmp,
                ColorManager.mpGaugeColor1(),
                ColorManager.mpGaugeColor2()
            );

            const icons = actor.stateIcons();
            const size = ImageManager.iconWidth;

            for (let i = 0; i < icons.length && 4 + (i + 1) * size <= width; i++) {
                this.drawIcon(icons[i], 4 + i * size, 70);
            }
        }

        drawResource(label, x, column, value, max, color1, color2) {
            const start = x + 44;
            const width = Math.max(1, Math.floor(column * 0.60));

            this.changeTextColor(ColorManager.systemColor());
            this.drawText(label, x, 30, 42);
            this.resetTextColor();

            this.drawText(
                value + " / " + max,
                start,
                28,
                width,
                "right"
            );

            this.contents.fillRect(
                start,
                62,
                width,
                7,
                ColorManager.gaugeBackColor()
            );

            const fill = max > 0
                ? Math.floor(width * Math.min(1, value / max))
                : 0;

            if (fill > 0) {
                this.contents.gradientFillRect(
                    start,
                    62,
                    fill,
                    7,
                    color1,
                    color2
                );
            }
        }
    }

    class PositionPanel {
        constructor(scene) {
            this.scene = scene;
            this.sx = $gameMap.displayX();
            this.sy = $gameMap.displayY();
            this.source = null;
            this.last = null;
            this.waitRelease = true;

            this.hidden = scene._windowLayer.children.filter(w => w.visible);

            for (const w of this.hidden) {
                w.visible = false;
            }

            this.cursor = scene._spriteset._characterSprites.find(
                s => s._character === $gamePlayer
            );

            if (this.cursor) {
                this.cursorRenderable = this.cursor.renderable;
                this.cursor.renderable = false;
            }

            $gameTemp.clearDestination();

            const width = Math.min(
                260,
                Math.floor(Graphics.boxWidth * 0.44)
            );

            const mapHeight = Graphics.boxHeight - 126;
            const bottom = scene.calcWindowHeight(1, true);

            this.status = new PositionStatus(
                new Rectangle(0, mapHeight, Graphics.boxWidth, 126)
            );

            this.list = new PositionList(
                new Rectangle(0, 0, width, mapHeight - bottom)
            );

            this.back = new Window_Command(
                new Rectangle(0, mapHeight - bottom, width, bottom)
            );

            this.back.addCommand("Back", "back");
            this.back.createContents();
            this.back.drawAllItems();
            this.back.deselect();
            this.back.deactivate();

            for (const w of [this.status, this.list, this.back]) {
                scene.addWindow(w);
            }

            this.list.setHandler("ok", () => this.ok());
            this.list.setHandler("cancel", () => this.cancel());

            this.mark = new PIXI.Graphics();
            this.mark.z = 9;
            this.mark.spriteId = Sprite._counter++;
            scene._spriteset._tilemap.addChild(this.mark);

            this.refresh();
        }

        refresh(preferred) {
            const rows = slots();

            this.list.showRows(
                rows.filter(r => this.source ? r.ev !== this.source : r.actor),
                preferred
            );

            this.last = null;
            this.preview();
        }

        ok() {
            const row = this.list.selectedSlot();

            if (!row) {
                SoundManager.playBuzzer();
                this.list.activate();
                return;
            }

            if (!this.source) {
                SoundManager.playOk();
                this.source = row.ev;

                $gameTemp.setActiveEvent(row.ev);
                this.scene.commandExchange();

                this.refresh();
            } else {
                const source = this.source;

                $gamePlayer.srpgBattlePrepareExchangePosition(row.ev);

                this.source = null;
                this.refresh(source);
            }

            this.waitRelease = true;
        }

        cancel() {
            if (this.source) {
                const source = this.source;

                this.scene.srpgCancelExchangePosition();

                this.source = null;
                this.refresh(source);
                this.waitRelease = true;
            } else {
                SoundManager.playCancel();
                this.close();
            }
        }

        preview() {
            const row = this.list.selectedSlot();

            if (!row) {
                return;
            }

            const ev = row.ev;
            const ss = this.scene._spriteset;
            const tw = $gameMap.tileWidth();
            const th = $gameMap.tileHeight();

            if (ev !== this.last) {
                this.last = ev;

                const base = ss._baseSprite;

                const scaleX = ss.scale.x * (base ? base.scale.x : 1);
                const scaleY = ss.scale.y * (base ? base.scale.y : 1);

                const offsetX = ss.x + ss.scale.x * (base ? base.x : 0);
                const offsetY = ss.y + ss.scale.y * (base ? base.y : 0);

                const x = (
                    (Graphics.width + this.list.width) / 2 - offsetX
                ) / scaleX;

                const top = this.scene._windowLayer.y;

                const targetY = top + Math.min(
                    this.status.y * focusHeightRate,
                    this.status.y - th * scaleY / 2 - 4
                );

                const y = (targetY - offsetY) / scaleY;

                $gameMap.setDisplayPos(
                    ev.x + 0.5 - x / tw,
                    ev.y + 0.5 - y / th
                );

                const px =
                    offsetX +
                    ev.screenX() * scaleX -
                    this.scene._windowLayer.x;

                const side = px < this.list.width + tw / 2
                    ? Graphics.boxWidth - this.list.width
                    : 0;

                for (const w of [this.list, this.back]) {
                    w.x = side;
                }

                const sourceUnit = this.source &&
                    $gameSystem.EventToUnit(this.source.eventId());

                this.status.showActor(
                    row.actor || (sourceUnit && sourceUnit[1])
                );
            }

            this.mark.clear();

            const frame = (event, color) => {
                const x = Math.round($gameMap.adjustX(event.x) * tw);
                const y = Math.round($gameMap.adjustY(event.y) * th);

                this.mark.lineStyle(3, color, 1).drawRect(
                    x + 2,
                    y + 2,
                    tw - 4,
                    th - 4
                );
            };

            if (this.source) {
                frame(this.source, 0x66caff);
            }

            frame(ev, this.source ? 0xffda58 : 0x66caff);
        }

        update() {
            if (this.waitRelease) {
                if (
                    Input.isPressed("ok") ||
                    Input.isPressed("cancel") ||
                    TouchInput.isPressed()
                ) {
                    return;
                }

                this.waitRelease = false;
            }

            if (
                TouchInput.isTriggered() &&
                this.back.isTouchedInsideFrame()
            ) {
                this.cancel();
                return;
            }

            this.list.update();

            if (this.scene._positionPanel === this) {
                this.preview();
            }
        }

        close() {
            const scene = this.scene;
            scene._positionPanel = null;

            for (const w of [this.list, this.status, this.back]) {
                w.parent.removeChild(w);
                w.destroy();
            }

            this.mark.parent.removeChild(this.mark);
            this.mark.destroy();

            for (const w of this.hidden) {
                w.visible = true;
            }

            if (this.cursor) {
                this.cursor.renderable = this.cursorRenderable;
            }

            $gameMap.setDisplayPos(this.sx, this.sy);
            $gameTemp.clearDestination();

            scene._positionInputRelease = true;
        }
    }

    const start = Scene_Map.prototype.start;

    Scene_Map.prototype.start = function() {
        start.apply(this, arguments);

        const request = pending;
        pending = null;

        if (
            request &&
            request.map === $gameMap &&
            request.id === $gameMap.mapId() &&
            ready()
        ) {
            this._positionPanel = new PositionPanel(this);
        }
    };

    const update = Scene_Map.prototype.update;

    Scene_Map.prototype.update = function() {
        if (this._positionPanel || this._positionInputRelease) {
            // 一覧の操作中は背後のマップへ入力を渡さない。
            this.updateFade();
            this._spriteset.update();

            if (this._positionPanel) {
                this._positionPanel.update();
            } else if (
                !TouchInput.isPressed() &&
                !Input.isPressed("cancel") &&
                !Input.isPressed("ok")
            ) {
                this._positionInputRelease = false;
            }

            return;
        }

        update.apply(this, arguments);
    };
})();