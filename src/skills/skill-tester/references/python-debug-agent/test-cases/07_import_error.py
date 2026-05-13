import sys
sys.path.insert(0, ".")

from utils.helper import parse_csv

def main():
    data = parse_csv("data.csv")
    print(f"Loaded {len(data)} rows")

main()
