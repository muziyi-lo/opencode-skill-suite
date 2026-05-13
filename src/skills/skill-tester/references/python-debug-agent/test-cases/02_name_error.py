def load_config():
    import json
    return {"theme": "dark", "lang": "en"}

def get_setting(key):
    config = load_config()
    return config[key]

result = get_setting("theme")
print(f"Theme: {result}")
