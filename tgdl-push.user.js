// ==UserScript==
// @name         Telegram Web 推送到 TGDL
// @namespace    https://github.com/ZiPenOk/scripts
// @version      1.1.0
// @description  从 Telegram Web A/K 的消息菜单推送视频或图片到 Telegram Media Downloader
// @author       ZiPenOk
// @match        https://web.telegram.org/a/*
// @match        https://web.telegram.org/k/*
// @grant        GM_openInTab
// @grant        GM_registerMenuCommand
// @grant        GM_xmlhttpRequest
// @connect      10.10.10.200
// @inject-into  content
// @run-at       document-start
// @homepageURL  https://github.com/ZiPenOk/scripts
// @supportURL   https://github.com/ZiPenOk/scripts/issues
// @downloadURL  https://github.com/ZiPenOk/scripts/raw/refs/heads/main/tgdl-push.user.js
// @updateURL    https://github.com/ZiPenOk/scripts/raw/refs/heads/main/tgdl-push.user.js
// @noframes
// ==/UserScript==

(() => {
  'use strict';

  // 要改主机时，同时修改上面的 @connect。反代使用 HTTPS 时建议填写 HTTPS 地址。
  const TGDL = new URL('http://10.10.10.200:9833');
  const DOWNLOAD_PATH = '/api/download/url';
  const LABEL = '推送到 TGDL';
  const MENU = '.MessageContextMenu, #bubble-contextmenu';
  const ADDED = 'tgdl-push-item';
  const K_BUBBLE = '.bubble[data-mid][data-peer-id]';
  const K_GROUPED = '.grouped-item[data-mid]';
  const K_CHANNEL_MID_OFFSET = 0x100000000;
  const REQUEST_MS = 35000;

  function messageUrl(value) {
    if (typeof value !== 'string') return null;
    try {
      const url = new URL(value.trim());
      if (url.origin !== 'https://t.me' || url.username || url.password) return null;
      const path = url.pathname;
      if (!/^\/(?:c\/[1-9]\d*|[a-z][a-z0-9_]*)\/(?:[1-9]\d*\/)?[1-9]\d*\/?$/i.test(path)
          || /^\/(?:s|joinchat|addstickers|addemoji|share|proxy|socks)\//i.test(path)) return null;
      return url.href;
    } catch {
      return null;
    }
  }

  function downloadResult(status, body) {
    if (status === 401) return { text: 'TGDL 登录会话不可用。请在同一浏览器登录 TGDL 管理员账号后重试。' };
    if (status === 503 && body?.setupRequired) return { text: '请先完成 TGDL 的网页登录初始化。' };
    if (status === 403 && body?.adminRequired) return { text: '请使用 TGDL 管理员账号登录后再推送。' };
    if (status === 403 && body?.error === 'Cross-origin request blocked') {
      return { text: 'TGDL 拒绝了后台请求。可在 TGDL 网页的「通过链接下载」中提交消息链接。' };
    }
    if (status < 200 || status >= 300) return { text: 'TGDL 接口返回 HTTP ' + status + '。' };
    const result = body?.results?.[0];
    if (result?.ok === true) return { ok: true, text: '已推送到 TGDL 下载队列' };
    if (result?.ok === false) return { text: 'TGDL 未能入队：' + (String(result.error || '请检查媒体和账号权限').slice(0, 240)) };
    return { text: '未能确认是否入队，请到 TGDL 队列查看。' };
  }

  function postInBackground(url) {
    const endpoint = TGDL.origin + DOWNLOAD_PATH;
    return new Promise((resolve, reject) => {
      const fail = () => reject(new Error('TGDL request not confirmed'));
      GM_xmlhttpRequest({
        method: 'POST',
        url: endpoint,
        // 扩展使用浏览器自己的 Cookie，不读取或复制 Cookie，也不保存密码。
        anonymous: false,
        headers: { 'Content-Type': 'application/json' },
        data: JSON.stringify({ urls: [url] }),
        timeout: REQUEST_MS,
        onload: ({ status, responseText, finalUrl }) => {
          if (!status || (finalUrl && finalUrl.split('#', 1)[0] !== endpoint)) {
            fail();
            return;
          }
          let body = null;
          try { body = JSON.parse(responseText); } catch { /* Not JSON. */ }
          resolve(downloadResult(status, body));
        },
        onerror: fail,
        ontimeout: fail,
        onabort: fail,
      });
    });
  }

  if (location.origin !== 'https://web.telegram.org' || !/^\/[ak]\//.test(location.pathname)) return;

  function toast(text, error = false) {
    document.getElementById('tgdl-push-toast')?.remove();
    const node = document.createElement('div');
    node.id = 'tgdl-push-toast';
    node.setAttribute('role', error ? 'alert' : 'status');
    node.textContent = text;
    Object.assign(node.style, {
      position: 'fixed', left: '50%', bottom: '24px', transform: 'translateX(-50%)',
      zIndex: '2147483647', maxWidth: 'min(460px, 88vw)', padding: '10px 16px',
      borderRadius: '10px', background: error ? '#853c3d' : '#253349', color: '#fff',
      font: '14px/1.5 system-ui, sans-serif', boxShadow: '0 4px 18px #0004', pointerEvents: 'none',
      overflowWrap: 'anywhere',
    });
    document.body.append(node);
    setTimeout(() => node.remove(), error ? 7500 : 3500);
  }

  function openTGDL() {
    GM_openInTab(TGDL.href, { active: true, insert: true });
  }

  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  let busy = false;

  function kMessageUrl(menu) {
    if (!menu.classList.contains('active')) return null;
    // Web K 在打开菜单时会给右击的相册子项或消息气泡加 is-active，关闭时撤销。
    const active = [...document.querySelectorAll(`${K_BUBBLE}.is-active, ${K_BUBBLE} ${K_GROUPED}.is-active`)]
      .filter((element) => !element.classList.contains('is-active-backwards') && !element.classList.contains('is-selected'));
    if (active.length !== 1) return null;
    const [target] = active;
    const bubble = target.closest(K_BUBBLE);
    const peer = bubble.dataset.peerId;
    if (!/^-[1-9]\d{0,11}$/.test(peer) || (target.dataset.peerId && target.dataset.peerId !== peer)) return null;

    // /k/ 的频道 ID 是负的 MTProto chat ID；data-mid 对服务端消息号有一个 2^32 偏移。
    // 不碰临时/阅后消息 ID，也不使用正文里的 @用户名或链接。
    if (!/^[1-9]\d{9}$/.test(target.dataset.mid)) return null;
    const mid = Number(target.dataset.mid) - K_CHANNEL_MID_OFFSET;
    if (mid <= 0 || mid > 0x7fffffff) return null;
    return `https://t.me/c/${peer.slice(1)}/${mid}`;
  }

  function sendK(menu) {
    const url = kMessageUrl(menu);
    if (!url) {
      toast('未能确认当前消息。请右击视频或图片本身，或通过暴力猴菜单粘贴消息链接。', true);
      return;
    }
    // 像原生菜单项一样关闭菜单，不触发原生下载或复制。
    const overlay = menu.previousElementSibling;
    if (overlay?.classList.contains('btn-menu-overlay')) {
      overlay.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
      if (overlay.isConnected) overlay.click();
    }
    void send(undefined, url);
  }

  function readClipboard() {
    try {
      return navigator.clipboard?.readText().catch(() => null) ?? Promise.resolve(null);
    } catch {
      return Promise.resolve(null);
    }
  }

  async function copyMessageLink(copyItem) {
    // 先取快照；只有确认是这次新写入的链接才自动推送。
    const before = readClipboard();
    for (const type of ['mousedown', 'click']) {
      if (!copyItem.isConnected) break;
      copyItem.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, detail: 1 }));
    }
    const previous = await Promise.race([before, wait(3000).then(() => null)]);
    if (previous === null) return null;
    for (let attempt = 0; attempt < 12; attempt++) {
      await wait(160);
      const current = await Promise.race([readClipboard(), wait(1000).then(() => null)]);
      if (current === null) return null;
      if (current !== previous) return messageUrl(current);
    }
    return null;
  }

  async function send(copyItem, directUrl) {
    if (busy) {
      toast('上一条链接正在推送，请稍等。');
      return;
    }
    busy = true;
    try {
      const copied = !directUrl && copyItem ? await copyMessageLink(copyItem) : null;
      const input = directUrl || copied || window.prompt('请粘贴 Telegram 消息链接（t.me/...）');
      if (input === null) return;
      const url = messageUrl(input);
      if (!url) {
        toast('不是有效的 Telegram 消息链接，请使用「复制消息链接」。', true);
        return;
      }
      toast('正在推送到 TGDL…');
      const result = await postInBackground(url);
      toast(result.text, !result.ok);
    } catch {
      toast('推送未确认，请先检查 TGDL 下载队列，再决定是否重试。', true);
    } finally {
      busy = false;
    }
  }

  function enhance(menu) {
    const isA = menu.classList.contains('MessageContextMenu');
    const container = isA ? menu.querySelector('.MessageContextMenu_items') : menu;
    if (!container || container.querySelector(':scope > .' + ADDED)) return;
    const items = [...container.children].filter((item) =>
      item.matches(isA ? '.MenuItem' : '.btn-menu-item')
      && !item.matches('.hide, .hidden, .disabled, .is-disabled, [hidden], [aria-disabled="true"]')
    );
    const icon = (item, name, code) => isA ? item.querySelector('.icon-' + name)
      : [...item.querySelectorAll('.btn-menu-item-icon')].find((node) =>
        node.classList.contains('tgico-' + name) || node.textContent.trim() === String.fromCodePoint(code)
      );
    const copyItem = items.find((item) => {
      if (isA) return icon(item, 'link', 0xe9bb);
      const text = item.querySelector('.btn-menu-item-text')?.textContent.trim() || '';
      return /copy (?:the )?(?:message|post) link|复制(?:此|该)?消息(?:的)?链接|複製(?:此|該)?(?:訊息|消息)(?:的)?(?:連結|連結網址)/i.test(text)
        || (Boolean(icon(item, 'link', 0xe9bb)) && !/^(?:copy link|复制链接|複製連結)$/i.test(text));
    });
    const downloadItem = items.find((item) => icon(item, 'download', 0xe973));
    if (!copyItem || !downloadItem) return;

    const item = document.createElement('div');
    item.className = (isA ? 'MenuItem' : 'btn-menu-item rp-overflow') + ' ' + ADDED;
    if (isA && downloadItem.classList.contains('compact')) item.classList.add('compact');
    item.setAttribute('role', 'menuitem');
    item.tabIndex = 0;
    const glyph = icon(downloadItem, 'download', 0xe973).cloneNode(true);
    glyph.removeAttribute('id');
    glyph.setAttribute('aria-hidden', 'true');
    const label = document.createElement('span');
    if (!isA) label.className = 'btn-menu-item-text';
    label.textContent = LABEL;
    item.append(glyph, label);
    item.addEventListener('click', (event) => {
      if (!event.isTrusted || event.button !== 0) return;
      event.preventDefault();
      event.stopPropagation();
      if (isA) void send(copyItem);
      else sendK(menu);
    });
    item.addEventListener('keydown', (event) => {
      if (!event.isTrusted || event.repeat || (event.key !== 'Enter' && event.key !== ' ')) return;
      event.preventDefault();
      event.stopPropagation();
      if (isA) void send(copyItem);
      else sendK(menu);
    });
    downloadItem.after(item);
  }

  function start() {
    GM_registerMenuCommand('打开 TGDL / 登录', openTGDL);
    GM_registerMenuCommand('粘贴消息链接推送', () => void send());
    document.querySelectorAll(MENU).forEach(enhance);
    new MutationObserver((mutations) => {
      const menus = new Set();
      for (const mutation of mutations) {
        const parentMenu = mutation.target instanceof Element ? mutation.target.closest(MENU) : null;
        if (parentMenu) menus.add(parentMenu);
        for (const node of mutation.addedNodes) {
          if (!(node instanceof Element)) continue;
          if (node.matches(MENU)) menus.add(node);
          node.querySelectorAll(MENU).forEach((menu) => menus.add(menu));
        }
      }
      menus.forEach((menu) => { if (menu.isConnected) enhance(menu); });
    }).observe(document.body, { childList: true, subtree: true });
  }

  if (document.body) start();
  else document.addEventListener('DOMContentLoaded', start, { once: true });
})();
