'use strict';

const WORK_ORDER_TAB_ID_KEY = 'freightWorkflow_workOrderTabId_v1';
const BASE_URL = 'https://fcadmin.freightcom.com/workorder/WorkOrderManager.do?method=view&id=';

function isValidWorkOrderId(value) {
    return /^\\d{6,}$/.test(String(value || '').trim());
}

function getWorkOrderUrl(id) {
    return `${BASE_URL}${encodeURIComponent(id)}&edit=true`;
}

async function openOrReuseWorkOrderTab(workOrderId) {
    const id = String(workOrderId || '').trim();
    if (!isValidWorkOrderId(id)) throw new Error('Invalid Work Order ID.');

    const url = getWorkOrderUrl(id);
    const stored = await chrome.storage.local.get(WORK_ORDER_TAB_ID_KEY);
    const tabId = stored[WORK_ORDER_TAB_ID_KEY];

    if (Number.isInteger(tabId)) {
        try {
            const existingTab = await chrome.tabs.get(tabId);
            await chrome.tabs.update(existingTab.id, { url, active: true });
            return existingTab.id;
        } catch (_error) {
            // The previously used tab was closed; create a replacement below.
        }
    }

    const createdTab = await chrome.tabs.create({ url, active: true });
    await chrome.storage.local.set({ [WORK_ORDER_TAB_ID_KEY]: createdTab.id });
    return createdTab.id;
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type !== 'OPEN_WORK_ORDER_TAB') return false;

    openOrReuseWorkOrderTab(message.workOrderId)
        .then(tabId => sendResponse({ ok: true, tabId }))
        .catch(error => sendResponse({ ok: false, error: error.message || String(error) }));

    return true;
});
