(() => {

const ITEM_SEAL_STATES = [17];

// SRPGコマンド生成時
const _Window_ActorCommand_addItemCommand =
    Window_ActorCommand.prototype.addItemCommand;

Window_ActorCommand.prototype.addItemCommand = function() {

    const actor = this._actor;

    // いずれかのステートにかかっているか
    const sealed = actor &&
        ITEM_SEAL_STATES.some(stateId =>
            actor.isStateAffected(stateId)
        );

    // 該当ならアイテムコマンド非表示
    if (sealed) {
        return;
    }

    _Window_ActorCommand_addItemCommand.call(this);
};

})();