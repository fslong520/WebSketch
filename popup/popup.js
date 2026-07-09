/**
 * 网页绘图助手 - Popup Script
 * 点击扩展图标直接触发绘图模式
 */

document.addEventListener('DOMContentLoaded', async () => {
  const _ = (k) => chrome.i18n.getMessage(k);
  
  // 初始化 data-i18n 元素
  document.querySelectorAll('[data-i18n]').forEach(el => {
    el.textContent = _(el.dataset.i18n);
  });

  const statusIcon = document.getElementById('status-icon');
  const statusLabel = document.getElementById('status-label');
  const statusDesc = document.getElementById('status-desc');
  const toggleBtn = document.getElementById('toggle-btn');
  const btnText = document.getElementById('btn-text');
  const versionLabel = document.getElementById('extension-version');

  if (versionLabel) {
    versionLabel.textContent = `v${chrome.runtime.getManifest().version}`;
  }

  async function getStatus() {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab.url || tab.url.startsWith('chrome://') || tab.url.startsWith('chrome-extension://') || tab.url.startsWith('about:')) {
      return false;
    }
    try {
      const res = await chrome.tabs.sendMessage(tab.id, { action: 'getStatus' });
      return res?.enabled || false;
    } catch { return false; }
  }

  function updateUI(enabled) {
    if (enabled) {
      statusIcon.classList.add('active');
      statusLabel.classList.add('active');
      statusLabel.textContent = _('popup_status_enabled');
      statusDesc.textContent = _('popup_status_desc_enabled');
      toggleBtn.classList.add('active');
      btnText.textContent = _('popup_btn_disable');
    } else {
      statusIcon.classList.remove('active');
      statusLabel.classList.remove('active');
      statusLabel.textContent = _('popup_status_disabled');
      statusDesc.textContent = _('popup_status_desc_disabled');
      toggleBtn.classList.remove('active');
      btnText.textContent = _('popup_btn_enable');
    }
  }

  // 初始化状态
  const enabled = await getStatus();
  updateUI(enabled);

  // 点击切换
  toggleBtn.addEventListener('click', async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab.url || tab.url.startsWith('chrome://') || tab.url.startsWith('chrome-extension://') || tab.url.startsWith('about:')) {
      statusDesc.textContent = _('popup_page_not_supported');
      return;
    }
    try {
      const res = await chrome.tabs.sendMessage(tab.id, { action: 'toggle' });
      updateUI(res?.enabled || false);
    } catch {
      // content script 未加载，手动注入
      try {
        await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: [
          'content/state.js',
          'content/geometry.js',
          'content/render.js',
          'content/tools.js',
          'content/features.js',
          'content/main.js'
        ] });
        await chrome.scripting.insertCSS({ target: { tabId: tab.id }, files: ['content/content.css'] });
        // 等注入完成
        await new Promise(r => setTimeout(r, 100));
        const res = await chrome.tabs.sendMessage(tab.id, { action: 'toggle' });
        updateUI(res?.enabled || false);
      } catch {
        statusDesc.textContent = _('popup_cannot_enable');
      }
    }
  });
});
