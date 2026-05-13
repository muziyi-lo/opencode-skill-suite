user_db = {
    "alice": {"age": 30, "city": "Tokyo", "email": "alice@example.com"},
    "bob": {"age": 25, "city": "Osaka", "email": "bob@example.com"},
}

def get_user_email(username):
    user = user_db[username]
    return user["email"]

print(get_user_email("alice"))
