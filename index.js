let lastKey = "";

// 动态获取当前可见的 API Key 和 URL 输入框
function getActiveInputs() {
    // 模糊匹配：寻找任何 id 里包含 api_key、或者带有密码属性的可见输入框
    const keyInput = $('[id*="api_key_"], input[type="password"]').filter(':visible').first();
    const urlInput = $('[id*="api_url_"], input[placeholder*="http"]').filter(':visible').first();
    return { keyInput, urlInput };
}

function getRemarkStorageKey(keyStr) {
    return keyStr ? `st_api_remark_${keyStr.trim()}` : null;
}

function updateRemarkField() {
    const { keyInput } = getActiveInputs();
    if (!keyInput || !keyInput.length) return;
    
    const currentKey = keyInput.val() || "";
    if (currentKey !== lastKey) {
        lastKey = currentKey;
        const storageKey = getRemarkStorageKey(currentKey);
        if (storageKey) {
            $("#st_api_remark_input").val(localStorage.getItem(storageKey) || "");
        } else {
            $("#st_api_remark_input").val("");
        }
    }
}

function saveRemark() {
    const { keyInput } = getActiveInputs();
    if (!keyInput || !keyInput.length) return;
    
    const currentKey = keyInput.val() || "";
    const storageKey = getRemarkStorageKey(currentKey);
    if (storageKey) {
        localStorage.setItem(storageKey, $("#st_api_remark_input").val());
    }
}

async function checkCurrentBalance() {
    const { keyInput, urlInput } = getActiveInputs();
    const keyStr = keyInput && keyInput.length ? keyInput.val() : "";
    let urlStr = urlInput && urlInput.length ? urlInput.val() : "https://api.openai.com";

    if (!keyStr || keyStr.includes("密钥已保存")) {
        toastr.warning("请重新输入一次完整的 API 密钥再查询！(酒馆为了安全隐藏了已保存的密钥)", "无法读取");
        return;
    }

    const baseUrl = urlStr.replace(/\/v1(\/chat\/completions)?$/, '');
    const checkUrl = `${baseUrl}/dashboard/billing/subscription`;
    
    const currentRemark = $("#st_api_remark_input").val();
    const remarkDisplay = currentRemark ? `📝 备注: <b>${currentRemark}</b><br>━━━━━━━━━━━━━━━━━<br>` : "";

    toastr.info("正在向中转站发送请求...", "余额查询");

    try {
        const res = await fetch(checkUrl, {
            method: 'GET',
            headers: { 'Authorization': `Bearer ${keyStr}`, 'Content-Type': 'application/json' }
        });
        
        if (!res.ok) throw new Error(`HTTP 错误: ${res.status}`);
        const data = await res.json();
        
        const total = data.hard_limit_usd || 0;
        const used = data.system_hard_limit_usd || 0;
        const remain = total - used;
        
        toastr.success(
            `${remarkDisplay}` +
            `🟢 剩余: <b>$${remain.toFixed(4)}</b><br>` +
            `🔴 已用: $${used.toFixed(4)}<br>` +
            `📊 总计: $${total.toFixed(4)}`, 
            "查询成功", { timeOut: 15000, closeButton: true }
        );
    } catch (e) {
        toastr.error("查询失败。请确保填入了真实密钥，且该站点支持查余额。", "报错了");
    }
}

// UI 模板
const uiHtml = `
    <div id="st_balance_checker_container" style="margin: 10px 0; padding: 10px; border: 1px dashed var(--mainColor); border-radius: 6px; background: var(--black20); width: 100%;">
        <div style="font-size: 0.85em; margin-bottom: 8px; color: var(--mainColor); font-weight: bold;">💰 API 余额与备注 (全自动版)</div>
        <div style="display: flex; gap: 8px; align-items: center; width: 100%;">
            <input type="text" id="st_api_remark_input" class="text_pole" placeholder="写个备注..." style="flex: 1; margin: 0; padding: 6px;">
            <div id="st_balance_checker_btn" class="menu_button" style="white-space: nowrap; margin: 0; padding: 6px 14px;">刷新余额</div>
        </div>
    </div>
`;

// 暴力注入函数：只要界面上有密钥框，且没有我们的工具，就强行挂上去
function injectUI() {
    // 如果已经挂载了，就不管
    if ($("#st_balance_checker_container").length) return;

    // 寻找可见的密钥输入框
    const { keyInput } = getActiveInputs();
    
    // 如果找到了密钥框，就把我们的面板塞到它正下方
    if (keyInput && keyInput.length) {
        keyInput.parent().after(uiHtml);
        
        // 绑定按钮事件
        $('#st_balance_checker_btn').off('click').on('click', checkCurrentBalance);
        $('#st_api_remark_input').off('input').on('input', saveRemark);
    }
}

jQuery(async () => {
    // 每 1 秒钟扫描一次界面（极其暴力且有效，且不耗费性能）
    setInterval(() => {
        injectUI();          // 尝试挂载界面
        updateRemarkField(); // 尝试更新备注
    }, 1000);
});