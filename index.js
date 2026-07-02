jQuery(async () => {
    const STORAGE_KEY = 'st_panel_manager_profiles';
    
    // 1. 本地存储配置管理器
    function getProfiles() {
        try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; } catch { return []; }
    }

    function saveProfile(url, token, userId, remark, ratio) {
        let profiles = getProfiles();
        // 用 token 作为唯一标识来保存配置
        const existingIndex = profiles.findIndex(p => p.token === token);
        
        const profileData = { 
            url: url || "", 
            token: token, 
            userId: userId || "",
            remark: remark || "未命名面板",
            ratio: ratio || "500000",
            timestamp: Date.now()
        };

        if (existingIndex >= 0) profiles[existingIndex] = profileData;
        else profiles.push(profileData);
        
        localStorage.setItem(STORAGE_KEY, JSON.stringify(profiles));
        return profiles;
    }

    function deleteProfile(token) {
        let profiles = getProfiles();
        profiles = profiles.filter(p => p.token !== token);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(profiles));
        return profiles;
    }

    // 2. 构建原生面板 UI
    const modalOverlayHtml = `
        <div id="st_panel_overlay" style="display: none; position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; background: rgba(0,0,0,0.6); z-index: 99999; justify-content: center; align-items: center; backdrop-filter: blur(3px);">
            <div style="background: var(--SmartThemeBodyColor, #2b2b2b); border: 1px solid var(--SmartThemeQuoteColor, #555); border-radius: 8px; width: 480px; max-width: 90%; padding: 20px; box-shadow: 0 10px 25px rgba(0,0,0,0.5); display: flex; flex-direction: column; gap: 12px;">
                
                <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--grey60); padding-bottom: 10px;">
                    <b style="font-size: 1.1em; color: var(--mainColor, #fff);">🎛️ 中转面板真实余额管理</b>
                    <div id="st_panel_close_btn" class="menu_button" style="margin: 0; padding: 4px 10px; cursor: pointer;">关闭</div>
                </div>
                
                <!-- 已保存的配置 -->
                <div style="display: flex; flex-direction: column; gap: 5px; margin-bottom: 5px;">
                    <label style="font-size: 0.9em; font-weight: bold; color: #60a5fa;">📂 快速读取面板配置:</label>
                    <div style="display: flex; gap: 8px;">
                        <select id="st_panel_profile_select" class="text_pole" style="margin: 0; flex: 1;">
                            <option value="">-- 手动输入新配置 --</option>
                        </select>
                        <div id="st_panel_delete_btn" class="menu_button" style="margin: 0; padding: 6px 10px; background: #991b1b; color: white; display: none;">删除</div>
                    </div>
                </div>

                <div style="display: flex; flex-direction: column; gap: 5px;">
                    <label style="font-size: 0.9em; font-weight: bold;">面板地址 (URL, 勿带 /v1):</label>
                    <input type="text" id="st_panel_url" class="text_pole" placeholder="例如: https://api.example.com" style="margin: 0;">
                </div>

                <div style="display: flex; flex-direction: column; gap: 5px;">
                    <label style="font-size: 0.9em; font-weight: bold;">系统访问令牌 (System Token):</label>
                    <input type="password" id="st_panel_token" class="text_pole" placeholder="在面板【设置】中生成的访问令牌" style="margin: 0;">
                </div>

                <div style="display: flex; gap: 10px;">
                    <div style="display: flex; flex-direction: column; gap: 5px; flex: 1;">
                        <label style="font-size: 0.9em; font-weight: bold;">用户 ID (可选):</label>
                        <input type="text" id="st_panel_userid" class="text_pole" placeholder="留空则查自己" style="margin: 0;">
                    </div>
                    <div style="display: flex; flex-direction: column; gap: 5px; flex: 1;">
                        <label style="font-size: 0.9em; font-weight: bold;">额度换算比例:</label>
                        <select id="st_panel_ratio" class="text_pole" style="margin: 0;">
                            <option value="500000">标准 (500000 = $1)</option>
                            <option value="1">1:1 (无需换算)</option>
                        </select>
                    </div>
                </div>

                <div style="display: flex; flex-direction: column; gap: 5px;">
                    <label style="font-size: 0.9em; font-weight: bold;">配置备注:</label>
                    <input type="text" id="st_panel_remark" class="text_pole" placeholder="给这个面板取个名字..." style="margin: 0;">
                </div>

                <div id="st_panel_submit_btn" class="menu_button" style="text-align: center; margin-top: 10px; padding: 10px; background: var(--mainColor);">⚡ 查询面板底层数据并保存</div>

                <div id="st_panel_result" style="display: none; margin-top: 10px; padding: 12px; background: var(--black20); border: 1px dashed var(--mainColor, #888); border-radius: 6px; line-height: 1.6;"></div>
            </div>
        </div>
    `;

    // 3. 注入 DOM
    if (!$('#st_panel_overlay').length) $('body').append(modalOverlayHtml);

    const extensionMenuHtml = `
        <div class="extension_settings_block" id="st_panel_launcher_container">
            <div id="st_panel_launcher_btn" class="menu_button" style="text-align: center; width: 100%;">
                🎛️ 打开中转面板真实余额查询
            </div>
        </div>
    `;
    setTimeout(() => {
        if (!$('#st_panel_launcher_btn').length) $('#extensions_settings').append(extensionMenuHtml);
    }, 1000);

    function renderProfilesDropdown() {
        const profiles = getProfiles();
        const select = $('#st_panel_profile_select');
        select.empty();
        select.append('<option value="">-- 手动输入新配置 --</option>');
        profiles.forEach(p => {
            select.append(`<option value="${p.token}">${p.remark}</option>`);
        });
    }

    // ==========================================
    // 4. 事件绑定
    // ==========================================
    $(document).on('click', '#st_panel_launcher_btn', function() {
        renderProfilesDropdown();
        $('#st_panel_overlay').css('display', 'flex').hide().fadeIn(200);
    });

    $(document).on('click', '#st_panel_close_btn', function() {
        $('#st_panel_overlay').fadeOut(200);
    });

    $(document).on('change', '#st_panel_profile_select', function() {
        const selectedToken = $(this).val();
        if (selectedToken) {
            const profile = getProfiles().find(p => p.token === selectedToken);
            if (profile) {
                $('#st_panel_url').val(profile.url);
                $('#st_panel_token').val(profile.token);
                $('#st_panel_userid').val(profile.userId);
                $('#st_panel_remark').val(profile.remark);
                $('#st_panel_ratio').val(profile.ratio || "500000");
                $('#st_panel_delete_btn').show();
            }
        } else {
            $('#st_panel_url').val('');
            $('#st_panel_token').val('');
            $('#st_panel_userid').val('');
            $('#st_panel_remark').val('');
            $('#st_panel_ratio').val('500000');
            $('#st_panel_delete_btn').hide();
        }
    });

    $(document).on('click', '#st_panel_delete_btn', function() {
        const selectedToken = $('#st_panel_profile_select').val();
        if (selectedToken) {
            deleteProfile(selectedToken);
            renderProfilesDropdown();
            $('#st_panel_url').val('');
            $('#st_panel_token').val('');
            $('#st_panel_userid').val('');
            $('#st_panel_remark').val('');
            $(this).hide();
            toastr.success("面板配置已删除");
        }
    });

    // 核心查询逻辑（调用原生 /api/user 接口）
    $(document).on('click', '#st_panel_submit_btn', async function() {
        const urlStr = $('#st_panel_url').val().trim();
        const tokenStr = $('#st_panel_token').val().trim();
        const userIdStr = $('#st_panel_userid').val().trim();
        const remarkStr = $('#st_panel_remark').val().trim();
        const ratio = parseInt($('#st_panel_ratio').val()) || 500000;
        const resultArea = $('#st_panel_result');

        if (!urlStr || !tokenStr) {
            toastr.warning("面板地址和系统访问令牌为必填项！", "提示");
            return;
        }

        saveProfile(urlStr, tokenStr, userIdStr, remarkStr, ratio);
        renderProfilesDropdown();
        $('#st_panel_profile_select').val(tokenStr);
        $('#st_panel_delete_btn').show();

        // 处理 URL
        let baseUrl = urlStr.replace(/\/+$/, '');
        baseUrl = baseUrl.replace(/\/v1$/, '');
        
        // 如果填写了 ID 就查指定用户，没填写就查 self (当前 Token 绑定的用户)
        const checkUrl = userIdStr ? `${baseUrl}/api/user/${userIdStr}` : `${baseUrl}/api/user/self`;

        resultArea.html('<div style="text-align:center; color: var(--grey80);">正在拉取面板底层数据...</div>').show();

        try {
            const res = await fetch(checkUrl, {
                method: 'GET',
                headers: { 'Authorization': `Bearer ${tokenStr}`, 'Content-Type': 'application/json' }
            });

            if (!res.ok) throw new Error(`HTTP 错误: ${res.status}`);
            const resJson = await res.json();
            
            if (resJson.success === false && resJson.message) {
                throw new Error(resJson.message);
            }

            // 获取数据 (One API 包装在 data 对象中)
            const data = resJson.data || resJson;

            const username = data.username || "未知用户";
            const id = data.id || userIdStr || "?";
            const group = data.group || "默认分组";
            const reqCount = data.request_count || 0;

            // 根据选择的比例换算出真实的美元金额
            const remain = (data.quota || 0) / ratio;
            const used = (data.used_quota || 0) / ratio;

            // 完美复刻截图的视觉信息
            resultArea.html(`
                <div style="display: flex; justify-content: space-between; border-bottom: 1px solid var(--grey60); padding-bottom: 8px; margin-bottom: 10px;">
                    <span style="font-weight: bold; color: var(--mainColor);">👤 ${username} (ID: ${id})</span>
                    <span style="font-size: 0.85em; background: rgba(255,255,255,0.1); padding: 3px 8px; border-radius: 4px;">${group}</span>
                </div>
                <div style="color: #4ade80; font-size: 1.4em; font-weight: bold; margin-bottom: 6px;">
                    <span style="font-size: 0.6em; background: #f97316; color: white; padding: 2px 4px; border-radius: 4px; margin-right: 6px; vertical-align: middle;">当前余额</span>
                    $${remain.toFixed(2)}
                </div>
                <div style="color: var(--grey80); margin-bottom: 8px; font-size: 0.95em;">
                    🔗 历史消耗: $${used.toFixed(2)}
                </div>
                <div style="color: #60a5fa; font-size: 0.9em; display: flex; gap: 15px;">
                    <span>📊 请求次数: ${reqCount}</span>
                </div>
            `);
            toastr.success("查询成功！", "面板管理器");

        } catch (e) {
            console.error(e);
            resultArea.html(`<div style="color: #f87171; font-size: 0.95em;">❌ 拉取失败：${e.message}<br>请确认系统令牌是否正确，或该面板是否未开启跨域 (CORS)。</div>`);
            toastr.error("面板底层接口查询失败", "错误");
        }
    });
});