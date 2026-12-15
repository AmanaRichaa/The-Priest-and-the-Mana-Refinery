/*:
 * @target MZ
 * @plugindesc ステート回復一覧

 *
 * @command ShowRecoverState
 * @text ステート回復一覧を表示
 * @desc 変数147のアクターのステート一覧を表示します。
 */

(() => {

const pluginName = document.currentScript.src.match(/([^\/]+)\.js$/)[1];

// ===== 設定 =====
const ACTOR_VAR_ID = 147;
const PAGE_SIZE = 6;

// 回復一覧に表示しないステート
const IgnoreStates = [
    1,
    2,
    19,
    21,
    22,
    130,
    131,
    132,
    134,
    135,
    146,
    149,
    163,
    164,
    165,
    166,
    167,
    172,
    174,
    176,
    177,
    178,
    179,
    183,
    301,
    302,
    303,
    501,
    502,
    503
];

// 指定回数回復したらウィンドウを閉じる
const RECOVER_LIMIT = 3;

// 例: 21-23, 31-34, 51-57 ステートの段階回復の処理
const RecoverGroups = [
    { min: 25, max: 27 },
    { min: 28, max: 30 },
    { min: 31, max: 33 },
    { min: 34, max: 36 },
    { min: 37, max: 39 },
    { min: 40, max: 42 },
    { min: 43, max: 45 },
    { min: 46, max: 48 },
    { min: 49, max: 51 },
    { min: 78, max: 78 },    

    { min: 101, max: 101 },  // 単独ステート
    { min: 102, max: 104 },
    { min: 105, max: 107 },
    { min: 108, max: 110 },
    { min: 111, max: 113 },
    { min: 114, max: 116 },
    { min: 117, max: 119 },
    { min: 120, max: 122 },
    { min: 123, max: 125 },    
    { min: 129, max: 129 },
    { min: 133, max: 133 },  
    { min: 139, max: 139 },               
    { min: 140, max: 140 },
    { min: 141, max: 141 },       
    { min: 143, max: 143 }, 
    { min: 145, max: 145 }, 
    { min: 147, max: 147 }, 
    { min: 156, max: 158 },
    { min: 160, max: 162 },
    { min: 168, max: 168 }, 
    { min: 169, max: 169 },          
    { min: 173, max: 173 }
    
];

// ===== 回復処理 =====
// ===== 回復処理 =====
function recoverState(actor, stateId) {

    for (const g of RecoverGroups) {

        if (stateId >= g.min && stateId <= g.max) {

            // 解除は、従来どおり減算の判定対象にする
            actor.removeState(stateId);

            if (stateId > g.min) {
                const lowerStateId = stateId - 1;

                // 回復による下位ステート付与を識別する目印
                const key = "_stateRecoverMapFixedExcludedStateId";

                // 元の状態を保存する
                const hadOwnProperty =
                    Object.prototype.hasOwnProperty.call(actor, key);

                const previousValue = actor[key];

                actor[key] = lowerStateId;

                try {
                    // ステート自体は通常どおり付与する
                    actor.addState(lowerStateId);
                } finally {
                    // エラーが起きた場合も、目印を必ず元に戻す
                    if (hadOwnProperty) {
                        actor[key] = previousValue;
                    } else {
                        delete actor[key];
                    }
                }
            }

            return true;
        }
    }

    return false;
}

// ===== プラグインコマンド =====
PluginManager.registerCommand(pluginName, 'ShowRecoverState', () => {
    SceneManager.push(Scene_StateRecover);
});

// =====================================================
// Scene
// =====================================================

class Scene_StateRecover extends Scene_MenuBase {

    create() {
        super.create();

        this._recoverCount = 0;

        this.createHelpWindow();
        this.createListWindow();
    }

    createHelpWindow() {

        const rect = new Rectangle(
            80,
            40,
            Graphics.boxWidth - 160,
            this.calcWindowHeight(2, false)
        );

        this._helpWindow = new Window_Help(rect);
        this.addWindow(this._helpWindow);
    }    


    createListWindow() {

        const lines = PAGE_SIZE + 2; // ステート4件＋「前/次」「閉じる」を考慮

        const rect = new Rectangle(
          80,
         140,
         Graphics.boxWidth - 160,
         this.calcWindowHeight(lines, true)
        );

        this._listWindow = new Window_StateRecover(rect, this._helpWindow, this);

        this._listWindow.setHandler('ok', this.onOk.bind(this));
        this._listWindow.setHandler('cancel', this.popScene.bind(this));

        this.addWindow(this._listWindow);
    }

    onOk() {

        const item = this._listWindow.currentItem();

        if (!item) {
            this._listWindow.activate();
            return;
        }

        if (item.type === 'next') {
            this._listWindow.nextPage();
            return;
        }

        if (item.type === 'prev') {
            this._listWindow.prevPage();
            return;
        }

        if (item.type === 'close') {
            this.popScene();
            return;
        }

        const actor = this._listWindow.actor();

       if (recoverState(actor, item.id)) {

           this._recoverCount++;

           this._listWindow.refreshAll();
           this._listWindow.updateHelp();

            // 指定回数回復したら終了
           if (this._recoverCount >= RECOVER_LIMIT) {
              this.popScene();
              return;
            }

           // 回復可能ステートがなくなった場合も終了
           if (this._listWindow.stateCount() === 0) {
               this.popScene();
               return;
            }
        }

        this._listWindow.activate();
    }
}

window.Scene_StateRecover = Scene_StateRecover;

// =====================================================
// Window
// =====================================================

class Window_StateRecover extends Window_Selectable {

    initialize(rect, helpWindow, scene) {
        super.initialize(rect);

        this._scene = scene;
        this._helpWindow = helpWindow;
        this._page = 0;

        const actorId = $gameVariables.value(ACTOR_VAR_ID);
        this._actor = $gameActors.actor(actorId);

        this.refreshAll();

        this.activate();

        if (this.maxItems() > 0) {
            this.select(0);
        }
    }

    actor() {
        return this._actor;
    }

    stateCount() {
        return this._states.length;
    }

    currentItem() {
        return this._data[this.index()];
    }

    maxItems() {
        return this._data ? this._data.length : 0;
    }

    itemHeight() {
        return 44;
    }


    refreshAll() {
        
        this._states = this._actor
            ? this._actor.states().filter(
                state => !IgnoreStates.includes(state.id)
              )
            : [];       

        const maxPage = Math.max(
            0,
            Math.ceil(this._states.length / PAGE_SIZE) - 1
        );

        this._page = Math.min(this._page, maxPage);

        this.makePage();

        this.refresh();

        this.select(Math.min(this.index(), this.maxItems() - 1));
    }

    makePage() {

        this._data = [];

        const start = this._page * PAGE_SIZE;
        const end = Math.min(start + PAGE_SIZE, this._states.length);

        for (let i = start; i < end; i++) {
            this._data.push(this._states[i]);
        }

        if (end < this._states.length) {
            this._data.push({ type: 'next' });
        }

        if (this._page > 0) {
            this._data.push({ type: 'prev' });
        }

        this._data.push({ type: 'close' });

        console.log(this._data);
    }

    nextPage() {
        this._page++;
        this.refreshAll();
        this.select(0);
        this.activate();
    }

    prevPage() {
        this._page--;
        this.refreshAll();
        this.select(0);
        this.activate();
    }

    updateHelp() {

        if (!this._helpWindow) return;

        if (!this._actor) {
            this._helpWindow.setText('Target actor not found.');
            return;
        }

        const total = Math.max(1, Math.ceil(this._states.length / PAGE_SIZE));

        const remain = RECOVER_LIMIT - this._scene._recoverCount;

        this._helpWindow.setText(
            this._actor.name() +
            "'s Status Ailments\n" +
            "Recoveries Left: " +
            remain +
            " / " +
            RECOVER_LIMIT +
            "   Page " +
            (this._page + 1) +
            "/" +
            total +
            ""
        );        


    }

    drawItem(index) {

        const item = this._data[index];
        const rect = this.itemLineRect(index);

        if (!item) return;

        this.resetTextColor();

        if (item.type === 'next') {
            this.drawText('▶ Next Page', rect.x, rect.y, rect.width, 'center');
            return;
        }

        if (item.type === 'prev') {
            this.drawText('◀ Prev Page', rect.x, rect.y, rect.width, 'center');
            return;
        }

        if (item.type === 'close') {
            this.drawText('Close', rect.x, rect.y, rect.width, 'center');
            return;
        }

        this.drawIcon(item.iconIndex, rect.x, rect.y + 2);

        this.drawText(
            item.name,
            rect.x + 40,
            rect.y,
            rect.width - 40
        );
    }

   refresh() {
      this.contents.clear();
      this.createContents();
      this.drawAllItems();
    }

    maxCols() {
     return 1;
    }

   
}

window.Window_StateRecover = Window_StateRecover;

})();
