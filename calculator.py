"""
Final grade calculator (terminal version).

Works out the score you need on the final exam to finish a class with a given
grade, for courses graded by weighted categories with point totals.
The web version lives in index.html; both use the same math.

Run: python3 calculator.py
"""

from dataclasses import dataclass

WEIGHT_TOLERANCE = 0.01


@dataclass
class Category:
    name: str
    weight: float  # percent of the course grade
    earned: float  # points earned so far
    possible: float  # points graded so far
    has_final: bool = False


def needed_on_final(categories, final_points, target):
    """Points needed on the final to finish with `target` percent."""
    final = next(c for c in categories if c.has_final)
    fixed = sum(c.weight * c.earned / c.possible for c in categories if not c.has_final)
    return (target - fixed) * (final.possible + final_points) / final.weight - final.earned


def grade_with_final(categories, final_points, score):
    """Course grade (percent) if you score `score` points on the final."""
    total = 0.0
    for c in categories:
        earned = c.earned + (score if c.has_final else 0)
        possible = c.possible + (final_points if c.has_final else 0)
        total += c.weight * earned / possible
    return total


# ---------- prompting ----------

def ask_number(prompt, minimum=None, allow_zero=True):
    while True:
        raw = input(f"{prompt} ").strip()
        try:
            value = float(raw)
        except ValueError:
            print("  Please enter a number.")
            continue
        if minimum is not None and value < minimum:
            print(f"  Must be at least {minimum:g}.")
        elif not allow_zero and value == 0:
            print("  Must be greater than 0.")
        else:
            return value


def ask_yes_no(prompt):
    while True:
        raw = input(f"{prompt} [y/n] ").strip().lower()
        if raw[:1] in ("y", "n"):
            return raw[0] == "y"
        print("  Please answer y or n.")


def ask_categories():
    categories = []
    total = 0.0
    while 100 - total > WEIGHT_TOLERANCE:
        i = len(categories) + 1
        print(f"\nCategory #{i}  ({100 - total:g}% of the grade left to assign)")
        name = input("  Name (optional): ").strip() or f"Category {i}"

        while True:
            weight = ask_number("  Weight (%):", minimum=0, allow_zero=False)
            if total + weight <= 100 + WEIGHT_TOLERANCE:
                break
            print(f"  That would put the total over 100%. At most {100 - total:g}% is left.")

        has_final = False
        if not any(c.has_final for c in categories):
            is_last = 100 - (total + weight) <= WEIGHT_TOLERANCE
            has_final = True if is_last else ask_yes_no("  Does the final exam count toward this category?")
            if is_last:
                print("  (Last category, so the final exam counts toward this one.)")

        while True:
            possible = ask_number("  Points graded so far:", minimum=0)
            if possible > 0 or has_final:
                break
            print("  Nothing graded yet in a non-final category, so its grade is unknown. Enter points graded so far.")
        earned = ask_number("  Points you earned:", minimum=0)

        categories.append(Category(name, weight, earned, possible, has_final))
        total += weight
    return categories


def run_once():
    categories = ask_categories()
    final_points = ask_number("\nHow many points is the final exam worth?", minimum=0, allow_zero=False)
    target = ask_number("What grade do you want in the class (%)?")

    needed = needed_on_final(categories, final_points, target)
    low = grade_with_final(categories, final_points, 0)
    high = grade_with_final(categories, final_points, final_points)

    print()
    if needed <= 0:
        print(f"*** You've locked in {target:g}% even with a 0 on the final. ***")
    elif needed > final_points:
        print(f"*** {target:g}% isn't reachable: you'd need {needed:.2f}/{final_points:g} on the final. ***")
    else:
        print(f"*** You need {needed:.2f}/{final_points:g} ({needed / final_points:.1%}) on the final for {target:g}%. ***")
    print(f"Range: {low:.2f}% with a 0 on the final, {high:.2f}% with full marks.")


def main():
    print("Final Grade Calculator")
    try:
        while True:
            run_once()
            if input("\nPress Enter to start over, or q to quit: ").strip().lower().startswith("q"):
                break
    except (KeyboardInterrupt, EOFError):
        print()


if __name__ == "__main__":
    main()
