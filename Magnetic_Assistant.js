// ==UserScript==
// @name         磁力&电驴链接助手
// @namespace    https://github.com/ZiPenOk
// @version      3.6.9
// @description  点击按钮显示绿色勾，支持复制（自动精简链接，保留xt和dn并提取番号）、推送到qB/115，新增磁力信息验车功能，截图轮播。
// @icon         https://uxwing.com/wp-content/themes/uxwing/download/seo-marketing/magnet-magnetic-icon.png
// @match        *://*/*
// @grant        GM_xmlhttpRequest
// @grant        GM_setClipboard
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @grant        unsafeWindow
// @connect      *
// @connect      whatslink.info
// @homepageURL  https://github.com/ZiPenOk/scripts
// @supportURL   https://github.com/ZiPenOk/scripts/issues
// @updateURL    https://raw.githubusercontent.com/ZiPenOk/scripts/main/Magnetic_Assistant.js
// @downloadURL  https://raw.githubusercontent.com/ZiPenOk/scripts/main/Magnetic_Assistant.js
// @run-at       document-start
// ==/UserScript==

(function () {
    'use strict';

    const config = {
        enableCopy: GM_getValue('enableCopy', true),
        enableQb: GM_getValue('enableQb', true),
        enableBc: GM_getValue('enableBc', false),
        enable115: GM_getValue('enable115', false),
        enableCheck: GM_getValue('enableCheck', true),
        qbtHost: GM_getValue('qbtHost', 'http://127.0.0.1:8080'),
        qbtUser: GM_getValue('qbtUser', 'admin'),
        qbtPass: GM_getValue('qbtPass', 'adminadmin'),
        bcHost: GM_getValue('bcHost', 'http://127.0.0.1:8080'),
        bcUser: GM_getValue('bcUser', 'admin'),
        bcPass: GM_getValue('bcPass', ''),
        bcSavePath: GM_getValue('bcSavePath', ''),
        u115Cid: GM_getValue('u115Cid', GM_getValue('u115Uid', '')),
        u115Uid: GM_getValue('u115Uid', '')
    };

    GM_registerMenuCommand("⚙️ 脚本综合设置", showSettingsModal);

    const ICONS = {
        copy: `<svg viewBox="0 0 24 24" width="14" height="14" fill="#666"><path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"/></svg>`,
        qb: `<svg viewBox="0 0 24 24" width="14" height="14" fill="#0078d4"><path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/></svg>`,
        bc: `<svg viewBox="0 0 24 24" width="14" height="14" fill="none"><circle cx="12" cy="12" r="10" fill="#1677ff"/><path d="M8 7h5.2c2 0 3.3 1 3.3 2.6 0 1-.5 1.8-1.4 2.2 1.1.4 1.8 1.2 1.8 2.5 0 1.8-1.4 2.9-3.6 2.9H8V7zm2.2 2v2h2.7c.8 0 1.3-.4 1.3-1s-.5-1-1.3-1h-2.7zm0 3.8v2.4h3c.9 0 1.4-.4 1.4-1.2s-.5-1.2-1.5-1.2h-2.9z" fill="#fff"/></svg>`,
        u115: `<svg viewBox="0 0 24 24" width="16" height="16"><circle cx="12" cy="12" r="11" fill="#2777F8"/><text x="12" y="17" font-family="Arial" font-size="12" font-weight="900" fill="white" text-anchor="middle">5</text></svg>`,
        car: `<svg viewBox="0 0 24 24" width="14" height="14" fill="#ff9800"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm1-13h-2v6l5.25 3.15L17 12.23l-4-2.37V7z"/></svg>`,
        checkActive: `<svg viewBox="0 0 24 24" width="14" height="14" fill="#28a745"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>`
    };

    const style = document.createElement('style');
    style.innerHTML = `
        .mag-btn-group {
            display: inline-flex !important;
            vertical-align: middle !important;
            margin-left: 6px !important;
            gap: 4px !important;
            background: #f8f9fa !important;
            padding: 2px 3px !important;
            border-radius: 6px !important;
            border: 1px solid #dee2e6 !important;
            box-shadow: 0 1px 2px rgba(0,0,0,0.05) !important;
            transition: box-shadow 0.2s;
        }
        .mag-btn-group:hover {
            box-shadow: 0 2px 4px rgba(0,0,0,0.08) !important;
        }
        .mag-btn {
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            width: 24px !important;
            height: 20px !important;
            background: #ffffff !important;
            border: 1px solid #ced4da !important;
            border-radius: 5px !important;
            cursor: pointer !important;
            transition: all 0.2s ease !important;
            box-shadow: 0 1px 1px rgba(0,0,0,0.03) !important;
            position: relative;
            overflow: hidden;
        }
        .mag-btn:hover {
            background: #e9ecef !important;
            border-color: #0078d4 !important;
            transform: translateY(-1px);
            box-shadow: 0 2px 3px rgba(0,120,212,0.15) !important;
        }
        .mag-btn.active {
            border-color: #28a745 !important;
            background: #f0fff4 !important;
            box-shadow: 0 0 0 2px rgba(40,167,69,0.2) !important;
        }
        /* 涟漪效果 */
        .mag-btn::after {
            content: '';
            position: absolute;
            top: 50%;
            left: 50%;
            width: 0;
            height: 0;
            border-radius: 50%;
            background: rgba(0,120,212,0.3);
            transform: translate(-50%, -50%);
            transition: width 0.3s, height 0.3s;
        }
        .mag-btn:active::after {
            width: 80px;
            height: 80px;
        }
        /* 绿色勾弹入动画 */
        @keyframes popIn {
            0% { transform: scale(0); opacity: 0; }
            80% { transform: scale(1.2); }
            100% { transform: scale(1); opacity: 1; }
        }
        .mag-btn.active svg {
            animation: popIn 0.2s ease-out;
        }
        #jav-nong-table .nong-copy,
        #jav-nong-table .nong-check,
        #nong-table-new .nong-copy,
        #nong-table-new .nong-check {
            display: none !important;
            pointer-events: none !important;
        }
        #jav-nong-table .nong-115-head,
        #jav-nong-table .nong-115-cell,
        #nong-table-new .nong-115-head,
        #nong-table-new .nong-115-cell {
            display: none !important;
        }
        #jav-nong-table .nong-op-cell,
        #nong-table-new td:nth-child(3) {
            min-width: 88px;
            text-align: center;
        }
        #jav-nong-table .nong-op-cell:not(.mag-laosiji-ready-cell)::after,
        #nong-table-new td:nth-child(3):not(.mag-laosiji-ready-cell)::after {
            content: '';
            display: inline-block;
            width: 84px;
            height: 24px;
            border-radius: 7px;
            border: 1px solid #e5e7eb;
            background: linear-gradient(90deg, #f8fafc 0%, #eef2f7 48%, #f8fafc 100%);
            background-size: 180% 100%;
            vertical-align: middle;
            animation: magLaosijiHold 1.2s ease-in-out infinite;
        }
        #jav-nong-table td.mag-laosiji-ready-cell::after,
        #nong-table-new td.mag-laosiji-ready-cell::after {
            content: none !important;
        }
        @keyframes magLaosijiHold {
            0%, 100% { background-position: 0 0; opacity: .62; }
            50% { background-position: 100% 0; opacity: .9; }
        }
        #jav-nong-table .mag-btn-group,
        #nong-table-new .mag-btn-group {
            margin-left: 0 !important;
            gap: 2px !important;
            padding: 2px 2px !important;
            border-radius: 6px !important;
            vertical-align: middle !important;
        }
        #jav-nong-table .mag-btn,
        #nong-table-new .mag-btn {
            width: 22px !important;
            height: 20px !important;
            border-radius: 5px !important;
        }
        #jav-nong-table .mag-btn svg,
        #nong-table-new .mag-btn svg {
            width: 13px !important;
            height: 13px !important;
        }
        #jav-nong-table td,
        #nong-table-new td {
            overflow: hidden;
        }
        #magnet-table td:first-child .mag-btn-group {
            margin-left: 6px !important;
            white-space: nowrap !important;
        }
        #magnets-content .item .magnet-name {
            display: flex !important;
            align-items: flex-start !important;
            gap: 6px !important;
            min-width: 0 !important;
        }
        #magnets-content .item .magnet-name > a[href^="magnet:"] {
            flex: 0 1 auto !important;
            width: auto !important;
            min-width: 0 !important;
            max-width: calc(100% - 140px) !important;
        }
        #magnets-content .item .magnet-name > .mag-btn-group {
            flex: 0 0 auto !important;
            margin-left: 0 !important;
            white-space: nowrap !important;
        }
        /* 验车弹窗样式 */
        .magnet-link {
            color: #1b6ad0;
            word-break: break-all;
        }
        .magnet-link:hover {
            color: #155a8a;
            text-decoration: underline;
        }
        .ed2k-link {
            color: #d63384;
            word-break: break-all;
        }
        .ed2k-link:hover {
            color: #b32a69;
            text-decoration: underline;
        }
        .ftp-link {
            color: #ffc107;
            word-break: break-all;
        }
        .ftp-link:hover {
            color: #e0a800;
            text-decoration: underline;
        }
        .http-link {
            color: #28a745;
            word-break: break-all;
        }
        .http-link:hover {
            color: #218838;
            text-decoration: underline;
        }
        .whatslink-overlay { position: fixed; inset: 0; z-index: 10000040; display: flex; align-items: center; justify-content: center; padding: 18px; overflow: hidden; background: transparent; backdrop-filter: none; }
        .whatslink-overlay.has-empty-result { background: rgba(15,23,42,.28); backdrop-filter: blur(3px); }
        .whatslink-modal, .whatslink-modal.no-shots { position: relative; inset: auto; width: min(1140px,calc(100vw - 36px)); max-width: 1140px; height: auto; max-height: calc(100vh - 36px); display: block; overflow: visible; border: 0; border-radius: 0; background: transparent; box-shadow: none; font-family: -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif; }
        .whatslink-modal.no-shots { width: min(560px,calc(100vw - 36px)); max-height: calc(100vh - 36px); overflow: auto; border-radius: 16px; }
        .whatslink-gallery-scene { position: relative; inset: auto; display: grid; grid-template-columns: minmax(0,1fr); grid-template-rows: minmax(0,1fr) auto auto; row-gap: 3px; width: 100%; height: auto; align-items: center; justify-items: center; overflow: hidden; background: transparent; }
        .whatslink-gallery-visual { position: relative; z-index: 1; grid-row: 1; width: 100%; height: auto; min-height: 0; margin: 0 !important; display: grid; place-items: center; overflow: hidden; }
        .whatslink-gallery-visual.is-empty { min-height: 148px; border-radius: 6px; background: rgba(38,40,42,.85); }
        .whatslink-gallery-status { position: absolute; z-index: 2; bottom: 8px; max-width: calc(100% - 24px); padding: 5px 10px; border-radius: 4px; background: rgba(38,40,42,.85); color: #fff; text-align: center; font-size: 12px; pointer-events: none; }
        .whatslink-gallery-visual.is-empty .whatslink-gallery-status { bottom: auto; }
        .whatslink-gallery-status:empty { display: none; }
        .whatslink-gallery-hero { position: relative; z-index: 1; width: 100%; height: 100%; min-height: 0; object-fit: contain; display: block; }
        .whatslink-gallery-close { position: absolute; top: 12px; right: 14px; z-index: 4; width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; border: 0; border-radius: 50%; color: #fff; background: rgba(42,45,49,.76); cursor: pointer; padding: 0 0 2px; font-family: Arial,sans-serif; font-size: 23px; line-height: 1; }
        .whatslink-gallery-close:hover, .whatslink-gallery-arrow:hover { background: rgba(22,25,28,.92); }
        .whatslink-gallery-arrow { position: absolute; top: 50%; z-index: 3; width: 34px; height: 34px; display: flex; align-items: center; justify-content: center; transform: translateY(-50%); border: 0; border-radius: 50%; color: #fff; background: rgba(38,42,45,.76); cursor: pointer; padding: 0 0 3px; font-family: Arial,sans-serif; font-size: 27px; line-height: 1; }
        .whatslink-gallery-prev { left: 16px; } .whatslink-gallery-next { right: 16px; }
        .whatslink-gallery-info { grid-row: 2; position: relative; z-index: 3; margin: 0 !important; min-height: 27px; display: flex; align-items: center; gap: 9px; max-width: 100%; box-sizing: border-box; padding: 5px 12px; border-radius: 4px; color: #fff; background: rgba(38,40,42,.68); font: 14px ui-monospace,SFMono-Regular,Consolas,monospace; font-weight: 600; white-space: nowrap; }
        .whatslink-gallery-info span + span::before { content: " · "; margin-right: 8px; color: rgba(255,255,255,.42); }
        .whatslink-gallery-name { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
        .whatslink-gallery-thumbs { grid-row: 3; position: relative; z-index: 3; margin: 0 !important; display: flex; justify-content: center; gap: 3px; width: auto; max-width: 100%; padding: 3px; border-radius: 4px; background: rgba(29,31,34,.68); box-shadow: none; }
        .whatslink-gallery-thumb { position: relative; width: 88px; height: 50px; padding: 0; overflow: hidden; border: 2px solid transparent; border-radius: 3px; background: rgba(255,255,255,.08); color: #fff; cursor: pointer; }
        .whatslink-gallery-thumb.active { border-color: #e3a05b; }
        .whatslink-gallery-thumb:disabled { color: rgba(255,255,255,.48); cursor: default; }
        .whatslink-gallery-thumb img { position: absolute; inset: 0; width: 100%; height: 100%; display: block; object-fit: cover; }
        .whatslink-empty-card { overflow: hidden; border: 1px solid #dbe3ee; border-radius: 16px; background: #f8fafc; box-shadow: 0 24px 70px rgba(15,23,42,.3); }
        .whatslink-empty-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 18px; padding: 22px 22px 16px; border-bottom: 1px solid #e2e8f0; }
        .whatslink-empty-head h2 { margin: 4px 0 0; color: #0f172a; font-size: 22px; line-height: 1.3; }
        .whatslink-empty-kicker { color: #b97835; font-size: 12px; font-weight: 800; letter-spacing: .08em; }
        .whatslink-empty-close { flex: none; width: 34px; height: 34px; display: grid; place-items: center; border: 1px solid #d8e0ea; border-radius: 10px; color: #475569; background: #fff; cursor: pointer; padding: 0 0 2px; font: 23px/1 Arial,sans-serif; }
        .whatslink-empty-close:hover { color: #0f172a; border-color: #b9c5d4; background: #f1f5f9; }
        .whatslink-empty-summary { margin: 0; padding: 16px 22px 4px; color: #475569; font-size: 14px; line-height: 1.65; }
        .whatslink-empty-meta { display: grid; gap: 1px; margin: 14px 22px 0; overflow: hidden; border: 1px solid #e2e8f0; border-radius: 12px; background: #e2e8f0; }
        .whatslink-empty-row { display: grid; grid-template-columns: 92px minmax(0,1fr); gap: 14px; padding: 11px 13px; background: #fff; }
        .whatslink-empty-row span { color: #64748b; font-size: 12px; font-weight: 700; }
        .whatslink-empty-row strong { min-width: 0; color: #1e293b; font-size: 13px; line-height: 1.55; overflow-wrap: anywhere; }
        .whatslink-empty-hint { display: flex; align-items: center; flex-wrap: wrap; gap: 6px 12px; margin: 0; padding: 14px 22px 20px; color: #7c8798; font-size: 12px; line-height: 1.6; }
        .whatslink-empty-hint .whatslink-site-link { color: #24549a; font-weight: 700; text-decoration: underline; text-underline-offset: 2px; }
        .whatslink-loading { padding: 18px 22px; border: 1px solid #dbe3ee; border-radius: 16px; background: #f8fafc; color: #374151; text-align: center; font-size: 14px; }
        @media (max-width: 768px) {
            .whatslink-overlay { width: min(100%, 100vw); height: min(100%, 100dvh); box-sizing: border-box; padding: 10px; }
            .whatslink-modal, .whatslink-modal.no-shots { width: calc(100vw - 20px); max-height: calc(100dvh - 20px); }
            .whatslink-empty-head { padding: 18px 16px 14px; }
            .whatslink-empty-head h2 { font-size: 19px; }
            .whatslink-empty-summary { padding: 14px 16px 2px; }
            .whatslink-empty-meta { margin: 12px 16px 0; }
            .whatslink-empty-row { grid-template-columns: 78px minmax(0,1fr); gap: 10px; padding: 10px 11px; }
            .whatslink-empty-hint { padding: 12px 16px 17px; }
            .whatslink-gallery-thumb { width: 60px; height: 38px; }
            .whatslink-gallery-close { top: 10px; right: 10px; width: 40px; height: 40px; }
            .whatslink-gallery-arrow { width: 32px; height: 32px; }
            .whatslink-gallery-info .whatslink-gallery-count { display: none; }
            .whatslink-gallery-thumbs { max-width: calc(100% - 16px); overflow: hidden; }
        }
        /* 深色模式 */
        @media (prefers-color-scheme: dark) {
            .mag-btn-group {
                background: #2d2d2d !important;
                border-color: #404040 !important;
            }
            .mag-btn {
                background: #3a3a3a !important;
                border-color: #555 !important;
            }
            .mag-btn:hover {
                background: #4a4a4a !important;
                border-color: #3399ff !important;
            }
            .mag-btn.active {
                background: #1e3a2a !important;
                border-color: #34ce57 !important;
            }
            .magnet-link { color: #66b0ff; }
            .ed2k-link { color: #ff79b0; }
            .ftp-link { color: #ffd966; }
            .http-link { color: #6fcf97; }
        }
    `;
    (document.head || document.documentElement).appendChild(style);

    function showToast(msg, success = true) {
        const toast = document.createElement('div');
        toast.style.cssText = `position:fixed;bottom:50px;right:30px;background:${success?'#28a745':'#dc3545'};color:white;padding:10px 20px;border-radius:8px;z-index:100000;font-size:14px;box-shadow:0 4px 12px rgba(0,0,0,0.15);`;
        toast.textContent = msg;
        document.body.appendChild(toast);
        setTimeout(() => toast.remove(), 2000);
    }

    function setBtnActive(clickedBtn, group) {
        group.querySelectorAll('.mag-btn').forEach(btn => {
            btn.innerHTML = btn.dataset.origIcon;
            btn.classList.remove('active');
        });
        clickedBtn.innerHTML = ICONS.checkActive;
        clickedBtn.classList.add('active');
    }

    function hasOtherMagnetButtons(target) {
        const parent = target.parentElement;
        if (!parent) return false;
        const otherSelectors = [
            '.magnet-combined-button',
            '.magnet-button-part',
            '.magnet-loading-btn',
            '.whatslink-modal'
        ];
        return otherSelectors.some(sel => parent.querySelector(sel));
    }

    // 从链接里抠番号前先清干净：%XX 先解码，再剁掉 magnet 的 info hash（十六进制
    // 串里凑出 "201013-26" 这种假番号太容易了）。
    function stripMagnetHash(text) {
        const raw = String(text || '');
        // dn= 里的空格是 %20：不先解码的话，"%20" + 后面的数字会被正则拼成一个假番号。
        let decoded = raw;
        try { decoded = decodeURIComponent(raw); } catch (_) {}
        return decoded.replace(/urn:btih:[a-z0-9]+/gi, ' ');
    }

    function extractCodeFromText(text) {
        if (!text) return null;
        // 老司机（「JAV老司机-新」）在场时以它为准：同页两套正则对同一条链接会给出两个不同
        // 番号（这里曾把 ed2k 的文件大小字段 "|1723099235|" 读成 172309-923），有桥就用桥。
        const bridge = laosijiOfflineBridge();
        if (bridge && typeof bridge.extractCode === 'function') {
            return bridge.extractCode(String(text)) || null;
        }
        text = stripMagnetHash(text);

        const patterns = [
            /([A-Z]{2,15})-(\d{2,10})(?:-(\d+))?/i,
            /([A-Z]{2,15})-([A-Z]{0,2}\d{2,10})/i,
            /FC2[-\s_]?(?:PPV)?[-\s_]?(\d{6,9})/i,
            /(\d{6})[-_ ]?(\d{2,3})/,
            /([A-Z]{1,2})(\d{3,4})/i
        ];

        for (let i = 0; i < patterns.length; i++) {
            const match = text.match(patterns[i]);
            if (match) {
                if (i === 0) {
                    return match[3] ? `${match[1]}-${match[2]}-${match[3]}` : `${match[1]}-${match[2]}`;
                } else if (i === 1) {
                    return match[0];
                } else if (i === 2) {
                    return `FC2-PPV-${match[1]}`;
                } else if (i === 3) {
                    return `${match[1]}-${match[2]}`;
                } else if (i === 4) {
                    return match[0];
                }
            }
        }
        return null;
    }

    function formatBytes(bytes) {
        const num = Number(bytes) || 0;
        if (!num) return '-';
        const units = ['B', 'KB', 'MB', 'GB', 'TB'];
        let value = num;
        let index = 0;
        while (value >= 1024 && index < units.length - 1) {
            value /= 1024;
            index += 1;
        }
        return `${value.toFixed(index >= 3 ? 2 : 1)} ${units[index]}`;
    }

    const WHATSLINK_ORIGIN = 'https://whatslink.info';
    let closeActiveWhatslink;

    function requestWhatslink(link) {
        const url = `${WHATSLINK_ORIGIN}/api/v1/link?url=${encodeURIComponent(link)}`;
        let request;
        let rejectPending;
        const pending = new Promise((resolve, reject) => {
            rejectPending = reject;
            request = GM_xmlhttpRequest({
                method: 'GET',
                url,
                headers: { Accept: 'application/json' },
                timeout: 20000,
                onload: resolve,
                onerror: () => reject(new Error('无法连接 WhatsLink')),
                ontimeout: () => reject(new Error('WhatsLink 查询超时')),
                onabort: () => reject(new Error('验车已取消')),
            });
        });
        pending.abort = () => {
            rejectPending(new Error('验车已取消'));
            try { request?.abort?.(); } catch (_) {}
        };
        return pending;
    }

    function whatslinkScreenshotUrls(payload) {
        const urls = new Set();
        for (const item of Array.isArray(payload?.screenshots) ? payload.screenshots : []) {
            if (typeof item?.screenshot !== 'string' || !item.screenshot.trim()) continue;
            try {
                const url = new URL(item.screenshot, WHATSLINK_ORIGIN);
                if (url.protocol === 'https:' && !url.username && !url.password) urls.add(url.href);
            } catch (_) {}
        }
        return [...urls];
    }

    function bindWhatslinkSiteLink(anchor, link) {
        anchor.href = WHATSLINK_ORIGIN;
        anchor.addEventListener('click', () => GM_setClipboard(link, 'text'));
    }

    function showWhatslinkModal(payload, link, overlay, modal, setCleanup, lookupLimited = false) {
        const shots = whatslinkScreenshotUrls(payload);
        let index = 0;
        const resourceName = payload?.name || '未知资源';
        const resourceCount = payload?.count ?? '-';
        const resourceSize = formatBytes(payload?.size ?? payload?.file_size ?? payload?.fileSize ?? 0);
        const showSummary = (title, message) => {
            overlay.classList.add('has-empty-result');
            modal.className = 'whatslink-modal no-shots';
            modal.innerHTML = `
                <div class="whatslink-empty-card">
                    <header class="whatslink-empty-head">
                        <div>
                            <span class="whatslink-empty-kicker">验车结果</span>
                            <h2></h2>
                        </div>
                        <button class="whatslink-empty-close" data-whatslink-close type="button" aria-label="关闭">×</button>
                    </header>
                    <p class="whatslink-empty-summary"></p>
                    <div class="whatslink-empty-meta">
                        <div class="whatslink-empty-row">
                            <span>资源名称</span>
                            <strong class="whatslink-empty-name"></strong>
                        </div>
                        <div class="whatslink-empty-row">
                            <span>文件数量</span>
                            <strong class="whatslink-empty-count"></strong>
                        </div>
                        <div class="whatslink-empty-row">
                            <span>资源大小</span>
                            <strong>${resourceSize}</strong>
                        </div>
                    </div>
                    <div class="whatslink-empty-hint">
                        <a class="whatslink-site-link" target="_blank" rel="noopener noreferrer">复制链接并打开 WhatsLink</a>
                        <span>在官网粘贴链接即可查询。</span>
                    </div>
                </div>
            `;
            modal.querySelector('h2').textContent = title;
            modal.querySelector('.whatslink-empty-summary').textContent = message;
            if (payload) {
                modal.querySelector('.whatslink-empty-name').textContent = resourceName;
                modal.querySelector('.whatslink-empty-count').textContent = `${resourceCount} 个文件`;
            } else {
                modal.querySelector('.whatslink-empty-meta').remove();
            }
            bindWhatslinkSiteLink(modal.querySelector('.whatslink-site-link'), link);
        };
        if (!shots.length) {
            if (lookupLimited) {
                showSummary('WhatsLink 查询受限', '查询次数已达 WhatsLink 的匿名额度。');
            } else {
                showSummary('未发现预览截图', '资源信息已获取，WhatsLink 暂无可展示的截图。');
            }
            return;
        }
        overlay.classList.remove('has-empty-result');
        modal.className = 'whatslink-modal has-shots';
        modal.innerHTML = `
            <div class="whatslink-gallery-scene">
                <div class="whatslink-gallery-visual is-empty">
                    <button class="whatslink-gallery-close" data-whatslink-close type="button" aria-label="关闭">×</button>
                    <button class="whatslink-gallery-arrow whatslink-gallery-prev" type="button" aria-label="上一张">‹</button>
                    <button class="whatslink-gallery-arrow whatslink-gallery-next" type="button" aria-label="下一张">›</button>
                    <div class="whatslink-gallery-status" role="status"></div>
                </div>
                <div class="whatslink-gallery-info">
                    <span class="whatslink-gallery-name"></span>
                    <span class="whatslink-gallery-count"></span>
                    <span class="whatslink-gallery-size"></span>
                    <span class="whatslink-gallery-index"></span>
                </div>
                <div class="whatslink-gallery-thumbs"></div>
            </div>
        `;
        modal.querySelector('.whatslink-gallery-name').textContent = resourceName;
        modal.querySelector('.whatslink-gallery-count').textContent = `${resourceCount} 个文件`;
        modal.querySelector('.whatslink-gallery-size').textContent = `大小 ${resourceSize}`;
        const visual = modal.querySelector('.whatslink-gallery-visual');
        const status = modal.querySelector('.whatslink-gallery-status');
        const thumbs = modal.querySelector('.whatslink-gallery-thumbs');
        const currentIndex = modal.querySelector('.whatslink-gallery-index');
        const closeButton = modal.querySelector('.whatslink-gallery-close');
        const prevButton = modal.querySelector('.whatslink-gallery-prev');
        const nextButton = modal.querySelector('.whatslink-gallery-next');
        let hero;
        const pendingImages = new Set();
        const failedShots = new Set();
        const updateStatus = () => {
            if (!hero) status.textContent = '正在加载截图…';
            else status.textContent = failedShots.size ? '部分截图加载失败，可前往 WhatsLink 查看' : '';
        };
        const sizeGallery = () => {
            if (!hero?.naturalWidth || !hero.naturalHeight) return;
            const infoHeight = modal.querySelector('.whatslink-gallery-info').offsetHeight || 23;
            const thumbsHeight = thumbs.offsetHeight || 58;
            const maxHeight = Math.max(180, overlay.clientHeight - 36 - infoHeight - thumbsHeight - 6);
            const maxWidth = modal.clientWidth;
            const ratio = hero.naturalWidth / hero.naturalHeight;
            const height = Math.min(maxHeight, maxWidth / ratio);
            const width = height * ratio;

            visual.style.width = `${width}px`;
            visual.style.height = `${height}px`;
        };
        const positionControls = () => {
            if (!hero?.naturalWidth || !hero.naturalHeight) return;
            const width = visual.clientWidth;
            const height = visual.clientHeight;
            const scale = Math.min(width / hero.naturalWidth, height / hero.naturalHeight);
            const imageWidth = hero.naturalWidth * scale;
            const imageHeight = hero.naturalHeight * scale;
            const imageLeft = (width - imageWidth) / 2;
            const imageTop = (height - imageHeight) / 2;
            const closeSize = closeButton.offsetWidth || 32;
            const arrowSize = prevButton.offsetWidth || 34;
            const sideGap = 12;

            closeButton.style.left = `${imageLeft + imageWidth - closeSize - sideGap}px`;
            closeButton.style.right = 'auto';
            closeButton.style.top = `${imageTop + sideGap}px`;
            prevButton.style.left = `${imageLeft + sideGap}px`;
            prevButton.style.right = 'auto';
            prevButton.style.top = `${imageTop + (imageHeight - arrowSize) / 2}px`;
            nextButton.style.left = 'auto';
            nextButton.style.right = `${width - imageLeft - imageWidth + sideGap}px`;
            nextButton.style.top = `${imageTop + (imageHeight - arrowSize) / 2}px`;
        };
        const onResize = () => { sizeGallery(); positionControls(); };
        const render = (selected, image) => {
            // Move the decoded image between the preview and its thumbnail without re-requesting it.
            if (hero) {
                hero.className = '';
                thumbs.children[index].appendChild(hero);
            }
            hero = image;
            index = selected;
            hero.className = 'whatslink-gallery-hero';
            visual.insertBefore(hero, status);
            visual.classList.remove('is-empty');
            updateStatus();
            currentIndex.textContent = `${index + 1} / ${shots.length}`;
            [...thumbs.children].forEach((btn, i) => btn.classList.toggle('active', i === index));
            onResize();
        };
        const selectShot = selected => {
            if (hero && selected === index) return;
            const image = thumbs.children[selected].querySelector('img');
            if (image) render(selected, image);
        };
        const selectInitialShot = () => {
            if (hero) return;
            // Wait for earlier shots to load or fail, regardless of request completion order.
            const first = shots.findIndex((_, i) => !failedShots.has(i));
            if (first !== -1) selectShot(first);
        };
        shots.forEach((_, i) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'whatslink-gallery-thumb';
            btn.textContent = i + 1;
            btn.disabled = true;
            btn.setAttribute('aria-label', `查看第 ${i + 1} 张截图`);
            btn.addEventListener('click', () => selectShot(i));
            thumbs.appendChild(btn);
        });
        const step = direction => {
            if (!hero) return;
            for (let offset = 1; offset < shots.length; offset += 1) {
                const next = (index + direction * offset + shots.length) % shots.length;
                if (thumbs.children[next].disabled) continue;
                selectShot(next);
                return;
            }
        };
        prevButton.addEventListener('click', () => step(-1));
        nextButton.addEventListener('click', () => step(1));
        const onKeydown = event => {
            if (event.key === 'ArrowLeft') step(-1);
            if (event.key === 'ArrowRight') step(1);
        };
        const cleanup = () => {
            for (const cancel of pendingImages) cancel();
            document.removeEventListener('keydown', onKeydown);
            window.removeEventListener('resize', onResize);
        };
        visual.addEventListener('wheel', e => {
            e.preventDefault();
            e.stopPropagation();
            if (e.deltaY) step(e.deltaY > 0 ? 1 : -1);
        }, { passive: false });
        window.addEventListener('resize', onResize);
        document.addEventListener('keydown', onKeydown);
        setCleanup(cleanup);
        updateStatus();

        shots.forEach((url, i) => {
            const thumb = thumbs.children[i];
            const image = document.createElement('img');
            image.alt = `截图 ${i + 1}`;
            image.loading = 'eager';
            const stop = () => {
                clearTimeout(timer);
                image.removeEventListener('load', onLoad);
                image.removeEventListener('error', onError);
                pendingImages.delete(cancel);
            };
            const cancel = () => {
                stop();
                image.removeAttribute('src');
            };
            const onLoad = () => {
                stop();
                thumb.disabled = false;
                thumb.appendChild(image);
                selectInitialShot();
            };
            const onError = () => {
                cancel();
                failedShots.add(i);
                if (!hero && pendingImages.size === 0) {
                    cleanup();
                    showSummary('截图暂时无法加载', '资源信息已获取，截图可前往 WhatsLink 官网查看。');
                    return;
                }
                updateStatus();
                selectInitialShot();
            };
            const timer = setTimeout(onError, 15000);
            pendingImages.add(cancel);
            image.addEventListener('load', onLoad);
            image.addEventListener('error', onError);
            image.src = url;
        });
    }

    async function handleCheckCar(link) {
        closeActiveWhatslink?.();
        const overlay = document.createElement('div');
        overlay.className = 'whatslink-overlay has-empty-result';
        overlay.innerHTML = `
            <div class="whatslink-modal no-shots">
                <div class="whatslink-loading" role="status">正在验车…</div>
            </div>
        `;
        const modal = overlay.firstElementChild;
        let cleanup;
        const setCleanup = fn => { cleanup = fn; };
        const close = () => {
            if (closeActiveWhatslink !== close) return;
            closeActiveWhatslink = null;
            document.removeEventListener('keydown', onKeydown);
            cleanup?.();
            overlay.remove();
        };
        const onKeydown = event => { if (event.key === 'Escape') close(); };
        closeActiveWhatslink = close;
        document.addEventListener('keydown', onKeydown);
        overlay.addEventListener('click', event => {
            if (event.target === overlay || event.target.closest?.('[data-whatslink-close]')) close();
        });
        overlay.addEventListener('wheel', event => {
            if (!modal.classList.contains('no-shots') || !modal.contains(event.target)) event.preventDefault();
        }, { passive: false });
        document.body.appendChild(overlay);

        try {
            const request = requestWhatslink(link);
            setCleanup(() => request.abort?.());
            const r = await request;
            if (closeActiveWhatslink !== close) return;
            setCleanup(null);

            if (r.status === 429) {
                showWhatslinkModal(null, link, overlay, modal, setCleanup, true);
                return;
            }
            if (r.status < 200 || r.status >= 300) throw new Error(`WhatsLink 请求失败（HTTP ${r.status}）`);
            const data = JSON.parse(r.responseText);
            if (!data || typeof data !== 'object' || Array.isArray(data) || data.error) {
                throw new Error('WhatsLink 未能查询到资源信息');
            }
            showWhatslinkModal(data, link, overlay, modal, setCleanup);
        } catch (e) {
            if (closeActiveWhatslink !== close) return;
            close();
            showToast(`验车失败：${e.message || '无法获取资源信息，请稍后重试'}`, false);
        }
    }

    function simplifyMagnetLink(link) {
        if (!link.startsWith('magnet:?')) return link;
        try {
            const paramRegex = /[?&]([^=]+)=([^&]*)/g;
            let match;
            let xt = null;
            let dn = null;
            while ((match = paramRegex.exec(link)) !== null) {
                const key = match[1];
                const value = match[2];
                if (key === 'xt') {
                    xt = value;
                } else if (key === 'dn') {
                    dn = value;
                }
            }
            if (!xt) return link;

            let newLink = `magnet:?xt=${xt}`;
            if (dn) {
                let decodedDn = null;
                try {
                    decodedDn = decodeURIComponent(dn).trim();
                } catch (e) {
                    decodedDn = dn.trim();
                }
                const code = extractCodeFromText(decodedDn);
                if (code) {
                    newLink += `&dn=${code}`;
                } else {
                    newLink += `&dn=${decodedDn}`;
                }
            }
            return newLink;
        } catch (e) {
            console.warn('精简磁力链接失败，使用原始链接', e);
            return link;
        }
    }

    function createBtnGroup(link) {
        link = normalizeSupportedLink(link);
        const group = document.createElement('span');
        group.className = 'mag-btn-group';
        group.dataset.magAssistant = '1';
        group.dataset.magLink = link;

        const addBtn = (type, icon, title) => {
            const btn = document.createElement('div');
            btn.className = 'mag-btn';
            btn.dataset.magAction = type;
            btn.innerHTML = icon;
            btn.title = title;
            btn.dataset.origIcon = icon;
            group.appendChild(btn);
        };

        if (config.enableCopy) {
            addBtn('copy', ICONS.copy, '复制链接');
        }
        if (config.enableQb) {
            addBtn('qb', ICONS.qb, '推送至 qB');
        }
        if (config.enableBc) {
            addBtn('bc', ICONS.bc, '推送至 BitComet');
        }
        if (config.enable115) {
            addBtn('115', ICONS.u115, laosijiDirectHint());
        }
        if (config.enableCheck) {
            addBtn('check', ICONS.car, '验车');
        }

        return group;
    }

    function handleMagAssistantButtonClick(event) {
        const group = event.target?.closest?.('.mag-btn-group[data-mag-assistant="1"]');
        if (!group) return;

        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation?.();

        const btn = event.target?.closest?.('.mag-btn[data-mag-action]');
        if (!btn || !group.contains(btn)) return;
        const action = btn.dataset.magAction;
        if (!['copy', 'qb', 'bc', '115', 'check'].includes(action)) return;
        const link = normalizeSupportedLink(group.dataset.magLink || '');
        if (!/^(?:magnet:\?xt=urn:btih:|ed2k:\/\/|ftp:\/\/)/i.test(link)) {
            showToast('❌ 链接无效，无法执行操作', false);
            return;
        }

        try {
            setBtnActive(btn, group);
            if (action === 'check') {
                handleCheckCar(link);
            } else if (action === 'copy') {
                const processedLink = simplifyMagnetLink(link);
                GM_setClipboard(processedLink, 'text');
                showToast(processedLink !== link ? '📋 精简链接已复制' : '📋 链接已复制');
            } else if (action === 'qb') {
                pushToQb(link);
            } else if (action === 'bc') {
                pushToBitComet(link);
            } else if (action === '115') {
                pushTo115(link, { source: group });
            }
        } catch (error) {
            console.error('磁力助手按钮执行失败:', error);
            showToast(`❌ 操作失败: ${error?.message || error}`, false);
        }
    }

    function installMagAssistantButtonDelegation() {
        if (!window.__MAG_ASSISTANT_BUTTON_DELEGATE__) {
            window.__MAG_ASSISTANT_BUTTON_DELEGATE__ = handleMagAssistantButtonClick;
            document.addEventListener('click', window.__MAG_ASSISTANT_BUTTON_DELEGATE__, true);
        }
        if (!window.__MAG_ASSISTANT_BUTTON_CONTEXT_DELEGATE__) {
            window.__MAG_ASSISTANT_BUTTON_CONTEXT_DELEGATE__ = handleMagAssistantButtonContextMenu;
            document.addEventListener('contextmenu', window.__MAG_ASSISTANT_BUTTON_CONTEXT_DELEGATE__, true);
        }
    }

    function handleMagAssistantButtonContextMenu(event) {
        const btn = event.target?.closest?.('.mag-btn[data-mag-action="115"]');
        const group = btn?.closest?.('.mag-btn-group[data-mag-assistant="1"]');
        if (!btn || !group || !group.contains(btn)) return;

        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation?.();

        const link = normalizeSupportedLink(group.dataset.magLink || '');
        if (!/^(?:magnet:\?xt=urn:btih:|ed2k:\/\/|ftp:\/\/)/i.test(link)) {
            showToast('❌ 链接无效，无法执行操作', false);
            return;
        }
        try {
            setBtnActive(btn, group);
            pushTo115(link, { direct: true, source: group });
        } catch (error) {
            console.error('磁力助手 115 直推失败:', error);
            showToast(`❌ 操作失败: ${error?.message || error}`, false);
        }
    }
    function pushToQb(link) {
        GM_xmlhttpRequest({
            method: "POST",
            url: `${config.qbtHost}/api/v2/auth/login`,
            data: `username=${config.qbtUser}&password=${config.qbtPass}`,
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            onload: (res) => {
                // 登录成功应返回 "Ok."（忽略前后空白）
                if (res.status === 200 && res.responseText && res.responseText.trim() === "Ok.") {
                    GM_xmlhttpRequest({
                        method: "POST",
                        url: `${config.qbtHost}/api/v2/torrents/add`,
                        data: `urls=${encodeURIComponent(link)}`,
                        headers: { "Content-Type": "application/x-www-form-urlencoded" },
                        onload: (r) => {
                            // 添加任务成功返回 "Ok."，失败返回错误信息
                            if (r.status === 200 && r.responseText && r.responseText.trim() === "Ok.") {
                                showToast('✅ 已推送到 qB');
                            } else {
                                let errorMsg = r.responseText || '未知错误';
                                if (errorMsg.length > 50) errorMsg = errorMsg.substring(0, 50) + '...';
                                showToast(`❌ 推送失败: ${errorMsg}`, false);
                            }
                        },
                        onerror: () => showToast('❌ 推送请求失败', false)
                    });
                } else {
                    showToast('🚫 qB 登录失败，请检查地址或用户名密码', false);
                }
            },
            onerror: () => showToast('❌ 无法连接到 qB，请检查地址', false)
        });
    }

    function get115Cid() {
        return (config.u115Cid || config.u115Uid || '').trim();
    }

    function base64EncodeUtf8(text) {
        if (typeof TextEncoder !== 'undefined') {
            const bytes = new TextEncoder().encode(text);
            let binary = '';
            bytes.forEach(byte => { binary += String.fromCharCode(byte); });
            return btoa(binary);
        }
        return btoa(unescape(encodeURIComponent(text)));
    }

    function getBitCometAuthHeaders(contentType) {
        const headers = {};
        if (contentType) headers['Content-Type'] = contentType;
        const user = (config.bcUser || '').trim();
        const pass = config.bcPass || '';
        if (user || pass) {
            headers.Authorization = `Basic ${base64EncodeUtf8(`${user}:${pass}`)}`;
        }
        return headers;
    }

    function normalizeHost(host) {
        return String(host || '').trim().replace(/\/+$/, '');
    }

    function pushToBitComet(link) {
        const host = normalizeHost(config.bcHost);
        if (!host) {
            showToast('❌ BitComet 地址不能为空', false);
            return;
        }

        const savePath = (config.bcSavePath || '').trim();
        const data = `url=${encodeURIComponent(link)}${savePath ? `&save_path=${encodeURIComponent(savePath)}` : ''}`;

        GM_xmlhttpRequest({
            method: "POST",
            url: `${host}/panel/task_add_magnet_result`,
            data,
            headers: getBitCometAuthHeaders('application/x-www-form-urlencoded'),
            onload: (res) => {
                const text = (res.responseText || '').trim();
                const failed = /Add task failed|failed|error|失败|错误/i.test(text);
                const success = /Add task succeed|succeeded|success|成功/i.test(text);

                if (res.status === 200 && success && !failed) {
                    showToast('✅ 已推送到 BitComet');
                } else {
                    let errorMsg = text || `HTTP ${res.status}`;
                    if (errorMsg.length > 50) errorMsg = errorMsg.substring(0, 50) + '...';
                    showToast(`❌ BitComet 推送失败: ${errorMsg}`, false);
                }
            },
            onerror: () => showToast('❌ 无法连接到 BitComet，请检查地址', false)
        });
    }

    // 老司机(「JAV老司机-新」)在同一个页面时，把 115 推送整个交给它：
    // 它负责模板目录、离线任务、清理与规范改名，这里只做失败提示。
    function laosijiOfflineBridge(method = 'push') {
        try {
            const pageWindow = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
            const bridge = pageWindow.__LAOSIJI_PAN115_OFFLINE__;
            return bridge && typeof bridge[method] === 'function' ? bridge : null;
        } catch (_) {
            return null;
        }
    }

    function laosijiDirectHint() {
        const bridge = laosijiOfflineBridge('pushDirect');
        try {
            const hint = bridge && typeof bridge.directHint === 'function' ? bridge.directHint() : '';
            if (hint) return String(hint);
        } catch (_) {}
        return '115 离线（右键直接推送，跳过额外处理）';
    }

    function pushTo115(link, options = {}) {
        const direct = options.direct === true;
        const bridge = laosijiOfflineBridge(direct ? 'pushDirect' : 'push');
        if (bridge) {
            // 番号交给老司机自己从标题/文件名里认：这条链接是 URL 编码的，从整条链接
            // 抠番号会把 %20 和后面的数字拼成假番号（201013-26），JavDB 就查不到了。
            const context = { title: document.title };
            // Reuse LaOsiji's per-review/per-row highlight, never infer it from the page title.
            if (/^(?:magnet:\?|ed2k:\/\/)/i.test(link) && options.source?.closest(
                '.review-item.laosiji-ltx-highlight, table[data-aggregate="1"] tr[data-laosiji-ltx="1"]',
            )) context.isLtx = true;
            if (direct) context.silent = true;
            const task = direct ? bridge.pushDirect(link, context) : bridge.push(link, context);
            Promise.resolve(task)
                .then(result => {
                    if (result && result.ok === false) {
                        showToast('❌ 115 推送失败: ' + (result.message || '未知错误'), false);
                    } else if (direct) {
                        showToast('✅ 已直接推送至 115');
                    }
                })
                .catch(error => showToast('❌ 115 推送异常: ' + ((error && error.message) || error), false));
            return;
        }

        // 老司机不在场(该站点它没匹配)时回退到直连推送。
        GM_xmlhttpRequest({
            method: 'GET',
            url: 'https://115.com/?ct=offline&ac=space&_=' + Date.now(),
            anonymous: false,
            headers: {
                'Accept': 'application/json, text/plain, */*',
                'Origin': 'https://115.com',
                'Referer': 'https://115.com/?tab=offline&mode=wangpan'
            },
            onload: (signResponse) => {
                let signInfo = null;
                try {
                    signInfo = JSON.parse(signResponse.responseText);
                } catch (_) {}

                if (!signInfo || !signInfo.state || !signInfo.sign || !signInfo.time) {
                    showToast('❌ 115登录失效或签名获取失败', false);
                    return;
                }

                const data = new URLSearchParams();
                data.set('url', link);
                data.set('sign', signInfo.sign);
                data.set('time', signInfo.time);

                const cid = get115Cid();
                if (cid) {
                    data.set('wp_path_id', cid);
                }

                GM_xmlhttpRequest({
                    method: 'POST',
                    url: 'https://115.com/web/lixian/?ct=lixian&ac=add_task_url',
                    anonymous: false,
                    headers: {
                        'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
                        'Accept': 'application/json, text/javascript, */*; q=0.01',
                        'Origin': 'https://115.com',
                        'Referer': 'https://115.com/?tab=offline&mode=wangpan',
                        'X-Requested-With': 'XMLHttpRequest'
                    },
                    data: data.toString(),
                    onload: (response) => {
                        try {
                            const res = JSON.parse(response.responseText);
                            if (res.state) {
                                showToast(cid ? '✅ 已发送到 115 指定目录' : '✅ 已发送到 115');
                            } else {
                                showToast('❌ 115错误: ' + (res.error_msg || res.msg || '未知错误'), false);
                            }
                        } catch(e) { showToast('❌ 115 响应解析失败', false); }
                    },
                    onerror: () => showToast('❌ 115 推送请求失败', false)
                });
            },
            onerror: () => showToast('❌ 115 签名请求失败', false)
        });
    }

    function hideSukebeiNativeLinks(anchor) {
        const row = anchor.closest('.torrent-list > tbody > tr');
        const cell = anchor.closest('td');

        if (!row || !cell) return;
        cell.querySelectorAll('a[href^="/download/"], a[href^="magnet:"]').forEach(link => {
            link.dataset.magAssistantHiddenNative = '1';
            link.style.display = 'none';
        });
    }

    function handleLaosijiTable() {
        const table = document.getElementById('jav-nong-table') || document.getElementById('nong-table-new');
        if (!table) return;

        table.querySelectorAll('.nong-115-head, .nong-115-cell').forEach(el => {
            el.style.display = 'none';
        });

        const rows = table.querySelectorAll('tr[data-maglink], tr.jav-nong-row:not(.nong-head-row)');
        rows.forEach(row => {
            const cells = row.cells;
            if (cells.length < 3) return;
            const operationCell = row.querySelector('.nong-op-cell') || cells[2];
            if (!operationCell) return;

            const magnetLink = row.getAttribute('data-maglink')
                || row.querySelector('td:first-child a[href^="magnet:"]')?.href;
            if (!magnetLink) return;

            operationCell.querySelectorAll('.nong-copy, .nong-check').forEach(el => el.remove());

            if (operationCell.querySelector('.mag-btn-group')) {
                operationCell.classList.add('mag-laosiji-ready-cell');
                return;
            }

            const btnGroup = createBtnGroup(magnetLink);
            operationCell.appendChild(btnGroup);
            operationCell.classList.add('mag-laosiji-ready-cell');
        });
    }

    // These sites expose the same magnet from multiple nested anchors. Mount once per row
    // before the generic scanner sees the individual links.
    function handleNativeMagnetRows() {
        document.querySelectorAll('#magnets-content .item').forEach(row => {
            const link = row.querySelector('.magnet-name > a[href^="magnet:"]');
            const nameCell = link?.closest('.magnet-name');

            if (!link || !nameCell || nameCell.querySelector(':scope > .mag-btn-group')) return;
            nameCell.appendChild(createBtnGroup(link.href));
        });

        document.querySelectorAll('#magnet-table tr').forEach(row => {
            const nameCell = row.querySelector(':scope > td:first-child');
            const link = nameCell?.querySelector('a[href^="magnet:"]');

            if (!link || nameCell.querySelector('.mag-btn-group')) return;
            link.after(createBtnGroup(link.href));
        });
    }

    const linkRegexes = {
        magnet: /magnet:\?xt=urn:btih:[a-zA-Z0-9]{32,40}[^\s<>"]*/g,
        ed2k: /ed2k:\/\/\|file\|[^|]+\|\d+\|[a-fA-F0-9]{32}(?:\|h=[A-Z2-7]{32})?\|\/?/gi,
        ftp: /ftp:\/\/[^\s]+/g
    };

    function decodeLinkValue(value) {
        if (!value) return '';
        try {
            return decodeURIComponent(value);
        } catch (_) {
            return value;
        }
    }

    function extractEd2kLink(value) {
        const decoded = decodeLinkValue(value || '');
        const match = decoded.match(/ed2k:\/\/\|file\|[^|]+\|\d+\|[a-fA-F0-9]{32}(?:\|h=[A-Z2-7]{32})?\|\/?/i);
        return match ? match[0] : null;
    }

    function normalizeSupportedLink(link) {
        if (!link) return link;
        if (/^ed2k:/i.test(link)) {
            const decoded = decodeLinkValue(link);
            return extractEd2kLink(decoded) || decoded;
        }
        return link;
    }

    function collectFollowingTextNodes(startNode, maxChars = 4096) {
        const chunks = [];
        let text = '';
        let node = startNode.nextSibling;

        while (node && text.length < maxChars) {
            if (node.nodeType !== Node.TEXT_NODE) break;
            const value = node.nodeValue || '';
            chunks.push({ node, value });
            text += value;
            if (extractEd2kLink(text)) break;
            node = node.nextSibling;
        }

        return { text, chunks };
    }

    function consumeTextChunks(chunks, count) {
        let remaining = count;
        for (const chunk of chunks) {
            if (remaining <= 0) break;
            if (remaining >= chunk.value.length) {
                remaining -= chunk.value.length;
                chunk.node.remove();
            } else {
                chunk.node.nodeValue = chunk.value.slice(remaining);
                remaining = 0;
            }
        }
    }

    function repairSplitEd2kAnchor(anchor) {
        const prefixCandidates = [
            anchor.textContent,
            anchor.getAttribute('href'),
            anchor.href
        ].map(value => decodeLinkValue(value || '').trim()).filter(value => /^ed2k:\/\//i.test(value));

        for (const prefix of prefixCandidates) {
            const directLink = extractEd2kLink(prefix);
            if (directLink) {
                anchor.textContent = directLink;
                anchor.setAttribute('href', directLink);
                anchor.dataset.magRawLink = directLink;
                return directLink;
            }

            const { text, chunks } = collectFollowingTextNodes(anchor);
            const fullLink = extractEd2kLink(prefix + text);
            if (fullLink && fullLink.startsWith(prefix)) {
                anchor.textContent = fullLink;
                anchor.setAttribute('href', fullLink);
                anchor.dataset.magRawLink = fullLink;
                consumeTextChunks(chunks, fullLink.length - prefix.length);
                return fullLink;
            }
        }

        return null;
    }

    function createStyledLink(url, type) {
        const a = document.createElement('a');
        const normalizedUrl = normalizeSupportedLink(url);
        a.setAttribute('href', normalizedUrl);
        a.className = `${type}-link`;
        a.textContent = normalizedUrl;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.dataset.magRawLink = normalizedUrl;
        return a;
    }

    function processTextNode(node) {
        const parent = node.parentElement;
        if (!parent) return null;
        const content = node.nodeValue;

        const combinedRegex = /(magnet:\?xt=urn:btih:[a-zA-Z0-9]{32,40}[^\s<>"]*|ed2k:\/\/\|file\|[^|]+\|\d+\|[a-fA-F0-9]{32}(?:\|h=[A-Z2-7]{32})?\|\/?|ftp:\/\/[^\s]+)/gi;
        if (!combinedRegex.test(content)) return null;
        combinedRegex.lastIndex = 0;

        const fragment = document.createDocumentFragment();
        let lastIndex = 0;
        let match;

        while ((match = combinedRegex.exec(content)) !== null) {
            if (match.index > lastIndex) {
                fragment.appendChild(document.createTextNode(content.slice(lastIndex, match.index)));
            }
            const url = match[0];
            let type = 'http';
            if (url.startsWith('magnet:')) type = 'magnet';
            else if (url.startsWith('ed2k:')) type = 'ed2k';
            else if (url.startsWith('ftp:')) type = 'ftp';
            const link = createStyledLink(url, type);
            link.dataset.magProcessed = 'true';
            fragment.appendChild(link);

            const btnGroup = createBtnGroup(url);
            fragment.appendChild(btnGroup);

            lastIndex = combinedRegex.lastIndex;
        }

        if (lastIndex < content.length) {
            fragment.appendChild(document.createTextNode(content.slice(lastIndex)));
        }

        return fragment;
    }

    function processPage() {
        handleLaosijiTable();
        handleNativeMagnetRows();

        const processedHrefs = new Set();
        document.querySelectorAll('a[data-mag-processed="true"]').forEach(a => {
            if (a.href) processedHrefs.add(a.href);
        });

        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false);
        let node;
        const textNodes = [];
        while (node = walker.nextNode()) {
            const parent = node.parentElement;
            if (!parent || parent.closest('#jav-nong-table') || parent.closest('#nong-table-new') || parent.closest('#magnet-table') || parent.closest('#magnets-content') || parent.closest('.whatslink-modal') || parent.closest('.mag-btn-group') || parent.closest('[data-mag-processed]') ||
                ['SCRIPT', 'STYLE', 'A', 'TEXTAREA', 'INPUT'].includes(parent.tagName)) continue;
            textNodes.push(node);
        }

        textNodes.forEach(node => {
            const fragment = processTextNode(node);
            if (fragment) {
                node.parentNode.replaceChild(fragment, node);
            }
        });

        document.querySelectorAll('a').forEach(a => {
            if (a.closest('#jav-nong-table')) return;
            if (a.closest('#nong-table-new')) return;
            if (a.closest('#magnet-table')) return;
            if (a.closest('#magnets-content')) return;
            if (a.closest('.whatslink-modal')) return;
            if (a.dataset.magProcessed) return;
            let href = normalizeSupportedLink(a.dataset.magRawLink || a.getAttribute('href') || a.href || '');
            if (/^ed2k:\/\//i.test(href)) {
                href = repairSplitEd2kAnchor(a) || href;
            }
            // 支持 magnet, ed2k, ftp
            if (/^magnet:\?xt=urn:btih:/i.test(href) || /^ed2k:\/\//i.test(href) || /^ftp:\/\//i.test(href)) {
                if (a.nextElementSibling?.classList?.contains('mag-btn-group')) return;
                if (hasOtherMagnetButtons(a)) return;
                a.dataset.magRawLink = href;
                const btnGroup = createBtnGroup(href);
                a.after(btnGroup);
                hideSukebeiNativeLinks(a);
                a.parentElement?.querySelectorAll('.jav-sukebei-offline-115').forEach(el => el.remove());
                a.dataset.magProcessed = 'true';
                processedHrefs.add(href);
            }
        });

    }

    function showSettingsModal() {
        const mask = document.createElement('div');
        mask.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.5);z-index:100001;display:flex;align-items:center;justify-content:center;font-family:sans-serif;';

        const modal = document.createElement('div');
        modal.style.cssText = 'background:white;padding:25px;border-radius:12px;width:450px;box-shadow:0 10px 25px rgba(0,0,0,0.2);';

        modal.innerHTML = `
            <div class="tab-header" style="display:flex;border-bottom:1px solid #ddd;margin-bottom:20px;">
                <div class="tab" data-tab="general" style="padding:8px 16px;cursor:pointer;border-bottom:2px solid #0078d4;">常规</div>
                <div class="tab" data-tab="qb" style="padding:8px 16px;cursor:pointer;">qBittorrent</div>
                <div class="tab" data-tab="bc" style="padding:8px 16px;cursor:pointer;">BitComet</div>
                <div class="tab" data-tab="115" style="padding:8px 16px;cursor:pointer;">115网盘</div>
                <div class="tab" data-tab="advanced" style="padding:8px 16px;cursor:pointer;">高级</div>
            </div>
            <div id="tab-content" style="min-height:150px;"></div>
            <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:25px;">
                <button id="btn_cancel" style="padding:8px 15px;border:1px solid #ccc;background:#eee;border-radius:4px;cursor:pointer;">取消</button>
                <button id="btn_save" style="padding:8px 15px;border:none;background:#0078d4;color:white;border-radius:4px;cursor:pointer;">保存设置</button>
            </div>
        `;

        mask.appendChild(modal);
        document.body.appendChild(mask);

        const header = modal.querySelector('.tab-header');
        const contentDiv = modal.querySelector('#tab-content');

        const panels = {
            general: `
                <div style="margin-bottom:15px;">
                    <label style="display:flex;align-items:center;margin-bottom:10px;"><input type="checkbox" id="sw_copy" ${config.enableCopy?'checked':''}> <span style="margin-left:8px;">显示复制按钮</span></label>
                    <label style="display:flex;align-items:center;margin-bottom:10px;"><input type="checkbox" id="sw_qb" ${config.enableQb?'checked':''}> <span style="margin-left:8px;">显示 qB 推送按钮</span></label>
                    <label style="display:flex;align-items:center;margin-bottom:10px;"><input type="checkbox" id="sw_bc" ${config.enableBc?'checked':''}> <span style="margin-left:8px;">显示 BitComet 推送按钮</span></label>
                    <label style="display:flex;align-items:center;margin-bottom:10px;"><input type="checkbox" id="sw_115" ${config.enable115?'checked':''}> <span style="margin-left:8px;">显示 115 离线按钮</span></label>
                    <label style="display:flex;align-items:center;margin-bottom:10px;"><input type="checkbox" id="sw_check" ${config.enableCheck?'checked':''}> <span style="margin-left:8px;">显示验车按钮</span></label>
                </div>
            `,
            qb: `
                <div style="border-top:1px solid #eee;padding-top:15px;">
                    <input id="in_host" type="text" placeholder="qB 地址 (如 http://127.0.0.1:8080)" value="${config.qbtHost}" style="width:100%;margin-bottom:8px;padding:8px;border:1px solid #ccc;border-radius:4px;box-sizing:border-box;">
                    <div style="display:flex;gap:5px;margin-bottom:8px;">
                        <input id="in_user" type="text" placeholder="用户名" value="${config.qbtUser}" style="flex:1;padding:8px;border:1px solid #ccc;border-radius:4px;">
                        <input id="in_pass" type="password" placeholder="密码" value="${config.qbtPass}" style="flex:1;padding:8px;border:1px solid #ccc;border-radius:4px;">
                    </div>
                    <button id="test_qb" style="padding:8px 15px;background:#28a745;color:white;border:none;border-radius:4px;cursor:pointer;margin-top:5px;">测试连接</button>
                    <span id="qb_test_result" style="margin-left:10px;font-size:13px;"></span>
                </div>
            `,
            bc: `
                <div style="border-top:1px solid #eee;padding-top:15px;">
                    <label style="display:flex;align-items:center;margin-bottom:10px;"><input type="checkbox" id="sw_bc_panel" ${config.enableBc?'checked':''}> <span style="margin-left:8px;">启用 BitComet 推送按钮</span></label>
                    <input id="in_bc_host" type="text" placeholder="BitComet 地址 (如 http://127.0.0.1:8081)" value="${config.bcHost}" style="width:100%;margin-bottom:8px;padding:8px;border:1px solid #ccc;border-radius:4px;box-sizing:border-box;">
                    <div style="display:flex;gap:5px;margin-bottom:8px;">
                        <input id="in_bc_user" type="text" placeholder="用户名" value="${config.bcUser}" style="flex:1;padding:8px;border:1px solid #ccc;border-radius:4px;">
                        <input id="in_bc_pass" type="password" placeholder="密码" value="${config.bcPass}" style="flex:1;padding:8px;border:1px solid #ccc;border-radius:4px;">
                    </div>
                    <input id="in_bc_save_path" type="text" placeholder="保存路径（可选，如 D:\\Downloads）" value="${config.bcSavePath}" style="width:100%;margin-bottom:8px;padding:8px;border:1px solid #ccc;border-radius:4px;box-sizing:border-box;">
                    <button id="test_bc" style="padding:8px 15px;background:#28a745;color:white;border:none;border-radius:4px;cursor:pointer;margin-top:5px;">测试连接</button>
                    <span id="bc_test_result" style="margin-left:10px;font-size:13px;"></span>
                    <p style="font-size:12px;color:#666;margin-top:8px;">需在 BitComet 中启用远程访问/WebUI；脚本使用 /panel/task_add_magnet_result 接口。</p>
                </div>
            `,
            '115': `
                <div style="border-top:1px solid #eee;padding-top:15px;">
                    <input id="in_115_cid" type="text" placeholder="可选：115目录 CID / wp_path_id，不填则保存到默认目录" value="${config.u115Cid || config.u115Uid}" style="width:100%;padding:8px;border:1px solid #ccc;border-radius:4px;box-sizing:border-box;">
                    <button id="test_115" style="padding:8px 15px;background:#28a745;color:white;border:none;border-radius:4px;cursor:pointer;margin-top:10px;">检查115登录状态</button>
                    <span id="u115_test_result" style="margin-left:10px;font-size:13px;"></span>
                    <p style="font-size:12px;color:#666;margin-top:8px;">需要先在浏览器中登录115官网。文件夹识别码只用于指定保存目录，留空会使用115默认离线目录。</p>
                </div>
            `,
            advanced: `
                <div style="border-top:1px solid #eee;padding-top:15px;">
                    <button id="export_config" style="padding:8px 15px;background:#0078d4;color:white;border:none;border-radius:4px;cursor:pointer;margin-right:5px;">导出配置</button>
                    <button id="import_config" style="padding:8px 15px;background:#6c757d;color:white;border:none;border-radius:4px;cursor:pointer;">导入配置</button>
                    <input type="file" id="import_file" accept=".json" style="display:none;">
                    <p style="font-size:12px;color:#666;margin-top:10px;">导出文件为 JSON 格式，可在其他浏览器中导入。</p>
                </div>
            `
        };

        contentDiv.innerHTML = panels.general;

        header.addEventListener('click', (e) => {
            const tab = e.target.closest('.tab');
            if (!tab) return;

            header.querySelectorAll('.tab').forEach(t => t.style.borderBottom = '2px solid transparent');
            tab.style.borderBottom = '2px solid #0078d4';

            const tabName = tab.dataset.tab;
            contentDiv.innerHTML = panels[tabName];

            if (tabName === 'qb') {
                modal.querySelector('#test_qb')?.addEventListener('click', testQbConnection);
            } else if (tabName === 'bc') {
                modal.querySelector('#test_bc')?.addEventListener('click', testBitCometConnection);
            } else if (tabName === '115') {
                modal.querySelector('#test_115')?.addEventListener('click', test115Connection);
            } else if (tabName === 'advanced') {
                modal.querySelector('#export_config')?.addEventListener('click', exportConfig);
                modal.querySelector('#import_config')?.addEventListener('click', () => modal.querySelector('#import_file').click());
                modal.querySelector('#import_file')?.addEventListener('change', importConfig);
            }
        });

        function testQbConnection() {
            const host = modal.querySelector('#in_host').value.trim();
            const user = modal.querySelector('#in_user').value.trim();
            const pass = modal.querySelector('#in_pass').value.trim();
            const resultSpan = modal.querySelector('#qb_test_result');
            resultSpan.textContent = '测试中...';
            GM_xmlhttpRequest({
                method: 'POST',
                url: host + '/api/v2/auth/login',
                data: `username=${encodeURIComponent(user)}&password=${encodeURIComponent(pass)}`,
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                onload: (res) => {
                    if (res.status === 200) {
                        resultSpan.innerHTML = '✅ 连接成功';
                    } else {
                        resultSpan.innerHTML = '❌ 连接失败（状态码 ' + res.status + '）';
                    }
                },
                onerror: () => {
                    resultSpan.innerHTML = '❌ 网络错误或地址不可达';
                }
            });
        }

        function testBitCometConnection() {
            const host = normalizeHost(modal.querySelector('#in_bc_host').value);
            const user = modal.querySelector('#in_bc_user').value.trim();
            const pass = modal.querySelector('#in_bc_pass').value;
            const resultSpan = modal.querySelector('#bc_test_result');
            resultSpan.textContent = '测试中...';

            if (!host) {
                resultSpan.innerHTML = '❌ 地址不能为空';
                return;
            }

            const headers = {};
            if (user || pass) {
                headers.Authorization = `Basic ${base64EncodeUtf8(`${user}:${pass}`)}`;
            }

            GM_xmlhttpRequest({
                method: 'GET',
                url: host + '/panel/task_list_xml',
                headers,
                onload: (res) => {
                    if (res.status === 200) {
                        resultSpan.innerHTML = '✅ 连接成功';
                    } else if (res.status === 401 || res.status === 403) {
                        resultSpan.innerHTML = '❌ 认证失败';
                    } else {
                        resultSpan.innerHTML = '❌ 连接失败（状态码 ' + res.status + '）';
                    }
                },
                onerror: () => {
                    resultSpan.innerHTML = '❌ 网络错误或地址不可达';
                }
            });
        }

        function test115Connection() {
            const resultSpan = modal.querySelector('#u115_test_result');
            resultSpan.textContent = '检查登录状态...';
            GM_xmlhttpRequest({
                method: 'GET',
                url: 'https://115.com/web/lixian/?ct=lixian&ac=task_lists&t=' + Date.now(),
                anonymous: false,
                headers: {
                    'Accept': 'application/json, text/plain, */*',
                    'Referer': 'https://115.com/web/lixian/'
                },
                onload: (res) => {
                    try {
                        if (res.finalUrl && res.finalUrl.includes('login.115.com')) {
                            resultSpan.innerHTML = '❌ 未登录，请先登录115官网';
                            return;
                        }
                        const text = res.responseText;
                        let json = null;
                        try { json = JSON.parse(text); } catch (_) {}
                        if (json) {
                            if (json.state === true || json.errno === 0) {
                                resultSpan.innerHTML = '✅ 已登录115';
                            } else {
                                resultSpan.innerHTML = '❌ 未登录或登录已过期';
                            }
                        } else {
                            if (text.includes('登录') || text.includes('login') || text.includes('passport')) {
                                resultSpan.innerHTML = '❌ 未登录，请先登录115官网';
                            } else {
                                resultSpan.innerHTML = '❌ 无法判断登录状态（未知响应）';
                            }
                        }
                    } catch (e) {
                        resultSpan.innerHTML = '❌ 检查失败：' + e.message;
                    }
                },
                onerror: () => {
                    resultSpan.innerHTML = '❌ 网络错误';
                }
            });
        }

        function exportConfig() {
            const currentConfig = {
                enableCopy: modal.querySelector('#sw_copy')?.checked ?? config.enableCopy,
                enableQb: modal.querySelector('#sw_qb')?.checked ?? config.enableQb,
                enableBc: modal.querySelector('#sw_bc')?.checked ?? modal.querySelector('#sw_bc_panel')?.checked ?? config.enableBc,
                enable115: modal.querySelector('#sw_115')?.checked ?? config.enable115,
                enableCheck: modal.querySelector('#sw_check')?.checked ?? config.enableCheck,
                qbtHost: modal.querySelector('#in_host')?.value.trim() ?? config.qbtHost,
                qbtUser: modal.querySelector('#in_user')?.value.trim() ?? config.qbtUser,
                qbtPass: modal.querySelector('#in_pass')?.value.trim() ?? config.qbtPass,
                bcHost: modal.querySelector('#in_bc_host')?.value.trim() ?? config.bcHost,
                bcUser: modal.querySelector('#in_bc_user')?.value.trim() ?? config.bcUser,
                bcPass: modal.querySelector('#in_bc_pass')?.value ?? config.bcPass,
                bcSavePath: modal.querySelector('#in_bc_save_path')?.value.trim() ?? config.bcSavePath,
                u115Cid: modal.querySelector('#in_115_cid')?.value.trim() ?? config.u115Cid,
                u115Uid: modal.querySelector('#in_115_cid')?.value.trim() ?? config.u115Uid
            };
            const blob = new Blob([JSON.stringify(currentConfig, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'magnet-assistant-config.json';
            a.click();
            URL.revokeObjectURL(url);
        }

        function importConfig(event) {
            const file = event.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const imported = JSON.parse(e.target.result);
                    if (modal.querySelector('#sw_copy')) modal.querySelector('#sw_copy').checked = imported.enableCopy ?? true;
                    if (modal.querySelector('#sw_qb')) modal.querySelector('#sw_qb').checked = imported.enableQb ?? true;
                    if (modal.querySelector('#sw_bc')) modal.querySelector('#sw_bc').checked = imported.enableBc ?? false;
                    if (modal.querySelector('#sw_bc_panel')) modal.querySelector('#sw_bc_panel').checked = imported.enableBc ?? false;
                    if (modal.querySelector('#sw_115')) modal.querySelector('#sw_115').checked = imported.enable115 ?? false;
                    if (modal.querySelector('#sw_check')) modal.querySelector('#sw_check').checked = imported.enableCheck ?? true;
                    if (modal.querySelector('#in_host')) modal.querySelector('#in_host').value = imported.qbtHost || 'http://127.0.0.1:8080';
                    if (modal.querySelector('#in_user')) modal.querySelector('#in_user').value = imported.qbtUser || 'admin';
                    if (modal.querySelector('#in_pass')) modal.querySelector('#in_pass').value = imported.qbtPass || 'adminadmin';
                    if (modal.querySelector('#in_bc_host')) modal.querySelector('#in_bc_host').value = imported.bcHost || 'http://127.0.0.1:8081';
                    if (modal.querySelector('#in_bc_user')) modal.querySelector('#in_bc_user').value = imported.bcUser || 'admin';
                    if (modal.querySelector('#in_bc_pass')) modal.querySelector('#in_bc_pass').value = imported.bcPass || '';
                    if (modal.querySelector('#in_bc_save_path')) modal.querySelector('#in_bc_save_path').value = imported.bcSavePath || '';
                    if (modal.querySelector('#in_115_cid')) modal.querySelector('#in_115_cid').value = imported.u115Cid || imported.u115Uid || '';
                    showToast('✅ 配置导入成功，请检查后保存');
                } catch (err) {
                    showToast('❌ 配置文件格式错误', false);
                }
            };
            reader.readAsText(file);
        }

        modal.querySelector('#btn_save').onclick = () => {
            GM_setValue('enableCopy', modal.querySelector('#sw_copy')?.checked ?? config.enableCopy);
            GM_setValue('enableQb', modal.querySelector('#sw_qb')?.checked ?? config.enableQb);
            GM_setValue('enableBc', modal.querySelector('#sw_bc')?.checked ?? modal.querySelector('#sw_bc_panel')?.checked ?? config.enableBc);
            GM_setValue('enable115', modal.querySelector('#sw_115')?.checked ?? config.enable115);
            GM_setValue('enableCheck', modal.querySelector('#sw_check')?.checked ?? config.enableCheck);
            GM_setValue('qbtHost', modal.querySelector('#in_host')?.value.trim() ?? config.qbtHost);
            GM_setValue('qbtUser', modal.querySelector('#in_user')?.value.trim() ?? config.qbtUser);
            GM_setValue('qbtPass', modal.querySelector('#in_pass')?.value.trim() ?? config.qbtPass);
            GM_setValue('bcHost', modal.querySelector('#in_bc_host')?.value.trim() ?? config.bcHost);
            GM_setValue('bcUser', modal.querySelector('#in_bc_user')?.value.trim() ?? config.bcUser);
            GM_setValue('bcPass', modal.querySelector('#in_bc_pass')?.value ?? config.bcPass);
            GM_setValue('bcSavePath', modal.querySelector('#in_bc_save_path')?.value.trim() ?? config.bcSavePath);
            GM_setValue('u115Cid', modal.querySelector('#in_115_cid')?.value.trim() ?? config.u115Cid);
            GM_setValue('u115Uid', modal.querySelector('#in_115_cid')?.value.trim() ?? config.u115Uid);
            mask.remove();
            showToast('✅ 设置已保存，刷新页面生效');
            setTimeout(() => location.reload(), 1000);
        };

        modal.querySelector('#btn_cancel').onclick = () => mask.remove();
    }

    let timer = null;
    let observer = null;
    function lazyRun(delay = 120) {
        if (timer) clearTimeout(timer);
        timer = setTimeout(processPage, delay);
    }
    function startObserver() {
        if (!document.body) {
            setTimeout(startObserver, 30);
            return;
        }
        processPage();
        observer = new MutationObserver(() => lazyRun());
        observer.observe(document.body, { childList: true, subtree: true });
    }
    installMagAssistantButtonDelegation();
    startObserver();

})();
