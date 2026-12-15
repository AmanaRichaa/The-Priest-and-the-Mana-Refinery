(() => {

window.calcStateDamage = function(a, b) {

    const enemy = a.enemy();

    let maxDamage = 0;

    for (let i = 1; i <= 50; i++) {

        const meta = enemy.meta["damageCondition" + i];

        if (!meta) continue;

        const data = meta.split(",");

        const formula = data[0];

        // 倍率+固定値
        const rateData = data[1].split("+");

        const rate = Number(rateData[0] || 1);
        const plus = Number(rateData[1] || 0);

        const states = data.slice(2).map(Number);

        // ステート一致確認
        const matched = b.states().some(state =>
            states.includes(state.id)
        );

        if (!matched) continue;

        let damage = 0;

        // 基礎計算
        if (formula === "physical") {

            damage = a.atk - b.def;

        } else if (formula === "magic") {

            damage = a.mat - b.mdf;

        } else if (formula === "mixed") {

            damage = (
                (a.atk + a.mat)
                - (b.def + b.mdf)
            );

        }

        // 倍率 + 固定値
        damage = (damage * rate) + plus;

        // 最大ダメ採用
        maxDamage = Math.max(maxDamage, damage);

    }

    // 条件一致なし
    if (maxDamage <= 0) {
        maxDamage = a.atk - b.def;
    }

    // 最低保証
    maxDamage = Math.max(1, maxDamage);

    return Math.floor(maxDamage);

};

})();