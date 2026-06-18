# chartkit setup

## 前置条件

Python 3.10+，依赖包：matplotlib ≥ 3.10、numpy

## 环境安装

任选一种：

```powershell
# conda（推荐，环境名见 chartkit.json）
conda create -n Python313 python=3.13 -y
conda install -n Python313 matplotlib numpy

# 若使用其他环境名，更新 chartkit.json 的 conda_env_name 字段

# pip
pip install matplotlib numpy

# 使用镜像
pip install matplotlib numpy -i https://mirrors.tuna.tsinghua.edu.cn/pypi/web/simple
```

## 验证

```powershell
python -c "import matplotlib; print('matplotlib', matplotlib.__version__)"
```

## 常见问题

| 问题 | 解决 |
|------|------|
| `conda run` 报错 `NotImplementedError` | 改用 `<conda_env_path>\python.exe` 直接调用 |
| CJK 字体未检测到 | 手动安装 Noto Sans CJK 或 Microsoft YaHei，脚本自动识别 |
| SVG 文本不可编辑 | 确认 `svg.fonttype: none` 已设置 |
| 数据格式 | 见 `references/data-formats.md` |
