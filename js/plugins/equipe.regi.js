(() => {

const rules = {
    25: [5],   
    26: [5,11],
    27: [5,11,17],
    28: [2],
    29: [2,8],
    30: [2,8,14],
    31: [4],
    32: [4,10],
    33: [4,10,16],
    34: [3],
    35: [3,9],
    36: [3,9,15],
    37: [1],
    38: [1,7],
    39: [1,7,13],
    40: [6],
    41: [6,12],
    42: [6,12,18],
};

const _Game_BattlerBase_canEquipArmor =
    Game_BattlerBase.prototype.canEquipArmor;

Game_BattlerBase.prototype.canEquipArmor = function(item) {

    if (item) {
        for (const stateId in rules) {

            if (this.isStateAffected(Number(stateId))) {

                const armorList = rules[stateId];

                if (armorList.includes(item.id)) {
                    return false;
                }
            }
        }
    }

    return _Game_BattlerBase_canEquipArmor.call(this, item);
};

})();