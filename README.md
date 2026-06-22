# Redeem · 兑换码赠与管理

一个**纯本地、无后端**的 App Store 兑换码（Offer Code）管理工具。以你导出的兑换码 CSV 文件为唯一数据源，帮助你把兑换码逐条「赠与」给指定用户，并直接唤起本地邮件客户端发送，所有记录实时写回原始 CSV。

## 它解决什么问题

App Store Connect 导出的一次性兑换码是一份 CSV，每行一个码。当你要把这些码发放给中奖用户时，需要：记录谁领了哪个码、给谁发过邮件、邮件正文里填上对应的兑换码和链接。本工具把这套流程做成一个本地网页应用——**不上传任何数据到服务器**，直接读写你磁盘上的那份 CSV。

## 核心特性

- **文件夹扫描**：选择一个文件夹，自动识别其中所有合法的兑换码 CSV，每个文件即一个项目，无需逐个手动导入。
- **逐条赠与**：为任一兑换码填写收件邮箱（必填）和用户名备注，一键唤起邮件客户端并预填正文，同时把邮箱/用户名写回 CSV。
- **邮件模板**：维护多个模板，支持动态变量 `{{code}}`、`{{link}}`、`{{username}}`、`{{email}}`，发送时自动替换。
- **项目管理**：重命名项目（即重命名磁盘文件）、删除文件。
- **本地文件为唯一数据源**：所有赠与记录写回原始 CSV；模板等配置以一行特殊数据内嵌进同一个 CSV，不依赖任何数据库或云端。

## 数据模型

每个 CSV 文件 = 一个项目，列布局（实测，12 列，无表头）：

| 列 | 含义 |
| --- | --- |
| 0 | 兑换码 |
| 1 | 兑换链接（redeem URL） |
| 2–9 | 空 |
| 10 | 收件邮箱 |
| 11 | 用户名备注 |

**赠与操作**就是把邮箱写入第 10 列、用户名写入第 11 列。

### 内嵌配置行

项目名直接取自文件名。邮件模板与发送记录以一行哨兵数据写入 CSV，首列为 `#REDEEM_META`，第二列为 JSON：

```
#REDEEM_META,"{""templates"":[...],""sentLog"":{...}}",,,,,,,,,,
```

仅当存在模板或发送记录时才会写出该行，否则不污染原文件。

> 注意：该哨兵行会让 CSV 比原始文件多一行。若需重新导入 App Store Connect，请先移除此行。

## 技术实现

- **Next.js 16**（App Router + TypeScript）+ **Tailwind CSS**，以 `output: 'export'` 做**静态导出**，是一个纯客户端单页应用。
- **File System Access API** 直接读写磁盘上的原始 CSV——这也意味着**仅支持桌面版 Chrome / Edge**，不支持 Safari / Firefox。
- 目录句柄存于 **IndexedDB**（仅作「记住根目录」的权限指针，非业务数据），刷新后自动重连。
- CSV 解析/序列化使用 [PapaParse](https://www.papaparse.com/)。

## 快速开始

```bash
npm install
npm run dev   # 用桌面版 Chrome / Edge 打开 http://localhost:3000
```

构建静态产物：

```bash
npm run build   # 输出到 out/，可托管在任意静态服务器
```

## 使用流程

1. 打开应用，点击「选择文件夹」，选中存放兑换码 CSV 的目录，授予读写权限。
2. 应用自动扫描并列出所有合法的兑换码项目。
3. 打开一个项目，（可选）在「邮件模板」中创建带变量的模板。
4. 对某条兑换码点「赠与」，填写邮箱与用户名、选择模板、预览正文，点击「发送并记录」。
5. 邮件客户端被唤起并预填好正文，同时该记录已写回 CSV，状态变为「已赠与」。

## 目录结构

```
src/
  app/
    layout.tsx
    page.tsx              # 单页 SPA：状态机驱动 列表 ↔ 项目详情
  components/
    ProjectList.tsx       # 项目卡片：打开 / 重命名 / 删除
    ProjectDetail.tsx     # 项目详情：兑换码表 + 模板入口
    CodeTable.tsx         # 兑换码列表：搜索 / 筛选 / 赠与
    GiftDialog.tsx        # 赠与弹窗：邮箱 / 用户名 / 模板 / 预览 / 发送
    TemplateManager.tsx   # 模板管理：增删改 + 变量插入
    Modal.tsx             # 通用弹窗
  lib/
    types.ts              # 数据模型与列常量
    csv.ts                # 解析 / 序列化 / 合法性校验
    fileSystem.ts         # File System Access API 封装、目录扫描
    store.ts              # IndexedDB 目录句柄存取
    template.ts           # 变量替换 + mailto 构造
    fsa.d.ts              # File System Access API 类型补充
```

## 浏览器要求

仅支持实现了 File System Access API 的桌面浏览器（Chrome / Edge）。在不支持的浏览器中打开会显示提示。
