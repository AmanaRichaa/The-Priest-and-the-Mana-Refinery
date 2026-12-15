/*:
 * @target MZ
 * @plugindesc スキルタイプ封印中のコマンドを選択不能にします
 * @author 自作用
 *
 * @help
 * ステートなどの「スキルタイプ封印」が付いている場合、
 * 対応する「魔法」「必殺技」などのコマンドをグレーアウトし、
 * 選択できないようにします。
 *
 * SRPGギアにも対応します。
 * プラグイン管理ではSRPG_core_MZ.jsより下に配置してください。
 */

(() => {
    "use strict";

    Window_ActorCommand.prototype.addSkillCommands = function() {
        const skillTypes = this._actor.skillTypes();

        for (const stypeId of skillTypes) {
            const name = $dataSystem.skillTypes[stypeId];

            // このスキルタイプが封印されているか
            const enabled = !this._actor.isSkillTypeSealed(stypeId);

            this.addCommand(
                name,
                "skill",
                enabled,
                stypeId
            );
        }
    };
})();