/*:
 * @target MZ
 * @plugindesc SRPG戦闘準備の配置を全マップで共有します。
 *
 * @base SRPG_core_MZ
 * @base SRPG_BattlePrepare_MZ
 * @orderAfter SRPG_core_MZ
 * @orderAfter SRPG_BattlePrepare_MZ
 *
 * @command Clear
 * @text 配置記録を初期化
 * @desc 次回用の配置記録を削除します。戦闘外で使用してください。
 *
 * @help
 * ============================================================
 * SRPG_FormationMemory_MZ.js
 * ============================================================
 *
 * ■ 機能
 *
 * SRPGギアの戦闘準備画面で変更したアクターの配置を
 * 自動的に記録し、次回の戦闘準備開始時に復元します。
 *
 * ■ 対象イベント
 *
 * 以下のメモ欄を持つアクターイベントが対象です。
 *
 * <type:actor><id:0>
 *
 * ■ 保存タイミング
 *
 * 戦闘準備画面で戦闘開始を決定したとき。
 *
 * ■ 復元タイミング
 *
 * 次回の戦闘準備開始時。
 *
 * ■ 特徴
 *
 * ・全マップで配置記録を共有
 * ・アクターIDと配置座標を記録
 * ・配置枠の増減に対応
 * ・新規加入アクターに対応
 * ・空き配置枠に対応
 * ・座標重複防止
 * ・セーブデータに配置記録を保存
 * ・通常変数、通常スイッチ不使用
 * ・並列処理なし
 *
 * ■ 注意事項
 *
 * 各マップで共通する配置枠は、
 * 同じX座標、Y座標に配置してください。
 *
 * 出撃メンバーの選択や出撃人数の決定は、
 * SRPGギア本体の処理に従います。
 *
 * ■ プラグインコマンド
 *
 * 配置記録を初期化
 *
 * 保存されている配置記録を削除します。
 * 次回の戦闘準備では通常の初期配置になります。
 *
 * ■ 導入順
 *
 * SRPG_core_MZ
 * SRPG_BattlePrepare_MZ
 * SRPG_FormationMemory_MZ
 *
 * ■ 保存領域
 *
 * $gameSystem._srpgSavedFormation
 *
 * ■ 利用について
 *
 * 商用利用・改変可能。
 */

(() => {

    "use strict";

    //==================================================
    // 基本設定
    //==================================================

    const system = Game_System.prototype;
    const menu = Scene_Menu.prototype;

    const prepare = system.srpgStartBattlePrepare;
    const finish = menu.commandFinishPrepare;

    //==================================================
    // 必要なプラグインの確認
    //==================================================

    if (
        typeof prepare !== "function" ||
        typeof finish !== "function"
    ) {

        console.warn(
            "SRPG_FormationMemory_MZ："
            + "SRPG_BattlePrepare_MZの導入順を確認してください。"
        );

        return;
    }

    //==================================================
    // プラグインコマンド
    // 配置記録の初期化
    //==================================================

    PluginManager.registerCommand(
        "SRPG_FormationMemory_MZ",
        "Clear",
        () => {

            $gameSystem._srpgSavedFormation = {};

        }
    );

    //==================================================
    // 配置枠の取得
    //==================================================

    function slots() {

        const rows = [];

        // 座標の重複確認用
        const positions = new Set();

        // アクターの重複確認用
        const actors = new Set();

        for (const ev of $gameMap.events()) {

            const data = ev.event();

            // アクターの自由配置イベントのみ対象
            if (
                !data ||
                data.meta.type !== "actor" ||
                Number(data.meta.id) !== 0
            ) {
                continue;
            }

            const unit =
                $gameSystem.EventToUnit(ev.eventId());

            let id = 0;

            //==========================================
            // 出撃中のアクター
            //==========================================

            if (!ev.isErased()) {

                if (
                    ev.isType() !== "actor" ||
                    !unit ||
                    unit[0] !== "actor" ||
                    !unit[1]
                ) {
                    continue;
                }

                id = unit[1].actorId();

                // 同じアクターが複数存在した場合は中止
                if (actors.has(id)) {
                    return [];
                }

                actors.add(id);

            //==========================================
            // 空き配置枠
            //==========================================

            } else if (
                unit &&
                unit[0] === "actor" &&
                unit[1]
            ) {

                // アクター情報が残っている
                // 消去済みイベントは対象外
                continue;

            }

            //==========================================
            // 座標の取得
            //==========================================

            const key = ev.x + "," + ev.y;

            // 初期状態で座標が重複していた場合は中止
            if (positions.has(key)) {
                return [];
            }

            positions.add(key);

            rows.push({

                ev: ev,
                id: id,
                key: key,
                x: ev.x,
                y: ev.y

            });

        }

        return rows;

    }

    //==================================================
    // 配置記録の保存
    //==================================================

    function save() {

        const memory = {};

        for (const row of slots()) {

            // 出撃しているアクターのみ記録
            if (row.id) {

                memory[row.id] = row.key;

            }

        }

        // 有効な配置情報がある場合のみ更新
        if (Object.keys(memory).length > 0) {

            $gameSystem._srpgSavedFormation = memory;

        }

    }

    //==================================================
    // 配置記録の復元
    //==================================================

    function restore() {

        const memory =
            $gameSystem._srpgSavedFormation;

        // 初回戦闘や既存セーブデータの場合
        if (!memory) {
            return;
        }

        // 現在の配置枠を取得
        const rows = slots();

        // 使用可能な配置枠
        const free = new Map(

            rows.map(r => [r.key, r])

        );

        // 各イベントの移動予定先
        const plan = new Map();

        //==============================================
        // 配置先の予約
        //==============================================

        function assign(row, key) {

            // 既に配置先が確定している場合
            if (plan.has(row)) {
                return;
            }

            // 指定された配置枠が存在しない、
            // または既に使用されている場合
            if (!free.has(key)) {
                return;
            }

            // 配置先を予約
            plan.set(row, free.get(key));

            // 使用済みの配置枠を除外
            free.delete(key);

        }

        //==============================================
        // 第1段階
        // 前回の配置を優先して予約
        //==============================================

        for (const row of rows) {

            if (row.id) {

                assign(row, memory[row.id]);

            }

        }

        //==============================================
        // 第2段階
        // 新規アクターなどは現在位置を優先
        //==============================================

        for (const row of rows) {

            if (row.id) {

                assign(row, row.key);

            }

        }

        //==============================================
        // 第3段階
        // 配置先が未確定のアクターを空き枠へ配置
        //==============================================

        for (const row of rows) {

            if (row.id) {

                assign(
                    row,
                    free.keys().next().value
                );

            }

        }

        //==============================================
        // 第4段階
        // 空き配置枠の現在位置を可能な限り維持
        //==============================================

        for (const row of rows) {

            assign(row, row.key);

        }

        //==============================================
        // 第5段階
        // 残っている空き配置枠を割り当てる
        //==============================================

        for (const row of rows) {

            assign(
                row,
                free.keys().next().value
            );

        }

        //==============================================
        // 第6段階
        // 全員の配置先が確定してから位置を変更
        //==============================================

        for (const [row, dest] of plan) {

            // 既に目的地にいる場合は移動不要
            if (row !== dest) {

                row.ev.locate(
                    dest.x,
                    dest.y
                );

            }

        }

    }

    //==================================================
    // 戦闘準備開始時
    // 前回の配置を自動復元
    //==================================================

    system.srpgStartBattlePrepare = function() {

        // SRPGギア本来の戦闘準備処理
        const result = prepare.apply(
            this,
            arguments
        );

        // 配置を復元
        restore();

        return result;

    };

    //==================================================
    // 戦闘準備終了時
    // 現在の配置を自動保存
    //==================================================

    menu.commandFinishPrepare = function() {

        // 戦闘準備中の場合のみ保存
        if (
            $gameSystem.isBattlePhase() ===
            "battle_prepare"
        ) {

            save();

        }

        // SRPGギア本来の戦闘開始処理
        return finish.apply(
            this,
            arguments
        );

    };

})();