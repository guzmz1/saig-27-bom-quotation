# 点算 Pro 2.0 · SAIG #27

解压后直接用 Chrome 或 Edge 打开 index.html。单文件自包含，运行时无需联网。说明.pdf 为一页参赛说明，screens 为 5 张实机浏览器截图（含手机视口模拟）。示例报价.xlsx 是应用导出的模拟数据，不含历史报价。

## 现场验证

1. 默认项目含 8 个模拟点位，预期未税 11971，税额 718.26，总额 12689.26。
2. 查错演示创建独立项目。宽度、单价、数量、缺项、大写共 5 处。批量修复后应从 12953.20 变为 12689.26，待核对为 0。
3. 现场可直接改明细，不要同步改变用于验证的基准。原单大写和汇总金额可选。未提供的原始数据不做推断。
4. 导入使用示例格式，首张工作表含点位、物料、位置、单位、宽、高、数量、单价。总面积和小计为可选原单核对列。数字不使用货币符号或千位分隔符，税率可用百分比单元格或数值 6 表示 6%。无缓存结果的公式须先在表格软件中重算并保存。每次导入 1 至 2000 行。Excel 中调整单价后请回到系统重新生成大写。建议先导入基准再导入报价。
5. 数量为正整数，宽、高和单价须为正，整数部分最多 7 位，小数最多 2 位。含税金额须低于一万亿元。每份报价使用一个税率。每项目保留最近 15 份版本快照，单次编辑会话可撤销最近 40 步。
6. 数据保存在当前浏览器 IndexedDB，不支持时尝试 localStorage。通过文件路径打开时不同浏览器的存储范围可能不同。更换位置或设备前请导出 JSON 备份。备份未加密，请妥善保管。项目没有云同步或远程 API。旧版项目可先导出 CSV 后导入本版。

## 构建

运行 npm ci --ignore-scripts 和 python build.py（Python 3.9+）。构建需要 npm 下载依赖，成品无需安装。src/app.js 包含表单和金额基础函数，engine.js 负责本地存储、核验与修复，view.js 为工作台，projects.js 为项目与导入，export.js 为导出。src/stage.png 为 AI 生成的武汉市集示意图。

## 开源依赖

- [decimal.js](https://github.com/MikeMcl/decimal.js) MIT
- [nzh](https://github.com/cnwhy/nzh) BSD-2-Clause
- [Bootstrap Icons](https://github.com/twbs/icons) MIT
- [ExcelJS](https://github.com/exceljs/exceljs) MIT
- [Papa Parse](https://github.com/mholt/PapaParse) MIT

许可文本内嵌于 index.html 末尾。

## 离线模型
详见 [模型说明](model/README.md)。单价分析仅使用合成样本训练，模型不参与计价或自动修复。
