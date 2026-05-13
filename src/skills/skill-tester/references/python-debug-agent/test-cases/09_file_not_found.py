import os

def read_scores(filename):
    scores = []
    with open(filename) as f:
        for line in f:
            name, score = line.strip().split(",")
            scores.append((name, int(score)))
    return scores

def get_top_scorer(filename):
    scores = read_scores(filename)
    return max(scores, key=lambda x: x[1])

base_dir = os.path.dirname(__file__)
path = os.path.join(base_dir, "scores.csv")
top = get_top_scorer(path)
print(f"Top scorer: {top}")
