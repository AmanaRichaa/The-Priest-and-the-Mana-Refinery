(() => {

const BLOCK_STATE_ID = 17; // 無効化ステート

const _Game_Action_testApply = Game_Action.prototype.testApply;
Game_Action.prototype.testApply = function(target) {

    if (target && target.isStateAffected(BLOCK_STATE_ID)) {
        return false;
    }

    return _Game_Action_testApply.call(this, target);
};

})();