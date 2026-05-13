def is_leap_year(year):
    if year % 4 == 0:
        if year % 100 == 0:
            if year % 400 == 0:
                return True
            return False
        return True
    return False

def days_in_february(year):
    if is_leap_year(year):
        return 29
    return 28

test_years = [1900, 2000, 2020, 2023, 2024]
for y in test_years:
    print(f"{y}: {days_in_february(y)} days in Feb")
