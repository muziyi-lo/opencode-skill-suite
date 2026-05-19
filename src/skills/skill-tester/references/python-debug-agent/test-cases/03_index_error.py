def get_first_n_items(items, n):
    result = []
    for i in range(n):
        result.append(items[i])
    return result

def process_list():
    data = [1, 2, 3]
    first_five = get_first_n_items(data, len(data) + 1)
    return sum(first_five)

print(process_list())
