/*:
 * @target MZ
 * @plugindesc ゲーム初回起動時の初期音量を設定します。
 * @author kikihato
 *
 * @param masterVolume
 * @text マスター音量
 * @type number
 * @min 0
 * @max 100
 * @default 100
 *
 * @param bgmVolume
 * @text BGM音量
 * @type number
 * @min 0
 * @max 100
 * @default 70
 *
 * @param bgsVolume
 * @text BGS音量
 * @type number
 * @min 0
 * @max 100
 * @default 100
 *
 * @param meVolume
 * @text ME音量
 * @type number
 * @min 0
 * @max 100
 * @default 100
 *
 * @param seVolume
 * @text SE音量
 * @type number
 * @min 0
 * @max 100
 * @default 100
 */

(() => {
    "use strict";

    const pluginName = document.currentScript.src
        .split("/")
        .pop()
        .replace(/\.js$/, "");

    const params = PluginManager.parameters(pluginName);

    const masterVolume = Number(params.masterVolume || 100);
    const bgmVolume = Number(params.bgmVolume || 70);
    const bgsVolume = Number(params.bgsVolume || 100);
    const meVolume = Number(params.meVolume || 100);
    const seVolume = Number(params.seVolume || 100);

    ConfigManager.readVolume = function(config, name) {
        if (name in config) {
            return Number(config[name]).clamp(0, 100);
        }

        switch (name) {
            case "masterVolume":
                return masterVolume;
            case "bgmVolume":
                return bgmVolume;
            case "bgsVolume":
                return bgsVolume;
            case "meVolume":
                return meVolume;
            case "seVolume":
                return seVolume;
            default:
                return 100;
        }
    };
})();