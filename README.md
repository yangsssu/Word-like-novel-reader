摸鱼神器 (Word-like Novel Reader)

简介 (Introduction)

中文名称: 摸鱼神器
英文名称: Word-like Novel Reader

作者信息 (Author Information)

作者: Yang Su
机构: École Normale Supérieure - PSL
邮箱: yang.su@ens.fr

版权 (Copyright)

Copyright © 2025 Yang Su, École Normale Supérieure - PSL. All rights reserved.


这是一个基于 Electron, React 和 Vite 构建的桌面应用程序，旨在帮助用户在工作环境中“伪装”成正在使用 Microsoft Word 进行文档编辑，而实际上是在阅读小说或其他文本内容。

该应用具备高度仿真的 Word 界面、自动分页排版功能，并支持阅读进度的本地保存和恢复，是您在工作时高效阅读、安全摸鱼的理想工具。

This is a desktop application built with Electron, React, and Vite. Its primary purpose is to help users maintain the illusion of editing a Microsoft Word document while actually reading a novel or other text content in a work environment.

The application features a highly realistic Word interface, automatic page layout and pagination, local save/restore for reading progress, making it an ideal tool for efficient and discreet reading during work hours.


<img width="1347" height="1348" alt="image" src="https://github.com/user-attachments/assets/42481544-71ac-4f01-ad4c-368801a5c7e0" />





https://github.com/user-attachments/assets/fd804693-7434-46b8-abba-4e2074570043





核心功能 (Key Features)

高度仿真 (High Fidelity): 完整的 Word Ribbon 风格工具栏和页面布局，难以分辨真伪。

多格式支持 (Multi-Format Support): 支持主流文本和文档格式，无需转换。

阅读进度记忆 (Reading Progress Memory): 按下 Ctrl + S 即可保存当前阅读进度，下次打开同一文件时自动恢复。

自动分页 (Automatic Pagination): 内容超过一页时，自动创建新页面，模拟真实文档编辑体验。

快速推进 (Fast Forward): 按下 Enter 键可一次性快速显示一整行文本。

页面跳转 (Page Jump): 可通过底部状态栏的页码功能，快速跳转到小说任意页。

完全离线 (Fully Offline): 无需联网即可运行和解析文件。

支持的文件格式 (Supported File Formats)

本应用支持以下文件格式的离线解析：

.txt (纯文本)

.docx (Microsoft Word 文档)

.epub (标准电子书格式)

使用指南 (Usage Guide)

1. 安装 (Installation)

由于本项目是 Electron 应用，您需要先构建 .exe 文件。

安装 Node.js: 确保您的系统已安装 Node.js。

安装依赖: 在项目根目录（package.json 所在目录）运行：

npm install


构建应用: 运行以下命令生成 Windows 可执行文件：

npm run dist


运行: 生成的 .exe 文件位于 dist-electron 文件夹内。

2. 阅读 (Reading)

打开应用程序 (运行生成的 .exe 文件)。

点击顶部菜单栏的 File 按钮，选择您想要阅读的小说文件 (.txt, .docx, .epub)。

文件加载后，像在 Word 里打字一样：

按任意键：显示下一个字。

按 Enter 键：快速显示当前行剩余所有文字。

按 Ctrl + S：保存当前阅读进度。

点击右下角页码：快速跳转到目标页。

