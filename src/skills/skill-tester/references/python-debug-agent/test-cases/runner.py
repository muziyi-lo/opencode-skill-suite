"""Run all test cases and collect errors for python-debug-playbook agent testing."""
import subprocess
import sys
from pathlib import Path

test_cases = sorted(Path(__file__).parent.glob("[0-9]*.py"))

print("=" * 60)
print("python-debug-playbook Test Suite")
print("=" * 60)

for i, tc in enumerate(test_cases, 1):
    print(f"\n--- Test {i}: {tc.name} ---")
    result = subprocess.run(
        [sys.executable, str(tc)],
        capture_output=True, text=True, cwd=tc.parent
    )
    if result.returncode == 0:
        print(f"  EXIT: 0")
        print(f"  OUTPUT: {result.stdout.strip()[:200]}")
    else:
        print(f"  EXIT: {result.returncode}")
        stderr = result.stderr.strip()
        lines = stderr.split("\n")
        print(f"  ERROR: {lines[-1] if lines else 'N/A'}")

print("\n" + "=" * 60)
print("Done. Use python-debug-playbook agent to debug each failure.")
