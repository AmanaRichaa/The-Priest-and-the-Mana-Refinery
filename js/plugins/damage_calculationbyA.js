window.calcDamageWithState = function(a, b, type) {

    //--------------------------------
    // 基本ダメージ計算
    //--------------------------------
    var base = 0;

    switch(type) {

        // 物理
        case "physical":
            base = a.atk - b.def;
            break;

        // 魔法
        case "magic":
            base = a.mat - b.mdf;
            break;

        // 複合
        case "hybrid":
            base = (a.atk + a.mat) - (b.def + b.mdf);
            break;

        // 固定100ダメージ
        case "fixed":
            base = 100;
            break;

        // 最大HP20%
        case "percent":
            base = b.mhp * 0.2;
            break;

        // 現在HP30%
        case "currentHp":
            base = b.hp * 0.3;
            break;

        // デフォルト
        default:
            base = a.atk - b.def;
            break;
    }

    //--------------------------------
    // 敵ID → グループ番号
    //--------------------------------
    var eid = b.enemyId();
    var group = ((eid - 1) % 50) + 1;


    // 変数146へ代入
    $gameVariables.setValue(146, group);

    //--------------------------------
    // ステート倍率テーブル
    //左がステート番号、右がエネミーID
    //--------------------------------
    var table = {
        25: { groups: [13,16,20,27,31,42,44], rate: 0.8 },
        26: { groups: [13,16,20,27,31,42,44], rate: 0.5 },
        27: { groups: [13,16,20,27,31,42,44], rate: 0 },
        28: { groups: [2,5,8,15,19,23,27,35,43,45,46], rate: 0.8 },
        29: { groups: [2,5,8,15,19,23,27,35,43,45,46], rate: 0.5 },
        30: { groups: [2,5,8,15,19,23,27,35,43,45,46], rate: 0 },
        31: { groups: [4,17,19,20], rate: 0.8 },
        32: { groups: [4,17,19,20], rate: 0.5 },
        33: { groups: [4,17,19,20], rate: 0 },
        34: { groups: [17,21,23,39,41], rate: 0.8 },
        35: { groups: [17,21,23,39,41], rate: 0.5 },
        36: { groups: [17,21,23,39,41], rate: 0 },
        37: { groups: [3,8,24,29,46], rate: 0.8 },
        38: { groups: [3,8,24,29,46], rate: 0.5 },
        39: { groups: [3,8,24,29,46], rate: 0 },
        40: { groups: [20,21,31,42,44], rate: 0.8 },
        41: { groups: [20,21,31,42,44], rate: 0.5 },
        42: { groups: [20,21,31,42,44], rate: 0 },
        43: { groups: [5,13,17,19,20,21,31,35], rate: 0.95 },
        44: { groups: [5,13,17,19,20,21,31,35], rate: 0.9 },
        45: { groups: [5,13,17,19,20,21,31,35], rate: 0.85 },
        46: { groups: [2,23,27,35], rate: 0.95 },
        47: { groups: [2,23,27,35], rate: 0.9 },
        48: { groups: [2,23,27,35], rate: 0.85 },
        49: { groups: [5,8,24,39], rate: 0.95 },
        50: { groups: [5,8,24,39], rate: 0.9 },
        51: { groups: [5,8,24,39], rate: 0.85 },                        
        101: { groups: [1], rate: 1 },
        102: { groups: [2], rate: 0.8 },
        103: { groups: [2], rate: 0.5 },
        104: { groups: [2], rate: 0 },
        105: { groups: [3], rate: 0.8 },
        106: { groups: [3], rate: 0.5 },
        107: { groups: [3], rate: 0 },
        108: { groups: [5], rate: 0.8 },
        109: { groups: [5], rate: 0.5 },
        110: { groups: [5], rate: 0 },
        111: { groups: [4], rate: 0.8 },
        112: { groups: [4], rate: 0.5 },
        113: { groups: [4], rate: 0 },
        114: { groups: [13], rate: 0.8 },
        115: { groups: [13], rate: 0.5 },
        116: { groups: [13], rate: 0 },
        117: { groups: [8], rate: 0.8 },
        118: { groups: [8], rate: 0.5 },
        119: { groups: [8], rate: 0 },
        120: { groups: [41], rate: 0.8 },
        121: { groups: [41], rate: 0.5 },
        122: { groups: [41], rate: 0 }, 
        123: { groups: [15], rate: 0.8 },
        124: { groups: [15], rate: 0.5 },
        125: { groups: [15], rate: 0 },
        137: { groups: [17], rate: 0.5 },  
        140: { groups: [27], rate: 0.8 },
        141: { groups: [27], rate: 0.5 }, 
        143: { groups: [19], rate: 0 }, 
        147: { groups: [21], rate: 0.5 },  
        149: { groups: [21], rate: 0 }, 
        151: { groups: [39], rate: 0.5 }, 
        156: { groups: [43], rate: 0.9 },
        157: { groups: [43], rate: 0.7 },
        158: { groups: [43], rate: 0.3 },
        160: { groups: [42], rate: 0.8 },
        161: { groups: [42], rate: 0.5 },
        162: { groups: [42], rate: 0 },
        168: { groups: [20], rate: 0.8 },
        169: { groups: [20], rate: 0.5 }, 
        173: { groups: [44], rate: 0.5 },  
        177: { groups: [46], rate: 0.8 },
        178: { groups: [46], rate: 0.5 },                                                                                                                                         
    };

    //--------------------------------
    // ステート補正
    //--------------------------------
    for (var stateId in table) {

        var data = table[stateId];

        if (
            a.isStateAffected(Number(stateId)) &&
            data.groups.includes(group)
        ) {
            base *= data.rate;
        }
    }

    //--------------------------------
    // 最低ダメージ保証
    //--------------------------------
    return Math.max(Math.floor(base), 0);
};