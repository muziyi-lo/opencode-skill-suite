def compute_ratio(a, b):
    return a / b

def process_stats(values):
    total = sum(values)
    count = len(values)
    for v in values:
        diff = total - v
        print(f"  diff for {v}: {diff}")
        if diff != 0:
            return compute_ratio(total, diff)
    return 0

data = [0, 5]
result = process_stats(data)
print(f"Result: {result}")
