/**
 * WebSketch - Background Service Worker
 * 点击扩展图标直接开启绘图模式
 */

chrome.action.onClicked.addListener(async (tab) => {
  if (!tab.url || tab.url.startsWith('chrome://') || tab.url.startsWith('chrome-extension://') || tab.url.startsWith('about:')) {
    return;
  }

  async function tryToggle(tabId) {
    await chrome.tabs.sendMessage(tabId, { action: 'toggle' });
  }

  async function injectAndToggle(tabId) {
    await chrome.scripting.executeScript({ target: { tabId }, files: [
      'content/state.js',
      'content/geometry.js',
      'content/render.js',
      'content/tools.js',
      'content/features.js',
      'content/main.js'
    ] });
    await chrome.scripting.insertCSS({ target: { tabId }, files: ['content/content.css'] });
    // 等注入完成
    await new Promise(r => setTimeout(r, 100));
    await tryToggle(tabId);
  }

  try {
    await tryToggle(tab.id);
  } catch {
    try {
      await injectAndToggle(tab.id);
    } catch (e) {
      console.error('注入失败:', e);
    }
  }
});

// 监听截图请求
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'captureScreenshot') {
    // 在 background 中执行截图
    chrome.tabs.captureVisibleTab(sender.tab.windowId, { format: 'png' }, (dataUrl) => {
      if (chrome.runtime.lastError) {
        console.error('截图失败:', chrome.runtime.lastError);
        sendResponse({ success: false, error: chrome.runtime.lastError.message });
      } else {
        sendResponse({ success: true, dataUrl: dataUrl });
      }
    });
    return true; // 保持消息通道开放
  }

  // 监听剪贴板复制请求
  if (request.action === 'copyToClipboard') {
    // 在 background service worker 中，navigator.clipboard 是可用的
    // 将 data URL 转换为 blob，然后复制到剪贴板
    fetch(request.dataUrl)
      .then(res => res.blob())
      .then(blob => {
        return navigator.clipboard.write([
          new ClipboardItem({ 'image/png': blob })
        ]);
      })
      .then(() => {
        sendResponse({ success: true });
      })
      .catch(err => {
        console.error('Background: 剪贴板复制失败:', err);
        sendResponse({ success: false, error: err.message });
      });

    return true; // 保持消息通道开放
  }
});
