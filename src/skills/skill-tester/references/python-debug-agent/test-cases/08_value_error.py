def parse_user_input(user_input):
    try:
        age = int(user_input)
    except ValueError:
        return None
    if age < 0 or age > 150:
        return None
    return age

def process_users(users):
    for name, input_data in users:
        age = parse_user_input(input_data)
        if age is None:
            print(f"{name}: invalid age '{input_data}'")
        else:
            print(f"{name}: {age} years old")

users = [
    ("Alice", "30"),
    ("Bob", "twenty-five"),
    ("Charlie", "42"),
]
process_users(users)
