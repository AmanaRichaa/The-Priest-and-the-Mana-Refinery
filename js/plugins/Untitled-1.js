/*:

* @target MZ
* @plugindesc ステートアイコン横スクロール（完全安定版）
  */

(() => {

```
const SCROLL_SPEED = 0.5;
const ICON_SIZE = 32;
const MAX_WIDTH = 144;

// コンテナ更新をScene単位で管理
const _Scene_MenuBase_update = Scene_MenuBase.prototype.update;
Scene_MenuBase.prototype.update = function() {
    _Scene_MenuBase_update.call(this);

    if (this._iconScrollContainers) {
        this._iconScrollContainers.forEach(c => {
            if (!c) return;

            if (c._iconsWidth <= c._viewWidth) return;

            c._scrollX += SCROLL_SPEED;
            if (c._scrollX > c._iconsWidth) {
                c._scrollX = 0;
            }

            c._sprites.forEach(sprite => {
                let x = sprite._baseX - c._scrollX;

                if (x < -ICON_SIZE) {
                    x += c._iconsWidth;
                }

                sprite.x = x;
            });
        });
    }
};

const _drawActorIcons =
    Window_StatusBase.prototype.drawActorIcons;

Window_StatusBase.prototype.drawActorIcons = function(actor, x, y, width) {
    width = width || MAX_WIDTH;

    const icons = actor.allIcons();
    if (!icons || icons.length === 0) return;

    // 親シーン取得
    const scene = SceneManager._scene;
    if (!scene._iconScrollContainers) {
        scene._iconScrollContainers = [];
    }

    // 前回削除
    if (this._iconContainer) {
        this.removeChild(this._iconContainer);
    }

    const container = new Sprite();
    container.x = x;
    container.y = y;
    this.addChild(container);

    const bitmap = ImageManager.loadSystem("IconSet");

    const sprites = [];

    icons.forEach((iconIndex, i) => {
        const sprite = new Sprite(bitmap);

        const sx = (iconIndex % 16) * ICON_SIZE;
        const sy = Math.floor(iconIndex / 16) * ICON_SIZE;
        sprite.setFrame(sx, sy, ICON_SIZE, ICON_SIZE);

        sprite._baseX = i * ICON_SIZE;
        sprite.x = sprite._baseX;

        container.addChild(sprite);
        sprites.push(sprite);
    });

    container._sprites = sprites;
    container._iconsWidth = icons.length * ICON_SIZE;
    container._viewWidth = width;
    container._scrollX = 0;

    this._iconContainer = container;
    scene._iconScrollContainers.push(container);
};
```

})();

