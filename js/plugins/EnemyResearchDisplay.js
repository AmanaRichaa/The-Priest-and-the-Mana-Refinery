/*:
 * @target MZ
 * @plugindesc 敵ごとの調査値保存・SRPG情報の伏字開放
 * @author
 *
 * @help
 * ■配置順
 * SRPG_core_MZ.js、fullscrean.js より下に配置してください。
 *
 * ■文章
 * 敵キャラのメモ欄に記載します。
 *
 * <SRPG_MESSAGE>
 * 主に[[2|森の奥]]に生息している。
 * </SRPG_MESSAGE>
 *
 * <SRPG_LEFT_MESSAGE>
 * 【弱点】[[3|炎属性]]
 * </SRPG_LEFT_MESSAGE>
 *
 * [[必要調査値|開放する文章]]
 * 条件未達成の場合は「？？？」になります。
 *
 * ■調査値を共有する敵
 * 例えば敵51のメモ欄に以下を記載すると、
 * 敵1の調査値と文章を使用します。
 *
 * <EnemyResearchId:1>
 *
 * 指定先の敵を代表とします。
 * 代表となる敵には、このタグは不要です。
 * 共有先の連鎖指定は行わないでください。
 *
 * ■イベントのスクリプト
 * EnemyResearch.add(敵ID, 加算量);
 * EnemyResearch.set(敵ID, 調査値);
 * EnemyResearch.value(敵ID);
 *
 * ■保存
 * 調査値は通常のセーブデータに保存されます。
 * 未登録の敵・導入前のセーブでは0として扱います。
 */

(() => {
    "use strict";

    // 最大調査値
    const MAX_RESEARCH = 10;

    // 未開放部分の表示
    const HIDDEN_TEXT = "???";

    // セーブデータ内で使用する専用の保存名
    const SAVE_KEY = "_enemyResearchDisplayValues";

    // --------------------------------------------------
    // 敵IDの確認
    // --------------------------------------------------
    function validEnemyId(value) {
        const id = Number(value);

        if (!Number.isInteger(id) || id <= 0) {
            return 0;
        }

        if (!$dataEnemies || !$dataEnemies[id]) {
            return 0;
        }

        return id;
    }

    // --------------------------------------------------
    // 情報開放の代表となる敵ID
    // タグがなければ、その敵自身を使用
    // --------------------------------------------------
    function researchId(enemyId) {
        const id = validEnemyId(enemyId);
        if (!id) return 0;

        const note = String($dataEnemies[id].note || "");
        const match = note.match(
            /<EnemyResearchId\s*:\s*(\d+)\s*>/i
        );

        if (!match) return id;

        const sharedId = validEnemyId(match[1]);
        return sharedId || id;
    }

    // --------------------------------------------------
    // 保存領域
    // 古いセーブにも対応
    // --------------------------------------------------
    function storage() {
        if (!$gameSystem) return null;

        const current = $gameSystem[SAVE_KEY];

        if (
            !current ||
            typeof current !== "object" ||
            Array.isArray(current)
        ) {
            $gameSystem[SAVE_KEY] = {};
        }

        return $gameSystem[SAVE_KEY];
    }

    function clampValue(value) {
        const number = Number(value);

        if (!Number.isFinite(number)) return 0;

        return Math.max(
            0,
            Math.min(MAX_RESEARCH, Math.floor(number))
        );
    }

    function readValue(id) {
        const data = storage();
        return data ? clampValue(data[id]) : 0;
    }

    // --------------------------------------------------
    // 調査値操作
    // --------------------------------------------------
    function value(enemyId) {
        const id = researchId(enemyId);
        return id ? readValue(id) : 0;
    }

    function set(enemyId, amount) {
        const id = researchId(enemyId);
        const number = Number(amount);

        if (!id || !Number.isFinite(number)) {
            return value(enemyId);
        }

        const data = storage();
        if (!data) return 0;

        data[id] = clampValue(number);
        return data[id];
    }

    function add(enemyId, amount = 1) {
        const number = Number(amount);

        if (!Number.isFinite(number)) {
            return value(enemyId);
        }

        return set(
            enemyId,
            value(enemyId) + Math.trunc(number)
        );
    }

    // --------------------------------------------------
    // 伏字の処理
    // --------------------------------------------------
    function revealText(text, level) {
        return String(text).replace(
            /\[\[(段階|S\d+|\d+)\|([\s\S]*?)\]\](?!\])/gi,
            (match, required, content) => {

                // 複数段階の文章差し替え
                // [[段階|0:文章|3:文章|6:文章]]
                if (required === "段階") {
                    let result = HIDDEN_TEXT;
                    let selectedLevel = -1;

                    const entries = content.split("|");

                    for (const entry of entries) {
                        const parsed = entry.match(
                            /^\s*(\d+)\s*:([\s\S]*)$/
                        );

                        // 書式が不正なら元の表記を残す
                        if (!parsed) return match;

                        const threshold = Number(parsed[1]);
                        const message = parsed[2];

                        if (
                            level >= threshold &&
                            threshold > selectedLevel
                        ) {
                            selectedLevel = threshold;
                            result = message;
                        }
                    }

                    return result;
                }

                // 従来の2段階の文章差し替え
                // [[3|変更前|変更後]]
                const unlocked = /^S\d+$/i.test(required)
                    ? $gameSwitches.value(Number(required.slice(1)))
                    : level >= Number(required);
                const separator = content.indexOf("|");

                if (separator >= 0) {
                    const before = content.slice(0, separator);
                    const after = content.slice(separator + 1);

                    return unlocked ? after : before;
                }

                // 従来の伏字
                // [[3|開放する文章]]
                return unlocked ? content : HIDDEN_TEXT;
            }
        );
    }

    // --------------------------------------------------
    // メモ欄から表示文章を取得
    // --------------------------------------------------
    function message(battler, tagName) {
        if (
            !battler ||
            !battler.isEnemy ||
            !battler.isEnemy()
        ) {
            return "";
        }

        const id = researchId(battler.enemyId());
        if (!id) return "";

        const note = String($dataEnemies[id].note || "");

        // 指定したタグ内の文章を取得
        function findMessage(name) {
            const pattern = new RegExp(
                "<" + name + ">" +
                "([\\s\\S]*?)" +
                "</" + name + ">",
                "i"
            );

            return note.match(pattern);
        }

        let match = null;

        // 409がONなら、最初に409用の文章を探す
        if ($gameSwitches.value(409)) {
            match = findMessage(tagName + "_S409");
        }

        // 409用の文章が選ばれていない場合だけ、177用を探す
        if (!match && $gameSwitches.value(177)) {
            match = findMessage(tagName + "_S177");
        }

        // どちらの専用文章も選ばれていなければ、通常文を使う
        if (!match) {
            match = findMessage(tagName);
        }

        if (!match) return "";        

        return revealText(
            match[1].trim(),
            readValue(id)
        );
    }


    // イベントから呼び出す公開機能
    window.EnemyResearch = {
        value,
        set,
        add
    };

    // --------------------------------------------------
    // fullscrean.jsの文章取得処理を差し替え
    // 描画処理自体は変更しない
    // --------------------------------------------------
    if (typeof Window_SrpgStatus === "undefined") {
        console.error(
            "EnemyResearchDisplay: " +
            "SRPG_core_MZ.jsより下に配置してください。"
        );
        return;
    }

    Window_SrpgStatus.prototype.enemyMessage =
        function(battler) {
            return message(battler, "SRPG_MESSAGE");
        };

    Window_SrpgStatus.prototype.leftBottomMessage =
        function(battler) {
            return message(battler, "SRPG_LEFT_MESSAGE");
        };

})();