def calculate_average(numbers):
    total = sum(numbers)
    return total / len(numbers)

data = [10, 20, 30, 40, 50]
result = calculate_average(data)
print(f"Average: {result}")
