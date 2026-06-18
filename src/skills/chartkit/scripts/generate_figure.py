#!/usr/bin/env python3
"""
chartkit: publication-grade figure generator.

CLI mode:
  python generate_figure.py --type bar --data data.json --output ./out --theme Nature

JSON spec mode (backward compat):
  python generate_figure.py spec.json ./out
"""
import argparse, json, sys, os, csv, re, warnings
import matplotlib as mpl
mpl.use('Agg')
import matplotlib.pyplot as plt
import matplotlib.font_manager as fm
import numpy as np

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))

# ── Themes ──────────────────────────────────────────────────────────────
THEMES = {
    "nature": {
        "figsize": (8, 5.5), "font_size": 9,
        "colors": ["#E64B35","#4DBBD5","#00A087","#3C5488","#F39B7F","#8491B4","#91D1C2","#DC0000","#7E6148","#B09C85"],
        "grid_alpha": 0.2, "spines": ["top","right"],
        "rc": {"font.family": "sans-serif", "font.sans-serif": ["Arial","Helvetica","DejaVu Sans","Microsoft YaHei","SimHei","Noto Sans CJK SC","WenQuanYi Micro Hei"],
               "svg.fonttype": "none", "pdf.fonttype": 42, "axes.linewidth": 0.8, "legend.frameon": False},
    },
    "lancet": {
        "figsize": (9, 6), "font_size": 10,
        "colors": ["#00468B","#ED0000","#42B540","#0099B4","#525252","#7F6F00","#ED7D31","#8B6914","#4C0099","#99CC00"],
        "grid_alpha": 0.25, "spines": ["top","right"],
        "rc": {"font.family": "sans-serif", "font.sans-serif": ["Arial","Helvetica","DejaVu Sans","Microsoft YaHei","SimHei","Noto Sans CJK SC"],
               "svg.fonttype": "none", "pdf.fonttype": 42, "axes.linewidth": 0.8, "legend.frameon": False},
    },
    "conservative": {
        "figsize": (9, 5.5), "font_size": 10,
        "colors": ["#2E86C1","#A0A0A0","#E74C3C","#27AE60","#F39C12","#8E44AD","#1ABC9C","#E67E22","#34495E","#16A085"],
        "grid_alpha": 0.3, "spines": ["top","right"],
        "rc": {"font.family": "sans-serif", "font.sans-serif": ["Arial","Helvetica","DejaVu Sans","Microsoft YaHei","SimHei"],
               "svg.fonttype": "none", "pdf.fonttype": 42, "axes.linewidth": 0.8, "legend.frameon": False},
    },
    "default": {
        "figsize": (10, 6), "font_size": 11,
        "colors": ["#4C72B0","#DD8452","#55A868","#C44E52","#8172B3","#937860","#DA8BC3","#8C8C8C","#CCB974","#64B5CD"],
        "grid_alpha": 0.3, "spines": ["top","right"],
        "rc": {"font.family": "sans-serif", "font.sans-serif": ["Arial","Helvetica","DejaVu Sans"],
               "svg.fonttype": "none", "pdf.fonttype": 42, "axes.linewidth": 0.8, "legend.frameon": False},
    },
}

# ── CJK support ────────────────────────────────────────────────────────
def _cjk_font_paths():
    cfg = os.path.join(os.path.dirname(SCRIPT_DIR), "chartkit.json")
    fallback = [
        "C:/Windows/Fonts/simhei.ttf", "C:/Windows/Fonts/msyh.ttc",
        "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc",
        "/usr/share/fonts/truetype/wqy/wqy-microhei.ttc",
        "/System/Library/Fonts/PingFang.ttc",
    ]
    if os.path.exists(cfg):
        try:
            d = json.load(open(cfg, encoding='utf-8'))
            if "cjk_font_paths" in d and d["cjk_font_paths"]: return d["cjk_font_paths"]
        except Exception as e:
            import warnings; warnings.warn(f"chartkit: failed to read {cfg}: {e}")
    return fallback

def load_cjk_font():
    for p in _cjk_font_paths():
        if os.path.exists(p):
            try:
                fm.fontManager.addfont(p)
                fp_ = fm.FontProperties(fname=p)
                return fp_, fp_.get_name()
            except Exception as e:
                import warnings; warnings.warn(f"chartkit: font load failed {e}")
                continue
    return None, None

def has_cjk(text):
    if not text: return False
    return any('\u4e00' <= ch <= '\u9fff' or '\u3400' <= ch <= '\u4dbf' for ch in str(text))

# ── Data loading ────────────────────────────────────────────────────────
def _is_number(s):
    try: float(s); return True
    except: return False

def load_data(path, chart_type=None):
    ext = os.path.splitext(path)[1].lower()
    if ext == '.json':
        with open(path, 'r', encoding='utf-8') as f: return json.load(f)
    elif ext in ('.csv', '.tsv'):
        delim = '\t' if ext == '.tsv' else ','
        with open(path, 'r', encoding='utf-8') as f:
            rows = list(csv.reader(f, delimiter=delim))
        if not rows: return {}
        headers = rows[0]
        data_rows = rows[1:]
        num_cols = [i for i in range(1, len(headers)) if sum(1 for r in data_rows if i < len(r) and _is_number(r[i])) > len(data_rows) * 0.5]
        bad = set()
        for i in num_cols:
            for ri, r in enumerate(data_rows):
                if i < len(r) and not _is_number(r[i]): bad.add(ri)
        good = [ri for ri in range(len(data_rows)) if ri not in bad]
        series = {}
        for i in num_cols:
            vals = [float(data_rows[ri][i]) for ri in good if ri < len(data_rows[ri])]
            if vals: series[headers[i]] = vals
        labels = [data_rows[ri][0] for ri in good if ri < len(data_rows[ri])]
        result = {"labels": labels, "series": series}
        if chart_type == 'scatter':
            all_num = [(i, h) for i, h in enumerate(headers) if sum(1 for ri in good if ri < len(data_rows) and _is_number(data_rows[ri][i])) > len(good) * 0.5]
            if len(all_num) >= 2:
                _, cx = all_num[0]; _, cy = all_num[1]
                xv = [float(data_rows[ri][cx]) for ri in good if cx < len(data_rows[ri]) and _is_number(data_rows[ri][cx])]
                yv = [float(data_rows[ri][cy]) for ri in good if cy < len(data_rows[ri]) and _is_number(data_rows[ri][cy])]
                return {"x": xv, "y": yv}
        if chart_type in ('box', 'violin') and series:
            unique = list(dict.fromkeys(labels))
            if len(unique) < len(labels) * 0.8 and len(unique) >= 2:
                return {"labels": unique, "series": series}
        if chart_type == 'histogram' and len(headers) == 2:
            col = headers[1] if _is_number(rows[0][1]) else headers[0]
            idx = headers.index(col)
            vals = [float(r[idx]) for r in rows if _is_number(r[idx])]
            return {"values": vals}
        if chart_type == 'pie' and len(headers) >= 2:
            return {"labels": [r[0] for r in rows], "values": [float(r[1]) for r in rows if _is_number(r[1])]}
        return result
    else: raise ValueError(f"Unsupported format: {ext}. Use .json or .csv")

# ── Chart registry ──────────────────────────────────────────────────────
CHART_TYPES = {}
def register(cls):
    CHART_TYPES[cls.__name__] = cls; return cls

def apply_style(ax, theme):
    for s in theme["spines"]: ax.spines[s].set_visible(False)
    ax.yaxis.grid(True, alpha=theme["grid_alpha"], linestyle='--')
    ax.tick_params(labelsize=theme["font_size"] - 1)

# ── Tick auto-format ─────────────────────────────────────────────────────
def auto_format_ticks(ax, max_labels=12):
    labels = []
    try: labels = [t.get_text() for t in ax.get_xticklabels()]
    except: return
    if len(labels) <= max_labels: return
    step = max(1, len(labels) // max_labels)
    rot = 45 if len(labels) <= 30 else 60
    for i, t in enumerate(ax.get_xticklabels()):
        t.set_visible(i % step == 0)
        if i % step == 0: t.set_rotation(rot); t.set_ha('right')

# ── Chart implementations ────────────────────────────────────────────────
@register
class bar:
    @staticmethod
    def plot(ax, data, theme, cjk_fp=None, **kw):
        labels = data.get("labels", data.get("x", []))
        series = data.get("series", data.get("datasets", {}))
        if not labels or not series: raise ValueError("bar needs 'labels' + 'series' or 'x'")
        x = np.arange(len(labels))
        n = len(series); w = 0.8 / max(n, 1)
        colors = theme["colors"]
        stacked = kw.get("stacked", False)
        errors = data.get("errors", {})
        sig = data.get("significance", {})
        bottoms = np.zeros(len(labels)) if stacked else None
        for i, (name, vals) in enumerate(series.items()):
            off = (i - (n - 1) / 2) * w
            errs = errors.get(name)
            if stacked:
                bars = ax.bar(x, vals, w, label=name, color=colors[i % len(colors)], bottom=bottoms)
                if errs: ax.errorbar(x, np.array(bottoms) + np.array(vals), yerr=errs, fmt='none', color='black', capsize=2)
                bottoms = np.array(bottoms) + np.array(vals)
            else:
                bars = ax.bar(x + off, vals, w, label=name, color=colors[i % len(colors)])
                if errs: ax.errorbar(x + off, vals, yerr=errs, fmt='none', color='black', capsize=2)
        ax.set_xticks(x); ax.set_xticklabels(labels, fontsize=theme["font_size"] - 1)
        if sig:
            for key, label in sig.items():
                parts = key.rsplit(':', 1)
                if len(parts) == 2 and parts[1].isdigit():
                    si = int(parts[1])
                    if si < len(labels):
                        y_max = max(max(v) for v in series.values()) if errs else max(max(v) for v in series.values())
                        ax.annotate(label, (si, y_max * 1.05), ha='center', fontsize=8)
        apply_style(ax, theme); return ax

@register
class line:
    @staticmethod
    def plot(ax, data, theme, cjk_fp=None, **kw):
        labels = data.get("labels", data.get("x", []))
        series = data.get("series", data.get("datasets", {}))
        if not series: raise ValueError("line needs 'series'")
        colors = theme["colors"]
        errors = data.get("errors", {})
        ci = kw.get("ci", False); markers = kw.get("markers", False)
        x = range(len(labels)) if labels else range(len(next(iter(series.values()))))
        for i, (name, vals) in enumerate(series.items()):
            fmt = 'o-' if markers else '-'
            ax.plot(x, vals, fmt, label=name, color=colors[i % len(colors)], linewidth=1.2)
            errs = errors.get(name)
            if errs: ax.fill_between(x, np.array(vals) - np.array(errs), np.array(vals) + np.array(errs), alpha=0.15, color=colors[i % len(colors)])
        if labels: ax.set_xticks(range(len(labels))); ax.set_xticklabels(labels, fontsize=theme["font_size"] - 1)
        ax.legend(fontsize=theme["font_size"] - 1)
        apply_style(ax, theme); return ax

@register
class scatter:
    @staticmethod
    def plot(ax, data, theme, cjk_fp=None, **kw):
        x = data.get("x", []); y = data.get("y", [])
        if not x or not y: raise ValueError("scatter needs 'x' and 'y'")
        groups = data.get("groups")
        trend = kw.get("trend", False); ci = kw.get("ci", False)
        colors = theme["colors"]
        if groups:
            unique = list(dict.fromkeys(groups))
            for i, g in enumerate(unique):
                idx = [j for j, v in enumerate(groups) if v == g]
                ax.scatter([x[j] for j in idx], [y[j] for j in idx], label=g, color=colors[i % len(colors)], s=20, edgecolor='k', linewidth=0.3)
            ax.legend(fontsize=theme["font_size"] - 1)
        else:
            ax.scatter(x, y, color=colors[0], s=20, edgecolor='k', linewidth=0.3)
        if trend:
            z = np.polyfit(x, y, 1); p = np.poly1d(z)
            xs = np.linspace(min(x), max(x), 100)
            ax.plot(xs, p(xs), '-', color='black', linewidth=1)
            if ci:
                residuals = np.array(y) - p(np.array(x))
                std = np.std(residuals)
                ax.fill_between(xs, p(xs) - 1.96 * std, p(xs) + 1.96 * std, alpha=0.12, color='gray')
        apply_style(ax, theme); return ax

@register
class scatter3d:
    needs_3d = True
    @staticmethod
    def plot(ax, data, theme, cjk_fp=None, **kw):
        if isinstance(data, list):  # JSON spec mode
            df_list = data; headers = df_list[0]; rows = df_list[1:]
            xc = headers.index(kw.get("x", headers[0])); yc = headers.index(kw.get("y", headers[1])); zc = headers.index(kw.get("z", headers[2]))
            xs = [float(r[xc]) for r in rows]; ys = [float(r[yc]) for r in rows]; zs = [float(r[zc]) for r in rows]
            cc = kw.get("color_column"); lc = kw.get("label_column")
            cx = headers.index(cc) if cc and cc in headers else None
            lx = headers.index(lc) if lc and lc in headers else None
            colors = [float(r[cx]) for r in rows] if cx is not None else None
            labels = [str(r[lx]) for r in rows] if lx is not None else None
        else:  # CLI dict mode
            xs = data.get("x", []); ys = data.get("y", []); zs = data.get("z", [])
            colors = data.get(kw.get("color_column", "color")); labels = data.get(kw.get("label_column", "label"))
        cmap = kw.get("cmap", "viridis")
        if colors:
            sc = ax.scatter(xs, ys, zs, c=colors, cmap=cmap, s=20, edgecolor='k', linewidth=0.3)
            plt.colorbar(sc, ax=ax, shrink=0.6)
        else:
            ax.scatter(xs, ys, zs, s=20, edgecolor='k', linewidth=0.3, color=theme["colors"][0])
        if labels and not isinstance(labels, list):
            labels = None
        if labels:
            for xv, yv, zv, l in zip(xs, ys, zs, labels):
                ax.text(xv, yv, zv, str(l), fontsize=6)
        ax.set_xlabel(kw.get("xlabel", "X")); ax.set_ylabel(kw.get("ylabel", "Y")); ax.set_zlabel(kw.get("zlabel", "Z"))
        apply_style(ax, theme); return ax

@register
class box:
    @staticmethod
    def plot(ax, data, theme, cjk_fp=None, **kw):
        series = data.get("series", {})
        if not series: raise ValueError("box needs 'series'")
        labels = data.get("labels", list(series.keys()))
        vals = [series.get(l, series.get(l, [])) for l in labels]
        bp = ax.boxplot(vals, labels=labels, patch_artist=True, widths=0.5)
        jitter = kw.get("jitter", False)
        colors = theme["colors"]
        for i, patch in enumerate(bp['boxes']):
            patch.set_facecolor(colors[i % len(colors)]); patch.set_alpha(0.6)
        if jitter:
            for i, v in enumerate(vals):
                x = np.random.normal(i + 1, 0.04, len(v))
                ax.scatter(x, v, alpha=0.4, s=10, color=colors[i % len(colors)])
        apply_style(ax, theme); return ax

@register
class violin:
    @staticmethod
    def plot(ax, data, theme, cjk_fp=None, **kw):
        series = data.get("series", {})
        if not series: raise ValueError("violin needs 'series'")
        labels = data.get("labels", list(series.keys()))
        vals = [series.get(l, []) for l in labels]
        parts = ax.violinplot(vals, positions=range(1, len(labels) + 1), showmeans=True, showmedians=True)
        colors = theme["colors"]
        for i, pc in enumerate(parts['bodies']):
            pc.set_facecolor(colors[i % len(colors)]); pc.set_alpha(0.6)
        ax.set_xticks(range(1, len(labels) + 1)); ax.set_xticklabels(labels)
        apply_style(ax, theme); return ax

@register
class heatmap:
    @staticmethod
    def plot(ax, data, theme, cjk_fp=None, **kw):
        matrix = data.get("matrix", [])
        if not matrix: raise ValueError("heatmap needs 'matrix'")
        arr = np.array(matrix, dtype=float)
        row_labels = data.get("row_labels"); col_labels = data.get("col_labels")
        cmap = kw.get("cmap", "YlOrRd"); annotate = kw.get("annotate", True)
        im = ax.imshow(arr, cmap=cmap, aspect='auto')
        cbar = plt.colorbar(im, ax=ax, shrink=0.8)
        cbar_label = data.get("cbar_label", kw.get("cbar_label", ""))
        if cbar_label: cbar.set_label(cbar_label, fontsize=theme["font_size"])
        if annotate:
            for i in range(arr.shape[0]):
                for j in range(arr.shape[1]):
                    ax.text(j, i, f"{arr[i, j]:.1f}", ha='center', va='center', fontsize=7, color='white' if arr[i, j] > arr.mean() else 'black')
        if row_labels: ax.set_yticks(range(len(row_labels))); ax.set_yticklabels(row_labels)
        if col_labels: ax.set_xticks(range(len(col_labels))); ax.set_xticklabels(col_labels, rotation=45, ha='right')
        apply_style(ax, theme); return ax

@register
class forest:
    @staticmethod
    def plot(ax, data, theme, cjk_fp=None, **kw):
        labels = data.get("labels", []); est = data.get("estimates", []); lo = data.get("ci_low", []); hi = data.get("ci_high", [])
        if not labels: raise ValueError("forest needs 'labels' + 'estimates' + 'ci_low' + 'ci_high'")
        y = range(len(labels))
        colors = theme["colors"]
        for i, (l, e, low, high) in enumerate(zip(labels, est, lo, hi)):
            ax.scatter(e, i, color=colors[0], s=30, zorder=5)
            ax.plot([low, high], [i, i], color='black', linewidth=1.5)
        overall = data.get("overall")
        if overall:
            ax.scatter(overall["estimate"], -1, color=colors[1], s=40, marker='D', zorder=5)
            ax.plot([overall["ci_low"], overall["ci_high"]], [-1, -1], color=colors[1], linewidth=2)
            labels = ["Overall"] + list(labels)
        ref = data.get("ref_line")
        if ref is not None: ax.axvline(ref, color='black', linestyle='--', linewidth=0.8, alpha=0.5)
        n = len(labels) - (1 if overall else 0)
        ax.set_yticks(range(-1 if overall else 0, n))
        ax.set_yticklabels(labels[::-1], fontsize=theme["font_size"] - 1)
        ax.invert_yaxis()
        apply_style(ax, theme); return ax

@register
class histogram:
    @staticmethod
    def plot(ax, data, theme, cjk_fp=None, **kw):
        values = data.get("values", data.get("x", None))
        if values is None and "series" in data:
            s = data["series"]
            values = next(iter(s.values())) if isinstance(s, dict) else s
        if not values: raise ValueError("histogram needs 'values' or 'x'")
        bins = data.get("bins", kw.get("bins", 'auto'))
        color = theme["colors"][0]
        ax.hist(values, bins=bins, color=color, edgecolor='white', linewidth=0.5, alpha=0.75)
        apply_style(ax, theme); return ax

@register
class pie:
    @staticmethod
    def plot(ax, data, theme, cjk_fp=None, **kw):
        labels = data.get("labels", [])
        values = data.get("values", data.get("series", {}))
        if isinstance(values, dict):
            values = list(values.values())
        if not labels or not values: raise ValueError("pie needs 'labels' and 'values' or 'series'")
        if isinstance(values[0], (list, tuple)): values = values[0]
        colors = theme["colors"]
        wedges, texts, autotexts = ax.pie(values, labels=labels, autopct='%1.1f%%',
            colors=colors[:len(labels)], startangle=90,
            textprops={'fontsize': theme['font_size'] - 1})
        for at in autotexts: at.set_fontsize(theme['font_size'] - 2)
        ax.axis('equal')
        return ax

# ── Data profiling ──────────────────────────────────────────────────────
def analyze_data(data):
    info = {}
    if isinstance(data, dict):
        for k, v in data.items():
            if isinstance(v, (list, tuple)):
                nums = [x for x in v if isinstance(x, (int, float))]
                info[k] = {"count": len(v), "numeric": len(nums), "min": min(nums) if nums else None, "max": max(nums) if nums else None, "mean": np.mean(nums) if nums else None, "std": np.std(nums) if nums else None}
            elif isinstance(v, dict):
                info[k] = {"keys": list(v.keys())[:5], "series_count": len(v)}
    return info

def print_profile(data, title_hint=""):
    info = analyze_data(data)
    sys.stderr.write("=== " + (title_hint or "Data Profile") + " ===\n")
    for key, stats in info.items():
        k = key.encode('ascii', errors='replace').decode('ascii')
        if stats.get("count") is not None:
            sys.stderr.write(f"  [{k}] count={stats['count']}, numeric={stats['numeric']}")
            if stats['mean'] is not None: sys.stderr.write(f"  range=[{stats['min']:.4g},{stats['max']:.4g}] mean={stats['mean']:.4g} sd={stats['std']:.4g}")
            sys.stderr.write("\n")
        elif stats.get("keys"):
            sys.stderr.write(f"  [{k}] series={stats['series_count']}\n")

def auto_recommend(data):
    candidates = []
    def _add(t, score=50): candidates.append((t, score))
    if not isinstance(data, dict): return "bar"
    has_labels = "labels" in data
    has_values = "values" in data
    has_series = "series" in data
    has_matrix = "matrix" in data
    has_x = "x" in data; has_y = "y" in data; has_z = "z" in data
    has_groups = "groups" in data
    has_estimates = "estimates" in data and "ci_low" in data

    labels_list = data.get("labels", data.get("x", []))
    label_count = len(labels_list) if isinstance(labels_list, (list, tuple)) else 0

    series_data = data.get("series", {})
    series_count = len(series_data) if isinstance(series_data, dict) else (1 if series_data else 0)

    # Time series: many labels + series → line;
    # small labels with explicit years → still line if labels look like years
    yearish = label_count >= 2 and all(str(l).isdigit() for l in labels_list[:10])
    is_timeseries = (label_count >= 5 and series_count >= 1) or (yearish and series_count >= 1)

    if has_matrix:
        _add("heatmap", 90)
    if has_estimates:
        _add("forest", 90)
    if has_x and has_y and has_z:
        _add("scatter3d", 85)
    if has_values and not has_labels and series_count < 2:
        _add("histogram", 80)
    if has_labels and has_values:
        vals = data.get("values", [])
        if vals and isinstance(vals, (list, tuple)) and (not vals or not isinstance(vals[0], (list, tuple))):
            total = sum(v for v in vals if isinstance(v, (int, float)))
            _is_pct = abs(total - 100) < 15 if total > 0 else False
            if _is_pct and label_count <= 12:
                _add("pie", 75)
            if is_timeseries:
                _add("line", 70)
            else:
                _add("bar", 65)
        else:
            _add("bar", 60)
    if series_count >= 1 and is_timeseries:
        _add("line", 60)
    if has_groups or (has_x and has_y):
        _add("scatter", 55)
    if has_series and has_labels:
        if is_timeseries:
            _add("line", 50)
        _add("bar", 45)
    if has_x and has_y:
        _add("scatter", 50)
    if series_count >= 1:
        _add("box", 20)
        _add("violin", 15)

    candidates.sort(key=lambda x: -x[1])
    return candidates[0][0] if candidates else "bar"

# ── Data validation ──────────────────────────────────────────────────────
def validate_data(data, chart_type=None):
    issues = []
    def _len(name, v, expect=None):
        if not isinstance(v, (list, tuple)): issues.append(f"[{name}] 需要列表, 实际 {type(v).__name__}")
        elif not v: issues.append(f"[{name}] 为空列表")
        elif expect is not None and len(v) != expect: issues.append(f"[{name}] 长度 {len(v)} ≠ 期望 {expect}")
    def _numeric(name, v):
        for i, x in enumerate(v):
            if x is not None and not isinstance(x, (int, float)):
                issues.append(f"[{name}][{i}] 非数值: {type(x).__name__} = {x}")
    def _key_issues(prefix, keys):
        for k in keys:
            try: k.encode('ascii')
            except: issues.append(f"[{prefix}] key 含非 ASCII: {k[:40]}")
    if not isinstance(data, dict): issues.append("data 不是 dict"); return issues
    has = {k: k in data for k in ("labels","values","series","x","y","z","groups","matrix","estimates","ci_low","ci_high")}
    keys = list(data.keys())
    if not chart_type:
        # Detect
        if has["matrix"]: chart_type = "heatmap"
        elif has["x"] and has["y"] and has["z"]: chart_type = "scatter3d"
        elif has["estimates"] and has["ci_low"]: chart_type = "forest"
        elif has["x"] and has["y"]: chart_type = "scatter"
        elif has["series"] and has["labels"]: chart_type = "line"
        elif has["labels"] and has["values"]: chart_type = "pie"
        elif has["values"] and not has["labels"]: chart_type = "histogram"
        elif has["series"]: chart_type = "box"
        else: chart_type = "bar"
    if chart_type in ("bar","line","box","violin"):
        labels = data.get("labels", data.get("x", []))
        series = data.get("series", {})
        _len("labels", labels); _key_issues("series", series.keys())
        if isinstance(series, dict):
            for name, vals in series.items():
                _len(f"series[{name[:30]}]", vals, len(labels) if labels else None)
                _numeric(f"series[{name[:30]}]", vals)
                missing = sum(1 for v in vals if v is None)
                if missing: issues.append(f"  series[{name[:30]}] 含 {missing} 个空值")
    if chart_type in ("scatter",):
        x, y = data.get("x",[]), data.get("y",[])
        _len("x", x); _len("y", y, len(x) if x else None)
        _numeric("x", x); _numeric("y", y)
    if chart_type in ("scatter3d",):
        x, y, z = data.get("x",[]), data.get("y",[]), data.get("z",[])
        _len("x", x); _len("y", y, len(x) if x else None); _len("z", z, len(x) if x else None)
        _numeric("x", x); _numeric("y", y); _numeric("z", z)
    if chart_type in ("heatmap",):
        mat = data.get("matrix", [])
        _len("matrix", mat)
        if mat: rows_n = len(mat[0]) if isinstance(mat[0], (list,tuple)) else 0
        for i, row in enumerate(mat):
            if not isinstance(row, (list,tuple)): issues.append(f"[matrix][{i}] 非列表")
            elif len(row) != rows_n: issues.append(f"[matrix][{i}] 列数 {len(row)} ≠ 首行列数 {rows_n}")
            else: _numeric(f"matrix[{i}]", row)
    if chart_type in ("forest",):
        est, lo, hi = data.get("estimates",[]), data.get("ci_low",[]), data.get("ci_high",[])
        _len("estimates", est); _len("ci_low", lo, len(est) if est else None); _len("ci_high", hi, len(est) if est else None)
        _numeric("estimates", est); _numeric("ci_low", lo); _numeric("ci_high", hi)
        for i in range(len(est)):
            if i < len(lo) and i < len(hi):
                if lo[i] > est[i]: issues.append(f"  [{i}] ci_low > estimate ({lo[i]} > {est[i]})")
                if hi[i] < est[i]: issues.append(f"  [{i}] ci_high < estimate ({hi[i]} < {est[i]})")
    if chart_type in ("histogram",):
        vals = data.get("values", data.get("x", []))
        _len("values", vals); _numeric("values", vals)
        missing = sum(1 for v in vals if v is None)
        if missing: issues.append(f"  values 含 {missing} 个空值")
    if chart_type in ("pie",):
        labels = data.get("labels", []); vals = data.get("values", [])
        _len("labels", labels); _len("values", vals, len(labels) if labels else None)
        _numeric("values", vals)
    if not issues: issues.append("(通过)")
    return issues

# ── Output helpers ──────────────────────────────────────────────────────
def save(fig, base_path, **kw):
    dpi = kw.get("dpi", 300)
    svg = kw.get("svg", True); pdf = kw.get("pdf", True); tiff = kw.get("tiff", True)
    png = kw.get("png", False)
    results = {}
    svg_kw = {"bbox_inches": "tight"}
    pdf_kw = {"bbox_inches": "tight"}
    rast_kw = {"dpi": dpi, "bbox_inches": "tight"}
    if svg: fig.savefig(f"{base_path}.svg", **svg_kw); results["svg"] = f"{base_path}.svg"
    if pdf: fig.savefig(f"{base_path}.pdf", **pdf_kw); results["pdf"] = f"{base_path}.pdf"
    if tiff: fig.savefig(f"{base_path}.tiff", **rast_kw); results["tiff"] = f"{base_path}.tiff"
    if png: fig.savefig(f"{base_path}.png", **rast_kw); results["png"] = f"{base_path}.png"
    return results

# ── Main generate ───────────────────────────────────────────────────────
def generate(chart_type, data, output_base, theme_name="nature", **kw):
    os.makedirs(os.path.dirname(output_base) or '.', exist_ok=True)
    theme = THEMES.get(theme_name, THEMES["nature"])
    cjk_fp, cjk_name = load_cjk_font()
    mpl.rcParams.update(theme["rc"])
    mpl.rcParams["font.size"] = theme["font_size"]
    text_to_check = json.dumps(data, ensure_ascii=False) + kw.get("title","") + kw.get("xlabel","") + kw.get("ylabel","") + kw.get("zlabel","")
    if cjk_fp and has_cjk(text_to_check):
        mpl.rcParams['font.sans-serif'] = [cjk_name, 'Microsoft YaHei', 'SimHei', 'DejaVu Sans', 'Arial']
        mpl.rcParams['axes.unicode_minus'] = False
    cls = CHART_TYPES.get(chart_type)
    if not cls: raise ValueError(f"Unknown type: {chart_type}. Available: {list(CHART_TYPES.keys())}")
    is_3d = getattr(cls, 'needs_3d', False)
    fig, ax = plt.subplots(figsize=kw.get("figsize", theme["figsize"]), subplot_kw={'projection': '3d'} if is_3d else None)
    cls.plot(ax, data, theme, cjk_fp=cjk_fp, **kw)
    auto_format_ticks(ax)
    title = kw.get("title", "")
    if title: ax.set_title(title, fontsize=theme["font_size"] + 1)
    if not is_3d:
        xl = kw.get("xlabel", ""); yl = kw.get("ylabel", "")
        if xl: ax.set_xlabel(xl)
        if yl: ax.set_ylabel(yl)
    with warnings.catch_warnings(): warnings.simplefilter("ignore"); plt.tight_layout()
    results = save(fig, output_base, **kw)
    plt.close(fig)
    return results

# ── CLI ─────────────────────────────────────────────────────────────────
def cli_main():
    types = list(CHART_TYPES.keys())
    p = argparse.ArgumentParser(description="chartkit: publication-grade figure generator")
    p.add_argument("--type", choices=types, default=None, help="Chart type")
    p.add_argument("--data", required=True, help="Data file path (.json or .csv)")
    p.add_argument("--output", default=None, help="Output path (without extension)")
    p.add_argument("--theme", choices=list(THEMES.keys()), default="nature", help="Color theme")
    p.add_argument("--title", default="", help="Figure title")
    p.add_argument("--xlabel", default="", help="X axis label")
    p.add_argument("--ylabel", default="", help="Y axis label")
    p.add_argument("--dpi", type=int, default=300, help="Output DPI")
    p.add_argument("--width", type=float, default=None, help="Figure width (inches)")
    p.add_argument("--height", type=float, default=None, help="Figure height (inches)")
    p.add_argument("--cmap", default="viridis", help="Colormap (heatmap/scatter3d)")
    p.add_argument("--annotate", action="store_true", help="Show value annotations (heatmap)")
    p.add_argument("--trend", action="store_true", help="Add trend line (scatter)")
    p.add_argument("--ci", action="store_true", help="Show confidence interval (scatter/line)")
    p.add_argument("--markers", action="store_true", help="Show data markers (line)")
    p.add_argument("--stacked", action="store_true", help="Stacked bars (bar)")
    p.add_argument("--jitter", action="store_true", help="Jitter points (box)")
    p.add_argument("--auto", action="store_true", help="Auto-recommend chart type")
    p.add_argument("--profile", action="store_true", help="Print data profile before generating")
    p.add_argument("--validate", action="store_true", help="Validate data without generating")
    p.add_argument("--color_column", default=None, help="Column for color mapping (scatter3d)")
    p.add_argument("--label_column", default=None, help="Column for point labels (scatter3d)")
    p.add_argument("--zlabel", default="Z", help="Z axis label (scatter3d)")
    p.add_argument("--png", action="store_true", help="Also output PNG")
    p.add_argument("--no-svg", action="store_true", help="Skip SVG output")
    p.add_argument("--no-pdf", action="store_true", help="Skip PDF output")
    p.add_argument("--no-tiff", action="store_true", help="Skip TIFF output")
    args = p.parse_args()
    data = load_data(args.data, args.type or 'bar')
    chart_type = args.type
    if not chart_type:
        chart_type = auto_recommend(data)
    if args.profile:
        print_profile(data, f"数据文件: {args.data}")
    if args.validate or args.profile:
        issues = validate_data(data, chart_type)
        sys.stderr.write(f"[Validate] type={chart_type}\n")
        for iss in issues: sys.stderr.write(f"  {'OK' if iss == '(通过)' else 'WARN'} {iss}\n")
        if args.validate: return
    if args.auto or not args.type:
        sys.stderr.write(f"[Auto] recommend chart type: {chart_type}\n")
        if not args.output:
            base = os.path.splitext(os.path.basename(args.data))[0]
            args.output = os.path.join(os.path.dirname(args.data) or '.', base)
    if not args.output:
        print("❌ 需要 --output 指定输出路径"); return
    kw = {k: v for k, v in vars(args).items() if k not in ('type', 'data', 'output', 'theme', 'auto', 'profile', 'validate') and v is not None}
    kw['svg'] = not args.no_svg; kw['pdf'] = not args.no_pdf; kw['tiff'] = not args.no_tiff
    if args.width and args.height: kw['figsize'] = (args.width, args.height)
    result = generate(chart_type, data, args.output, args.theme, **kw)
    print(json.dumps(result))

if __name__ == "__main__":
    if len(sys.argv) >= 3 and sys.argv[1].endswith('.json') and not sys.argv[1].startswith('--'):
        with open(sys.argv[1]) as f: spec = json.load(f)
        outdir = sys.argv[2]
        os.makedirs(outdir, exist_ok=True)
        chart_type = spec.get("type", "bar")
        data = spec.get("data", [])
        csv_path = spec.get("csv")
        if csv_path and not data: data = load_data(csv_path, chart_type)
        base = os.path.join(outdir, spec.get("filename", "figure"))
        kw = {k: v for k, v in spec.items() if k not in ("type", "data", "csv", "filename", "theme")}
        result = generate(chart_type, data, base, **kw)
        print(json.dumps(result))
    else:
        cli_main()
