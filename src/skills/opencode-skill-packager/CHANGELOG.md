# Changelog — opencode-skill-packager

## v2.2.0 (2026-06-18)

- **增强**: `pack.mjs` 自动排除 `packager.json`，不依赖技能端 `_meta.json` 声明（通过 `ALWAYS_EXCLUDE` 集合兜底）

## v2.1.0 (2026-06-16)

- 修复: zip 文件排除运行时配置（collectFiles + Compress-Archive 双层排除）
- 脚本: `pack.mjs` 发布前 description 一致性检查
- 陷阱: 新增"运行时配置进发布包"

## v2.0.0 (2026-06-14)

- 迁移: PowerShell → Node.js 脚本
- 新增: `pack.mjs` 自动验证（_meta.json slug/version、SKILL.md 一致性、文件完整性）
- 配置: `packager.json` 备份目录配置
- 修复: Windows 路径处理

## v1.0.0 (2026-06-05)

- 初始版本: zip 打包基础功能
