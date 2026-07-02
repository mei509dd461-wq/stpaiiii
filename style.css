let lastKey = "";

// 动态获取当前屏幕上可见的 URL 和 Key 输入框
function getActiveInputs() {
    // 匹配所有包含 key、token 或密码类型的可见输入框
    const keyInput = $('input[id*="key"], input[id*="token"], input[type="password"]').filter(':visible').first();
    // 匹配所有包含 url 或占位符含 http 的可见输入框
    const urlInput = $('input[id*="url"], input[placeholder*="http"]').filter(':visible').first();
    return { keyInput, urlInput };
}

// 根据 Key 生成唯一的本地存储名称
function getRemarkStorageKey(keyStr) {
    return keyStr ? `st_api_remark_${keyStr.trim()}` : null;
}

// 自动根据当前可见的 Key 刷新备注框内容
function updateRemarkField() {
    const { keyInput } = getActiveInputs();
    if (!keyInput || !keyInput.length) return;
    
    const currentKey = keyInput.val() || "";
    
    // 如果用户切换了 Key 或者换了模式，自动加载对应的备注
    if (currentKey !== lastKey) {
        lastKey = currentKey;
        const storageKey = getRemarkStorageKey(currentKey);
        if (storageKey) {
            const remark = localStorage.getItem(storageKey) || "";
            $("#st_api_remark_input").val(remark);
        } else {
            $("#st_api_remark_input").val("");
        }
    }
}

// 保存备注
function saveRemark() {
    const { keyInput } = getActiveInputs();
    if (!keyInput || !keyInput.length) return;
    
    const currentKey = keyInput.val() || "";
    const storageKey = getRemarkStorageKey(currentKey);
    if (storageKey) {
        const remark = $("#st_api_remark_input").val();
        localStorage.setItem(storageKey, remark);
    }
}

// 核心查余额函数
async function checkCurrentBalance() {
    const { keyInput, urlInput } = getActiveInputs();
    
    const keyStr = keyInput && keyInput.length ? keyInput.val() : "";
    let urlStr = urlInput && urlInput.length ? urlInput.val() : "https://api.openai.com";

    if (!keyStr) {
        toastr.warning("未检测到当前模式的 API Key，请先填写并确保输入框可见！", "余额查询");
        return;
    }

    // 格式化 URL，去掉末尾可能存在的 /v1 等后缀
    const baseUrl = urlStr.replace(/\/v1(\/chat\/completions)?$/, '');
    const checkUrl = `${baseUrl}/dashboard/billing/subscription`;
    
    const currentRemark = $("#st_api_remark_input").val();
    const remarkDisplay = currentRemark ? `📝 备注: <b>${currentRemark}</b><br>━━━━━━━━━━━━━━━━━<br>` : "";

    toastr.info("正在查询中转站余额...", "余额查询");

    try {
        const res = await fetch(checkUrl, {
            method: 'GET',
            headers: { 
                'Authorization': `Bearer ${keyStr}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (!res.ok) throw new Error(`HTTP 错误: ${res.status}`);
        const data = await res.json();
        
        const total = data.hard_limit_usd || 0;
        const used = data.system_hard_limit_usd || 0;
        const remain = total - used;
        
        toastr.success(
            `${remarkDisplay}` +
            `🟢 剩余额度: <b>$${remain.toFixed(4)}</b><br>` +
            `🔴 已用额度: $${used.toFixed(4)}<br>` +
            `📊 总共额度: $${total.toFixed(4)}`, 
            "查询成功", 
            { timeOut: 15000, closeButton: true }
        );
    } catch (e) {
        console.error(e);
        toastr.error("查询失败。当前站点可能不是 New API/One API 架构，或该中转站未开启跨域允许(CORS)。", "查询失败");
    }
}

jQuery(async () => {
    // 检查是否已经存在该面板，防止重复注入
    if ($("#st_balance_checker_container").length) return;

    // 构建统一控制面板 UI
    const uiHtml = `
        <div id="st_balance_checker_container" style="margin: 10px 0 20px 0; padding: 12px; border: 1px solid var(--grey60); border-radius: 6px; background: var(--black20); width: 100%;">
            <div style="font-size: 0.85em; margin-bottom: 6px; color: var(--grey80); font-weight: bold;">💰 API 余额与备注工具 (自适应当前模式)</div>
            <div style="display: flex; gap: 8px; align-items: center; width: 100%;">
                <input type="text" id="st_api_remark_input" class="text_pole" placeholder="给当前模式的 Key 写个备注（自动保存）..." style="flex: 1; margin: 0; padding: 6px; min-width: 0;">
                <div id="st_balance_checker_btn" class="menu_button" style="white-space: nowrap; margin: 0; padding: 6px 14px; cursor: pointer; text-align: center;">刷新余额</div>
            </div>
        </div>
    `;
    
    // 直接注入到整个 API 设置大面板（#api_setup_pot）的最顶部
    // 这样无论你怎么切换模式，这个面板都雷打不动留在一把手位置
    $('#api_setup_pot').prepend(uiHtml);

    // 绑定事件
    $('#st_balance_checker_btn').on('click', checkCurrentBalance);
    $('#st_api_remark_input').on('input', saveRemark);
    
    // 启动定时监听器，每 500 毫秒检查一次用户有没有换 Key 或切换模式
    setInterval(updateRemarkField, 500);
});