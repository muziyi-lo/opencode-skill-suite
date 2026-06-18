# Data Format Reference

Input: JSON (`.json`) or CSV (`.csv`/`.tsv`).

## Bar Chart (`--type bar`)

```json
{
  "labels": ["Group A", "Group B", "Group C"],
  "series": {
    "Series 1": [10.5, 20.3, 15.2],
    "Series 2": [12.0, 18.7, 16.5]
  },
  "errors": {
    "Series 1": [1.2, 0.8, 1.5],
    "Series 2": [0.9, 1.1, 0.7]
  },
  "significance": {
    "Series 1:0": "***",
    "Series 1:1": "*"
  }
}
```

CSV: first column = labels, subsequent columns = series.

## Line Chart (`--type line`)

Same structure as bar chart. Errors render as shaded error bands.

## Scatter Plot (`--type scatter`)

```json
{
  "x": [1.2, 2.3, 3.1, 4.5],
  "y": [5.1, 6.2, 4.8, 7.3],
  "groups": ["A", "A", "B", "B"]
}
```

CLI flags: `--trend` (trend line), `--ci` (confidence interval).

## 3D Scatter Plot (`--type scatter3d`)

```json
{
  "x": [-278.75, 627.52],
  "y": [-1470.54, -1450.32],
  "z": [-746.14, -950.53],
  "color": [233, 235],
  "label": ["1", "2"]
}
```

CLI flags: `--color_column`, `--label_column`.

## Box Plot (`--type box`)

```json
{
  "labels": ["Treatment A", "Treatment B"],
  "series": {
    "Treatment A": [10, 12, 11, 13, 10, 14],
    "Treatment B": [8, 9, 10, 7, 11, 9]
  }
}
```

CLI flag: `--jitter` (overlay individual points).

## Violin Plot (`--type violin`)

Same data format as box plot.

## Heatmap (`--type heatmap`)

```json
{
  "matrix": [[10, -5, 3], [8, 12, -2], [-1, 7, 15]],
  "row_labels": ["Row A", "Row B", "Row C"],
  "col_labels": ["Col 1", "Col 2", "Col 3"],
  "cbar_label": "Value"
}
```

## Histogram (`--type histogram`)

```json
{
  "values": [1.2, 2.3, 3.1, 4.5, 2.8, 3.3],
  "bins": 20
}
```

CSV: single numeric column loaded as values.

## Pie Chart (`--type pie`)

```json
{
  "labels": ["类别 A", "类别 B", "类别 C"],
  "values": [30, 50, 20]
}
```

CSV: first column = labels, second column = values.

## Forest Plot (`--type forest`)

```json
{
  "labels": ["Study A", "Study B", "Study C"],
  "estimates": [1.2, 0.8, 1.5],
  "ci_low": [0.9, 0.5, 1.1],
  "ci_high": [1.6, 1.3, 2.0],
  "overall": {
    "estimate": 1.1,
    "ci_low": 0.85,
    "ci_high": 1.35
  },
  "ref_line": 1.0
}
```
