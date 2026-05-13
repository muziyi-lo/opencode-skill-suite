class User:
    def __init__(self, name):
        self.name = name

def greet_user(user):
    return f"Hello, {user.name}!"

u = User("Alice")
print(greet_user(u))
