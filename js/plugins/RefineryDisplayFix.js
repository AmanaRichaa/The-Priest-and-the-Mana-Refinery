//=============================================================================
// RefineryDisplayFix.js
// Post-translation display, wrapping, pagination & stability fix for RPG Maker MZ
//=============================================================================
/*:
 * @target MZ
 * @plugindesc v1.0 Post-translation display, wrapping, pagination, Latin NameInput & missing-CG safeguard.
 * @author QA Post-Translation Fix
 *
 * @param enableMessageWrap
 * @text Enable Message Wrapping
 * @desc Word-wrap dialogue lines in Window_Message without shrinking normal font size, and paginate against visible innerHeight.
 * @type boolean
 * @default true
 *
 * @param dialogueNewlineMode
 * @text Dialogue Newline Mode
 * @desc How to handle explicit \n inserted by translation tools in dialogues: off, overflowOnly, sentence, all.
 * @type select
 * @option off
 * @option overflowOnly
 * @option sentence
 * @option all
 * @default sentence
 *
 * @param enableSingleLineFit
 * @text Enable Single-Line Label Fit
 * @desc Compress translated single-line UI labels up to 25%, then reduce font size smoothly (min 60%) instead of 2x squishing.
 * @type boolean
 * @default true
 *
 * @param maxCompressionRatio
 * @text Min Horizontal Scale Ratio
 * @desc Minimum horizontal scale before shrinking font size (0.75 = max 25% compression).
 * @type number
 * @decimals 2
 * @min 0.50
 * @max 1.00
 * @default 0.75
 *
 * @param minFontScale
 * @text Min Font Size Scale
 * @desc Minimum font size multiplier when shrinking narrow UI labels or help blocks (0.60 = 60%).
 * @type number
 * @decimals 2
 * @min 0.40
 * @max 1.00
 * @default 0.60
 *
 * @param enableHelpWrap
 * @text Enable Help & Enemy Status Wrap
 * @desc Word-wrap and fit drawTextEx blocks in Window_Help and fullscrean.js Window_SrpgStatus.
 * @type boolean
 * @default true
 *
 * @param enableBookTextWordWrap
 * @text Enable Encyclopedia Word Wrap
 * @desc Word-wrap EnemyEncyclopediaMZ BookText pages at word boundaries instead of mid-word.
 * @type boolean
 * @default true
 *
 * @param forceLatinNameInput
 * @text Force Latin Name Input Keyboard
 * @desc Display LATIN1/LATIN2 keyboard in Scene_Name without changing System.json locale (preserves NUUN_StatusScreen).
 * @type boolean
 * @default true
 *
 * @param enableMissingPictureGuard
 * @text Enable Missing Failure CG Guard
 * @desc Prevent LoadError crash if CE77 requests a missing failure/Failure_XX picture.
 * @type boolean
 * @default true
 */

(() => {
    "use strict";

    const PLUGIN_NAME = "RefineryDisplayFix";
    const rawParams = PluginManager.parameters(PLUGIN_NAME) || {};

    function parseBool(val, def) {
        if (val === undefined || val === null || val === "") return def;
        return String(val).toLowerCase() === "true";
    }
    function parseNum(val, def) {
        if (val === undefined || val === null || val === "") return def;
        const n = Number(val);
        return Number.isFinite(n) ? n : def;
    }
    function parseStr(val, def) {
        if (val === undefined || val === null || val === "") return def;
        return String(val);
    }

    const CFG = {
        enableMessageWrap: parseBool(rawParams.enableMessageWrap, true),
        dialogueNewlineMode: parseStr(rawParams.dialogueNewlineMode, "sentence"),
        enableSingleLineFit: parseBool(rawParams.enableSingleLineFit, true),
        maxCompressionRatio: Math.max(0.5, Math.min(1.0, parseNum(rawParams.maxCompressionRatio, 0.75))),
        minFontScale: Math.max(0.4, Math.min(1.0, parseNum(rawParams.minFontScale, 0.60))),
        enableHelpWrap: parseBool(rawParams.enableHelpWrap, true),
        enableBookTextWordWrap: parseBool(rawParams.enableBookTextWordWrap, true),
        forceLatinNameInput: parseBool(rawParams.forceLatinNameInput, true),
        enableMissingPictureGuard: parseBool(rawParams.enableMissingPictureGuard, true)
    };

    // =========================================================================
    // 0. Traceability log & state
    // =========================================================================
    const adjustmentLog = [];
    const MAX_LOG = 5000;
    function recordAdjustment(entry) {
        if (adjustmentLog.length < MAX_LOG) {
            adjustmentLog.push(entry);
        }
    }

    // Re-entrancy guards so drawTextEx / character-by-character drawing is never intercepted
    let charByCharDepth = 0;

    // =========================================================================
    // 1. Reliable Private Canvas Measurement & Chromium-85 Grapheme Splitter
    // =========================================================================
    let measureCanvas = null;
    let measureCtx = null;
    const widthCache = new Map();
    const MAX_CACHE_SIZE = 12000;

    function getMeasureCtx() {
        if (!measureCtx) {
            measureCanvas = document.createElement("canvas");
            measureCtx = measureCanvas.getContext("2d");
        }
        return measureCtx;
    }

    function fontsReady() {
        if (typeof FontManager === "undefined" || !FontManager._states) return false;
        const states = Object.values(FontManager._states);
        if (states.length === 0) return false;
        for (let i = 0; i < states.length; i++) {
            if (states[i] !== "loaded") return false;
        }
        return true;
    }

    function makeFontString(fontFace, fontSize, fontBold, fontItalic) {
        const italic = fontItalic ? "Italic " : "";
        const bold = fontBold ? "Bold " : "";
        return italic + bold + fontSize + "px " + (fontFace || ($gameSystem ? $gameSystem.mainFontFace() : "sans-serif"));
    }

    // Chromium 85 compatible grapheme splitter (handles surrogates, ZWJ, skin tones, VS15/16, combining marks \p{M})
    const COMBINING_RE = /^\p{M}/u;
    function splitGraphemes(str) {
        const result = [];
        const len = str.length;
        let i = 0;
        while (i < len) {
            const cp = str.codePointAt(i);
            let step = cp > 0xffff ? 2 : 1;
            let cluster = str.slice(i, i + step);
            i += step;
            while (i < len) {
                const nextCp = str.codePointAt(i);
                const nextStep = nextCp > 0xffff ? 2 : 1;
                const nextCh = str.slice(i, i + nextStep);
                // Combining marks, variation selectors, skin-tone modifiers
                if (
                    COMBINING_RE.test(nextCh) ||
                    nextCp === 0xfe0e || nextCp === 0xfe0f ||
                    (nextCp >= 0x1f3fb && nextCp <= 0x1f3ff)
                ) {
                    cluster += nextCh;
                    i += nextStep;
                    continue;
                }
                // ZWJ joins next emoji/character
                if (nextCp === 0x200d && i + nextStep < len) {
                    const afterCp = str.codePointAt(i + nextStep);
                    const afterStep = afterCp > 0xffff ? 2 : 1;
                    cluster += nextCh + str.slice(i + nextStep, i + nextStep + afterStep);
                    i += nextStep + afterStep;
                    continue;
                }
                break;
            }
            result.push(cluster);
        }
        return result;
    }

    function measureTextExact(text, fontFace, fontSize, fontBold, fontItalic) {
        if (!text) return 0;
        const canCache = fontsReady();
        const key = canCache ? (fontFace + "|" + fontSize + "|" + (fontBold ? 1 : 0) + "|" + (fontItalic ? 1 : 0) + "|" + text) : "";
        if (canCache && widthCache.has(key)) {
            return widthCache.get(key);
        }
        const ctx = getMeasureCtx();
        ctx.font = makeFontString(fontFace, fontSize, fontBold, fontItalic);
        const wholeW = ctx.measureText(text).width;
        let sumW = wholeW;
        // For short strings or strings with special chars, check grapheme sum as upper bound
        if (text.length > 1 && text.length <= 160) {
            const gs = splitGraphemes(text);
            let s = 0;
            for (let i = 0; i < gs.length; i++) {
                s += ctx.measureText(gs[i]).width;
            }
            if (s > sumW) sumW = s;
        }
        const w = Math.max(wholeW, sumW);
        if (canCache) {
            if (widthCache.size >= MAX_CACHE_SIZE) widthCache.clear();
            widthCache.set(key, w);
        }
        return w;
    }

    function isCjkChar(ch) {
        if (!ch) return false;
        const cp = ch.codePointAt(0);
        return (
            (cp >= 0x3040 && cp <= 0x30ff) ||
            (cp >= 0x3400 && cp <= 0x9fff) ||
            (cp >= 0xf900 && cp <= 0xfaff) ||
            (cp >= 0xff01 && cp <= 0xff60)
        );
    }

    const NO_BREAK_BEFORE = "、。！？）」』】….,!?;:)]}%”’»";
    const NO_BREAK_AFTER = "（「『【«([{\"“‘";

    // =========================================================================
    // 2. Escape-Code-Aware Tokenizer & Word Wrapper (MZ + CombineCharacterEC + NRP)
    // =========================================================================
    // Matches escape sequence at index i of text starting with \x1b
    function matchEscapeAt(text, i) {
        const sub = text.slice(i);
        // CombineCharacterEC: \VS[...], \PS[...], \EC[...], \AT[...], \WAT[...], \UL[...], \CC[...]
        let m = /^\x1b(VS|PS|EC|AT|WAT|UL|CC)\[(.+?)\]/i.exec(sub);
        if (m) {
            const code = m[1].toUpperCase();
            let inner = m[2];
            if (code === "CC") {
                const parts = inner.split(",");
                inner = parts[1] || "";
            }
            return { raw: m[0], code, inner, len: m[0].length, type: "combine" };
        }
        // Font size \FS[n]
        m = /^\x1bFS\[(\d+)\]/i.exec(sub);
        if (m) {
            return { raw: m[0], code: "FS", param: Number(m[1]), len: m[0].length, type: "fontsize" };
        }
        // Icon \I[n]
        m = /^\x1bI\[(\d+)\]/i.exec(sub);
        if (m) {
            return { raw: m[0], code: "I", param: Number(m[1]), len: m[0].length, type: "icon" };
        }
        // Position / layout codes that forbid rewrapping that line: \PX[n], \PY[n], \LW[n]
        m = /^\x1b(PX|PY|LW)\[([^\]]*)\]/i.exec(sub);
        if (m) {
            return { raw: m[0], code: m[1].toUpperCase(), param: m[2], len: m[0].length, type: "layout" };
        }
        // Color \C[n] or other bracketed codes \OC[n], \OW[n], etc.
        m = /^\x1b([A-Z]+)\[(\d+)\]/i.exec(sub);
        if (m) {
            return { raw: m[0], code: m[1].toUpperCase(), param: Number(m[2]), len: m[0].length, type: "code" };
        }
        // Single-char escape codes: \{, \}, \., \|, \!, \>, \<, \^, \$, \\
        m = /^\x1b([\{\}\.\|\!\>\<\^\$\\])/.exec(sub);
        if (m) {
            const sym = m[1];
            let type = "code";
            if (sym === "{") type = "fontinc";
            else if (sym === "}") type = "fontdec";
            else if (sym === ">") type = "instant_on";
            else if (sym === "<") type = "instant_off";
            return { raw: m[0], code: sym, len: m[0].length, type };
        }
        // Generic alphabetic escape code without bracket
        m = /^\x1b([A-Z]+)/i.exec(sub);
        if (m) {
            return { raw: m[0], code: m[1].toUpperCase(), len: m[0].length, type: "code" };
        }
        return { raw: text[i], code: "", len: 1, type: "char" };
    }

    function applyFontCode(tok, curFs) {
        if (tok.type === "fontsize") return Math.max(12, Math.min(96, tok.param));
        if (tok.type === "fontinc") return curFs <= 96 ? curFs + 12 : curFs;
        if (tok.type === "fontdec") return curFs >= 24 ? curFs - 12 : curFs;
        return curFs;
    }

    function tokenVisibleText(tok) {
        if (tok.type === "combine") return tok.inner;
        if (tok.type === "text") return tok.raw;
        return "";
    }

    // Tokenize one logical line (no \n) into atomic wrappable units (codes, spaces, words, icons, CJK)
    function tokenizeLine(line) {
        const rawTokens = [];
        let i = 0;
        const len = line.length;
        while (i < len) {
            if (line[i] === "\x1b") {
                const esc = matchEscapeAt(line, i);
                rawTokens.push(esc);
                i += esc.len;
                continue;
            }
            if (line[i] === " " || line[i] === "\t") {
                let j = i + 1;
                while (j < len && (line[j] === " " || line[j] === "\t")) j++;
                rawTokens.push({ raw: line.slice(i, j), type: "space" });
                i = j;
                continue;
            }
            // Read plain text segment until next escape or whitespace
            let j = i;
            while (j < len && line[j] !== "\x1b" && line[j] !== " " && line[j] !== "\t") j++;
            const seg = line.slice(i, j);
            const graphemes = splitGraphemes(seg);
            let buf = "";
            for (let g = 0; g < graphemes.length; g++) {
                const ch = graphemes[g];
                const prev = g > 0 ? graphemes[g - 1] : "";
                const next = g + 1 < graphemes.length ? graphemes[g + 1] : "";
                if (isCjkChar(ch)) {
                    if (buf) {
                        rawTokens.push({ raw: buf, type: "text" });
                        buf = "";
                    }
                    rawTokens.push({ raw: ch, type: "text", cjk: true });
                } else {
                    buf += ch;
                    // Allow break after hyphen between letters, or after ellipsis followed by a letter
                    const isHyphenBetweenLetters =
                        (ch === "-" || ch === "—") &&
                        /[A-Za-z0-9]/.test(prev) &&
                        /[A-Za-z0-9]/.test(next);
                    const isEllipsisBeforeLetter =
                        ch === "…" && /[A-Za-z0-9]/.test(next);
                    const isTripleDotBeforeLetter =
                        buf.endsWith("...") && /[A-Za-z0-9]/.test(next);
                    if (isHyphenBetweenLetters || isEllipsisBeforeLetter || isTripleDotBeforeLetter) {
                        rawTokens.push({ raw: buf, type: "text", softBreakAfter: true });
                        buf = "";
                    }
                }
            }
            if (buf) rawTokens.push({ raw: buf, type: "text" });
            i = j;
        }
        return rawTokens;
    }

    function measureToken(tok, fontFace, curFs, fontBold, fontItalic) {
        if (tok.type === "icon") {
            return (typeof ImageManager !== "undefined" ? ImageManager.iconWidth : 32) + 4;
        }
        if (tok.type === "combine") {
            return measureTextExact(tok.inner, fontFace, curFs, fontBold, fontItalic);
        }
        if (tok.type === "text" || tok.type === "space") {
            return measureTextExact(tok.raw, fontFace, curFs, fontBold, fontItalic);
        }
        return 0;
    }

    function hasLayoutCode(tokens) {
        for (let i = 0; i < tokens.length; i++) {
            if (tokens[i].type === "layout") return true;
        }
        return false;
    }

    // Group adjacent non-space tokens that must stay together (e.g. \C[2]Word\C[0], or kinsoku)
    function groupTokensForWrap(tokens) {
        const units = [];
        let cur = [];
        function flush() {
            if (cur.length > 0) {
                units.push(cur);
                cur = [];
            }
        }
        for (let i = 0; i < tokens.length; i++) {
            const t = tokens[i];
            if (t.type === "space") {
                flush();
                units.push([t]);
                continue;
            }
            if (t.type === "icon") {
                // Break allowed after icon if followed by text/word
                cur.push(t);
                flush();
                continue;
            }
            if (t.type === "text" && t.cjk) {
                const ch = t.raw;
                if (NO_BREAK_BEFORE.indexOf(ch) >= 0) {
                    // Attach to previous unit if any
                    if (cur.length > 0) {
                        cur.push(t);
                    } else if (units.length > 0 && units[units.length - 1][0].type !== "space") {
                        units[units.length - 1].push(t);
                    } else {
                        cur.push(t);
                    }
                    flush();
                } else if (NO_BREAK_AFTER.indexOf(ch) >= 0) {
                    flush();
                    cur.push(t);
                } else {
                    flush();
                    cur.push(t);
                    flush();
                }
                continue;
            }
            cur.push(t);
            if (t.softBreakAfter) {
                flush();
            }
        }
        flush();
        return units;
    }

    function measureUnit(unit, fontFace, startFs, fontBold, fontItalic) {
        let fs = startFs;
        let w = 0;
        let maxFs = fs;
        for (let i = 0; i < unit.length; i++) {
            const t = unit[i];
            fs = applyFontCode(t, fs);
            if (fs > maxFs) maxFs = fs;
            w += measureToken(t, fontFace, fs, fontBold, fontItalic);
        }
        return { width: w, endFs: fs, maxFs };
    }

    function unitRaw(unit) {
        let s = "";
        for (let i = 0; i < unit.length; i++) s += unit[i].raw;
        return s;
    }

    function unitVisible(unit) {
        let s = "";
        for (let i = 0; i < unit.length; i++) s += tokenVisibleText(unit[i]);
        return s;
    }

    function unitIsSpace(unit) {
        return unit.length === 1 && unit[0].type === "space";
    }

    function unitIsZeroWidthOnly(unit) {
        for (let i = 0; i < unit.length; i++) {
            const ty = unit[i].type;
            if (ty === "text" || ty === "space" || ty === "icon" || ty === "combine") return false;
        }
        return true;
    }

    // Break an overlong single plain text token across graphemes so it never overflows availW
    function breakOverlongUnit(unit, availW, fontFace, startFs, fontBold, fontItalic) {
        // Only split simple text units; keep combine/code intact if cannot split cleanly
        if (unit.length === 1 && unit[0].type === "text" && !unit[0].cjk) {
            const gs = splitGraphemes(unit[0].raw);
            const pieces = [];
            let buf = "";
            let bufW = 0;
            for (let i = 0; i < gs.length; i++) {
                const gw = measureTextExact(gs[i], fontFace, startFs, fontBold, fontItalic);
                if (buf && bufW + gw > availW) {
                    pieces.push([{ raw: buf, type: "text" }]);
                    buf = gs[i];
                    bufW = gw;
                } else {
                    buf += gs[i];
                    bufW += gw;
                }
            }
            if (buf) pieces.push([{ raw: buf, type: "text" }]);
            return pieces;
        }
        return [unit];
    }

    // Wrap a single paragraph (no \n) within availW. Returns { lines: string[], wrapped: boolean, endFs, endInstant }
    function wrapParagraph(para, availW, fontFace, startFs, fontBold, fontItalic, startInstant, avoidOrphan) {
        if (!para || availW < startFs * 2) {
            return { lines: [para], wrapped: false, endFs: startFs, endInstant: startInstant };
        }
        const tokens = tokenizeLine(para);
        if (hasLayoutCode(tokens)) {
            let fs = startFs;
            for (let i = 0; i < tokens.length; i++) fs = applyFontCode(tokens[i], fs);
            return { lines: [para], wrapped: false, endFs: fs, endInstant: startInstant };
        }
        const units = groupTokensForWrap(tokens);
        // Fast check: does the whole paragraph already fit?
        let totalW = 0;
        let checkFs = startFs;
        for (let i = 0; i < units.length; i++) {
            const m = measureUnit(units[i], fontFace, checkFs, fontBold, fontItalic);
            totalW += m.width;
            checkFs = m.endFs;
        }
        if (totalW <= availW) {
            return { lines: [para], wrapped: false, endFs: checkFs, endInstant: startInstant };
        }

        // Expand any single unit wider than availW by grapheme splitting
        const expandedUnits = [];
        let scanFs = startFs;
        for (let i = 0; i < units.length; i++) {
            const u = units[i];
            const m = measureUnit(u, fontFace, scanFs, fontBold, fontItalic);
            if (m.width > availW && !unitIsSpace(u)) {
                const pieces = breakOverlongUnit(u, availW, fontFace, scanFs, fontBold, fontItalic);
                for (let p = 0; p < pieces.length; p++) expandedUnits.push(pieces[p]);
            } else {
                expandedUnits.push(u);
            }
            scanFs = m.endFs;
        }

        // Greedy line builder storing unit lists per line (so we can pull 1 word for orphan prevention)
        const lineUnits = [];
        let curLine = [];
        let curW = 0;
        let curFs = startFs;
        let lineStartFs = startFs;
        const lineStartFsList = [startFs];

        for (let i = 0; i < expandedUnits.length; i++) {
            const u = expandedUnits[i];
            const m = measureUnit(u, fontFace, curFs, fontBold, fontItalic);

            if (unitIsSpace(u) && curLine.length === 0) {
                // Drop leading spaces after an automatic wrap (preserve only on line 0!)
                if (lineUnits.length === 0) {
                    curLine.push(u);
                    curW += m.width;
                }
                continue;
            }

            if (curLine.length > 0 && curW + m.width > availW && !unitIsSpace(u) && !unitIsZeroWidthOnly(u)) {
                // Trim trailing spaces from curLine
                while (curLine.length > 0 && unitIsSpace(curLine[curLine.length - 1])) {
                    curLine.pop();
                }
                lineUnits.push(curLine);
                curLine = [u];
                lineStartFs = curFs;
                lineStartFsList.push(lineStartFs);
                curW = m.width;
                curFs = m.endFs;
            } else {
                curLine.push(u);
                curW += m.width;
                curFs = m.endFs;
            }
        }
        if (curLine.length > 0) {
            lineUnits.push(curLine);
        }

        // Orphan prevention (Section 4): if wrapped >= 2 lines and last line is a single short word (<= 8 visible chars)
        if (avoidOrphan && lineUnits.length >= 2) {
            const lastIdx = lineUnits.length - 1;
            const prevIdx = lastIdx - 1;
            const lastVis = lineUnits[lastIdx].map(unitVisible).join("").trim();
            const isShortSingleWord = lastVis.length > 0 && lastVis.length <= 8 && !/\s/.test(lastVis);
            if (isShortSingleWord && lineUnits[prevIdx].length >= 3) {
                // Find the last non-space unit on prevLine (and preceding space)
                let k = lineUnits[prevIdx].length - 1;
                while (k >= 0 && unitIsSpace(lineUnits[prevIdx][k])) k--;
                if (k > 0) {
                    const candidatePrev = lineUnits[prevIdx].slice(0, k);
                    while (candidatePrev.length > 0 && unitIsSpace(candidatePrev[candidatePrev.length - 1])) {
                        candidatePrev.pop();
                    }
                    const moved = lineUnits[prevIdx].slice(k);
                    const candidateLast = moved.concat([{ raw: " ", type: "space" }]).concat(lineUnits[lastIdx]);
                    // Check prev still has visible text and candidateLast fits availW
                    const prevVis = candidatePrev.map(unitVisible).join("").trim();
                    if (prevVis.length > 0) {
                        let testW = 0;
                        let testFs = lineStartFsList[prevIdx];
                        for (let p = 0; p < candidatePrev.length; p++) {
                            testFs = measureUnit(candidatePrev[p], fontFace, testFs, fontBold, fontItalic).endFs;
                        }
                        for (let p = 0; p < candidateLast.length; p++) {
                            const m2 = measureUnit(candidateLast[p], fontFace, testFs, fontBold, fontItalic);
                            testW += m2.width;
                            testFs = m2.endFs;
                        }
                        if (testW <= availW) {
                            lineUnits[prevIdx] = candidatePrev;
                            lineUnits[lastIdx] = candidateLast;
                        }
                    }
                }
            }
        }

        // Convert unit arrays back to strings, preserving \> across auto-wrapped continuations
        let instantActive = startInstant;
        const outLines = [];
        for (let li = 0; li < lineUnits.length; li++) {
            let s = "";
            if (li > 0 && instantActive) {
                s += "\x1b>";
            }
            const lu = lineUnits[li];
            for (let ui = 0; ui < lu.length; ui++) {
                const u = lu[ui];
                for (let ti = 0; ti < u.length; ti++) {
                    if (u[ti].type === "instant_on") instantActive = true;
                    else if (u[ti].type === "instant_off") instantActive = false;
                }
                s += unitRaw(u);
            }
            outLines.push(s);
        }

        return {
            lines: outLines,
            wrapped: outLines.length > 1,
            endFs: curFs,
            endInstant: instantActive
        };
    }

    // Rejoin explicit \n according to dialogueNewlineMode ("off", "overflowOnly", "sentence", "all")
    function stripTrailingCodesForCheck(line) {
        return line.replace(/(?:\x1b(?:[A-Z]+\[[^\]]*\]|[\{\}\.\|\!\>\<\^\$\\])|\s)+$/gi, "");
    }
    function stripLeadingCodesForCheck(line) {
        return line.replace(/^(?:\x1b(?:[A-Z]+\[[^\]]*\]|[\{\}\.\|\!\>\<\^\$\\]))+/gi, "");
    }
    function endsWithSentencePunct(line) {
        const clean = stripTrailingCodesForCheck(line);
        if (!clean) return true;
        return /[.!?…♡♪»”’"')\]—–:。！？）」』】]$/.test(clean);
    }
    function startsWithHardBreakLine(line) {
        if (!line || !line.trim()) return true;
        if (/^\x1b(?:PX|PY|LW)\[/i.test(line)) return true;
        const clean = stripLeadingCodesForCheck(line);
        if (/^[\s　]/.test(clean)) return true;
        if (/^(?:[-—–・•「『【«]|[\(\[]\s*)/.test(clean)) return true;
        return false;
    }

    function joinTwoLines(a, b) {
        const cleanA = stripTrailingCodesForCheck(a);
        const cleanB = stripLeadingCodesForCheck(b);
        const lastCh = cleanA ? cleanA[cleanA.length - 1] : "";
        const firstCh = cleanB ? cleanB[0] : "";
        if (/\s$/.test(a) || /^\s/.test(b) || (isCjkChar(lastCh) && isCjkChar(firstCh))) {
            return a + b;
        }
        return a + " " + b;
    }

    function preprocessDialogueNewlines(text, mode) {
        if (mode === "off" || mode === "overflowOnly" || text.indexOf("\n") < 0) {
            return text;
        }
        const rawLines = text.split("\n");
        const out = [];
        for (let i = 0; i < rawLines.length; i++) {
            const line = rawLines[i];
            if (out.length === 0) {
                out.push(line);
                continue;
            }
            const prev = out[out.length - 1];
            const prevEmpty = !prev.trim();
            const curEmpty = !line.trim();
            if (prevEmpty || curEmpty || startsWithHardBreakLine(line)) {
                out.push(line);
                continue;
            }
            if (mode === "all") {
                out[out.length - 1] = joinTwoLines(prev, line);
            } else if (mode === "sentence") {
                if (endsWithSentencePunct(prev)) {
                    out.push(line);
                } else {
                    out[out.length - 1] = joinTwoLines(prev, line);
                }
            }
        }
        return out.join("\n");
    }

    function wrapConvertedText(text, availW, fontFace, baseFs, fontBold, fontItalic, mode, avoidOrphan) {
        const pre = preprocessDialogueNewlines(text, mode);
        const rawLines = pre.split("\n");
        const out = [];
        let curFs = baseFs;
        let curInstant = false;
        let anyWrapped = (pre !== text);

        for (let i = 0; i < rawLines.length; i++) {
            let line = rawLines[i];
            // overflowOnly: if this line overflows AND next line is a non-empty continuation, merge them first
            if (mode === "overflowOnly" && i + 1 < rawLines.length) {
                const test = wrapParagraph(line, availW, fontFace, curFs, fontBold, fontItalic, curInstant, false);
                if (test.wrapped && rawLines[i + 1].trim() && !startsWithHardBreakLine(rawLines[i + 1])) {
                    line = joinTwoLines(line, rawLines[i + 1]);
                    rawLines[i + 1] = "";
                    i++;
                    anyWrapped = true;
                }
            }
            const res = wrapParagraph(line, availW, fontFace, curFs, fontBold, fontItalic, curInstant, avoidOrphan);
            if (res.wrapped) anyWrapped = true;
            for (let k = 0; k < res.lines.length; k++) {
                out.push(res.lines[k]);
            }
            curFs = res.endFs;
            curInstant = false; // \> resets natively at explicit newline
        }
        return { text: out.join("\n"), changed: anyWrapped };
    }

    // =========================================================================
    // 3. Window_Message: Keep Normal Font Size, Wrap Overflows, Visible Pagination & Style Continuity
    // =========================================================================
    if (CFG.enableMessageWrap) {
        const _WM_startMessage = Window_Message.prototype.startMessage;
        Window_Message.prototype.startMessage = function() {
            this._rdfSavedStyle = null;
            this._rdfPageCount = 0;
            _WM_startMessage.call(this);

            if (this._textState && this._textState.text) {
                const ts = this._textState;
                const startX = this.newLineX(ts);
                const availW = this.innerWidth - startX - 8;
                const fontFace = this.contents ? this.contents.fontFace : $gameSystem.mainFontFace();
                const baseFs = this.contents ? this.contents.fontSize : $gameSystem.mainFontSize();
                const bold = !!(this.contents && this.contents.fontBold);
                const italic = !!(this.contents && this.contents.fontItalic);

                if (availW >= baseFs * 3) {
                    const res = wrapConvertedText(
                        ts.text,
                        availW,
                        fontFace,
                        baseFs,
                        bold,
                        italic,
                        CFG.dialogueNewlineMode,
                        true
                    );
                    if (res.changed && res.text !== ts.text) {
                        recordAdjustment({
                            type: "message_wrap",
                            owner: "Window_Message",
                            availW,
                            beforeLines: ts.text.split("\n").length,
                            afterLines: res.text.split("\n").length,
                            sample: ts.text.replace(/\x1b[^\s]*/g, "").slice(0, 60)
                        });
                        ts.text = res.text;
                        ts.height = this.calcTextHeight(ts);
                    }
                }
            }
        };

        // Track active color & fontSize during page rendering so continuation pages preserve style!
        const _WM_processEscapeCharacter = Window_Message.prototype.processEscapeCharacter;
        Window_Message.prototype.processEscapeCharacter = function(code, textState) {
            _WM_processEscapeCharacter.call(this, code, textState);
            if (this.contents && (code === "C" || code === "FS" || code === "{" || code === "}")) {
                this._rdfSavedStyle = {
                    textColor: this.contents.textColor,
                    fontSize: this.contents.fontSize,
                    fontBold: this.contents.fontBold,
                    fontItalic: this.contents.fontItalic,
                    outlineColor: this.contents.outlineColor,
                    outlineWidth: this.contents.outlineWidth
                };
            }
        };

        const _WM_newPage = Window_Message.prototype.newPage;
        Window_Message.prototype.newPage = function(textState) {
            const isContinuation = textState && textState.index > 0;
            const saved = isContinuation ? this._rdfSavedStyle : null;
            _WM_newPage.call(this, textState);
            this._rdfPageCount = (this._rdfPageCount || 0) + 1;
            if (saved && this.contents) {
                this.contents.textColor = saved.textColor;
                this.contents.fontSize = saved.fontSize;
                this.contents.fontBold = saved.fontBold;
                this.contents.fontItalic = saved.fontItalic;
                this.contents.outlineColor = saved.outlineColor;
                this.contents.outlineWidth = saved.outlineWidth;
                if (textState) {
                    textState.height = this.calcTextHeight(textState);
                }
            }
        };

        // Fix NRP_MessageWindow contents.height=140 > innerHeight=116 vertical clipping!
        const _WM_needsNewPage = Window_Message.prototype.needsNewPage;
        Window_Message.prototype.needsNewPage = function(textState) {
            if (textState && !this.isEndOfText(textState)) {
                const visibleH = Math.min(this.innerHeight, this.contents ? this.contents.height : this.innerHeight);
                if (textState.y + textState.height > visibleH) {
                    return true;
                }
            }
            return _WM_needsNewPage.call(this, textState);
        };

        const _WM_terminateMessage = Window_Message.prototype.terminateMessage;
        Window_Message.prototype.terminateMessage = function() {
            this._rdfSavedStyle = null;
            this._rdfPageCount = 0;
            _WM_terminateMessage.call(this);
        };
    }

    // =========================================================================
    // 4. Char-by-Char Guards & Window Ownership Tracking for Bitmap.drawText
    // =========================================================================
    const _WB_drawTextEx = Window_Base.prototype.drawTextEx;
    Window_Base.prototype.drawTextEx = function(text, x, y, width) {
        charByCharDepth++;
        try {
            return _WB_drawTextEx.call(this, text, x, y, width);
        } finally {
            charByCharDepth--;
        }
    };

    const _WB_flushTextState = Window_Base.prototype.flushTextState;
    if (_WB_flushTextState) {
        Window_Base.prototype.flushTextState = function(textState) {
            charByCharDepth++;
            try {
                return _WB_flushTextState.call(this, textState);
            } finally {
                charByCharDepth--;
            }
        };
    }

    if (Window_Base.prototype.processDrawCombineCharacter) {
        const _WB_pDCC = Window_Base.prototype.processDrawCombineCharacter;
        Window_Base.prototype.processDrawCombineCharacter = function() {
            charByCharDepth++;
            try {
                return _WB_pDCC.apply(this, arguments);
            } finally {
                charByCharDepth--;
            }
        };
    }

    // Track owning Window on each Bitmap via Window.prototype.contents property descriptor
    const contentsDesc = Object.getOwnPropertyDescriptor(Window.prototype, "contents");
    if (contentsDesc && contentsDesc.get && contentsDesc.set) {
        Object.defineProperty(Window.prototype, "contents", {
            get: contentsDesc.get,
            set: function(value) {
                const prev = contentsDesc.get.call(this);
                if (prev && prev._rdfOwner === this) {
                    prev._rdfOwner = null;
                }
                contentsDesc.set.call(this, value);
                if (value) {
                    value._rdfOwner = this;
                }
            },
            configurable: true
        });
    }

    // =========================================================================
    // 5. Single-Line Labels Fit (Bitmap.prototype.drawText)
    // =========================================================================
    if (CFG.enableSingleLineFit) {
        const PURE_NUMERIC_RE = /^[\d\s\/.,:%+\-→←()|×xX〜～]+$/;
        const HAS_LATIN_RE = /[A-Za-z]/;

        const _Bitmap_drawText = Bitmap.prototype.drawText;
        Bitmap.prototype.drawText = function(text, x, y, maxWidth, lineHeight, align) {
            if (
                charByCharDepth > 0 ||
                text === undefined || text === null ||
                !maxWidth || maxWidth <= 0
            ) {
                return _Bitmap_drawText.call(this, text, x, y, maxWidth, lineHeight, align);
            }

            const str = String(text);
            if (!str.trim() || str.length <= 2 || PURE_NUMERIC_RE.test(str) || !HAS_LATIN_RE.test(str)) {
                return _Bitmap_drawText.call(this, text, x, y, maxWidth, lineHeight, align);
            }

            // Never intercept Window_Message or BookText single-run drawing
            const owner = this._rdfOwner;
            const ownerName = owner && owner.constructor ? owner.constructor.name : "Bitmap";
            if (ownerName === "Window_Message" || ownerName === "BookText") {
                return _Bitmap_drawText.call(this, text, x, y, maxWidth, lineHeight, align);
            }

            const origFs = this.fontSize;
            const measW = this.measureTextWidth(str);
            if (measW <= maxWidth) {
                return _Bitmap_drawText.call(this, text, x, y, maxWidth, lineHeight, align);
            }

            const ratio = maxWidth / measW;
            if (ratio >= CFG.maxCompressionRatio) {
                // Mild compression <= 25% — allow native drawText and log it
                recordAdjustment({
                    type: "single_line_compress",
                    owner: ownerName,
                    text: str,
                    maxW: Math.round(maxWidth),
                    measW: Math.round(measW),
                    origFs,
                    newFs: origFs,
                    finalRatio: Number(ratio.toFixed(3)),
                    cause: ownerName + " rect(" + Math.round(x) + "," + Math.round(y) + "," + Math.round(maxWidth) + ")"
                });
                return _Bitmap_drawText.call(this, text, x, y, maxWidth, lineHeight, align);
            }

            // Ratio < maxCompressionRatio (would exceed 25% compression) -> reduce fontSize smoothly!
            const minFs = Math.max(12, Math.floor(origFs * CFG.minFontScale));
            let targetFs = origFs;
            let newMeasW = measW;
            while (targetFs > minFs) {
                targetFs--;
                this.fontSize = targetFs;
                newMeasW = this.measureTextWidth(str);
                if (maxWidth / newMeasW >= CFG.maxCompressionRatio) {
                    break;
                }
            }

            const finalRatio = Math.min(1, maxWidth / Math.max(1, newMeasW));
            recordAdjustment({
                type: "single_line_shrink",
                owner: ownerName,
                text: str,
                maxW: Math.round(maxWidth),
                measW: Math.round(measW),
                origFs,
                newFs: targetFs,
                finalRatio: Number(finalRatio.toFixed(3)),
                cause: ownerName + " rect(" + Math.round(x) + "," + Math.round(y) + "," + Math.round(maxWidth) + ")"
            });

            try {
                this.fontSize = targetFs;
                return _Bitmap_drawText.call(this, text, x, y, maxWidth, lineHeight, align);
            } finally {
                this.fontSize = origFs;
            }
        };
    }

    // =========================================================================
    // 6. drawTextEx Block Word-Wrap + Proportional Shrink (Window_Help & fullscrean.js)
    // =========================================================================
    function scaleFsCodes(text, scale) {
        if (Math.abs(scale - 1.0) < 0.001) return text;
        return text.replace(/(\x1b|\\)FS\[(\d+)\]/gi, (m, prefix, n) => {
            const scaled = Math.max(12, Math.round(Number(n) * scale));
            return prefix + "FS[" + scaled + "]";
        });
    }

    function measureConvertedBlockHeight(text, baseFs, linePad) {
        const lines = text.split("\n");
        let curFs = baseFs;
        let totalH = 0;
        for (let i = 0; i < lines.length; i++) {
            const tokens = tokenizeLine(lines[i]);
            let maxFs = curFs;
            let hasIcon = false;
            for (let t = 0; t < tokens.length; t++) {
                curFs = applyFontCode(tokens[t], curFs);
                if (curFs > maxFs) maxFs = curFs;
                if (tokens[t].type === "icon") hasIcon = true;
            }
            const lh = Math.max(maxFs + linePad, hasIcon ? 36 : 0);
            totalH += lh;
        }
        return totalH;
    }

    function fitBlockExText(win, rawText, availW, availH, baseFs, linePad, ownerTag) {
        if (!rawText) return { text: "", fontSize: baseFs, scale: 1.0, changed: false };
        const converted = win.convertEscapeCharacters(String(rawText));
        const fontFace = win.contents ? win.contents.fontFace : $gameSystem.mainFontFace();
        const bold = !!(win.contents && win.contents.fontBold);
        const italic = !!(win.contents && win.contents.fontItalic);
        const minFs = Math.max(12, Math.floor(baseFs * CFG.minFontScale));

        let bestText = converted;
        let bestFs = baseFs;
        let bestScale = 1.0;

        for (let fs = baseFs; fs >= minFs; fs--) {
            const scale = fs / baseFs;
            const scaledConverted = scaleFsCodes(converted, scale);
            const wrapped = wrapConvertedText(scaledConverted, availW, fontFace, fs, bold, italic, "off", false);
            const h = measureConvertedBlockHeight(wrapped.text, fs, linePad);
            bestText = wrapped.text;
            bestFs = fs;
            bestScale = scale;
            if (h <= availH) {
                break;
            }
        }

        const changed = (bestText !== converted || bestFs !== baseFs);
        if (changed) {
            recordAdjustment({
                type: bestFs < baseFs ? "block_wrap_shrink" : "block_wrap",
                owner: ownerTag,
                availW: Math.round(availW),
                availH: Math.round(availH),
                origFs: baseFs,
                newFs: bestFs,
                sample: String(rawText).replace(/\\[^\s]*/g, "").slice(0, 60)
            });
        }
        return { text: bestText, fontSize: bestFs, scale: bestScale, changed };
    }

    if (CFG.enableHelpWrap) {
        // 6a. Window_Help (Items, Armors, Skills, Equip, Shop)
        const _WHelp_refresh = Window_Help.prototype.refresh;
        Window_Help.prototype.refresh = function() {
            if (!this._text || !this.contents) {
                return _WHelp_refresh.call(this);
            }
            const rect = this.baseTextRect();
            const baseFs = $gameSystem ? $gameSystem.mainFontSize() : 24;
            const availW = Math.max(48, rect.width - 4);
            const availH = Math.max(36, this.innerHeight);

            this.contents.clear();
            this.resetFontSettings();
            const fit = fitBlockExText(this, this._text, availW, availH, baseFs, 8, "Window_Help");
            if (!fit.changed) {
                // Draw via exact original path for zero diff on already-fitting descriptions!
                return _WHelp_refresh.call(this);
            }

            const origCalc = this.calcTextHeight;
            const origReset = this.resetFontSettings;
            const targetFs = fit.fontSize;
            const linePad = targetFs < baseFs ? Math.max(4, Math.round(8 * fit.scale)) : 8;
            try {
                this.resetFontSettings = function() {
                    origReset.call(this);
                    if (this.contents) this.contents.fontSize = targetFs;
                };
                this.calcTextHeight = function(textState) {
                    const maxFs = this.maxFontSizeInLine ? this.maxFontSizeInLine(textState.text.slice(textState.index)) : targetFs;
                    return Math.max(maxFs + linePad, Math.round(this.lineHeight() * fit.scale));
                };
                this.resetFontSettings();
                const textState = this.createTextState(fit.text, rect.x, rect.y, rect.width);
                charByCharDepth++;
                try {
                    this.processAllText(textState);
                } finally {
                    charByCharDepth--;
                }
            } finally {
                this.calcTextHeight = origCalc;
                this.resetFontSettings = origReset;
                this.resetFontSettings();
            }
        };

        // 6b. fullscrean.js Window_SrpgStatus (drawEnemyMessage & drawLeftBottomMessage)
        if (typeof Window_SrpgStatus !== "undefined" && Window_SrpgStatus.prototype) {
            const _origDrawEnemyMessage = Window_SrpgStatus.prototype.drawEnemyMessage;
            if (typeof _origDrawEnemyMessage === "function") {
                Window_SrpgStatus.prototype.drawEnemyMessage = function(text) {
                    if (!text) return _origDrawEnemyMessage.call(this, text);
                    const startX = Graphics.boxWidth / 2 + 12;
                    // Ignore transient pre-resize refresh in fullscrean.js setBattler (when width is still half-screen)
                    if (this.innerWidth < startX + 60) {
                        return _origDrawEnemyMessage.call(this, text);
                    }
                    const availW = Math.min(Graphics.boxWidth / 2 - 24, this.innerWidth - startX - 6);
                    const availH = Math.max(48, Math.floor(this.height / 3) - 32);
                    const baseFs = $gameSystem ? $gameSystem.mainFontSize() : 24;
                    const fit = fitBlockExText(this, text, availW, availH, baseFs, 8, "Window_SrpgStatus.right");
                    // Pass wrapped raw text (converting \x1b back to \\ so drawTextEx re-parses cleanly once)
                    const outText = fit.changed ? fit.text.replace(/\x1b/g, "\\") : text;
                    return _origDrawEnemyMessage.call(this, outText);
                };
            }

            const _origDrawLeftBottomMessage = Window_SrpgStatus.prototype.drawLeftBottomMessage;
            if (typeof _origDrawLeftBottomMessage === "function") {
                Window_SrpgStatus.prototype.drawLeftBottomMessage = function(text) {
                    if (!text) return _origDrawLeftBottomMessage.call(this, text);
                    const padding = 6;
                    const startX = 6 + padding;
                    // Real inner width (fullscrean.js sets rectW=Graphics.boxWidth=808 which exceeds innerWidth=784!)
                    const availW = Math.max(120, Math.min(this.innerWidth - startX - 8, Graphics.boxWidth - 36));
                    const hasPageBar = this._enemyInfoTexts && this._enemyInfoTexts.length >= 2;
                    const rectH = Math.floor(this.height * 2 / 3);
                    const availH = Math.max(80, rectH - (hasPageBar ? 54 : 18));
                    const baseFs = Math.floor(($gameSystem ? $gameSystem.mainFontSize() : 24) / 2);

                    const fit = fitBlockExText(this, text, availW, availH, baseFs, 6, "Window_SrpgStatus.leftBottom");
                    const outText = fit.changed ? fit.text.replace(/\x1b/g, "\\") : text;
                    return _origDrawLeftBottomMessage.call(this, outText);
                };
            }
        }
    }

    // =========================================================================
    // 7. EnemyEncyclopediaMZ: BookText Word-Wrap (hooked cleanly via Scene_Base.addWindow)
    // =========================================================================
    if (CFG.enableBookTextWordWrap) {
        let bookTextPatched = false;
        const _SB_addWindow = Scene_Base.prototype.addWindow;
        Scene_Base.prototype.addWindow = function(win) {
            if (
                !bookTextPatched &&
                win &&
                win.constructor &&
                win.constructor.name === "BookText" &&
                typeof win.layout === "function" &&
                typeof win.showPage === "function"
            ) {
                bookTextPatched = true;
                patchBookTextProto(Object.getPrototypeOf(win));
            }
            // Fix EnemyEncyclopediaMZ footer descender clip (y=23 + lineHeight=36 = 59 > innerHeight=48 clipped 'g'/'p')
            if (
                this &&
                this.constructor &&
                this.constructor.name === "Scene_EnemyEncyclopedia" &&
                win &&
                win === this._footer &&
                !win._rdfFooterFixed
            ) {
                win._rdfFooterFixed = true;
                const _origFooterDrawText = win.drawText;
                win.drawText = function(text, x, y, maxWidth, align) {
                    if (y === 23 && this.contents && this.contents.fontSize <= 16) {
                        recordAdjustment({
                            type: "vertical_clip_fix",
                            owner: "Scene_EnemyEncyclopedia._footer",
                            text: String(text),
                            origY: y,
                            newY: 27,
                            newLineHeight: 20,
                            cause: "footer innerHeight=48 clipped descenders at y=23, lh=36"
                        });
                        return this.contents.drawText(text, x, 27, maxWidth, 20, align);
                    }
                    return _origFooterDrawText.call(this, text, x, y, maxWidth, align);
                };
            }
            return _SB_addWindow.call(this, win);
        };

        function patchBookTextProto(proto) {
            const _origLayout = proto.layout;
            proto.layout = function(text, maxW, maxH) {
                if (maxW === undefined) maxW = this.innerWidth - 12;
                if (maxH === undefined) maxH = this.innerHeight - 8;
                if (!this.contents) return _origLayout.call(this, text, maxW, maxH);

                this.resetFontSettings();
                const defaultSize = this.contents.fontSize;
                const converted = this.convertEscapeCharacters(String(text)).replace(/\r/g, "");

                let size = defaultSize;
                let color = ColorManager.normalColor();
                let underline = false;

                let line = [];
                let width = 0;
                let height = 0;
                let page = [];
                let y = 0;
                const pages = [];

                const flushLine = () => {
                    const h = Math.max(height, size + 8);
                    if (y + h > maxH && page.length) {
                        pages.push(page);
                        page = [];
                        y = 0;
                    }
                    page.push({ runs: line, y, height: h });
                    y += h;
                    line = [];
                    width = 0;
                    height = 0;
                };

                const pushRun = (textValue, icon, w) => {
                    line.push({
                        text: textValue,
                        icon,
                        x: width,
                        size,
                        color,
                        underline,
                        width: w
                    });
                    width += w;
                    height = Math.max(
                        height,
                        icon === null ? size + 8 : ImageManager.iconHeight + 4
                    );
                };

                const addToken = (tokText, icon) => {
                    this.contents.fontSize = size;
                    if (icon !== null) {
                        const iw = ImageManager.iconWidth + 4;
                        if (width + iw > maxW && line.length) flushLine();
                        pushRun("", icon, iw);
                        return;
                    }
                    if (!tokText) return;
                    // Leading space on wrapped line -> skip
                    if (/^[ \t]+$/.test(tokText) && line.length === 0 && width === 0) {
                        return;
                    }
                    const w = this.textWidth(tokText);
                    if (width + w <= maxW) {
                        pushRun(tokText, null, w);
                        return;
                    }
                    if (line.length > 0 && !/^[ \t]+$/.test(tokText)) {
                        flushLine();
                        if (w <= maxW) {
                            pushRun(tokText, null, w);
                            return;
                        }
                    }
                    // Overlong single word: break by grapheme
                    const gs = splitGraphemes(tokText);
                    for (let gi = 0; gi < gs.length; gi++) {
                        const gw = this.textWidth(gs[gi]);
                        if (width + gw > maxW && line.length) flushLine();
                        pushRun(gs[gi], null, gw);
                    }
                };

                const walk = (str) => {
                    let i = 0;
                    const len = str.length;
                    while (i < len) {
                        const ch = str[i];
                        if (ch === "\n") {
                            flushLine();
                            i++;
                            continue;
                        }
                        if (ch === "\f") {
                            if (line.length) flushLine();
                            if (page.length) pages.push(page);
                            page = [];
                            y = 0;
                            i++;
                            continue;
                        }
                        if (ch === "\x1b") {
                            const m = str.slice(i).match(/^\x1b(FS|I|C)\[(\d+)\]/i);
                            if (m) {
                                const code = m[1].toUpperCase();
                                const value = Number(m[2]);
                                if (code === "FS") size = Math.max(12, Math.min(64, value));
                                else if (code === "C") color = ColorManager.textColor(value);
                                else if (code === "I") addToken("", value);
                                i += m[0].length;
                                continue;
                            }
                            const ul = str.slice(i).match(/^\x1bUL\[([^\]]*)\]/i);
                            if (ul) {
                                const old = underline;
                                underline = true;
                                walk(ul[1]);
                                underline = old;
                                i += ul[0].length;
                                continue;
                            }
                            if (str[i + 1] === "{" || str[i + 1] === "}") {
                                size = Math.max(12, Math.min(64, size + (str[i + 1] === "{" ? 12 : -12)));
                                i += 2;
                                continue;
                            }
                            addToken("\\", null);
                            i++;
                            continue;
                        }
                        if (ch === " " || ch === "\t") {
                            // Keep spaces at very start of an explicit paragraph (indentation), skip after auto-wrap
                            let j = i + 1;
                            while (j < len && (str[j] === " " || str[j] === "\t")) j++;
                            const sp = str.slice(i, j);
                            this.contents.fontSize = size;
                            const sw = this.textWidth(sp);
                            if (line.length > 0 && width + sw <= maxW) {
                                pushRun(sp, null, sw);
                            } else if (line.length === 0 && (i === 0 || str[i - 1] === "\n" || str[i - 1] === "\f")) {
                                pushRun(sp, null, sw);
                            }
                            i = j;
                            continue;
                        }
                        // Read word chunk up to whitespace, newline, formfeed, escape, or CJK boundary
                        let j = i;
                        while (
                            j < len &&
                            str[j] !== "\n" && str[j] !== "\f" &&
                            str[j] !== "\x1b" && str[j] !== " " && str[j] !== "\t"
                        ) {
                            const cp = str.codePointAt(j);
                            const step = cp > 0xffff ? 2 : 1;
                            const c = str.slice(j, j + step);
                            if (isCjkChar(c)) {
                                if (j === i) j += step;
                                break;
                            }
                            j += step;
                            // Soft break after hyphen between letters
                            if (c === "-" && j < len && /[A-Za-z0-9]/.test(str[j])) {
                                break;
                            }
                        }
                        addToken(str.slice(i, j), null);
                        i = j;
                    }
                };

                walk(converted);
                if (line.length || !page.length) flushLine();
                if (page.length) pages.push(page);

                this.resetFontSettings();
                recordAdjustment({
                    type: "booktext_wordwrap",
                    owner: "BookText",
                    maxW: Math.round(maxW),
                    maxH: Math.round(maxH),
                    pages: pages.length,
                    sample: converted.replace(/\x1b[^\s]*/g, "").slice(0, 50)
                });
                return pages;
            };
        }
    }

    // =========================================================================
    // 8. Latin Name Input Keyboard (preserves System.json locale & NUUN_StatusScreen)
    // =========================================================================
    if (CFG.forceLatinNameInput) {
        const _WNI_table = Window_NameInput.prototype.table;
        Window_NameInput.prototype.table = function() {
            if (Window_NameInput.LATIN1 && Window_NameInput.LATIN2) {
                return [Window_NameInput.LATIN1, Window_NameInput.LATIN2];
            }
            return _WNI_table.call(this);
        };

        const _WNE_charWidth = Window_NameEdit.prototype.charWidth;
        Window_NameEdit.prototype.charWidth = function() {
            const w = this.textWidth("A");
            return w > 0 ? w : _WNE_charWidth.call(this);
        };
    }

    // =========================================================================
    // 9. Targeted Stability Safeguard: Missing failure/Failure_XX Pictures (CE77)
    // =========================================================================
    if (CFG.enableMissingPictureGuard) {
        const failureExistsCache = new Map();
        function failurePictureExists(picName) {
            if (failureExistsCache.has(picName)) return failureExistsCache.get(picName);
            let exists = true;
            try {
                if (Utils.isNwjs()) {
                    const fs = require("fs");
                    const path = require("path");
                    // Resolve relative to base URI / game folder
                    let baseDir = path.dirname(process.mainModule.filename);
                    const baseEl = document.querySelector("base");
                    if (baseEl && baseEl.href && baseEl.href.startsWith("file:///")) {
                        baseDir = decodeURIComponent(baseEl.href.replace(/^file:\/\/\//, "")).replace(/\//g, path.sep);
                    }
                    const rel = picName.replace(/\//g, path.sep);
                    const p1 = path.join(baseDir, "img", "pictures", rel + ".png");
                    const p2 = path.join(baseDir, "img", "pictures", rel + ".png_");
                    exists = fs.existsSync(p1) || fs.existsSync(p2);
                }
            } catch (e) {
                exists = true;
            }
            failureExistsCache.set(picName, exists);
            return exists;
        }

        const _GS_showPicture = Game_Screen.prototype.showPicture;
        Game_Screen.prototype.showPicture = function(pictureId, name, origin, x, y, scaleX, scaleY, opacity, blendMode) {
            if (typeof name === "string" && /^failure\/Failure_\d+$/i.test(name)) {
                if (!failurePictureExists(name)) {
                    console.warn("[" + PLUGIN_NAME + "] Missing failure picture guarded (no crash): " + name);
                    return;
                }
            }
            return _GS_showPicture.apply(this, arguments);
        };
    }

    // =========================================================================
    // 10. Public Verification & Probe API
    // =========================================================================
    window.RefineryDisplayFix = {
        version: "1.0",
        config: CFG,
        getLog: () => adjustmentLog.slice(),
        clearLog: () => { adjustmentLog.length = 0; },
        probeLeaks: () => {
            const leaks = [];
            const sc = typeof SceneManager !== "undefined" ? SceneManager._scene : null;
            if (sc && sc._windowLayer && sc._windowLayer.children) {
                for (let i = 0; i < sc._windowLayer.children.length; i++) {
                    const w = sc._windowLayer.children[i];
                    if (w && w._rdfSavedStyle && !w.isOpen() && !w.isOpening()) {
                        leaks.push({ window: w.constructor ? w.constructor.name : "Window", issue: "stale _rdfSavedStyle" });
                    }
                }
            }
            return leaks;
        }
    };
})();
