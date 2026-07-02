// 根据当前的 API Key 生成一个本地存储的标识符
function getRemarkStorageKey() {
    const keyStr = $("#api_key_openai").val();
    return keyStr ? `st_api_remark_${keyStr}` : null;
}

// 读取当前 Key 的备注
function loadRemark() {
    const storageKey = getRemarkStorageKey();
    if (storageKey) {
        const remark = localStorage.getItem(storageKey) || "";
        $("#st_api_remark_input").val(remark);
    } else {
        $("#st_api_remark_input").val("");
    }
}

// 自动保存备注到手机浏览器本地
function saveRemark() {
    const storageKey = getRemarkStorageKey();
    if (storageKey) {
        const remark = $("#st_api_remark_input").val();
        localStorage.setItem(storageKey, remark);
    }
}

async function checkCurrentBalance() {
    const urlStr = $("#api_url_openai").val() || "https://api.openai.com";
    const keyStr = $("#api_key_openai").val();

    if (!keyStr) {
        toastr.warning("未检测到 API Key，请先在上方填写！", "余额查询");
        return;
    }

    // 格式化 URL，去掉末尾可能存在的 /v1
    const baseUrl = urlStr.replace(/\/v1(\/chat\/completions)?$/, '');
    const checkUrl = `${baseUrl}/dashboard/billing/subscription`;
    
    // 获取当前填写的备注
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
        toastr.error("查询失败。该站点可能不是 New API/One API，或未开启跨域请求(CORS)。", "查询失败");
    }
}

jQuery(async () => {
    // 构建 UI：一个备注输入框 + 一个查询按钮
    const uiHtml = `
        <div id="st_balance_checker_container">
            <input type="text" id="st_api_remark_input" class="text_pole" placeholder="给这个 Key 写个备注（自动保存）...">
            <div id="st_balance_checker_btn" class="menu_button">💰 查余额</div>
        </div>
    `;
    
    // 找到 API Key 输入框，把 UI 插在它下面
    const keyInputContainer = $('#api_key_openai').parent();
    if (keyInputContainer.length) {
        keyInputContainer.after(uiHtml);
    } else {
        // 备用方案：如果找不到，就塞到设置面板顶部
        $('#api_setup_pot').prepend(uiHtml);
    }

    // 绑定事件
    $('#st_balance_checker_btn').on('click', checkCurrentBalance);
    $('#st_api_remark_input').on('input', saveRemark); // 打字时自动保存
    
    // 当酒馆里的 API Key 发生变化时，自动读取对应的备注
    $('#api_key_openai').on('input', loadRemark);
    
    // 延迟 1 秒加载初始备注（等待酒馆自身的数据加载完毕）
    setTimeout(loadRemark, 1000);
});
