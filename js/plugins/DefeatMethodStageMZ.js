/*:
 * @target MZ
 * @plugindesc 敗北方法別の段階ステート付与 
 * @author kikihato
 * 
 * @help
 *
 * 本プラグインは、本作品専用です。
 * 無断転載、再配布、改変物の配布、他作品への流用を禁止します。
 *
 * このプラグイン単体での販売・譲渡を禁止します。
 * 
 * ファイル名：DefeatMethodStageMZ.js
 *
 * ■概要
 * 敗北方法と敵キャラ管理番号に対応した段階ステートを付与します。
 * ステート表はプラグインパラメータから編集できます。
 *
 * ■参照変数（初期設定）
 * アクターID：147
 * 敵キャラ管理番号：146
 * 直前の敗北方法：594
 * 対象イベントID：153
 *
 * ■敗北回数
 * 変数594が1なら、EnemyInteractionRecords.get(actorId, type, "stateATalkMiss")
 * 変数594が2なら、EnemyInteractionRecords.get(actorId, type, "stateBTalkMiss")
 * から取得します。
 *
 * 0回以下：何もしません。
 * 1回：現在から2段階進めます。
 * 2回以上：現在から3段階進めます。
 *
 * ステートなしから2段階進むと第2段階です。
 * 最大段階を超えることはありません。
 * すでに最大段階でもアニメーションを再生します。
 * 
 * ｽﾃｰﾄが１つしか登録されてない場合は、付与タイミングで毎回そのステートが付与される。（アニメも最大時）
 * ｽﾃｰﾄが２つ登録されている場合は、１回以上の時必ず２つ目が付与される。
 *
 * ■敗北方法間で段階を共有
 * OFF：
 * 今回の方法に登録したステートだけで現在段階を判定します。
 * 別方法のステートは解除しません。
 *
 * ON：
 * 同じ敵番号の全方法から最も高い現在段階を取得します。
 * 全方法のステートを解除し、今回の方法のステートへ変更します。
 * 段階数は方法間でそろえることを推奨します。
 *
 * ■設定
 * 敵番号と敗北方法の組み合わせごとに1件登録してください。
 * 同じ組み合わせの重複設定は処理しません。
 * 段階ステートは第1段階から順番に登録してください。
 * 同じ設定内で同一ステートを重複登録しないでください。
 *
 * 初期設定は敗北方法1に元のステート表を登録しています。
 * 敗北方法2などは、必要な行を追加してください。
 * 敗北方法の数値は、実際に変数594へ取得される値に合わせます。
 *
 * ■イベントでの使用
 * 必要な変数を設定し、直前の敗北方法を取得した後、
 * プラグインコマンド「段階ステートを付与」を実行します。
 *
 * このプラグインは敗北回数の加算や敗北方法の取得を行いません。
 * EnemyInteractionRecordsの機能を提供するプラグインより
 * 下に配置してください。
 *
 * アニメーションは同じ処理内でまとめて要求します。
 * イベントの自動ウェイトは行いません。
 *
 * @param ActorVariable
 * @text アクターIDの参照変数
 * @type variable
 * @default 147
 *
 * @param EnemyVariable
 * @text 敵キャラ管理番号の参照変数
 * @type variable
 * @default 146
 *
 * @param MethodVariable
 * @text 通常の敗北方法参照変数
 * @desc 変数361が1・2以外の場合に使用します。
 * @type variable
 * @default 594
 *
 * @param SubMethodVariable
 * @text 優先する敗北方法参照変数
 * @desc 1または2なら、通常の参照変数より優先します。0で通常側を使用します。
 * @type variable
 * @default 361
 *
 * @param EventVariable
 * @text 対象イベントIDの参照変数
 * @type variable
 * @default 153
 *
 * @param ShareStages
 * @text 敗北方法間で段階を共有
 * @desc ONで同じ敵番号の全方法から段階を取得し、別方法のステートも解除します。
 * @type boolean
 * @on 共有する
 * @off 独立させる
 * @default false
 *
 * @param NormalAnimations
 * @text 通常アニメーション
 * @type animation[]
 * @default ["49"]
 *
 * @param MaxAnimations
 * @text 最大段階アニメーション
 * @type animation[]
 * @default ["49","50"]
 *
 * @param StageSettings
 * @text 敗北方法別ステート設定
 * @type struct<DefeatStageSetting>[]
 * @default ["{\"EnemyId\":\"2\",\"Method\":\"1\",\"States\":\"[\\\"102\\\",\\\"103\\\",\\\"104\\\"]\"}","{\"EnemyId\":\"3\",\"Method\":\"1\",\"States\":\"[\\\"105\\\",\\\"106\\\",\\\"107\\\"]\"}","{\"EnemyId\":\"4\",\"Method\":\"1\",\"States\":\"[\\\"108\\\",\\\"109\\\",\\\"110\\\"]\"}","{\"EnemyId\":\"5\",\"Method\":\"1\",\"States\":\"[\\\"111\\\",\\\"112\\\",\\\"113\\\"]\"}","{\"EnemyId\":\"8\",\"Method\":\"1\",\"States\":\"[\\\"114\\\",\\\"115\\\",\\\"116\\\"]\"}","{\"EnemyId\":\"13\",\"Method\":\"1\",\"States\":\"[\\\"117\\\",\\\"118\\\",\\\"119\\\"]\"}"]
 *
 * @command Apply
 * @text 段階ステートを付与
 * @desc 設定された変数と敗北回数を参照し、段階ステートを付与します。
 */

/*~struct~DefeatStageSetting:
 * @param EnemyId
 * @text 敵キャラ管理番号
 * @desc 変数146などに入る管理番号です。
 * @type number
 * @min 1
 * @default 2
 *
 * @param Method
 * @text 敗北方法
 * @desc 変数594などに入る敗北方法の数値です。
 * @type number
 * @min 1
 * @default 1
 *
 * @param States
 * @text 段階ステート
 * @desc 第1段階、第2段階、第3段階…の順に登録してください。
 * @type state[]
 * @default []
 */

(() => {
    "use strict";

    const pluginName = "DefeatMethodStageMZ";
    const params = PluginManager.parameters(pluginName);

    const warn = (...args) => {
        console.warn(`[${pluginName}]`, ...args);
    };

    function parseArray(value, label) {
        try {
            const result = JSON.parse(value || "[]");

            if (!Array.isArray(result)) {
                throw new Error("配列ではありません");
            }

            return result;
        } catch (error) {
            warn(`${label}の設定を読み込めません。`, error);
            return [];
        }
    }

    function variableParameter(name, fallback) {
        const value = Number(params[name] || fallback);

        return Number.isInteger(value) && value > 0
            ? value
            : fallback;
    }

    const actorVariable = variableParameter("ActorVariable", 147);
    const enemyVariable = variableParameter("EnemyVariable", 146);

    // 通常は変数594を参照
    const methodVariable = variableParameter("MethodVariable", 594);

    // 1または2が入っている場合、変数594より優先
    const subMethodVariable = variableParameter("SubMethodVariable", 361);

    const eventVariable = variableParameter("EventVariable", 153);

    const shareStages = params.ShareStages === "true";

    function animationParameter(name, fallback) {
        return parseArray(
            params[name] || fallback,
            name
        ).map(Number).filter(id => Number.isInteger(id) && id > 0);
    }

    const normalAnimationIds = animationParameter(
        "NormalAnimations",
        '["49"]'
    );

    const maxAnimationIds = animationParameter(
        "MaxAnimations",
        '["49","50"]'
    );

    const settings = [];

    for (const raw of parseArray(
        params.StageSettings,
        "敗北方法別ステート設定"
    )) {
        try {
            const entry = typeof raw === "string"
                ? JSON.parse(raw)
                : raw;

            const enemyId = Number(entry.EnemyId);
            const method = Number(entry.Method);

            const states = parseArray(
                entry.States,
                `敵番号${enemyId}・敗北方法${method}の段階ステート`
            ).map(Number);

            if (
                !Number.isInteger(enemyId) ||
                enemyId <= 0 ||
                !Number.isInteger(method) ||
                method <= 0
            ) {
                warn("敵番号または敗北方法が不正です。", entry);
                continue;
            }

            settings.push({ enemyId, method, states });
        } catch (error) {
            warn("ステート設定を読み込めません。", error);
        }
    }

    function validateRows(rows) {
        const methods = new Set();

        for (const row of rows) {
            if (methods.has(row.method)) {
                warn(
                    "同じ敵番号・敗北方法が重複しています。",
                    row.enemyId,
                    row.method
                );
                return false;
            }

            methods.add(row.method);

            if (
                row.states.length === 0 ||
                row.states.some(id =>
                    !Number.isInteger(id) ||
                    id <= 0 ||
                    !$dataStates[id]
                ) ||
                new Set(row.states).size !== row.states.length
            ) {
                warn(
                    "段階ステートが空、無効、または重複しています。",
                    row
                );
                return false;
            }
        }

        return true;
    }

    function playAnimations(ids) {
        const eventId = Number($gameVariables.value(eventVariable));
        const character = $gameMap.event(eventId);

        if (!character) {
            warn(
                "アニメーション対象イベントが見つかりません。",
                eventId
            );
            return;
        }

        for (const animationId of ids) {
            if (!$dataAnimations[animationId]) {
                warn(
                    "指定アニメーションが存在しません。",
                    animationId
                );
                continue;
            }

            $gameTemp.requestAnimation([character], animationId);
        }
    }

    function applyStages() {
        const actorId = Number($gameVariables.value(actorVariable));
        const type = Number($gameVariables.value(enemyVariable));

        // 変数594の値
        const normalMethod = Number(
            $gameVariables.value(methodVariable)
        );

        // 変数361の値
        const subMethod = Number(
            $gameVariables.value(subMethodVariable)
        );

        // 変数361が1または2なら、変数361を優先する。
        // isSubMethodModeで、どちらの変数が採用されたかを記録する。
        const isSubMethodMode = [1, 2].includes(subMethod);

        const method = isSubMethodMode
            ? subMethod
            : normalMethod;

        // 変数361と変数594が両方とも0なら、何もせず終了
        if (subMethod === 0 && normalMethod === 0) {
            return;
        }            

        if (
            !Number.isInteger(actorId) ||
            actorId <= 0 ||
            !$dataActors[actorId]
        ) {
            warn("アクターIDが不正です。", actorId);
            return;
        }

        const actor = $gameActors.actor(actorId);

        const selectedRows = settings.filter(row =>
            row.enemyId === type && row.method === method
        );

        if (selectedRows.length !== 1) {
            warn(
                "対応設定がないか、設定が重複しています。",
                "敵番号:", type,
                "敗北方法:", method
            );
            return;
        }

        const selected = selectedRows[0];

        const relatedRows = shareStages
            ? settings.filter(row => row.enemyId === type)
            : [selected];

        if (!validateRows(relatedRows)) {
            return;
        }

        const records = window.EnemyInteractionRecords;

        if (!records || typeof records.get !== "function") {
            warn(
                "EnemyInteractionRecordsが見つかりません。",
                "ステートを付与しません。"
            );
            return;
        }

        // 敗北方法に応じて、参照する記録を切り替える
        // method は、初期設定では変数594の値
        const recordKeys = {
            1: "stateATalkMiss",
            2: "stateBTalkMiss"
        };

        const recordKey = recordKeys[method];

        // 1・2以外の場合は処理しない
        if (!recordKey) {
            warn(
                "参照する記録が設定されていません。",
                "敗北方法:", method
            );
            return;
        }

        const rawDefeatCount = Number(
            records.get(actorId, type, recordKey)
        );

        // 不正な値は安全のため0として扱う。
        // マイナス値も0に補正する。
        const defeatCount = Number.isFinite(rawDefeatCount)
            ? Math.max(0, rawDefeatCount)
            : 0;

        let advanceCount;

        if (isSubMethodMode) {
            // 変数361が採用された場合
            //
            // 記録0：1段階進める
            // 記録1：2段階進める
            // 記録2以上：3段階進める
            advanceCount = defeatCount >= 2
                ? 3
                : defeatCount === 1
                    ? 2
                    : 1;
        } else {
            // 変数594が採用された場合は従来どおり
            //
            // 記録0：何もしない
            // 記録1：2段階進める
            // 記録2以上：3段階進める
            if (defeatCount <= 0) {
                return;
            }

            advanceCount = defeatCount >= 2 ? 3 : 2;
        }

        // 独立設定：今回の方法だけを調べます。
        // 共有設定：同じ敵番号の全方法を調べます。
        let currentIndex = -1;

        for (const row of relatedRows) {
            for (let i = row.states.length - 1; i >= 0; i--) {
                if (actor.isStateAffected(row.states[i])) {
                    currentIndex = Math.max(currentIndex, i);
                    break;
                }
            }
        }

        const group = selected.states;
        const maxIndex = group.length - 1;

        const nextIndex = Math.min(
            currentIndex + advanceCount,
            maxIndex
        );

        const nextState = group[nextIndex];
        const reachesMaximum = nextIndex === maxIndex;

        const relatedStateIds = [
            ...new Set(relatedRows.flatMap(row => row.states))
        ];

        // 独立設定では、元のスクリプト同様、
        // 最大段階の再付与・解除は行いません。
        //
        // 共有設定では、方法が切り替わった場合や、
        // 別段階のステートが残っている場合も整理します。
        const needsChange = shareStages
            ? (
                !actor.isStateAffected(nextState) ||
                relatedStateIds.some(id =>
                    id !== nextState && actor.isStateAffected(id)
                )
            )
            : nextIndex !== currentIndex;

        if (needsChange) {
            // 無効な付与先への変更で旧ステートを失わないよう、
            // 解除前に標準の付与可否を確認します。
            if (!actor.isStateAddable(nextState)) {
                warn(
                    "付与先ステートが無効化されているなどの理由で",
                    "変更できません。",
                    "アクターID:", actorId,
                    "ステートID:", nextState
                );
                return;
            }

            for (const stateId of relatedStateIds) {
                actor.removeState(stateId);
            }

            actor.addState(nextState);

            if (!actor.isStateAffected(nextState)) {
                warn(
                    "ステートが付与されませんでした。",
                    "他プラグインインの付与条件などを確認してください。",
                    "アクターID:", actorId,
                    "ステートID:", nextState
                );
                return;
            }
        }

        playAnimations(
            reachesMaximum
                ? maxAnimationIds
                : normalAnimationIds
        );
    }

    PluginManager.registerCommand(
        pluginName,
        "Apply",
        applyStages
    );
})();