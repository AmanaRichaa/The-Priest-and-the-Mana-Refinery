/*:
 * @target MZ
 * @plugindesc メニュー一覧・個別ステータス・SRPGアクター選択時に現在値 / 最大値を表示
 * @orderAfter SRPG_core_MZ
 * @help SRPG_core_MZより下に配置してください。旧版と併用しないでください。
 */

(() => {
    "use strict";

    class MaxGauge extends Sprite_Gauge {

        bitmapWidth() {
            return 168;
        }

        valueFontSize() {
            return 18;
        }

        drawValue() {

            this.setupValueFont();

            const text =
                this.currentValue() +
                " / " +
                this.currentMaxValue();

            const width = this.bitmapWidth() - 38;

            // 桁数が多い場合は自動縮小
            while (
                this.bitmap.fontSize > 14 &&
                this.bitmap.measureTextWidth(text) > width
            ) {
                this.bitmap.fontSize--;
            }

            this.bitmap.drawText(
                text,
                36,
                0,
                width,
                this.bitmapHeight(),
                "right"
            );
        }
    }

    // 個別ステータス画面用
    class DetailGauge extends MaxGauge {

        bitmapWidth() {
            return 180;
        }
    }

    // 指定したウィンドウだけ変更
    function install(WindowClass, method, GaugeClass) {

        const proto = WindowClass.prototype;
        const original = proto[method];

        if (typeof original !== "function") return;

        proto[method] = function(actor, type, x, y) {

            // 対象外は従来の処理
            if (
                this.constructor !== WindowClass ||
                !actor ||
                !actor.isActor() ||
                (type !== "hp" && type !== "mp")
            ) {
                return original.apply(this, arguments);
            }

            const key =
                "statusMaxGauge-" +
                actor.actorId() +
                "-" +
                type;

            const sprite =
                this.createInnerSprite(key, GaugeClass);

            sprite.setup(actor, type);
            sprite.move(x, y);
            sprite.show();
        };
    }

    // 個別ステータス画面
    install(
        Window_Status,
        "placeGauge",
        DetailGauge
    );

    // メニュー画面
    install(
        Window_MenuStatus,
        "placeGauge",
        MaxGauge
    );

    // SRPGアクター選択画面
    if (
        typeof Window_SrpgActorCommandStatus !== "undefined"
    ) {

        install(
            Window_SrpgActorCommandStatus,
            "placeGaugeSrpg",
            MaxGauge
        );

        install(
            Window_SrpgActorCommandStatus,
            "placeGauge",
            MaxGauge
        );
    }

})();