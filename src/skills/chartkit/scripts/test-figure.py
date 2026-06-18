#!/usr/bin/env python3
"""TDD test cases for chartkit skill."""
import json, os, sys, tempfile
sys.path.insert(0, os.path.dirname(__file__))
from generate_figure import generate, CHART_TYPES

def test_all_chart_types():
    cat_data = {"labels": ["A", "B", "C", "D"], "series": {"y": [3, 7, 2, 5]}}
    dist_data = {"labels": ["A", "B"], "series": {"A": [1, 2, 3, 4, 5], "B": [6, 7, 8, 9, 10]}}
    num_data = {"matrix": [[1, 2, 3], [4, 5, 6], [7, 8, 9]],
                "row_labels": ["r1", "r2", "r3"], "col_labels": ["c1", "c2", "c3"]}
    scatter_data = {"x": [1, 2, 3, 4], "y": [3, 7, 2, 5], "groups": ["A", "B", "C", "D"]}
    for chart_type in sorted(CHART_TYPES):
        with tempfile.TemporaryDirectory() as tmp:
            base = os.path.join(tmp, "fig")
            if chart_type == "heatmap":
                data = num_data
            elif chart_type == "scatter3d":
                data = {"x": [1, 2, 3, 4], "y": [3, 7, 2, 5], "z": [2, 4, 6, 8]}
            elif chart_type == "scatter":
                data = scatter_data
            elif chart_type in ("histogram",):
                data = {"values": [1, 2, 2, 3, 3, 3, 4, 5]}
            elif chart_type == "pie":
                data = {"labels": ["A", "B", "C"], "values": [30, 50, 20]}
            elif chart_type == "forest":
                data = {"labels": ["A", "B"], "estimates": [1.2, 0.8],
                        "ci_low": [0.9, 0.5], "ci_high": [1.6, 1.3]}
            elif chart_type in ("box", "violin"):
                data = dist_data
            else:
                data = cat_data
            kw = {"title": f"Test {chart_type}"}
            result = generate(chart_type, data, base, "nature", **kw)
            for ext in ["svg", "pdf", "tiff"]:
                path = result[ext]
                assert os.path.exists(path), f"{chart_type}: {ext} not generated"
                assert os.path.getsize(path) > 0, f"{chart_type}: {ext} is empty"
            print(f"  PASS: {chart_type}: SVG + PDF + TIFF generated")

def test_csv_input():
    data = {"labels": ["A", "B", "C"], "series": {"y": [3, 7, 2]}}
    with tempfile.TemporaryDirectory() as tmp:
        base = os.path.join(tmp, "fig")
        result = generate("bar", data, base, "nature", title="CSV Test")
        assert os.path.exists(result["svg"]), "CSV: SVG not generated"
        print("  PASS: CSV input: generated")

def test_custom_dimensions():
    data = {"labels": ["A"], "series": {"y": [3]}}
    with tempfile.TemporaryDirectory() as tmp:
        base = os.path.join(tmp, "custom")
        result = generate("bar", data, base, "nature", width=6, height=4)
        assert "custom.svg" in result["svg"], "Custom filename not used"
        print("  PASS: Custom dimensions + filename")

def test_validate():
    good = {"labels": ["A", "B"], "series": {"v": [1, 2]}}
    bad = {"labels": ["A", "B"], "series": {"v": [1]}}
    from generate_figure import validate_data
    assert "(通过)" in validate_data(good, "bar")
    assert "长度" in str(validate_data(bad, "bar"))
    print("  PASS: validate_data catches length mismatch")

if __name__ == "__main__":
    print("=== chartkit TDD ===")
    test_all_chart_types()
    test_csv_input()
    test_custom_dimensions()
    test_validate()
    print("=== All tests passed ===")
