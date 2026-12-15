/*:
 * @target MZ
 * @plugindesc ステートのメモ欄で無効化範囲を指定 v2.0
 *
 * @help
 * StateResistRange_MZ.js
 *
 * ■設定方法
 *
 * 無効化能力を持たせるステートのメモ欄に記述します。
 *
 * <StateResistRange:25-51>
 *
 * ■複数範囲
 *
 * <StateResistRange:25-51,101-125,140-155>
 *
 * ■単独指定との組み合わせ
 *
 * <StateResistRange:17,25-51,77,101-125>
 *
 * ■複数行指定
 *
 * <StateResistRange:25-51>
 * <StateResistRange:101-125>
 *
 * ■仕様
 * ・現在付与されているステートから無効化範囲を取得
 * ・既存のステート無効化特徴を維持
 * ・複数ステートの無効化範囲を合算
 * ・設定元のステート自身は対象外
 * ・解析結果をキャッシュして負荷を軽減
 * ・addStateによる直接付与にも無効化判定を実施
 *
 * ■利用条件
 * 商用・非商用・成人向け作品で利用可能
 * 改変可能
 * クレジット表記不要
 */

(() => {
    "use strict";

    //==================================================
    // メモ欄解析結果のキャッシュ
    //==================================================

    const rangeCache = new WeakMap();

    //==================================================
    // 無効化対象ステートIDの取得
    //==================================================

    function getResistIds(state) {

        if (!state) return [];

        if (rangeCache.has(state)) {
            return rangeCache.get(state);
        }

        const result = new Set();

        const note = String(state.note || "");

        const regex =
            /<StateResistRange\s*:\s*([^>]*)>/gi;

        let match;

        while ((match = regex.exec(note)) !== null) {

            const entries = match[1].split(",");

            for (const entry of entries) {

                const token = entry.trim();

                const range =
                    /^(\d+)(?:\s*-\s*(\d+))?$/.exec(token);

                if (!range) continue;

                const start = Number(range[1]);

                const end = range[2] !== undefined
                    ? Number(range[2])
                    : start;

                if (!Number.isSafeInteger(start)) continue;
                if (!Number.isSafeInteger(end)) continue;
                if (start < 1 || end < start) continue;

                const maxId = Math.min(
                    end,
                    $dataStates.length - 1
                );

                for (let id = start; id <= maxId; id++) {

                    // 存在しないステートは除外
                    if (!$dataStates[id]) continue;

                    // 設定元自身は除外
                    if (id === state.id) continue;

                    result.add(id);
                }
            }
        }

        const ids = Array.from(result);

        rangeCache.set(state, ids);

        return ids;
    }

    //==================================================
    // ステート無効化一覧の拡張
    //==================================================

    const _Game_BattlerBase_stateResistSet =
        Game_BattlerBase.prototype.stateResistSet;

    Game_BattlerBase.prototype.stateResistSet = function() {

        // 標準の無効化設定を取得
        const original =
            _Game_BattlerBase_stateResistSet.call(this);

        const result = new Set(original);

        // 現在付与されているステートを確認
        for (const state of this.states()) {

            if (!state) continue;

            const ids = getResistIds(state);

            for (const id of ids) {
                result.add(id);
            }
        }

        return Array.from(result);
    };

    //==================================================
    // ステート直接付与のブロック
    //==================================================

    const _Game_Battler_addState =
        Game_Battler.prototype.addState;

    Game_Battler.prototype.addState = function(stateId) {

        // 無効化対象なら付与しない
        if (this.isStateResist(stateId)) {
            return;
        }

        _Game_Battler_addState.apply(this, arguments);
    };

})();