"""Source for the Tab splitter project course in Learn Python.

Run `python3 python/tools/tab_course.py` to rebuild python/projects.js from this file.
Writing the lessons here, as Python strings, keeps the Python code free of JavaScript escaping.

Each lesson edits one "part" of one project file. Lessons that share a part keep building the
same code (the learner's code carries over). A file is all of its parts in order, with the
imports gathered at the top. Checks use the same helpers as the main course (see lessons.js).
"""

import json
import os

PROJECT = {
    "name": "Tab splitter",
    "folder": "tab-splitter",
    "files": [
        {"name": "money.py", "doc": "Money math for the tab splitter. Every amount is a whole number of cents."},
        {"name": "bill.py", "doc": "A bill: who is at the table, what was ordered, tax, tip and each person's share."},
        {"name": "settle.py", "doc": "Settling up: who paid, who owes, and the payments that make everyone even."},
        {"name": "app.py", "doc": "The tab splitter app: type commands, see the bill and who owes what.\n\nRun it with: python app.py"},
        {"name": "web.py", "doc": "The tab splitter as a web page: render(state) draws the page, handle(state, form) reads the forms.\n\nindex.html loads Python in the browser and calls these two functions.", "optional": True},
        {"name": "test_tab.py", "doc": "Tests for the tab splitter. Run them with: python -m unittest"},
        {"name": "test_web.py", "doc": "Tests for the web page. Run them with: python -m unittest", "optional": True},
    ],
}

L = []


def lesson(**kw):
    L.append(kw)


# ---------------------------------------------------------------- money.py

TO_CENTS_1 = r'''from decimal import Decimal, ROUND_HALF_UP

CENT = Decimal("0.01")


def to_cents(text):
    """Turns money text like "12.34" into whole cents: 1234."""
    amount = Decimal(text)
    return int(amount.quantize(CENT, rounding=ROUND_HALF_UP) * 100)
'''

lesson(
    id="T.1", title="Money without floats", file="money.py", part="to_cents",
    body='''In this project you'll build a **tab splitter**: an app that takes a restaurant bill and works out exactly what each person owes, with tax, tip, shared plates and uneven splits. You'll write the math yourself first, in small tested pieces, then build the app on top. At the end you can export the files and put them in a GitHub repository of your own.

The project has five files. Each lesson adds to one of them, and the editor's title shows which. Later lessons use the code you wrote earlier, so do them in order. **Files**, at the top of the editor, shows your whole project so far.

The first rule of money code: **don't use floats**. A float stores numbers in binary, and most decimal amounts can't be stored exactly:

~~~
print(0.1 + 0.2)
print(round(2.675, 2))
~~~

`round(2.675, 2)` gives 2.67 because the float closest to 2.675 is a tiny bit smaller. On a bill, those tiny errors turn into missing or extra cents. The fix is to count **whole cents** with ints, which are always exact. To read an amount like "2.675" without going through a float, use `Decimal` from the `decimal` module, made from **text**:

~~~
from decimal import Decimal, ROUND_HALF_UP

print(Decimal(2.675))      # made from a float: the error is already there
print(Decimal("2.675"))    # made from text: exact
amount = Decimal("2.675").quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
print(amount)              # rounded to the cent, halves round up
print(int(amount * 100))   # whole cents
~~~

`quantize(Decimal("0.01"))` rounds to two decimal places. `ROUND_HALF_UP` rounds a half cent up, the way people expect on a receipt.''',
    task='''In **money.py**, finish `to_cents(text)`: turn money text into whole cents, as an int. `to_cents("12.34")` is `1234`, `to_cents("5")` is `500`, and `to_cents("2.675")` rounds up to `268`. Don't use `float`.''',
    starter=r'''from decimal import Decimal, ROUND_HALF_UP

CENT = Decimal("0.01")


def to_cents(text):
    """Turns money text like "12.34" into whole cents: 1234."""
    # Make a Decimal from the text, round it to the cent, then turn it into cents.
''',
    test=r'''f = need("to_cents", "function")
expect(not calls("float"), "Don't use float(). Make a Decimal straight from the text.")
r = f("12.34")
expect(r is not None, "to_cents should return the number of cents. Did you forget return?")
expect(type(r) is int, "to_cents should return an int (whole cents), not " + type(r).__name__ + ". Wrap the result in int().")
expect(r == 1234, "to_cents('12.34') should be 1234, not " + show(r) + ".")
expect(f("5") == 500, "to_cents('5') should be 500.")
expect(f("0.1") == 10, "to_cents('0.1') should be 10.")
expect(f("2.675") == 268, "to_cents('2.675') should round half a cent up, to 268. Use quantize with ROUND_HALF_UP.")
expect(f("19.999") == 2000, "to_cents('19.999') should round to 2000.")
expect(f("0.004") == 0, "to_cents('0.004') should round down to 0.")''',
    hints=[
        "Start with amount = Decimal(text).",
        "amount.quantize(CENT, rounding=ROUND_HALF_UP) rounds it to two decimal places.",
        "return int(amount.quantize(CENT, rounding=ROUND_HALF_UP) * 100)",
    ],
    solution=TO_CENTS_1,
)

TO_CENTS_2 = r'''from decimal import Decimal, InvalidOperation, ROUND_HALF_UP

CENT = Decimal("0.01")


def to_cents(text):
    """Turns money text like "12.34", "$1,250" or "7" into whole cents: 1234."""
    cleaned = str(text).strip().replace("$", "").replace(",", "")
    try:
        amount = Decimal(cleaned)
    except InvalidOperation:
        raise ValueError(f"Not an amount of money: {text!r}")
    if not amount.is_finite():
        raise ValueError(f"Not an amount of money: {text!r}")
    if amount < 0:
        raise ValueError(f"Amounts can't be negative: {text!r}")
    return int(amount.quantize(CENT, rounding=ROUND_HALF_UP) * 100)
'''

lesson(
    id="T.2", title="Reading what people type", file="money.py", part="to_cents",
    body='''People type money in many ways: `$12.50`, ` 1,250.00 `, `7`. They also make mistakes, and the app should say so clearly instead of crashing or guessing.

`Decimal` doesn't understand `$` or commas, so clean the text first. When the text isn't a number at all, `Decimal` raises `decimal.InvalidOperation`, which is not a `ValueError`:

~~~
from decimal import Decimal, InvalidOperation

for text in ["12.50", "abc", "NaN", "Infinity"]:
    try:
        d = Decimal(text)
        print(text, "->", d, "finite:", d.is_finite())
    except InvalidOperation:
        print(text, "-> InvalidOperation")
~~~

Notice that `Decimal` happily accepts "NaN" (not a number) and "Infinity", so check `is_finite()` too. It's a good habit for every part of the program to raise the same kind of error for bad input, so the app only has to catch one thing. This project uses `ValueError` with a message a person can read, because the app will show that message on the screen.''',
    task='''Improve `to_cents`:

- Accept a `$` sign, commas and spaces around the text: `to_cents(" $1,250.50 ")` is `125050`.
- Accept numbers too: `to_cents(7)` is `700` (use `str(text)` first).
- Raise `ValueError` with a helpful message for text that isn't a number (`"abc"`, `""`), for `"NaN"` and `"Infinity"`, and for negative amounts.''',
    starter=TO_CENTS_1,
    test=r'''f = need("to_cents", "function")
expect(not calls("float"), "Don't use float(). Keep working with Decimal.")
def bad(text):
    try:
        f(text)
    except ValueError as e:
        expect(str(e).strip() != "", "Give the ValueError a message, like ValueError(\"Not an amount of money\").")
        return True
    except Exception as e:
        raise CheckFail("to_cents(" + repr(text) + ") raised " + type(e).__name__ + ". Catch it and raise ValueError instead.")
    return False
def good(text, want, tip):
    try:
        got = f(text)
    except Exception as e:
        raise CheckFail("to_cents(" + repr(text) + ") raised " + type(e).__name__ + ". " + tip)
    expect(got == want, "to_cents(" + repr(text) + ") should be " + str(want) + ", not " + show(got) + ". " + tip)
good("12.34", 1234, "")
good("$12.50", 1250, "Remove the $ first.")
good(" 1,250.50 ", 125050, "Strip the spaces and remove the commas.")
good(7, 700, "Turn it into text with str() first.")
good("2.675", 268, "It should still round half a cent up.")
expect(bad("abc"), "to_cents('abc') should raise ValueError.")
expect(bad(""), "to_cents('') should raise ValueError.")
expect(bad("NaN"), "to_cents('NaN') should raise ValueError. Check amount.is_finite().")
expect(bad("Infinity"), "to_cents('Infinity') should raise ValueError. Check amount.is_finite().")
expect(bad("-5"), "to_cents('-5') should raise ValueError: amounts on a bill can't be negative.")''',
    hints=[
        "cleaned = str(text).strip().replace(\"$\", \"\").replace(\",\", \"\")",
        "Wrap Decimal(cleaned) in try / except InvalidOperation, and raise ValueError(...) in the except. Import InvalidOperation from decimal.",
        "After that: if not amount.is_finite(): raise ValueError(...), and the same for amount < 0.",
    ],
    solution=TO_CENTS_2,
)

FMT = r'''def fmt(cents):
    """Shows cents as dollars: 123456 -> "$1,234.56"."""
    sign = "-" if cents < 0 else ""
    dollars, rest = divmod(abs(cents), 100)
    return f"{sign}${dollars:,}.{rest:02d}"
'''

lesson(
    id="T.3", title="Showing money", file="money.py", part="fmt",
    body='''Inside the program, money is cents. People want to see dollars. `divmod(a, b)` gives the whole part and the remainder of a division in one go:

~~~
print(divmod(123456, 100))
print(f"{1234:,}")    # thousands separator
print(f"{5:02d}")     # at least 2 digits, padded with zeros
~~~

So 123456 cents is 1234 dollars and 56 cents, shown as `$1,234.56`. Watch the cents: 5 cents must show as `.05`, not `.5`.

For negative amounts, which settling up will need, work with `abs(cents)` and put the minus sign in front: `-$3.20`. Using `divmod` on a negative number directly gives a surprise, because Python rounds down toward minus infinity:

~~~
print(divmod(-320, 100))
~~~''',
    task='''Write `fmt(cents)` in **money.py**. It returns text like `$1,234.56`: a dollar sign, the dollars with commas, a dot and exactly two digits of cents. `fmt(5)` is `$0.05` and `fmt(-320)` is `-$3.20`.''',
    starter=r'''def fmt(cents):
    """Shows cents as dollars: 123456 -> "$1,234.56"."""
''',
    test=r'''f = need("fmt", "function")
cases = [(123456, "$1,234.56"), (5, "$0.05"), (0, "$0.00"), (100, "$1.00"), (99, "$0.99"), (-320, "-$3.20"), (123456789, "$1,234,567.89"), (-5, "-$0.05")]
for c, want in cases:
    got = f(c)
    expect(got == want, "fmt(" + str(c) + ") should be " + want + ", not " + show(got) + ".")''',
    hints=[
        "dollars, rest = divmod(abs(cents), 100)",
        "f\"{dollars:,}\" adds commas and f\"{rest:02d}\" pads the cents to two digits.",
        "sign = \"-\" if cents < 0 else \"\", then return f\"{sign}${dollars:,}.{rest:02d}\"",
    ],
    solution=FMT,
)

PERCENT = r'''def percent_of(cents, rate):
    """rate percent of an amount in cents, rounded to the nearest cent (halves round up)."""
    cleaned = str(rate).strip().rstrip("%").strip()
    try:
        rate = Decimal(cleaned)
    except InvalidOperation:
        raise ValueError(f"Not a percentage: {cleaned!r}")
    if not rate.is_finite() or rate < 0:
        raise ValueError(f"Not a percentage: {cleaned!r}")
    exact = Decimal(cents) * rate / 100
    return int(exact.quantize(Decimal(1), rounding=ROUND_HALF_UP))
'''

lesson(
    id="T.4", title="Tax and tip percentages", file="money.py", part="percent_of",
    body='''Tax and tip are percentages. Sales tax in New York City is 8.875%, for example. On a $45.50 subtotal that's 403.8125 cents, which has to become a whole number of cents. Like before, do the math with `Decimal` so nothing is lost, then round once at the end:

~~~
from decimal import Decimal, ROUND_HALF_UP

exact = Decimal(4550) * Decimal("8.875") / 100
print(exact)
print(exact.quantize(Decimal(1), rounding=ROUND_HALF_UP))
~~~

`quantize(Decimal(1))` rounds to a whole number. Make the rate with `Decimal(str(rate))`, so it works whether the rate comes in as text like `"8.875"` or as a number like `20`. People also type rates with a percent sign, like `20%`, so strip that off first.

Because `percent_of` is in the same file as `to_cents`, it can use `Decimal`, `InvalidOperation` and `ROUND_HALF_UP` without importing them again.''',
    task='''Write `percent_of(cents, rate)`: `rate` percent of `cents`, rounded to the nearest cent, halves up. `percent_of(4550, "8.875")` is `404`, `percent_of(50, 25)` is `13` (12.5 rounds up) and `percent_of(1000, "20%")` is `200`. Raise `ValueError` for a rate that isn't a number, isn't finite, or is negative.''',
    starter=r'''def percent_of(cents, rate):
    """rate percent of an amount in cents, rounded to the nearest cent (halves round up)."""
''',
    test=r'''f = need("percent_of", "function")
expect(not calls("float"), "Don't use float(). Use Decimal(str(rate)).")
def bad(rate):
    try:
        f(1000, rate)
    except ValueError:
        return True
    except Exception as e:
        raise CheckFail("percent_of(1000, " + repr(rate) + ") raised " + type(e).__name__ + ". Raise ValueError instead.")
    return False
r = f(4550, "8.875")
expect(type(r) is int, "percent_of should return an int number of cents, not " + type(r).__name__ + ".")
expect(r == 404, "percent_of(4550, '8.875') should be 404, not " + show(r) + ".")
expect(f(50, 25) == 13, "percent_of(50, 25) is 12.5 cents, which should round up to 13.")
expect(f(1000, "20%") == 200, "percent_of(1000, '20%') should be 200. Strip the % sign.")
expect(f(1000, 0) == 0, "percent_of(1000, 0) should be 0.")
expect(f(3333, "18") == 600, "percent_of(3333, '18') should be 600 (599.94 rounded).")
expect(f(1, "0.1") == 0, "percent_of(1, '0.1') should round down to 0.")
expect(bad("lots"), "percent_of(1000, 'lots') should raise ValueError.")
expect(bad("-5"), "percent_of(1000, '-5') should raise ValueError.")
expect(bad("NaN"), "percent_of(1000, 'NaN') should raise ValueError.")''',
    hints=[
        "cleaned = str(rate).strip().rstrip(\"%\").strip(), then Decimal(cleaned) inside try / except InvalidOperation.",
        "exact = Decimal(cents) * rate / 100",
        "return int(exact.quantize(Decimal(1), rounding=ROUND_HALF_UP))",
    ],
    solution=PERCENT,
)

SPLIT_EVENLY = r'''def split_evenly(total, people):
    """Splits total cents among people. The parts differ by at most 1 cent and add up to total."""
    if people < 1:
        raise ValueError("Need at least one person")
    base, extra = divmod(total, people)
    return [base + 1 if i < extra else base for i in range(people)]
'''

lesson(
    id="T.5", title="Splitting a cent", file="money.py", part="split_evenly",
    body='''Here's the problem every tab splitter has to solve. Split $10.00 three ways: each person owes $3.333..., which isn't a real amount. Round everyone to $3.33 and the restaurant is a cent short. Round up to $3.34 and they get a cent too much.

The answer is to hand out the **leftover cents** one at a time. 1000 cents among 3 people is 333 each, with 1 cent left over, so one person pays 334:

~~~
total, people = 1000, 3
base, extra = divmod(total, people)
print(base, extra)
shares = [base + 1 if i < extra else base for i in range(people)]
print(shares, sum(shares))
~~~

The parts always add up to the total exactly, and nobody pays more than a cent more than anyone else. This idea, that **the parts must add up to the whole**, is the most important rule in the whole project.''',
    task='''Write `split_evenly(total, people)`: a list of `people` amounts in cents that add up to exactly `total`, differing by at most one cent, with the extra cents going to the first people. `split_evenly(1000, 3)` is `[334, 333, 333]`. Raise `ValueError` if `people` is less than 1.''',
    starter=r'''def split_evenly(total, people):
    """Splits total cents among people. The parts differ by at most 1 cent and add up to total."""
''',
    test=r'''f = need("split_evenly", "function")
expect(f(1000, 3) == [334, 333, 333], "split_evenly(1000, 3) should be [334, 333, 333], not " + show(f(1000, 3)) + ".")
expect(f(900, 3) == [300, 300, 300], "split_evenly(900, 3) should be [300, 300, 300].")
expect(f(1001, 4) == [251, 250, 250, 250], "split_evenly(1001, 4) should be [251, 250, 250, 250].")
expect(f(1003, 4) == [251, 251, 251, 250], "split_evenly(1003, 4) should be [251, 251, 251, 250].")
expect(f(2, 5) == [1, 1, 0, 0, 0], "split_evenly(2, 5) should be [1, 1, 0, 0, 0].")
expect(f(500, 1) == [500], "split_evenly(500, 1) should be [500].")
for t in range(0, 300, 7):
    for n in range(1, 9):
        r = f(t, n)
        expect(len(r) == n and sum(r) == t, "split_evenly(" + str(t) + ", " + str(n) + ") gave " + show(r) + ", which doesn't add up to " + str(t) + ".")
        expect(max(r) - min(r) <= 1, "split_evenly(" + str(t) + ", " + str(n) + ") gave " + show(r) + ". The parts should differ by at most 1 cent.")
try:
    f(100, 0)
    raise CheckFail("split_evenly(100, 0) should raise ValueError.")
except ValueError:
    pass
except ZeroDivisionError:
    raise CheckFail("split_evenly(100, 0) should raise ValueError before dividing by zero.")''',
    hints=[
        "base, extra = divmod(total, people)",
        "The first extra people get base + 1, everyone else gets base.",
        "return [base + 1 if i < extra else base for i in range(people)]",
    ],
    solution=SPLIT_EVENLY,
)

ALLOCATE = r'''def allocate(total, weights):
    """Splits total cents in proportion to weights. The parts always add up to total exactly."""
    if any(w < 0 for w in weights):
        raise ValueError("Weights can't be negative")
    whole = sum(weights)
    if whole == 0:
        raise ValueError("At least one weight must be more than zero")
    parts = []
    leftovers = []
    for i, w in enumerate(weights):
        share, rest = divmod(total * w, whole)
        parts.append(share)
        leftovers.append((rest, i))
    short = total - sum(parts)
    leftovers.sort(key=lambda pair: (-pair[0], pair[1]))
    for rest, i in leftovers[:short]:
        parts[i] += 1
    return parts
'''

lesson(
    id="T.6", title="Fair shares", file="money.py", part="allocate",
    body='''Even splits aren't enough. Tax should follow what each person ordered: if Ana's food was $30 and Ben's was $10, Ana pays three times as much tax. One plate might be shared two-to-one. All of these are the same job: split a total **in proportion to weights**.

The method is called **largest remainder**. Give everyone the rounded-down share, then hand the leftover cents to whoever lost the most in the rounding. Split 100 cents with weights 1 and 2:

~~~
total, weights = 100, [1, 2]
whole = sum(weights)
for w in weights:
    share, rest = divmod(total * w, whole)
    print("share", share, "remainder", rest, "out of", whole)
~~~

The exact shares are 33.33 and 66.67. Rounded down that's 33 + 66 = 99, one cent short. The second person's remainder (2 out of 3) is bigger than the first's (1 out of 3), so the cent goes to them: `[33, 67]`. When remainders tie, give the cent to the earlier person, so the answer is always the same.

Everything here is int math: `total * w` and `divmod` are exact, so the parts always add up.''',
    task='''Write `allocate(total, weights)`: split `total` cents in proportion to a list of whole-number `weights`, using the largest remainder method, with ties going to the earlier position. `allocate(100, [1, 2])` is `[33, 67]` and `allocate(1000, [1, 1, 1])` is `[334, 333, 333]`. The parts must add up to `total` exactly. A weight of 0 gets 0. Raise `ValueError` if any weight is negative or if all weights are 0.''',
    starter=r'''def allocate(total, weights):
    """Splits total cents in proportion to weights. The parts always add up to total exactly."""
''',
    test=r'''f = need("allocate", "function")
expect(not calls("float") and not calls("round"), "Use whole-number math with divmod, not float() or round().")
expect(f(100, [1, 2]) == [33, 67], "allocate(100, [1, 2]) should be [33, 67], not " + show(f(100, [1, 2])) + ".")
expect(f(1000, [1, 1, 1]) == [334, 333, 333], "allocate(1000, [1, 1, 1]) should be [334, 333, 333]: ties go to the earlier position.")
expect(f(1000, [3000, 1000]) == [750, 250], "allocate(1000, [3000, 1000]) should be [750, 250].")
expect(f(10, [0, 1, 1]) == [0, 5, 5], "allocate(10, [0, 1, 1]) should be [0, 5, 5].")
expect(f(5, [1, 0, 1, 1]) == [2, 0, 2, 1], "allocate(5, [1, 0, 1, 1]) should be [2, 0, 2, 1].")
expect(f(100, [1, 1, 1, 3]) == [17, 17, 16, 50], "allocate(100, [1, 1, 1, 3]) should be [17, 17, 16, 50].")
expect(f(0, [1, 2]) == [0, 0], "allocate(0, [1, 2]) should be [0, 0].")
import random as _r
_g = _r.Random(7)
for _ in range(300):
    t = _g.randint(0, 50000)
    w = [_g.randint(0, 9) for _ in range(_g.randint(1, 6))]
    if sum(w) == 0:
        continue
    r = f(t, w)
    expect(len(r) == len(w) and sum(r) == t, "allocate(" + str(t) + ", " + show(w) + ") gave " + show(r) + ", which doesn't add up to " + str(t) + ".")
    for part, weight in zip(r, w):
        exact = t * weight / sum(w)
        expect(abs(part - exact) < 1, "allocate(" + str(t) + ", " + show(w) + ") gave " + show(r) + ". Each part should be less than a cent from its exact share.")
for w in ([0, 0], [1, -1]):
    try:
        f(100, w)
        raise CheckFail("allocate(100, " + show(w) + ") should raise ValueError.")
    except ValueError:
        pass
    except ZeroDivisionError:
        raise CheckFail("allocate(100, " + show(w) + ") should raise ValueError before dividing by zero.")''',
    hints=[
        "For each weight: share, rest = divmod(total * w, sum(weights)). Keep the shares in one list and (rest, i) pairs in another.",
        "short = total - sum(parts) is how many cents are still missing. Sort the pairs by biggest rest first, then smallest i: key=lambda pair: (-pair[0], pair[1]).",
        "for rest, i in leftovers[:short]: parts[i] += 1",
    ],
    solution=ALLOCATE,
)

# ---------------------------------------------------------------- bill.py

ITEM = r'''from dataclasses import dataclass
from money import to_cents, percent_of, allocate, split_evenly


@dataclass
class Item:
    """Something on the bill. price is in cents; shares maps each person to how many parts they had."""
    name: str
    price: int
    shares: dict

    def split(self):
        names = list(self.shares)
        parts = allocate(self.price, [self.shares[n] for n in names])
        return dict(zip(names, parts))
'''

lesson(
    id="T.7", title="Items on the bill", file="bill.py", part="item",
    body='''The money math is done, and **money.py** is a module now. A new file, **bill.py**, uses it with an import, just like a standard library module:

~~~
from money import fmt, allocate

print(fmt(allocate(2400, [1, 1, 1])[0]))
~~~

Each thing on the bill is an **item** with a name, a price in cents, and who shared it. Shares are a dictionary of weights: `{"Ana": 1, "Ben": 1}` means Ana and Ben split it evenly, and `{"Ana": 2, "Ben": 1}` means Ana had two parts of three, like two of three slices. A single person's dish is just `{"Ben": 1}`.

A dataclass is a good fit for an item. Its `split()` method uses `allocate` to turn the price into cents per person, and because `allocate` always adds up, so does every item.''',
    task='''In **bill.py**, make a dataclass `Item` with fields `name` (str), `price` (int, cents) and `shares` (dict). Give it a method `split()` that returns a dictionary of each person's cents, in the order of `shares`. `Item("Wings", 1200, {"Ana": 2, "Ben": 1}).split()` is `{"Ana": 800, "Ben": 400}`.''',
    starter=r'''from dataclasses import dataclass
from money import to_cents, percent_of, allocate, split_evenly


@dataclass
class Item:
    """Something on the bill. price is in cents; shares maps each person to how many parts they had."""
''',
    test=r'''import dataclasses as _dc
I = need("Item", "class")
expect(_dc.is_dataclass(I), "Put @dataclass on the line above class Item.")
fields = [x.name for x in _dc.fields(I)]
expect(fields == ["name", "price", "shares"], "Item's fields should be name, price and shares, in that order. Yours: " + ", ".join(fields))
it = I("Wings", 1200, {"Ana": 2, "Ben": 1})
expect(hasattr(it, "split"), "Give Item a method split(self).")
r = it.split()
expect(r == {"Ana": 800, "Ben": 400}, "Item('Wings', 1200, {'Ana': 2, 'Ben': 1}).split() should be {'Ana': 800, 'Ben': 400}, not " + show(r) + ".")
expect(list(I("Pizza", 1000, {"Cleo": 1, "Ana": 1, "Ben": 1}).split().items()) == [("Cleo", 334), ("Ana", 333), ("Ben", 333)], "split() should keep the order of shares, and give leftover cents to the earlier names: Cleo 334, Ana 333, Ben 333.")
expect(I("Soup", 750, {"Ben": 1}).split() == {"Ben": 750}, "A dish for one person should all go to them.")
expect(sum(I("Odd", 1001, {"a": 3, "b": 5, "c": 7}).split().values()) == 1001, "The split should add up to the price.")''',
    hints=[
        "@dataclass above class Item:, then three lines: name: str, price: int, shares: dict",
        "In split, make names = list(self.shares) and weights from self.shares[n] for each name.",
        "parts = allocate(self.price, weights), then return dict(zip(names, parts))",
    ],
    solution=ITEM,
)

BILL_1 = r'''class Bill:
    """Everyone at the table and everything they ordered."""

    def __init__(self, people):
        names = [str(p).strip() for p in people]
        if not names or "" in names:
            raise ValueError("A tab needs at least one person, each with a name")
        if len(set(names)) != len(names):
            raise ValueError("Each person needs a different name")
        self.people = names
        self.items = []
        self.tax_rate = "0"
        self.tip_rate = "0"
        self.tip_on = "subtotal"
        self.tip_amount = None

    def add(self, name, price, who=None):
        """Adds an item. who is None (everyone), a list of names, or a dict of name -> parts."""
        name = str(name).strip()
        if not name:
            raise ValueError("The item needs a name")
        if not who:
            shares = {p: 1 for p in self.people}
        elif isinstance(who, dict):
            shares = dict(who)
        else:
            shares = {p: 1 for p in who}
        for person, weight in shares.items():
            if person not in self.people:
                raise ValueError(f"{person} isn't on this tab")
            if not isinstance(weight, int) or weight < 1:
                raise ValueError(f"{person}'s share should be a whole number, 1 or more")
        item = Item(name, to_cents(price), shares)
        self.items.append(item)
        return item

    def subtotal(self):
        return sum(item.price for item in self.items)
'''

lesson(
    id="T.8", title="A bill for the table", file="bill.py", part="bill",
    body='''Now a class for the whole bill. It knows who's at the table and holds the items. The next few lessons keep adding methods to this same class, one feature at a time.

Checking input as early as possible keeps bugs out of the math later. If someone adds an item for "Bne" instead of "Ben", the bill should refuse it right away with a clear message, instead of quietly charging nobody.

`isinstance` tells you what kind of value you've got, which lets `add` accept three ways of saying who shared an item:

~~~
for who in [None, ["Ana", "Cleo"], {"Ana": 2, "Ben": 1}]:
    if not who:
        print("everyone")
    elif isinstance(who, dict):
        print("weights:", who)
    else:
        print("these people:", who)
~~~

The price comes in as text, like `"24.00"`, so `add` can pass it to `to_cents`, which already handles dollar signs, commas and bad input. The bill also starts with tax and tip settings, which the next lesson uses.''',
    task='''Make a class `Bill`:

- `Bill(people)` takes a list of names and keeps them in `self.people`, with `self.items = []`. Raise `ValueError` if there are no people, a name is blank, or two names are the same. The starter sets the tax and tip settings for you.
- `add(name, price, who=None)` makes an `Item` with the price in cents (use `to_cents`), appends it to `self.items` and returns it. `who` is `None` for everyone (1 part each), a list of names (1 part each), or a dict of name to parts. Raise `ValueError` for a blank item name, a person who isn't on the bill, or parts that aren't whole numbers of 1 or more.
- `subtotal()` returns the total of all item prices.''',
    starter=r'''class Bill:
    """Everyone at the table and everything they ordered."""

    def __init__(self, people):
        names = [str(p).strip() for p in people]
        # Check the names, then keep them in self.people and start self.items as an empty list.

        self.tax_rate = "0"
        self.tip_rate = "0"
        self.tip_on = "subtotal"
        self.tip_amount = None

    def add(self, name, price, who=None):
        """Adds an item. who is None (everyone), a list of names, or a dict of name -> parts."""

    def subtotal(self):
        """The total of all item prices, in cents."""
''',
    test=r'''B = need("Bill", "class")
def bad(fn, what):
    try:
        fn()
    except ValueError:
        return
    except Exception as e:
        raise CheckFail(what + " raised " + type(e).__name__ + ". It should raise ValueError.")
    raise CheckFail(what + " should raise ValueError.")
b = B(["Ana", "Ben", "Cleo"])
expect(getattr(b, "people", None) == ["Ana", "Ben", "Cleo"], "Bill(['Ana', 'Ben', 'Cleo']).people should be the list of names.")
expect(getattr(b, "items", None) == [], "A new bill should start with self.items = [].")
bad(lambda: B([]), "Bill([])")
bad(lambda: B(["Ana", "Ana"]), "Bill(['Ana', 'Ana'])")
bad(lambda: B(["Ana", " "]), "Bill(['Ana', ' '])")
it = b.add("Pizza", "24.00")
expect(isinstance(it, Item), "add() should return the Item it made.")
expect(it.price == 2400, "add('Pizza', '24.00') should store the price in cents: 2400. Use to_cents(price).")
expect(it.shares == {"Ana": 1, "Ben": 1, "Cleo": 1}, "With no who, everyone gets 1 part: {'Ana': 1, 'Ben': 1, 'Cleo': 1}. Yours: " + show(it.shares))
it2 = b.add("Wine", "$30", ["Ana", "Cleo"])
expect(it2.shares == {"Ana": 1, "Cleo": 1}, "With a list, those people get 1 part each. Yours: " + show(it2.shares))
it3 = b.add("Wings", "12", {"Ana": 2, "Ben": 1})
expect(it3.shares == {"Ana": 2, "Ben": 1}, "With a dict, use its parts as they are. Yours: " + show(it3.shares))
expect(len(b.items) == 3, "Each add() should append the item to self.items.")
expect(b.subtotal() == 6600, "subtotal() should add up the item prices: 6600 here, not " + show(b.subtotal()) + ".")
n = len(b.items)
bad(lambda: b.add("Soup", "8", ["Bne"]), "add('Soup', '8', ['Bne']) with a name not on the bill")
bad(lambda: b.add("Soup", "8", {"Ana": 0}), "add('Soup', '8', {'Ana': 0})")
bad(lambda: b.add("Soup", "8", {"Ana": "two"}), "add('Soup', '8', {'Ana': 'two'})")
bad(lambda: b.add(" ", "8"), "add(' ', '8') with a blank name")
bad(lambda: b.add("Soup", "free"), "add('Soup', 'free')")
expect(len(b.items) == n, "When add() raises an error, the item shouldn't be added. Check everything before appending.")
expect(B(["Ana"]).subtotal() == 0, "A bill with no items should have a subtotal of 0.")''',
    hints=[
        "In __init__: if not names or \"\" in names: raise ValueError(...), and len(set(names)) != len(names) finds repeats.",
        "In add, build shares first: {p: 1 for p in self.people} when not who, dict(who) for a dict, else {p: 1 for p in who}. Then loop over shares.items() to check each person and weight.",
        "item = Item(name, to_cents(price), shares); self.items.append(item); return item. subtotal: return sum(item.price for item in self.items)",
    ],
    solution=BILL_1,
)

BILL_2_ADD = r'''
    def set_tax(self, rate):
        percent_of(0, rate)
        self.tax_rate = str(rate).strip().rstrip("%").strip()

    def set_tip(self, rate, on="subtotal"):
        if on not in ("subtotal", "total"):
            raise ValueError("A tip is on the subtotal or the total")
        percent_of(0, rate)
        self.tip_rate = str(rate).strip().rstrip("%").strip()
        self.tip_on = on
        self.tip_amount = None

    def set_tip_amount(self, amount):
        self.tip_amount = to_cents(amount)

    def tax(self):
        return percent_of(self.subtotal(), self.tax_rate)

    def tip(self):
        if self.tip_amount is not None:
            return self.tip_amount
        base = self.subtotal()
        if self.tip_on == "total":
            base += self.tax()
        return percent_of(base, self.tip_rate)

    def total(self):
        return self.subtotal() + self.tax() + self.tip()
'''
BILL_2 = BILL_1 + BILL_2_ADD

BILL_2_STUB = r'''
    def set_tax(self, rate):
        """Sets the tax rate in percent, like "8.875"."""

    def set_tip(self, rate, on="subtotal"):
        """Sets the tip in percent of the subtotal, or of the total with tax (on="total")."""

    def set_tip_amount(self, amount):
        """Sets a fixed tip, like "$10"."""

    def tax(self):
        """The tax in cents."""

    def tip(self):
        """The tip in cents."""

    def total(self):
        """Subtotal plus tax plus tip, in cents."""
'''

lesson(
    id="T.9", title="Tax and tip", file="bill.py", part="bill", stub=BILL_2_STUB, stubIf="def set_tax",
    body='''Restaurants work out tax on the **whole subtotal**, then round once. That's what the receipt shows, so the app does the same, and later splits that one tax amount among the people. Rounding each person's tax separately would often give a different total than the receipt.

Tips have choices. Some people tip on the subtotal before tax, some on the total after tax, and sometimes the table just agrees on a fixed amount:

~~~
from money import percent_of, fmt

subtotal = 6600
tax = percent_of(subtotal, "8.875")
print("tax", fmt(tax))
print("20% tip before tax", fmt(percent_of(subtotal, 20)))
print("20% tip after tax ", fmt(percent_of(subtotal + tax, 20)))
~~~

The bill stores the rates as clean text (like `"8.875"`), and the tip as either a rate or a fixed amount in cents (`tip_amount`, which is `None` when the tip is a rate). Calling `percent_of(0, rate)` is a quick way to check a rate: it raises `ValueError` if the rate is bad.''',
    task='''Add these methods to `Bill` (they're stubbed at the bottom of the class):

- `set_tax(rate)`: check the rate and store it in `self.tax_rate` as text without a `%` sign.
- `set_tip(rate, on="subtotal")`: `on` is `"subtotal"` or `"total"` (anything else is a `ValueError`). Store the rate in `self.tip_rate` and `on` in `self.tip_on`, and set `self.tip_amount = None`.
- `set_tip_amount(amount)`: a fixed tip, stored in cents in `self.tip_amount`.
- `tax()`, `tip()` and `total()` return cents. The tip is the fixed amount if there is one, otherwise the rate of the subtotal, or of subtotal plus tax when `tip_on` is `"total"`.''',
    starter=BILL_1 + BILL_2_STUB,
    test=r'''B = need("Bill", "class")
b = B(["Ana", "Ben"])
b.add("Pizza", "24.00")
b.add("Wine", "30")
b.add("Wings", "12")
expect(b.tax() == 0 and b.tip() == 0 and b.total() == 6600, "With no tax or tip set, tax() and tip() should be 0 and total() the subtotal, 6600.")
b.set_tax("8.875")
expect(str(b.tax_rate) == "8.875", "set_tax('8.875') should store '8.875' in self.tax_rate.")
expect(b.tax() == 586, "tax() should be 8.875% of 6600 = 585.75, rounded to 586. Yours: " + show(b.tax()))
b.set_tip("20%")
expect(str(b.tip_rate) == "20" and b.tip_on == "subtotal" and b.tip_amount is None, "set_tip('20%') should store tip_rate '20', tip_on 'subtotal' and tip_amount None.")
expect(b.tip() == 1320, "tip() at 20% of the subtotal should be 1320. Yours: " + show(b.tip()))
expect(b.total() == 6600 + 586 + 1320, "total() should be subtotal + tax + tip = 8506. Yours: " + show(b.total()))
b.set_tip("20", "total")
expect(b.tip() == 1437, "With on='total', the tip is 20% of 6600 + 586, which is 1437.2 rounded to 1437. Yours: " + show(b.tip()))
b.set_tip_amount("$15")
expect(b.tip_amount == 1500 and b.tip() == 1500, "set_tip_amount('$15') should make tip() 1500.")
expect(b.total() == 6600 + 586 + 1500, "total() should use the fixed tip.")
b.set_tip("18")
expect(b.tip_amount is None and b.tip() == 1188, "set_tip() after a fixed tip should go back to a percentage: 18% of 6600 = 1188.")
for call, what in [(lambda: b.set_tax("lots"), "set_tax('lots')"), (lambda: b.set_tip("20", "after"), "set_tip('20', 'after')"), (lambda: b.set_tip("-3"), "set_tip('-3')"), (lambda: b.set_tip_amount("abc"), "set_tip_amount('abc')")]:
    try:
        call()
        raise CheckFail(what + " should raise ValueError.")
    except ValueError:
        pass''',
    hints=[
        "set_tax: percent_of(0, rate) checks it, then self.tax_rate = str(rate).strip().rstrip(\"%\").strip()",
        "tax(): return percent_of(self.subtotal(), self.tax_rate). set_tip_amount: self.tip_amount = to_cents(amount)",
        "tip(): if self.tip_amount is not None, return it. Otherwise base = self.subtotal(), add self.tax() when self.tip_on == \"total\", and return percent_of(base, self.tip_rate).",
    ],
    solution=BILL_2,
)

BILL_3_ADD = r'''
    def subtotals(self):
        """Each person's share of the items, in cents."""
        totals = {p: 0 for p in self.people}
        for item in self.items:
            for person, cents in item.split().items():
                totals[person] += cents
        return totals
'''
BILL_3 = BILL_2 + BILL_3_ADD
BILL_3_STUB = r'''
    def subtotals(self):
        """Each person's share of the items, in cents."""
'''

lesson(
    id="T.10", title="Who ordered what", file="bill.py", part="bill", stub=BILL_3_STUB, stubIf="def subtotals",
    body='''Now the per-item split. Each item already knows how to split itself, so a person's share of the food is their part of every item they shared, added up.

This handles **mixed splits** with no extra code: one person's steak, an appetizer shared by two, a pitcher shared by everyone and a dessert split two-to-one all go on the same bill. Everyone pays for exactly what they had:

~~~
from bill import Item

items = [Item("Steak", 2800, {"Ana": 1}), Item("Nachos", 1100, {"Ana": 1, "Ben": 1}), Item("Pie", 900, {"Ana": 2, "Ben": 1})]
totals = {"Ana": 0, "Ben": 0}
for item in items:
    for person, cents in item.split().items():
        totals[person] += cents
print(totals, sum(totals.values()))
~~~

Start everyone at 0, so a person who didn't order anything still shows up with a share of 0 instead of being left out.''',
    task='''Add `subtotals()` to `Bill`: a dictionary of every person (in the order of `self.people`) to their share of the items in cents. People who had nothing get `0`. The values must add up to `subtotal()`.''',
    starter=BILL_2 + BILL_3_STUB,
    test=r'''B = need("Bill", "class")
b = B(["Ana", "Ben", "Cleo"])
expect(b.subtotals() == {"Ana": 0, "Ben": 0, "Cleo": 0}, "With no items, everyone's share should be 0. Yours: " + show(b.subtotals()))
b.add("Steak", "28", ["Ana"])
b.add("Nachos", "11", ["Ana", "Ben"])
b.add("Pie", "9", {"Ana": 2, "Ben": 1})
r = b.subtotals()
expect(r == {"Ana": 2800 + 550 + 600, "Ben": 550 + 300, "Cleo": 0}, "subtotals() should be {'Ana': 3950, 'Ben': 850, 'Cleo': 0}. Yours: " + show(r))
expect(list(r) == ["Ana", "Ben", "Cleo"], "Keep the people in the order of self.people.")
b.add("Pitcher", "10.00")
b.add("Odd", "0.05")
r = b.subtotals()
expect(sum(r.values()) == b.subtotal(), "The shares should add up to subtotal(). Yours add up to " + show(sum(r.values())) + ", the subtotal is " + show(b.subtotal()) + ".")
expect(r["Cleo"] == 333 + 1, "Cleo should have 333 cents of the pitcher and 1 of the 5-cent item.")''',
    hints=[
        "Start with totals = {p: 0 for p in self.people}",
        "Loop over self.items, and for each one over item.split().items().",
        "totals[person] += cents, then return totals after both loops.",
    ],
    solution=BILL_3,
)

BILL_4_ADD = r'''
    def spread(self, amount, weights):
        """Splits amount by weights, or evenly when every weight is 0."""
        if sum(weights) == 0:
            weights = [1] * len(weights)
        return allocate(amount, weights)

    def shares(self):
        """What each person owes: their items, their part of the tax and tip, and the total."""
        items = self.subtotals()
        food = [items[p] for p in self.people]
        tax = self.spread(self.tax(), food)
        if self.tip_amount is None and self.tip_on == "total":
            tip = self.spread(self.tip(), [f + t for f, t in zip(food, tax)])
        else:
            tip = self.spread(self.tip(), food)
        result = {}
        for person, f, t, p in zip(self.people, food, tax, tip):
            result[person] = {"items": f, "tax": t, "tip": p, "total": f + t + p}
        return result
'''
BILL_4 = BILL_3 + BILL_4_ADD
BILL_4_STUB = r'''
    def spread(self, amount, weights):
        """Splits amount by weights, or evenly when every weight is 0."""

    def shares(self):
        """What each person owes: their items, their part of the tax and tip, and the total."""
'''

lesson(
    id="T.11", title="The full split", file="bill.py", part="bill", stub=BILL_4_STUB, stubIf="def shares",
    body='''This is the heart of the back end: what each person owes in total.

- **Items:** from `subtotals()`.
- **Tax:** the bill's one tax amount, split in proportion to each person's items. Someone whose food was three times as expensive pays three times the tax.
- **Tip:** split in proportion to items too. When the tip is on the total with tax, split it by items plus tax.

Every split uses `allocate`, so every column adds up: the people's items add up to the subtotal, their tax to the bill's tax, their tip to the bill's tip, and their totals to the bill's total, to the cent.

One corner case: a fixed tip on a bill with no items, or a person list where nobody has items yet. `allocate` refuses weights that are all 0, so a small helper `spread` falls back to splitting evenly:

~~~
from money import allocate

def spread(amount, weights):
    if sum(weights) == 0:
        weights = [1] * len(weights)
    return allocate(amount, weights)

print(spread(1000, [0, 0, 0]))
print(spread(1000, [3000, 1000, 0]))
~~~''',
    task='''Add two methods to `Bill`:

- `spread(amount, weights)`: `allocate(amount, weights)`, but split evenly when all the weights are 0.
- `shares()`: a dictionary of each person (in order) to a dictionary with `"items"`, `"tax"`, `"tip"` and `"total"`, all in cents. Split the tax by items. Split the tip by items, or by items plus tax when it's a percentage on the total.''',
    starter=BILL_3 + BILL_4_STUB,
    test=r'''B = need("Bill", "class")
b = B(["Ana", "Ben", "Cleo"])
expect(b.spread(1000, [0, 0, 0]) == [334, 333, 333], "spread(1000, [0, 0, 0]) should split evenly: [334, 333, 333].")
expect(b.spread(1000, [3, 1, 0]) == [750, 250, 0], "spread(1000, [3, 1, 0]) should be [750, 250, 0].")
b.add("Pizza", "24.00")
b.add("Wine", "30", ["Ana", "Cleo"])
b.add("Fish tacos", "13.50", ["Ben"])
b.add("Wings", "12", {"Ana": 2, "Ben": 1})
b.set_tax("8.875")
b.set_tip("20")
s = b.shares()
expect(isinstance(s, dict) and list(s) == ["Ana", "Ben", "Cleo"], "shares() should be a dict with every person, in order.")
expect(all(set(v) >= {"items", "tax", "tip", "total"} for v in s.values()), "Each person's share should have 'items', 'tax', 'tip' and 'total'.")
want = {"Ana": {"items": 3100, "tax": 275, "tip": 620, "total": 3995}, "Ben": {"items": 2550, "tax": 227, "tip": 510, "total": 3287}, "Cleo": {"items": 2300, "tax": 204, "tip": 460, "total": 2964}}
for p in want:
    got = {k: s[p][k] for k in ("items", "tax", "tip", "total")}
    expect(got == want[p], p + "'s share should be " + show(want[p]) + ". Yours: " + show(got))
expect(sum(v["total"] for v in s.values()) == b.total(), "The totals should add up to the bill's total.")
b.set_tip("20", "total")
s = b.shares()
expect(sum(v["tip"] for v in s.values()) == b.tip(), "The tips should add up to the bill's tip.")
expect([s[p]["tip"] for p in b.people] == allocate(b.tip(), [s[p]["items"] + s[p]["tax"] for p in b.people]), "With a tip on the total, split the tip by each person's items plus tax.")
b.set_tip_amount("10")
s = b.shares()
expect([s[p]["tip"] for p in b.people] == [390, 321, 289], "A fixed $10 tip split by items should be 390, 321 and 289 cents. Yours: " + show([s[p]["tip"] for p in b.people]))
e = B(["Ana", "Ben"])
e.set_tip_amount("5")
s = e.shares()
expect(s["Ana"]["tip"] + s["Ben"]["tip"] == 500 and s["Ana"]["total"] == 250, "With no items, a fixed $5 tip should still be split evenly: 250 each.")
import random as _r
g = _r.Random(3)
for _ in range(40):
    people = ["P" + str(i) for i in range(g.randint(1, 6))]
    x = B(people)
    for k in range(g.randint(0, 6)):
        who = g.sample(people, g.randint(1, len(people)))
        x.add("i" + str(k), str(g.randint(0, 9999) / 100), {p: g.randint(1, 3) for p in who})
    x.set_tax(str(g.randint(0, 12000) / 1000))
    x.set_tip(str(g.randint(0, 30)), g.choice(["subtotal", "total"]))
    s = x.shares()
    for k, f in (("items", x.subtotal), ("tax", x.tax), ("tip", x.tip), ("total", x.total)):
        expect(sum(v[k] for v in s.values()) == f(), "On a random bill, the people's " + k + " added up to " + show(sum(v[k] for v in s.values())) + " instead of " + show(f()) + ".")''',
    hints=[
        "In shares: items = self.subtotals(), then food = [items[p] for p in self.people] and tax = self.spread(self.tax(), food).",
        "For the tip: if self.tip_amount is None and self.tip_on == \"total\", spread it by [f + t for f, t in zip(food, tax)]. Otherwise spread it by food.",
        "for person, f, t, p in zip(self.people, food, tax, tip): result[person] = {\"items\": f, \"tax\": t, \"tip\": p, \"total\": f + t + p}",
    ],
    solution=BILL_4,
)

BILL_5_ADD = r'''
    def even(self):
        """The whole total split evenly, ignoring who ordered what."""
        return dict(zip(self.people, split_evenly(self.total(), len(self.people))))
'''
BILL_5 = BILL_4 + BILL_5_ADD
BILL_5_STUB = r'''
    def even(self):
        """The whole total split evenly, ignoring who ordered what."""
'''

lesson(
    id="T.12", title="Splitting evenly", file="bill.py", part="bill", stub=BILL_5_STUB, stubIf="def even",
    body='''Sometimes the table just wants to split the whole thing evenly. That's one line, because `split_evenly` from money.py already does the hard part.

`zip` pairs the names with the amounts, and `dict()` turns the pairs into a dictionary:

~~~
names = ["Ana", "Ben", "Cleo"]
amounts = [3416, 3415, 3415]
print(dict(zip(names, amounts)))
~~~

With this, the back end is complete: even splits, per-item splits, shared and uneven items, tax, three kinds of tip, and every amount adds up to the cent. Next comes settling up.''',
    task='''Add `even()` to `Bill`: a dictionary of each person (in order) to an even share of `total()`, in cents. Use `split_evenly`.''',
    starter=BILL_4 + BILL_5_STUB,
    test=r'''B = need("Bill", "class")
b = B(["Ana", "Ben", "Cleo"])
b.add("Pizza", "24.00")
b.add("Wine", "30", ["Ana", "Cleo"])
b.add("Fish tacos", "13.50", ["Ben"])
b.add("Wings", "12", {"Ana": 2, "Ben": 1})
b.set_tax("8.875")
b.set_tip("20")
r = b.even()
expect(r == {"Ana": 3416, "Ben": 3415, "Cleo": 3415}, "even() should be {'Ana': 3416, 'Ben': 3415, 'Cleo': 3415}. Yours: " + show(r))
expect(list(r) == ["Ana", "Ben", "Cleo"], "Keep the people in order.")
one = B(["Solo"])
one.add("Coffee", "3.75")
expect(one.even() == {"Solo": 375}, "One person pays it all.")''',
    hints=[
        "split_evenly(self.total(), len(self.people)) gives the list of amounts.",
        "zip(self.people, amounts) pairs them up.",
        "return dict(zip(self.people, split_evenly(self.total(), len(self.people))))",
    ],
    solution=BILL_5,
)

# ---------------------------------------------------------------- settle.py

BALANCES = r'''from money import fmt


def balances(owed, paid):
    """How far each person is from even: positive means they paid too much."""
    for person in paid:
        if person not in owed:
            raise ValueError(f"{person} isn't on this tab")
    total_owed = sum(owed.values())
    total_paid = sum(paid.values())
    if total_paid != total_owed:
        raise ValueError(f"Payments add up to {fmt(total_paid)}, but the bill is {fmt(total_owed)}")
    return {person: paid.get(person, 0) - owed[person] for person in owed}
'''

lesson(
    id="T.13", title="Who paid", file="settle.py", part="balances",
    body='''Usually one or two people pay the restaurant, and everyone else pays them back. A new file, **settle.py**, works out who owes whom.

It takes two dictionaries of cents: `owed`, what each person's share is, and `paid`, what each person handed the restaurant. The difference is their **balance**: positive means they paid more than their share and should get money back, negative means they owe.

~~~
owed = {"Ana": 3995, "Ben": 3287, "Cleo": 2964}
paid = {"Ana": 10246}
print({p: paid.get(p, 0) - owed[p] for p in owed})
~~~

The balances always add up to 0 when the payments add up to the bill. If they don't, someone typed a payment wrong, and the honest thing is to say so instead of guessing.''',
    task='''In **settle.py**, write `balances(owed, paid)`: a dictionary of every person in `owed` (in order) to `paid - owed` in cents, where people missing from `paid` paid 0. Raise `ValueError` if `paid` has someone who isn't in `owed`, or if the payments don't add up to the total owed. Use `fmt` to show the amounts in that message.''',
    starter=r'''from money import fmt


def balances(owed, paid):
    """How far each person is from even: positive means they paid too much."""
''',
    test=r'''f = need("balances", "function")
r = f({"Ana": 3995, "Ben": 3287, "Cleo": 2964}, {"Ana": 10246})
expect(r == {"Ana": 6251, "Ben": -3287, "Cleo": -2964}, "balances should be {'Ana': 6251, 'Ben': -3287, 'Cleo': -2964}. Yours: " + show(r))
expect(list(r) == ["Ana", "Ben", "Cleo"], "Keep the order of owed.")
r = f({"Ana": 1000, "Ben": 1000}, {"Ana": 1500, "Ben": 500})
expect(r == {"Ana": 500, "Ben": -500}, "Two payers: {'Ana': 500, 'Ben': -500}. Yours: " + show(r))
try:
    f({"Ana": 1000, "Ben": 1000}, {"Ana": 1500})
    raise CheckFail("Payments of $15.00 on a $20.00 bill should raise ValueError.")
except ValueError as e:
    expect("$15.00" in str(e) and "$20.00" in str(e), "The message should show both amounts with fmt, like: Payments add up to $15.00, but the bill is $20.00. Yours: " + str(e))
try:
    f({"Ana": 1000}, {"Ana": 500, "Zed": 500})
    raise CheckFail("A payment from someone not on the tab should raise ValueError.")
except ValueError:
    pass''',
    hints=[
        "Loop over paid and raise ValueError for a person not in owed.",
        "Compare sum(owed.values()) with sum(paid.values()), and raise ValueError(f\"Payments add up to {fmt(total_paid)}, but the bill is {fmt(total_owed)}\") when they differ.",
        "return {person: paid.get(person, 0) - owed[person] for person in owed}",
    ],
    solution=BALANCES,
)

SETTLE = r'''def settle(owed, paid):
    """The payments that make everyone even, as (from, to, cents)."""
    debtors = []
    creditors = []
    for person, balance in balances(owed, paid).items():
        if balance < 0:
            debtors.append([person, -balance])
        elif balance > 0:
            creditors.append([person, balance])
    payments = []
    while debtors and creditors:
        debtors.sort(key=lambda d: -d[1])
        creditors.sort(key=lambda c: -c[1])
        debtor, creditor = debtors[0], creditors[0]
        amount = min(debtor[1], creditor[1])
        payments.append((debtor[0], creditor[0], amount))
        debtor[1] -= amount
        creditor[1] -= amount
        if debtor[1] == 0:
            debtors.pop(0)
        if creditor[1] == 0:
            creditors.pop(0)
    return payments
'''

lesson(
    id="T.14", title="Settling up", file="settle.py", part="settle",
    body='''Now turn balances into payments: "Ben pays Ana $32.87". With one payer it's simple, everyone pays them. With several, a greedy method keeps the number of payments small: match whoever owes the most with whoever is owed the most, move the smaller of the two amounts, and repeat.

~~~
debtors = [["Ben", 1500], ["Cleo", 500]]
creditors = [["Ana", 1200], ["Dev", 800]]
debtor, creditor = debtors[0], creditors[0]
amount = min(debtor[1], creditor[1])
print(debtor[0], "pays", creditor[0], amount)
debtor[1] -= amount
creditor[1] -= amount
print(debtors, creditors)
~~~

Each step settles at least one person completely, so with n people there are at most n - 1 payments. Lists like `["Ben", 1500]` are used instead of tuples so the amounts can go down as payments are made.''',
    task='''Write `settle(owed, paid)` in **settle.py**: use `balances`, then return a list of payments as `(from_person, to_person, cents)` tuples that leave everyone even. Use the greedy method: always match the person who owes the most with the person owed the most. Return `[]` when everyone is already even.''',
    starter=r'''def settle(owed, paid):
    """The payments that make everyone even, as (from, to, cents)."""
''',
    test=r'''f = need("settle", "function")
r = f({"Ana": 3995, "Ben": 3287, "Cleo": 2964}, {"Ana": 10246})
expect(isinstance(r, list), "settle should return a list of (from, to, cents) tuples.")
expect(sorted(r) == [("Ben", "Ana", 3287), ("Cleo", "Ana", 2964)], "With Ana paying it all: Ben pays Ana 3287 and Cleo pays Ana 2964. Yours: " + show(r))
expect(f({"Ana": 1000, "Ben": 1000}, {"Ana": 1000, "Ben": 1000}) == [], "When everyone paid their share, there's nothing to do: [].")
r = f({"A": 1000, "B": 1000, "C": 1000, "D": 1000}, {"A": 2200, "D": 1800})
expect(r[0] == ("B", "A", 1000) or r[0] == ("C", "A", 1000), "Start by matching whoever owes the most with whoever is owed the most (A, owed 1200). Yours started with " + show(r[0] if r else None))
import random as _r
g = _r.Random(11)
for _ in range(200):
    names = ["P" + str(i) for i in range(g.randint(1, 7))]
    owed = {n: g.randint(0, 5000) for n in names}
    total = sum(owed.values())
    payers = g.sample(names, g.randint(1, len(names)))
    cuts = sorted(g.randint(0, total) for _ in payers[1:])
    amounts = [b - a for a, b in zip([0] + cuts, cuts + [total])]
    paid = dict(zip(payers, amounts))
    pays = f(owed, paid)
    left = dict(balances(owed, paid))
    for item in pays:
        expect(isinstance(item, tuple) and len(item) == 3, "Each payment should be a tuple (from, to, cents). Got " + show(item))
        a, b, c = item
        expect(c > 0, "Every payment should be more than 0 cents. Got " + show(item))
        left[a] += c
        left[b] -= c
    expect(all(v == 0 for v in left.values()), "After the payments, everyone should be even. owed=" + show(owed) + " paid=" + show(paid) + " gave " + show(pays))
    expect(len(pays) <= max(0, len(names) - 1), "With " + str(len(names)) + " people there should be at most " + str(len(names) - 1) + " payments. Yours: " + show(pays))''',
    hints=[
        "Make two lists from balances(owed, paid): debtors [[person, -balance], ...] for balances below 0, creditors [[person, balance], ...] for those above 0.",
        "while debtors and creditors: sort both biggest first (key=lambda d: -d[1]), take debtors[0] and creditors[0], and amount = min of their amounts.",
        "Append (debtor[0], creditor[0], amount), subtract amount from both, and pop(0) whichever reached 0.",
    ],
    solution=SETTLE,
)

# ---------------------------------------------------------------- app.py

PARSE_ADD = r'''from money import to_cents


def parse_add(words):
    """Reads the words after "add": a name, a price, then who shared it."""
    for i, word in enumerate(words):
        try:
            to_cents(word)
        except ValueError:
            continue
        name = " ".join(words[:i])
        if not name:
            raise ValueError("Write the item's name before its price, like: add Pizza 24.00")
        who = {}
        for token in words[i + 1:]:
            person, _, weight = token.partition(":")
            if weight == "":
                who[person] = 1
            elif weight.isdigit() and int(weight) > 0:
                who[person] = int(weight)
            else:
                raise ValueError(f"A share should be a whole number, like Ana:2 (not {token})")
        return name, word, who or None
    raise ValueError("Add needs a price, like: add Pizza 24.00")
'''

lesson(
    id="T.15", title="Reading commands", file="app.py", part="parse_add",
    body='''The back end is done and tested. Now the app: **app.py** reads commands like these and runs them on a bill:

~~~
for line in ["add Pizza 24.00", "add Fish tacos 13.50 Ben", "add Wings 12 Ana:2 Ben"]:
    print(line.split())
~~~

The hardest one to read is `add`. An item's name can have spaces ("Fish tacos"), so the app can't just take the first word. The rule: **the first word that's an amount of money is the price**. Everything before it is the name, and everything after it is who shared it, where `Ana:2` means two parts. `to_cents` already knows what counts as money, so use it as the test, and `partition` splits `Ana:2`:

~~~
print("Ana:2".partition(":"))
print("Ben".partition(":"))
~~~''',
    task='''In **app.py**, write `parse_add(words)` for the list of words after `add`. Return `(name, price_text, who)`:

- `price_text` is the first word that `to_cents` accepts, and `name` is the words before it joined with spaces.
- `who` is a dict of name to parts (`Ana` is 1 part, `Ana:2` is 2), or `None` when nobody is listed.
- Raise `ValueError` with a helpful message when there's no price, no name before it, or a share like `Ana:x` or `Ana:0`.

`parse_add(["Fish", "tacos", "13.50", "Ben"])` is `("Fish tacos", "13.50", {"Ben": 1})`.''',
    starter=r'''from money import to_cents


def parse_add(words):
    """Reads the words after "add": a name, a price, then who shared it."""
''',
    test=r'''f = need("parse_add", "function")
r = f(["Pizza", "24.00"])
expect(r == ("Pizza", "24.00", None), "parse_add(['Pizza', '24.00']) should be ('Pizza', '24.00', None). Yours: " + show(r))
r = f(["Fish", "tacos", "13.50", "Ben"])
expect(r == ("Fish tacos", "13.50", {"Ben": 1}), "parse_add(['Fish', 'tacos', '13.50', 'Ben']) should be ('Fish tacos', '13.50', {'Ben': 1}). Yours: " + show(r))
r = f(["Wings", "$12", "Ana:2", "Ben"])
expect(r == ("Wings", "$12", {"Ana": 2, "Ben": 1}), "parse_add(['Wings', '$12', 'Ana:2', 'Ben']) should be ('Wings', '$12', {'Ana': 2, 'Ben': 1}). Yours: " + show(r))
r = f(["Wine", "30", "Ana", "Cleo"])
expect(r[2] == {"Ana": 1, "Cleo": 1}, "Each listed name gets 1 part: {'Ana': 1, 'Cleo': 1}. Yours: " + show(r[2]))
for words in (["Pizza"], ["24.00", "Ana"], [], ["Wings", "12", "Ana:x"], ["Wings", "12", "Ana:0"]):
    try:
        f(words)
        raise CheckFail("parse_add(" + show(words) + ") should raise ValueError.")
    except ValueError as e:
        expect(str(e).strip() != "", "Give the ValueError a message the person can read.")''',
    hints=[
        "for i, word in enumerate(words): try to_cents(word), and continue to the next word on ValueError.",
        "Once a price is found: name = \" \".join(words[:i]). Then loop over words[i + 1:], using token.partition(\":\") on each.",
        "An empty weight means 1; weight.isdigit() and int(weight) > 0 means that many parts. Return name, word, who or None. If the loop ends with no price, raise ValueError.",
    ],
    solution=PARSE_ADD,
)

REPORT = r'''from money import fmt


def row(label, cents):
    """One line of the receipt: the label on the left, the amount on the right."""
    return f"{label:<20}{fmt(cents):>10}"


def receipt(bill):
    """The bill as text, like a receipt."""
    lines = [row(item.name, item.price) for item in bill.items]
    lines.append(row("Subtotal", bill.subtotal()))
    lines.append(row(f"Tax {bill.tax_rate}%", bill.tax()))
    if bill.tip_amount is not None:
        label = "Tip"
    elif bill.tip_on == "total":
        label = f"Tip {bill.tip_rate}% of total"
    else:
        label = f"Tip {bill.tip_rate}%"
    lines.append(row(label, bill.tip()))
    lines.append(row("Total", bill.total()))
    return "\n".join(lines)


def person_lines(bill):
    """One line per person with what they owe."""
    lines = []
    for person, share in bill.shares().items():
        lines.append(f"{person}: {fmt(share['total'])} (items {fmt(share['items'])}, tax {fmt(share['tax'])}, tip {fmt(share['tip'])})")
    return "\n".join(lines)
'''

lesson(
    id="T.16", title="A receipt", file="app.py", part="report",
    body='''The app needs to show the bill. A receipt lines up the amounts on the right, which f-strings can do: `:<20` pads text on the right to 20 characters, and `:>10` pads on the left to 10:

~~~
from money import fmt

def row(label, cents):
    return f"{label:<20}{fmt(cents):>10}"

print(row("Pizza", 2400))
print(row("Subtotal", 10246))
~~~

At 30 characters wide, a receipt fits on a phone screen. The starter has `row` already. Then each person gets one line with their total and how it's made up, so nobody has to trust the app blindly: they can see their items, tax and tip.''',
    task='''Write two functions that take a `Bill`:

- `receipt(bill)`: one `row` per item (name and price), then rows for `Subtotal`, `Tax 8.875%` (with the bill's rate), the tip and `Total`, joined with `"\\n"`. The tip's label is `Tip 20%` for a rate on the subtotal, `Tip 20% of total` for a rate on the total, and just `Tip` for a fixed amount.
- `person_lines(bill)`: one line per person, like `Ana: $39.95 (items $31.00, tax $2.75, tip $6.20)`, joined with `"\\n"`.''',
    starter=r'''from money import fmt


def row(label, cents):
    """One line of the receipt: the label on the left, the amount on the right."""
    return f"{label:<20}{fmt(cents):>10}"


def receipt(bill):
    """The bill as text, like a receipt."""


def person_lines(bill):
    """One line per person with what they owe."""
''',
    test=r'''from bill import Bill as _B
need("receipt", "function"); need("person_lines", "function")
b = _B(["Ana", "Ben", "Cleo"])
b.add("Pizza", "24.00")
b.add("Wine", "30", ["Ana", "Cleo"])
b.add("Fish tacos", "13.50", ["Ben"])
b.add("Wings", "12", {"Ana": 2, "Ben": 1})
b.set_tax("8.875")
b.set_tip("20")
want = """Pizza                   $24.00
Wine                    $30.00
Fish tacos              $13.50
Wings                   $12.00
Subtotal                $79.50
Tax 8.875%               $7.06
Tip 20%                 $15.90
Total                  $102.46"""
got = receipt(b)
expect(isinstance(got, str), "receipt should return the text (a string), not print it.")
gl, wl = got.split("\n"), want.split("\n")
for i, w in enumerate(wl):
    expect(i < len(gl), "The receipt is missing lines. It should end with: " + wl[-1].strip())
    expect(gl[i].rstrip() == w, "Line " + str(i + 1) + " of the receipt should be:\n" + w + "\nYours:\n" + gl[i])
expect(len(gl) == len(wl), "The receipt has extra lines after Total.")
b.set_tip("18", "total")
expect(receipt(b).split("\n")[6].rstrip() == row("Tip 18% of total", b.tip()), "With a tip on the total, the label should be: Tip 18% of total")
b.set_tip_amount("$15")
expect(receipt(b).split("\n")[6].rstrip() == row("Tip", 1500), "With a fixed tip, the label should be just: Tip")
b.set_tip("20")
p = person_lines(b)
expect(isinstance(p, str), "person_lines should return a string.")
wantp = ["Ana: $39.95 (items $31.00, tax $2.75, tip $6.20)", "Ben: $32.87 (items $25.50, tax $2.27, tip $5.10)", "Cleo: $29.64 (items $23.00, tax $2.04, tip $4.60)"]
expect(p.split("\n") == wantp, "person_lines should be:\n" + "\n".join(wantp) + "\nYours:\n" + p)''',
    hints=[
        "Start with lines = [row(item.name, item.price) for item in bill.items], then append the Subtotal and Tax rows.",
        "Pick the tip label with if bill.tip_amount is not None / elif bill.tip_on == \"total\" / else, then append row(label, bill.tip()) and the Total row. return \"\\n\".join(lines)",
        "In person_lines, loop over bill.shares().items() and build f\"{person}: {fmt(share['total'])} (items {fmt(share['items'])}, tax {fmt(share['tax'])}, tip {fmt(share['tip'])})\"",
    ],
    solution=REPORT,
)

SAVING = r'''from bill import Bill


def to_dict(state):
    """The tab as plain data that json can save."""
    bill = state["bill"]
    return {
        "people": bill.people,
        "items": [{"name": i.name, "price": fmt(i.price), "shares": i.shares} for i in bill.items],
        "tax": bill.tax_rate,
        "tip": bill.tip_rate,
        "tip_on": bill.tip_on,
        "tip_amount": None if bill.tip_amount is None else fmt(bill.tip_amount),
        "paid": {person: fmt(cents) for person, cents in state["paid"].items()},
    }


def from_dict(data):
    """Rebuilds a tab from to_dict's data, checking it on the way in."""
    bill = Bill(data["people"])
    for item in data["items"]:
        bill.add(item["name"], item["price"], item["shares"])
    bill.set_tax(data["tax"])
    bill.set_tip(data["tip"], data["tip_on"])
    if data["tip_amount"] is not None:
        bill.set_tip_amount(data["tip_amount"])
    paid = {person: to_cents(amount) for person, amount in data["paid"].items()}
    return {"bill": bill, "paid": paid}
'''

lesson(
    id="T.17", title="Saving a tab", file="app.py", part="saving",
    body='''The app keeps its state in one dictionary: the bill, and who has paid what so far.

~~~
state = {"bill": None, "paid": {}}
~~~

To save a tab to a file, turn it into plain data that `json` understands: dictionaries, lists, text and numbers. A neat trick for money: save amounts as the text `fmt` makes, like `"$24.00"`. The file is easy to read, and loading it back goes through `to_cents` and `Bill.add`, so a file that was edited by hand gets the same checks as typed input.

~~~
import json
from money import fmt, to_cents

data = {"price": fmt(2400)}
text = json.dumps(data)
print(text)
print(to_cents(json.loads(text)["price"]))
~~~''',
    task='''Write `to_dict(state)` and `from_dict(data)`:

- `to_dict` returns `{"people", "items", "tax", "tip", "tip_on", "tip_amount", "paid"}`. Each item is `{"name", "price", "shares"}` with the price as `fmt` text. `tax` and `tip` are the bill's rate texts, `tip_amount` is `fmt` text or `None`, and `paid` maps names to `fmt` text.
- `from_dict` builds a new `Bill` from that data (using `add`, `set_tax`, `set_tip` and `set_tip_amount`) and returns a new state `{"bill": ..., "paid": ...}` with payments in cents.''',
    starter=r'''from bill import Bill


def to_dict(state):
    """The tab as plain data that json can save."""


def from_dict(data):
    """Rebuilds a tab from to_dict's data, checking it on the way in."""
''',
    test=r'''import json as _j
need("to_dict", "function"); need("from_dict", "function")
b = Bill(["Ana", "Ben", "Cleo"])
b.add("Pizza", "24.00")
b.add("Wings", "12", {"Ana": 2, "Ben": 1})
b.set_tax("8.875")
b.set_tip("18", "total")
st = {"bill": b, "paid": {"Ana": 5000}}
d = to_dict(st)
expect(isinstance(d, dict), "to_dict should return a dictionary.")
want = {"people": ["Ana", "Ben", "Cleo"], "items": [{"name": "Pizza", "price": "$24.00", "shares": {"Ana": 1, "Ben": 1, "Cleo": 1}}, {"name": "Wings", "price": "$12.00", "shares": {"Ana": 2, "Ben": 1}}], "tax": "8.875", "tip": "18", "tip_on": "total", "tip_amount": None, "paid": {"Ana": "$50.00"}}
for k in want:
    expect(k in d, "to_dict is missing the key " + repr(k) + ".")
    expect(d[k] == want[k], "to_dict()[" + repr(k) + "] should be " + show(want[k]) + ". Yours: " + show(d[k]))
try:
    text = _j.dumps(d)
except TypeError as e:
    raise CheckFail("json can't save what to_dict returns: " + str(e))
s2 = from_dict(_j.loads(text))
expect(isinstance(s2, dict) and isinstance(s2.get("bill"), Bill), "from_dict should return a state dict with a Bill under 'bill'.")
b2 = s2["bill"]
expect(b2.people == b.people and len(b2.items) == 2 and b2.total() == b.total() and b2.shares() == b.shares(), "The loaded bill should match the saved one: same people, items, tax, tip and shares.")
expect(s2.get("paid") == {"Ana": 5000}, "Payments should come back in cents: {'Ana': 5000}. Yours: " + show(s2.get("paid")))
b.set_tip_amount("$10")
d = to_dict({"bill": b, "paid": {}})
expect(d["tip_amount"] == "$10.00", "A fixed tip should be saved as '$10.00'.")
expect(from_dict(_j.loads(_j.dumps(d)))["bill"].tip() == 1000, "A fixed tip should load back as 1000 cents.")
d["items"][0]["price"] = "lots"
try:
    from_dict(d)
    raise CheckFail("from_dict should refuse an item with a bad price (it goes through add, which raises ValueError).")
except ValueError:
    pass''',
    hints=[
        "In to_dict, bill = state[\"bill\"], and the items are [{\"name\": i.name, \"price\": fmt(i.price), \"shares\": i.shares} for i in bill.items].",
        "tip_amount: None if bill.tip_amount is None else fmt(bill.tip_amount). paid: {person: fmt(cents) for person, cents in state[\"paid\"].items()}",
        "from_dict: bill = Bill(data[\"people\"]), add each item with bill.add(item[\"name\"], item[\"price\"], item[\"shares\"]), set tax and tip, then set_tip_amount when it isn't None. Payments come back with to_cents.",
    ],
    solution=SAVING,
)

HELP_TEXT = '''HELP = """Commands:
  people Ana Ben Cleo   start a new tab
  add Pizza 24.00       shared by everyone
  add Wine 30 Ana Cleo  shared by some
  add Wings 12 Ana:2 Ben  uneven shares
  tax 8.875             tax in percent
  tip 20                tip on the subtotal
  tip 20 total          tip on the total with tax
  tip $10               a fixed tip
  show                  the bill and every share
  even                  split the total evenly
  paid Ana 50           who paid how much
  settle                who pays whom
  save tab.json         save the tab
  load tab.json         open a saved tab
  quit                  stop"""
'''

COMMANDS_HEAD = r'''import json
from settle import settle

''' + HELP_TEXT + r'''

def run_command(state, line):
    """Runs one command on the state and returns the text to show. Raises ValueError for mistakes."""
    words = line.split()
    if not words:
        return ""
    command, args = words[0].lower(), words[1:]
    if command == "help":
        return HELP
    if command == "people":
        state["bill"] = Bill(args)
        state["paid"] = {}
        return "New tab: " + ", ".join(state["bill"].people)
'''

COMMANDS_LOAD = r'''    if command == "load":
        if len(args) != 1:
            raise ValueError("Load needs a file name, like: load tab.json")
        try:
            with open(args[0]) as f:
                data = json.load(f)
        except OSError:
            raise ValueError(f"Can't open {args[0]}")
        try:
            state.update(from_dict(data))
        except (KeyError, TypeError, AttributeError):
            raise ValueError(f"{args[0]} isn't a saved tab")
        return f"Loaded {args[0]}"
'''

COMMANDS_MID = r'''    bill = state["bill"]
    if bill is None:
        raise ValueError("Start a tab first, like: people Ana Ben")
    if command == "add":
        name, price, who = parse_add(args)
        item = bill.add(name, price, who)
        if who is None:
            whose = "everyone"
        else:
            whose = ", ".join(p if w == 1 else f"{p}:{w}" for p, w in item.shares.items())
        return f"Added {item.name} {fmt(item.price)} ({whose})"
    if command == "tax":
        if len(args) != 1:
            raise ValueError("Tax needs a rate, like: tax 8.875")
        bill.set_tax(args[0])
        return f"Tax {bill.tax_rate}%"
    if command == "tip":
        if not args or len(args) > 2:
            raise ValueError("Tip needs a percent, like: tip 20")
        if args[0].startswith("$"):
            bill.set_tip_amount(args[0])
            return f"Tip {fmt(bill.tip_amount)}"
        on = args[1].lower() if len(args) == 2 else "subtotal"
        bill.set_tip(args[0], on)
        if on == "total":
            return f"Tip {bill.tip_rate}% of the total with tax"
        return f"Tip {bill.tip_rate}% of the subtotal"
    if command == "show":
        return receipt(bill) + "\n\n" + person_lines(bill)
'''

COMMANDS_MORE = r'''    if command == "even":
        return "\n".join(f"{person}: {fmt(cents)}" for person, cents in bill.even().items())
    if command == "paid":
        if len(args) != 2:
            raise ValueError("Paid needs a name and an amount, like: paid Ana 50")
        person, amount = args
        if person not in bill.people:
            raise ValueError(f"{person} isn't on this tab")
        state["paid"][person] = state["paid"].get(person, 0) + to_cents(amount)
        return f"{person} paid {fmt(state['paid'][person])}"
    if command == "settle":
        if not state["paid"]:
            raise ValueError("Nobody has paid yet. Use: paid Ana 50")
        owed = {person: share["total"] for person, share in bill.shares().items()}
        payments = settle(owed, state["paid"])
        if not payments:
            return "Everyone is even."
        return "\n".join(f"{a} pays {b} {fmt(c)}" for a, b, c in payments)
    if command == "save":
        if len(args) != 1:
            raise ValueError("Save needs a file name, like: save tab.json")
        with open(args[0], "w") as f:
            json.dump(to_dict(state), f, indent=2)
        return f"Saved {args[0]}"
'''

COMMANDS_TAIL = r'''    raise ValueError(f"Unknown command: {command}. Type help to see the commands.")
'''

COMMANDS_1 = COMMANDS_HEAD + COMMANDS_MID + COMMANDS_TAIL
COMMANDS_2 = COMMANDS_HEAD + COMMANDS_LOAD + COMMANDS_MID + COMMANDS_MORE + COMMANDS_TAIL

lesson(
    id="T.18", title="Running commands", file="app.py", part="commands",
    body='''Now one function to run any command. `run_command(state, line)` takes the app's state and one line the person typed, changes the state, and **returns** the text to show. It doesn't print, and it doesn't catch errors: when something's wrong it raises `ValueError` with a message. Keeping printing and input out of it makes it easy to test, and the main loop (two lessons from now) is the only part that talks to the screen.

The first word is the command, and the rest are its arguments:

~~~
words = "tip 20 total".split()
command, args = words[0].lower(), words[1:]
print(command, args)
~~~

The starter handles `help` and `people`, which starts a new tab. Every other command needs a tab to exist first. This lesson adds the commands that build the bill: `add`, `tax`, `tip` and `show`. Try it with Run: the starter's "Try it" lines at the bottom run a few commands and print what they return. They're only for trying things out, so the next lesson asks you to take them out.''',
    task='''Finish `run_command` so it handles these, each returning the text shown:

- If there's no bill yet, any other command raises `ValueError("Start a tab first, like: people Ana Ben")`.
- `add ...`: use `parse_add` and `bill.add`. Return `Added Pizza $24.00 (everyone)`, or with names: `Added Wine $30.00 (Ana, Cleo)`, and `Ana:2` for parts above 1: `Added Wings $12.00 (Ana:2, Ben)`.
- `tax 8.875`: returns `Tax 8.875%`.
- `tip 20` returns `Tip 20% of the subtotal`, `tip 20 total` returns `Tip 20% of the total with tax`, and `tip $10` (starts with `$`) sets a fixed tip and returns `Tip $10.00`. Raise `ValueError` when there's no amount.
- `show`: the receipt, a blank line, then the person lines.
- Anything else: `ValueError("Unknown command: x. Type help to see the commands.")` with the command in place of x.''',
    starter=COMMANDS_HEAD + r'''    bill = state["bill"]
    # Check that there is a bill, then handle add, tax, tip and show here.

    raise ValueError(f"Unknown command: {command}. Type help to see the commands.")


# Try it: tap Run.
state = {"bill": None, "paid": {}}
for line in ["people Ana Ben Cleo", "add Pizza 24.00", "add Wine 30 Ana Cleo", "tax 8.875", "tip 20", "show"]:
    print(">", line)
    print(run_command(state, line))
''',
    test=r'''f = need("run_command", "function")
st = {"bill": None, "paid": {}}
def go(line):
    try:
        return f(st, line)
    except ValueError as e:
        raise CheckFail("run_command(state, " + repr(line) + ") raised ValueError: " + str(e))
def err(line, part=None):
    try:
        f(st, line)
    except ValueError as e:
        if part:
            expect(part in str(e), "The error for " + repr(line) + " should say: " + part + ". Yours: " + str(e))
        return
    raise CheckFail("run_command(state, " + repr(line) + ") should raise ValueError.")
err("add Pizza 24", "Start a tab first")
expect(go("people Ana Ben Cleo") == "New tab: Ana, Ben, Cleo", "people should still work.")
expect(go("") == "", "An empty line should return ''.")
for line, want in [("add Pizza 24.00", "Added Pizza $24.00 (everyone)"), ("add Wine 30 Ana Cleo", "Added Wine $30.00 (Ana, Cleo)"), ("add Fish tacos 13.50 Ben", "Added Fish tacos $13.50 (Ben)"), ("add Wings 12 Ana:2 Ben", "Added Wings $12.00 (Ana:2, Ben)"), ("tax 8.875", "Tax 8.875%"), ("tip 18 total", "Tip 18% of the total with tax"), ("tip $15", "Tip $15.00"), ("TIP 20", "Tip 20% of the subtotal")]:
    got = go(line)
    expect(got == want, repr(line) + " should return " + repr(want) + ". Yours: " + show(got))
b = st["bill"]
expect(len(b.items) == 4 and b.tax() == 706 and b.tip() == 1590, "The commands should change the bill: 4 items, tax 8.875%, tip 20%.")
got = go("show")
want = receipt(b) + "\n\n" + person_lines(b)
expect(got == want, "show should return the receipt, a blank line, then the person lines. Yours:\n" + show(got))
err("tip", "")
err("tax", "")
err("add Pizza")
err("add Soup 5 Zed")
err("dance", "Unknown command: dance")
expect(len(b.items) == 4, "A failed add shouldn't change the bill.")''',
    hints=[
        "After bill = state[\"bill\"]: if bill is None: raise ValueError(\"Start a tab first, like: people Ana Ben\")",
        "For add: name, price, who = parse_add(args); item = bill.add(name, price, who). whose is \"everyone\" when who is None, else \", \".join(p if w == 1 else f\"{p}:{w}\" for p, w in item.shares.items())",
        "For tip: if args[0].startswith(\"$\") use bill.set_tip_amount. Otherwise on = args[1].lower() if len(args) == 2 else \"subtotal\", then bill.set_tip(args[0], on). show returns receipt(bill) + \"\\n\\n\" + person_lines(bill).",
    ],
    solution=COMMANDS_1,
)

lesson(
    id="T.19", title="Paying and settling", file="app.py", part="commands",
    body='''Now the rest of the commands. `even` uses `bill.even()`. `paid Ana 50` records a payment; paying twice adds up, because people sometimes pay with cash and a card. `settle` uses `settle` from settle.py on everyone's shares and the payments. And `save` and `load` use `json` with your `to_dict` and `from_dict`.

Files need care. Opening a file that isn't there raises `FileNotFoundError`, which is a kind of `OSError`, and a file that isn't a saved tab can raise `KeyError` or `TypeError` deep inside `from_dict`. Turn those into `ValueError`s with a clear message, so the app reports them like any other mistake:

~~~
try:
    with open("no-such-file.json") as f:
        print(f.read())
except OSError as e:
    print("Can't open it:", type(e).__name__)
~~~

`load` has to work **before** there's a bill, so it goes above the "Start a tab first" check. The others go below it, before the final `raise`.''',
    task='''Add these to `run_command`:

- `load tab.json` (above the "Start a tab first" check): read the file with `json.load`, and replace the state's bill and payments with `from_dict` (`state.update(...)` does that). Return `Loaded tab.json`. Raise `ValueError` if the file can't be opened (`OSError`) or isn't a saved tab, with a message that names the file, like `Can't open tab.json`.
- `even`: one line per person, like `Ana: $34.16`.
- `paid Ana 50`: add to Ana's payments in `state["paid"]` and return `Ana paid $50.00` with her total so far. Raise `ValueError` for someone who isn't on the tab, with a message that names them, like `Zed isn't on this tab`.
- `settle`: raise `ValueError` if nobody has paid. Otherwise return one line per payment, like `Ben pays Ana $32.87`, or `Everyone is even.` when there are none.
- `save tab.json`: write `to_dict(state)` with `json.dump` and return `Saved tab.json`.

Also take out the "Try it" lines at the bottom.''',
    starter=COMMANDS_1,
    test=r'''f = need("run_command", "function")
import ast as _a
_extra = [n for n in _a.parse(src).body if not isinstance(n, (_a.FunctionDef, _a.ClassDef, _a.Import, _a.ImportFrom, _a.Assign))]
expect(not _extra, "Take out the Try it lines at the bottom (line " + str(_extra[0].lineno if _extra else 0) + "). In the finished app, this file should only define things; main() will run the commands.")
st = {"bill": None, "paid": {}}
def go(line):
    try:
        return f(st, line)
    except ValueError as e:
        raise CheckFail("run_command(state, " + repr(line) + ") raised ValueError: " + str(e))
def err(line, part=""):
    try:
        f(st, line)
    except ValueError as e:
        expect(part in str(e), "The error for " + repr(line) + " should mention " + repr(part) + ". Yours: " + str(e))
        return
    except Exception as e:
        raise CheckFail("run_command(state, " + repr(line) + ") raised " + type(e).__name__ + ". Turn it into a ValueError.")
    raise CheckFail("run_command(state, " + repr(line) + ") should raise ValueError.")
for line in ["people Ana Ben Cleo", "add Pizza 24.00", "add Wine 30 Ana Cleo", "add Fish tacos 13.50 Ben", "add Wings 12 Ana:2 Ben", "tax 8.875", "tip 20"]:
    go(line)
expect(go("even") == "Ana: $34.16\nBen: $34.15\nCleo: $34.15", "even should return:\nAna: $34.16\nBen: $34.15\nCleo: $34.15\nYours:\n" + show(f(st, "even")))
err("settle", "")
expect(go("paid Ana 60") == "Ana paid $60.00", "paid Ana 60 should return 'Ana paid $60.00'.")
expect(go("paid Ana 42.46") == "Ana paid $102.46", "Paying again should add up: 'Ana paid $102.46'.")
expect(st["paid"] == {"Ana": 10246}, "state['paid'] should hold cents: {'Ana': 10246}. Yours: " + show(st["paid"]))
err("paid Zed 5", "Zed")
err("paid Ana", "")
expect(go("settle") == "Ben pays Ana $32.87\nCleo pays Ana $29.64", "settle should return:\nBen pays Ana $32.87\nCleo pays Ana $29.64\nYours:\n" + show(f(st, "settle")))
expect(go("save check-tab.json") == "Saved check-tab.json", "save should return 'Saved check-tab.json'.")
saved_total = st["bill"].total()
st2 = {"bill": None, "paid": {}}
st = st2
expect(go("load check-tab.json") == "Loaded check-tab.json", "load should work before there's a bill, and return 'Loaded check-tab.json'.")
expect(st["bill"] is not None and st["bill"].total() == saved_total and st["paid"] == {"Ana": 10246}, "After load, the state should have the saved bill and payments.")
err("load nothing-here.json", "nothing-here.json")
with open("not-a-tab.json", "w") as _f:
    _f.write("[1, 2, 3]")
err("load not-a-tab.json", "not-a-tab.json")
go("people Ana Ben")
go("add Tea 4")
go("paid Ana 2")
go("paid Ben 2")
expect(go("settle") == "Everyone is even.", "When everyone paid their share, settle should return 'Everyone is even.'")''',
    hints=[
        "load: try: with open(args[0]) as f: data = json.load(f), except OSError: raise ValueError(...). Then try: state.update(from_dict(data)), except (KeyError, TypeError, AttributeError): raise ValueError(...).",
        "paid: person, amount = args, check person in bill.people, then state[\"paid\"][person] = state[\"paid\"].get(person, 0) + to_cents(amount).",
        "settle: owed = {person: share[\"total\"] for person, share in bill.shares().items()}, then payments = settle(owed, state[\"paid\"]) and one f\"{a} pays {b} {fmt(c)}\" line per payment.",
    ],
    solution=COMMANDS_2,
)

MAIN = r'''def main():
    state = {"bill": None, "paid": {}}
    print("Tab splitter. Type help to see the commands.")
    while True:
        try:
            line = input("> ")
        except EOFError:
            break
        if line.strip().lower() in ("quit", "exit"):
            break
        try:
            text = run_command(state, line)
        except ValueError as e:
            print(f"Error: {e}")
        else:
            if text:
                print(text)


if __name__ == "__main__":
    main()
'''

lesson(
    id="T.20", title="The app", file="app.py", part="main", boss=True,
    inputs=["people Ana Ben Cleo", "add Pizza 24.00", "add Wine 30 Ana Cleo", "add Fish tacos 13.50 Ben", "add Wings 12 Ana:2 Ben", "tax 8.875", "tip 20", "show", "paid Ana 102.46", "settle", "quit"],
    body='''Time to put it together. The main loop is the only code that reads input and prints. It reads a line, runs it, and prints the result, or `Error:` and the message when `run_command` raises `ValueError`. That's why every part of the back end raises `ValueError` with a readable message: one `except` here handles them all.

`try` / `except` / `else` runs the `else` part only when nothing went wrong:

~~~
for text in ["12", "twelve"]:
    try:
        n = int(text)
    except ValueError as e:
        print("Error:", e)
    else:
        print("Got", n)
~~~

In a real terminal, pressing Ctrl-D ends input, and `input()` raises `EOFError`. Catch it and stop cleanly, the same as `quit`. When the file ends with `if __name__ == "__main__": main()`, running `python app.py` starts the app, while tests can still import its functions.

The Input box has a whole dinner ready. Tap Run to use your app.''',
    task='''Write `main()`: print `Tab splitter. Type help to see the commands.`, then loop: read a line with `input("> ")`, stop on `quit` or `exit` (any capitals) or at `EOFError`, and otherwise print what `run_command` returns (skip empty results). When it raises `ValueError`, print `Error: ` and the message, and keep going. End the file with the `if __name__ == "__main__":` check that calls `main()`.''',
    starter=r'''def main():
    state = {"bill": None, "paid": {}}
    print("Tab splitter. Type help to see the commands.")
''',
    test=r'''need("main", "function")
expect("__main__" in src, "End the file with: if __name__ == \"__main__\": main()")
o = run(["people Ana Ben", "add Tea 4", "even", "quit", "show"])
want = "Tab splitter. Type help to see the commands.\nNew tab: Ana, Ben\nAdded Tea $4.00 (everyone)\nAna: $2.00\nBen: $2.00"
expect(o.strip() == want, "With the input people Ana Ben, add Tea 4, even, quit, show, the app should print:\n" + want + "\n\nYours:\n" + o.strip())
o = run(["people Ana Ben", "dance", "add Tea", "", "EXIT"])
lines_ = o.strip().split("\n")
def _said(line):
    _st = {"bill": None, "paid": {}}
    run_command(_st, "people Ana Ben")
    try:
        run_command(_st, line)
    except ValueError as e:
        return "Error: " + str(e)
    return "(no error)"
_want = [_said("dance"), _said("add Tea")]
expect(lines_[2:] == _want, "Mistakes should print Error: and the message from run_command, then keep going. With people Ana Ben, dance, add Tea, an empty line and EXIT, the app should print these after the first two lines:\n" + "\n".join(_want) + "\nYours:\n" + o.strip())
o = run(["people Ana"])
expect(o.strip().endswith("New tab: Ana"), "When the input runs out (EOFError), the app should stop without an error.")
o = run(["people Ana Ben Cleo", "add Pizza 24.00", "add Wine 30 Ana Cleo", "add Fish tacos 13.50 Ben", "add Wings 12 Ana:2 Ben", "tax 8.875", "tip 20", "paid Ana 102.46", "settle", "quit"])
expect(o.strip().endswith("Ben pays Ana $32.87\nCleo pays Ana $29.64"), "A whole dinner should end with:\nBen pays Ana $32.87\nCleo pays Ana $29.64")''',
    hints=[
        "Inside while True: put line = input(\"> \") in a try, and break on except EOFError.",
        "if line.strip().lower() in (\"quit\", \"exit\"): break",
        "try: text = run_command(state, line), except ValueError as e: print(f\"Error: {e}\"), else: if text: print(text). Then at the very bottom, not indented: if __name__ == \"__main__\": main()",
    ],
    solution=MAIN,
)

# ---------------------------------------------------------------- test_tab.py

TESTS_HEAD = r'''import unittest
from money import to_cents, fmt, percent_of, allocate
from bill import Bill
from settle import settle


class TestMoney(unittest.TestCase):
    def test_to_cents(self):
        self.assertEqual(to_cents("12.34"), 1234)
        self.assertEqual(to_cents("$1,250"), 125000)
        self.assertEqual(to_cents("2.675"), 268)

    def test_to_cents_rejects_bad_text(self):
        with self.assertRaises(ValueError):
            to_cents("pizza")

    def test_fmt(self):
        self.assertEqual(fmt(123456), "$1,234.56")
        self.assertEqual(fmt(5), "$0.05")

    def test_percent_of(self):
        self.assertEqual(percent_of(4550, "8.875"), 404)
        self.assertEqual(percent_of(50, 25), 13)

    def test_allocate_adds_up(self):
        self.assertEqual(allocate(1000, [1, 1, 1]), [334, 333, 333])
        self.assertEqual(allocate(100, [1, 2]), [33, 67])
        self.assertEqual(sum(allocate(10001, [3, 5, 7])), 10001)
'''

TESTS_BILL = r'''

class TestBill(unittest.TestCase):
    def make_bill(self):
        bill = Bill(["Ana", "Ben", "Cleo"])
        bill.add("Pizza", "24.00")
        bill.add("Wine", "30", ["Ana", "Cleo"])
        bill.add("Wings", "12", {"Ana": 2, "Ben": 1})
        bill.set_tax("8.875")
        bill.set_tip("20")
        return bill

    def test_total(self):
        bill = self.make_bill()
        self.assertEqual(bill.subtotal(), 6600)
        self.assertEqual(bill.total(), 6600 + 586 + 1320)

    def test_shares_add_up(self):
        bill = self.make_bill()
        shares = bill.shares()
        self.assertEqual(sum(s["total"] for s in shares.values()), bill.total())
        self.assertEqual(shares["Ana"]["items"], 800 + 1500 + 800)

    def test_tax_follows_what_you_ordered(self):
        shares = self.make_bill().shares()
        self.assertEqual(shares["Ana"]["tax"], 275)
        self.assertEqual(shares["Ben"]["tax"], 107)

    def test_settle(self):
        payments = settle({"Ana": 3000, "Ben": 2000}, {"Ana": 5000})
        self.assertEqual(payments, [("Ben", "Ana", 2000)])
'''

TESTS_BILL_STUB = r'''

class TestBill(unittest.TestCase):
    def make_bill(self):
        bill = Bill(["Ana", "Ben", "Cleo"])
        bill.add("Pizza", "24.00")
        bill.add("Wine", "30", ["Ana", "Cleo"])
        bill.add("Wings", "12", {"Ana": 2, "Ben": 1})
        bill.set_tax("8.875")
        bill.set_tip("20")
        return bill
'''

TESTS_MAIN = r'''

if __name__ == "__main__":
    unittest.main()
'''

TESTS_1 = TESTS_HEAD + TESTS_MAIN
TESTS_2 = TESTS_HEAD + TESTS_BILL + TESTS_MAIN

MUTANTS_SETUP = r'''import unittest as _u, io as _io, sys as _sys
def _cases():
    return [v for v in list(ns.values()) if isinstance(v, type) and issubclass(v, _u.TestCase) and v.__module__ == "__main__"]
def _passes():
    suite = _u.TestSuite()
    for c in _cases():
        suite.addTests(_u.defaultTestLoader.loadTestsFromTestCase(c))
    r = _u.TextTestRunner(stream=_io.StringIO(), verbosity=0).run(suite)
    return r.wasSuccessful(), r.testsRun
def _swap(module, name, value):
    """Puts value in place of module.name, both in the module and in the test file."""
    m = _sys.modules[module]
    old = (getattr(m, name), ns.get(name, None), name in ns)
    setattr(m, name, value)
    if name in ns:
        ns[name] = value
    return old
def _unswap(module, name, old):
    setattr(_sys.modules[module], name, old[0])
    if old[2]:
        ns[name] = old[1]
def _caught(module, name, value):
    old = _swap(module, name, value)
    try:
        ok, _n = _passes()
    except Exception:
        ok = False
    finally:
        _unswap(module, name, old)
    return not ok
'''

lesson(
    id="T.21", title="Testing the money math", file="test_tab.py", part="tests",
    body='''Money code deserves tests: small checks you can re-run after every change, so a fix in one place can't quietly break another. The last file, **test_tab.py**, uses `unittest` to test the back end. (If `unittest` is new to you, lesson 12.6 of the Learn Python chapters covers it.)

A good test pins down the tricky cases, the ones a broken version would get wrong: a half cent that has to round up, cents that need a leading zero, a cent left over in a split.

~~~
import unittest
from money import fmt

class TestFmt(unittest.TestCase):
    def test_small(self):
        self.assertEqual(fmt(5), "$0.05")

suite = unittest.defaultTestLoader.loadTestsFromTestCase(TestFmt)
unittest.TextTestRunner(verbosity=2).run(suite)
~~~

The file ends with `unittest.main()` under the `__name__` check, which finds and runs every test in the file. On your computer, `python -m unittest` in the project folder finds every file named `test_*.py` and runs it. Here, tap Run to run your tests. The check also runs your tests against **broken** versions of money.py, and they should catch each one.''',
    task='''Write a `TestCase` class `TestMoney` with tests for `to_cents`, `fmt`, `percent_of` and `allocate`. Your tests should pass on your money.py, and fail on four broken versions: a `to_cents` that goes through `float`, a `fmt` that doesn't pad the cents, a `percent_of` that rounds down, and an `allocate` that drops the leftover cents. Keep the `unittest.main()` lines at the bottom.''',
    starter=r'''import unittest
from money import to_cents, fmt, percent_of, allocate
from bill import Bill
from settle import settle


class TestMoney(unittest.TestCase):
    def test_fmt(self):
        self.assertEqual(fmt(123456), "$1,234.56")


if __name__ == "__main__":
    unittest.main()
''',
    test=MUTANTS_SETUP + r'''expect("TestMoney" in ns and isinstance(ns["TestMoney"], type) and issubclass(ns["TestMoney"], _u.TestCase), "Make a class TestMoney(unittest.TestCase).")
expect("unittest.main()" in src and "__main__" in src, "Keep the unittest.main() lines at the bottom of the file.")
ok, n = _passes()
expect(n >= 4, "Write at least 4 test methods (each named test_something). You have " + str(n) + ".")
expect(ok, "Your tests should all pass on your money.py. Tap Run to see which one fails.")
from decimal import Decimal as _D
import math as _m
missed = []
def _float_cents(text):
    return int(round(float(str(text).replace("$", "").replace(",", "")), 2) * 100)
if not _caught("money", "to_cents", _float_cents):
    missed.append("to_cents through float (try to_cents('2.675'), which should be 268)")
if not _caught("money", "fmt", lambda c: ("-" if c < 0 else "") + "$" + f"{abs(c) // 100:,}" + "." + str(abs(c) % 100)):
    missed.append("fmt without padding (try fmt(5), which should be '$0.05')")
if not _caught("money", "percent_of", lambda c, r: int(_D(c) * _D(str(r).strip().rstrip("%")) / 100)):
    missed.append("percent_of rounding down (try percent_of(50, 25), which should be 13)")
if not _caught("money", "allocate", lambda t, w: [t * x // sum(w) for x in w]):
    missed.append("allocate dropping leftover cents (try allocate(1000, [1, 1, 1]))")
expect(not missed, "Your tests didn't catch: " + "; ".join(missed) + ".")''',
    hints=[
        "Each test is a method: def test_to_cents(self): self.assertEqual(to_cents(\"2.675\"), 268)",
        "Test the tricky cases: fmt(5) is \"$0.05\" and percent_of(50, 25) is 13.",
        "For allocate: self.assertEqual(allocate(1000, [1, 1, 1]), [334, 333, 333])",
    ],
    solution=TESTS_1,
)

lesson(
    id="T.22", title="Testing the bill, and shipping it", file="test_tab.py", part="tests", boss=True, ship=True,
    stub=TESTS_BILL_STUB,
    stubIf="class TestBill",
    body='''The last tests cover the bill and settling up. The most valuable test in the whole project checks the rule from the start: **the shares add up to the total**. If that ever breaks, someone pays the wrong amount.

A helper method like `make_bill` builds the same bill for several tests. It doesn't start with `test`, so unittest doesn't run it as a test on its own.

**Putting it on GitHub.** When this check passes, your app is finished. Tap **Files** at the top of the editor, then **Download .zip** (or **Share** on a phone, and save it to Files). The zip has a folder with your five files, a README and a .gitignore. Then either:

- On github.com, make a new repository, choose **Add file**, then **Upload files**, and add the files from the folder (unzip it first: on an iPhone, tap the zip in the Files app).
- Or, on a computer with git: unzip it, open a terminal in the folder, and run `git init`, `git add .`, `git commit -m "Tab splitter"`, then follow the commands GitHub shows for pushing an existing repository.

Anyone with Python 3 can then run it with `python app.py` and test it with `python -m unittest`.

Next, **A web page** builds a second front end for the same back end: a page with buttons that runs on your phone and on GitHub Pages. After that, **Make it yours** shows how to change the app by adding a new feature through every file.''',
    task='''Add a `TestCase` class `TestBill` (started for you, above the `unittest.main()` lines) with at least 3 tests. Test that the shares add up to the total, that tax follows what each person ordered, and that `settle` gives the right payments. The check runs your tests against a bill that splits tax evenly, a bill whose total forgets the tip, and a `settle` that loses track of payments.''',
    starter=TESTS_HEAD + TESTS_BILL_STUB + TESTS_MAIN,
    test=MUTANTS_SETUP + r'''expect("TestBill" in ns and isinstance(ns["TestBill"], type) and issubclass(ns["TestBill"], _u.TestCase), "Make a class TestBill(unittest.TestCase).")
expect("unittest.main()" in src and "__main__" in src, "Keep the unittest.main() lines at the bottom of the file.")
expect(src.index("class TestBill") < src.index("__main__"), "Put class TestBill above the if __name__ == \"__main__\": lines.")
bill_tests = [n for n in dir(ns["TestBill"]) if n.startswith("test")]
expect(len(bill_tests) >= 3, "Write at least 3 test methods in TestBill. You have " + str(len(bill_tests)) + ".")
ok, n = _passes()
expect(ok, "Your tests should all pass on your project. Tap Run to see which one fails.")
_Bill = _sys.modules["bill"].Bill
missed = []
def _try_method(name, fake):
    old = getattr(_Bill, name)
    setattr(_Bill, name, fake)
    try:
        ok, _n = _passes()
    except Exception:
        ok = False
    finally:
        setattr(_Bill, name, old)
    return not ok
_real_shares = _Bill.shares
def _even_tax(self):
    s = _real_shares(self)
    taxes = _sys.modules["money"].split_evenly(self.tax(), len(self.people))
    for p, t in zip(self.people, taxes):
        s[p]["total"] += t - s[p]["tax"]
        s[p]["tax"] = t
    return s
if not _try_method("shares", _even_tax):
    missed.append("a bill that splits tax evenly instead of by what people ordered")
if not _try_method("total", lambda self: self.subtotal() + self.tax()):
    missed.append("a total that forgets the tip")
_real_settle = _sys.modules["settle"].settle
if not _caught("settle", "settle", lambda owed, paid: [(a, b, c // 2) for a, b, c in _real_settle(owed, paid)]):
    missed.append("a settle that only asks for half of each payment")
expect(not missed, "Your tests didn't catch: " + "; ".join(missed) + ".")''',
    hints=[
        "def test_shares_add_up(self): bill = self.make_bill(), then self.assertEqual(sum(s[\"total\"] for s in bill.shares().values()), bill.total())",
        "Ana's items are $31.00 and Ben's $12.00 of the $66.00, so of the $5.86 tax Ana pays 275 cents and Ben 107: self.assertEqual(shares[\"Ana\"][\"tax\"], 275). Also check bill.total() is 6600 + 586 + 1320.",
        "def test_settle(self): self.assertEqual(settle({\"Ana\": 3000, \"Ben\": 2000}, {\"Ana\": 5000}), [(\"Ben\", \"Ana\", 2000)])",
    ],
    solution=TESTS_2,
)


# ---------------------------------------------------------------- Make it yours (extra lessons)

def _sub(text, old, new):
    assert old in text, old
    return text.replace(old, new, 1)

BILL_6 = BILL_5
BILL_6 = _sub(BILL_6, '''        self.tip_amount = None

    def add(''', '''        self.tip_amount = None
        self.service_rate = "0"

    def add(''')
BILL_6 = _sub(BILL_6, '''    def total(self):
        return self.subtotal() + self.tax() + self.tip()
''', '''    def total(self):
        return self.subtotal() + self.tax() + self.tip() + self.service()
''')
BILL_6 = _sub(BILL_6, '''            tip = self.spread(self.tip(), food)
        result = {}
        for person, f, t, p in zip(self.people, food, tax, tip):
            result[person] = {"items": f, "tax": t, "tip": p, "total": f + t + p}
        return result
''', '''            tip = self.spread(self.tip(), food)
        service = self.spread(self.service(), food)
        result = {}
        for person, f, t, p, s in zip(self.people, food, tax, tip, service):
            result[person] = {"items": f, "tax": t, "tip": p, "service": s, "total": f + t + p + s}
        return result
''')
BILL_6 += r'''
    def set_service(self, rate):
        """Sets a service charge in percent of the subtotal, like "18"."""
        percent_of(0, rate)
        self.service_rate = str(rate).strip().rstrip("%").strip()

    def service(self):
        """The service charge in cents."""
        return percent_of(self.subtotal(), self.service_rate)
'''
BILL_6_STUB = r'''
    def set_service(self, rate):
        """Sets a service charge in percent of the subtotal, like "18"."""

    def service(self):
        """The service charge in cents."""
'''

lesson(
    id="T.23", title="Plan a change: a service charge", file="bill.py", part="bill", extra=True, section="Make it yours",
    stub=BILL_6_STUB, stubIf="def set_service",
    body='''The app works, and it's yours. These last lessons show how to **change** it, which is most of what programmers do. You'll add one real feature from start to finish, and see that a feature usually touches every layer of a program.

Many restaurants add a **service charge** for big groups, often 18% of the food. To add one, ask where a service charge matters:

- **The back end (bill.py):** store the rate, work out the amount, add it to the total, and split it fairly.
- **The receipt (app.py):** show it as its own line.
- **Saving (app.py):** keep it in saved tabs, and still load old tabs that don't have it.
- **A command (app.py):** `service 18` to set it.
- **The tests (test_tab.py):** pin it down so it can't break later.

That's one lesson each, starting with the back end. Rules differ from place to place: some charge tax on a service charge, and some don't. This version doesn't, which is a choice you could change later. When you edit code that already works, change one thing, then run the checks. The old behavior should still work exactly as before when the service charge is 0.''',
    task='''Add a service charge to `Bill`:

- In `__init__`, start `self.service_rate = "0"`.
- `set_service(rate)` checks the rate and stores it like `set_tax` does. `service()` is that percent of the subtotal, in cents. (Both are stubbed at the bottom.)
- Change `total()` to include `service()`.
- Change `shares()` to split the service charge by each person's items, give every person a `"service"` amount, and include it in their `"total"`.''',
    starter=BILL_5 + BILL_6_STUB,
    test=r'''B = need("Bill", "class")
b = B(["Ana", "Ben", "Cleo"])
expect(str(getattr(b, "service_rate", None)) == "0", "A new bill should start with self.service_rate = \"0\" (in __init__).")
b.add("Pizza", "24.00")
b.add("Wine", "30", ["Ana", "Cleo"])
b.add("Fish tacos", "13.50", ["Ben"])
b.add("Wings", "12", {"Ana": 2, "Ben": 1})
b.set_tax("8.875")
b.set_tip("20")
expect(b.service() == 0 and b.total() == 10246, "With no service charge, service() should be 0 and the total still 10246.")
s0 = b.shares()
expect(all(v.get("service") == 0 for v in s0.values()), "With no service charge, everyone's 'service' should be 0.")
expect([s0[p]["total"] for p in b.people] == [3995, 3287, 2964], "With no service charge, the shares shouldn't change.")
b.set_service("18%")
expect(str(b.service_rate) == "18", "set_service('18%') should store '18'.")
expect(b.service() == 1431, "service() should be 18% of 7950 = 1431. Yours: " + show(b.service()))
expect(b.total() == 10246 + 1431, "total() should include the service charge: 11677. Yours: " + show(b.total()))
s = b.shares()
want = allocate(1431, [3100, 2550, 2300])
expect([s[p].get("service") for p in b.people] == want, "Split the service charge by items: " + show(want) + ". Yours: " + show([s[p].get("service") for p in b.people]))
expect(sum(v["total"] for v in s.values()) == b.total(), "Everyone's totals should still add up to the bill's total.")
expect(b.tax() == 706 and b.tip() == 1590, "The service charge shouldn't change the tax or the tip.")
try:
    b.set_service("-5")
    raise CheckFail("set_service('-5') should raise ValueError.")
except ValueError:
    pass''',
    hints=[
        "In __init__, add self.service_rate = \"0\" next to the tip settings. set_service is like set_tax, and service() is percent_of(self.subtotal(), self.service_rate).",
        "total(): return self.subtotal() + self.tax() + self.tip() + self.service()",
        "In shares(): service = self.spread(self.service(), food), then zip it in with the others and add \"service\": s, and s to the total.",
    ],
    solution=BILL_6,
)

REPORT_2 = _sub(REPORT, '''    lines.append(row(f"Tax {bill.tax_rate}%", bill.tax()))
''', '''    lines.append(row(f"Tax {bill.tax_rate}%", bill.tax()))
    if bill.service():
        lines.append(row(f"Service {bill.service_rate}%", bill.service()))
''')
REPORT_2 = _sub(REPORT_2, '''    lines = []
    for person, share in bill.shares().items():
        lines.append(f"{person}: {fmt(share['total'])} (items {fmt(share['items'])}, tax {fmt(share['tax'])}, tip {fmt(share['tip'])})")
    return "\\n".join(lines)''', '''    lines = []
    for person, share in bill.shares().items():
        extra = f", service {fmt(share['service'])}" if bill.service() else ""
        lines.append(f"{person}: {fmt(share['total'])} (items {fmt(share['items'])}, tax {fmt(share['tax'])}, tip {fmt(share['tip'])}{extra})")
    return "\\n".join(lines)''')

lesson(
    id="T.24", title="Show it on the receipt", file="app.py", part="report", extra=True,
    body='''The back end knows about the service charge, so now the person using the app should see it. Your `receipt` and `person_lines` from earlier get a small change each.

Only show the line when there is a service charge. Most bills won't have one, and an empty "Service 0%" line is noise. A conditional expression keeps that short:

~~~
from money import fmt

service = 0
extra = f", service {fmt(service)}" if service else ""
print("Ana: $39.95 (items $31.00" + extra + ")")
service = 558
extra = f", service {fmt(service)}" if service else ""
print("Ana: $45.53 (items $31.00" + extra + ")")
~~~

0 counts as False in an `if`, so `if bill.service():` is true only when there's something to show.

The web page from **A web page** gets its total from the same `Bill`, so its total already includes the service charge. To show it as its own line there too, add a row to `rows` in `summary` in web.py, the same way. The check here only looks at app.py.''',
    task='''Change your report functions in **app.py**:

- `receipt`: right after the tax line, add a `Service 18%` row (with the bill's rate) when `bill.service()` isn't 0.
- `person_lines`: when there's a service charge, end each person's details with `, service $5.58`, like `Ana: $45.53 (items $31.00, tax $2.75, tip $6.20, service $5.58)`.

Bills without a service charge should look exactly as before.''',
    starter=REPORT,
    test=r'''from bill import Bill as _B
need("receipt", "function"); need("person_lines", "function")
b = _B(["Ana", "Ben", "Cleo"])
b.add("Pizza", "24.00")
b.add("Wine", "30", ["Ana", "Cleo"])
b.add("Fish tacos", "13.50", ["Ben"])
b.add("Wings", "12", {"Ana": 2, "Ben": 1})
b.set_tax("8.875")
b.set_tip("20")
plain = receipt(b).split("\n")
expect(len(plain) == 8 and "Service" not in receipt(b), "Without a service charge, the receipt should look exactly as before, with no Service line.")
expect("service" not in person_lines(b), "Without a service charge, person_lines should look exactly as before.")
b.set_service("18")
lines_ = receipt(b).split("\n")
expect(len(lines_) == 9, "With a service charge, the receipt should have one more line.")
expect(lines_[6].rstrip() == row("Service 18%", 1431), "Right after the tax line, the receipt should show:\n" + row("Service 18%", 1431) + "\nYours:\n" + lines_[6])
expect(lines_[8].rstrip() == row("Total", 11677), "The Total line should include the service charge:\n" + row("Total", 11677))
p = person_lines(b).split("\n")
want = ["Ana: $45.53 (items $31.00, tax $2.75, tip $6.20, service $5.58)", "Ben: $37.46 (items $25.50, tax $2.27, tip $5.10, service $4.59)", "Cleo: $33.78 (items $23.00, tax $2.04, tip $4.60, service $4.14)"]
expect(p == want, "person_lines should be:\n" + "\n".join(want) + "\nYours:\n" + "\n".join(p))''',
    hints=[
        "In receipt, after the Tax line: if bill.service(): lines.append(row(f\"Service {bill.service_rate}%\", bill.service()))",
        "In person_lines, make extra = f\", service {fmt(share['service'])}\" if bill.service() else \"\" inside the loop.",
        "Then put {extra} right before the closing bracket: ...tip {fmt(share['tip'])}{extra})",
    ],
    solution=REPORT_2,
)

SAVING_2 = _sub(SAVING, '''        "tip_amount": None if bill.tip_amount is None else fmt(bill.tip_amount),
''', '''        "tip_amount": None if bill.tip_amount is None else fmt(bill.tip_amount),
        "service": bill.service_rate,
''')
SAVING_2 = _sub(SAVING_2, '''        bill.set_tip_amount(data["tip_amount"])
''', '''        bill.set_tip_amount(data["tip_amount"])
    bill.set_service(data.get("service", "0"))
''')

lesson(
    id="T.25", title="Old files, new features", file="app.py", part="saving", extra=True,
    body='''Saved tabs need the service charge too, or it would vanish after `save` and `load`. But there's a catch every real app runs into: tabs saved **before** this feature existed don't have it. Loading them must still work.

`dict.get(key, default)` gives the default when a key is missing, instead of raising `KeyError`:

~~~
old = {"tax": "8.875"}
new = {"tax": "8.875", "service": "18"}
print(old.get("service", "0"))
print(new.get("service", "0"))
~~~

This is called staying **backward compatible**: new versions of a program can still read what old versions wrote. Here a missing service charge simply means there wasn't one.''',
    task='''Change `to_dict` to save the bill's service rate under `"service"`, and `from_dict` to set it with `set_service`. A saved tab without a `"service"` key should load with no service charge.''',
    starter=SAVING,
    test=r'''import json as _j
need("to_dict", "function"); need("from_dict", "function")
b = Bill(["Ana", "Ben"])
b.add("Pizza", "24.00")
b.set_tax("8.875")
b.set_service("18")
d = to_dict({"bill": b, "paid": {}})
expect(d.get("service") == "18", "to_dict should save the service rate: 'service': '18'. Yours: " + show(d.get("service")))
s2 = from_dict(_j.loads(_j.dumps(d)))
expect(str(s2["bill"].service_rate) == "18" and s2["bill"].total() == b.total(), "Loading should bring the service charge back.")
del d["service"]
try:
    s3 = from_dict(d)
except KeyError:
    raise CheckFail("A tab saved before service charges existed has no 'service' key. Use data.get(\"service\", \"0\") so it still loads.")
expect(s3["bill"].service() == 0, "An old tab without 'service' should load with no service charge.")
expect(to_dict({"bill": Bill(["Ana"]), "paid": {}}).get("service") == "0", "A bill with no service charge should save 'service': '0'.")''',
    hints=[
        "In to_dict, add \"service\": bill.service_rate to the dictionary.",
        "In from_dict, after the tip, call bill.set_service(...).",
        "bill.set_service(data.get(\"service\", \"0\"))",
    ],
    solution=SAVING_2,
)

COMMANDS_3 = _sub(COMMANDS_2, '''  tip $10               a fixed tip
''', '''  tip $10               a fixed tip
  service 18            a service charge in percent
''')
COMMANDS_3 = _sub(COMMANDS_3, '''    if command == "show":''', '''    if command == "service":
        if len(args) != 1:
            raise ValueError("Service needs a rate, like: service 18")
        bill.set_service(args[0])
        return f"Service charge {bill.service_rate}%"
    if command == "show":''')

lesson(
    id="T.26", title="A new command", file="app.py", part="commands", extra=True,
    body='''Last piece of the app: a way to set it. Adding a command to `run_command` follows the same shape as `tax`: check the arguments, call the back end, and return a short confirmation.

Don't forget the help text. A command nobody knows about might as well not exist. The help lines line up at the same column, so pad your new line the same way:

~~~
print("  tax 8.875             tax in percent")
print("  service 18            a service charge in percent")
~~~

After this, every layer knows about service charges. To try the whole feature, open lesson T.20 again, add `service 18` to its Input above `show`, and tap Run.''',
    task='''Add a `service 18` command to `run_command`: set the bill's service charge and return `Service charge 18%`. Raise `ValueError` when there isn't exactly one argument. Add a line for it to `HELP`, right after the `tip $10` line.''',
    starter=COMMANDS_2,
    test=r'''f = need("run_command", "function")
expect("service" in HELP, "Add a line about the service command to HELP.")
hl_ = HELP.split("\n")
expect(any(l.strip().startswith("service") for l in hl_), "The HELP line should start with the command, like: service 18            a service charge in percent")
st = {"bill": None, "paid": {}}
for line in ["people Ana Ben Cleo", "add Pizza 24.00", "add Wine 30 Ana Cleo", "add Fish tacos 13.50 Ben", "add Wings 12 Ana:2 Ben", "tax 8.875", "tip 20"]:
    f(st, line)
r = f(st, "service 18")
expect(r == "Service charge 18%", "service 18 should return 'Service charge 18%'. Yours: " + show(r))
expect(st["bill"].service() == 1431, "The command should set the bill's service charge.")
expect("Service 18%" in f(st, "show"), "show should now include the Service line.")
expect(f(st, "service 18%") == "Service charge 18%", "service 18% should work too.")
for bad in ["service", "service 18 20", "service lots"]:
    try:
        f(st, bad)
        raise CheckFail(repr(bad) + " should raise ValueError.")
    except ValueError:
        pass
expect(f(st, "tax 7") == "Tax 7%", "The other commands should still work.")''',
    hints=[
        "Copy the shape of the tax command: if command == \"service\":, then check len(args) != 1.",
        "bill.set_service(args[0]), then return f\"Service charge {bill.service_rate}%\"",
        "In HELP, add the line \"  service 18            a service charge in percent\" after the tip $10 line.",
    ],
    solution=COMMANDS_3,
)

TESTS_SERVICE_STUB = r'''

class TestService(unittest.TestCase):
    def test_service_charge(self):
        bill = Bill(["Ana", "Ben"])
        bill.add("Steak", "30")
        bill.add("Salad", "10", ["Ben"])
        bill.set_service("18")
'''

TESTS_SERVICE = r'''

class TestService(unittest.TestCase):
    def make_bill(self):
        bill = Bill(["Ana", "Ben"])
        bill.add("Steak", "30", ["Ana"])
        bill.add("Salad", "10", ["Ben"])
        bill.set_tax("10")
        bill.set_service("18")
        return bill

    def test_service_charge(self):
        bill = self.make_bill()
        self.assertEqual(bill.service(), 720)
        self.assertEqual(bill.total(), 4000 + 400 + 720)

    def test_service_split_by_items(self):
        shares = self.make_bill().shares()
        self.assertEqual(shares["Ana"]["service"], 540)
        self.assertEqual(shares["Ben"]["service"], 180)

    def test_no_service_by_default(self):
        bill = Bill(["Ana"])
        bill.add("Tea", "4")
        self.assertEqual(bill.total(), 400)
'''

TESTS_3 = TESTS_HEAD + TESTS_BILL + TESTS_SERVICE + TESTS_MAIN

lesson(
    id="T.27", title="Lock it in with tests", file="test_tab.py", part="tests", extra=True, ship=True, boss=True,
    stub=TESTS_SERVICE_STUB, stubIf="class TestService",
    body='''The feature is done, so finish the way a careful programmer does: with tests that would catch it breaking. Pick numbers you can check by hand. A $30 steak for Ana and a $10 salad for Ben with an 18% service charge is $7.20, split $5.40 and $1.80.

Also test that the **old** behavior didn't change: a bill with no service charge should total exactly what it did before. Tests like that are called **regression tests**, and they're how you change code without fear.

**Your own ideas.** You now know the pattern: back end, display, saving, command, tests. The exported README lists more ideas to try in your own copy, like a coupon, a different currency, removing an item, or names that ignore capital letters. Export the project again from **Files** to get your new version, and push it to your GitHub repository as a new commit.''',
    task='''Add a `TestCase` class `TestService` (started for you, above the `unittest.main()` lines) with at least 2 tests. Check the service charge amount, that it's in the total, how it's split, and that a bill without one is unchanged. The check runs your tests against a total that forgets the service charge, a service charge on the total with tax instead of the subtotal, and a split that gives it all to the first person.''',
    starter=TESTS_2.replace(TESTS_MAIN, "") + TESTS_SERVICE_STUB + TESTS_MAIN,
    test=MUTANTS_SETUP + r'''expect("TestService" in ns and isinstance(ns["TestService"], type) and issubclass(ns["TestService"], _u.TestCase), "Make a class TestService(unittest.TestCase).")
expect("unittest.main()" in src and "__main__" in src, "Keep the unittest.main() lines at the bottom of the file.")
expect(src.index("class TestService") < src.index("__main__"), "Put class TestService above the if __name__ == \"__main__\": lines.")
names = [n for n in dir(ns["TestService"]) if n.startswith("test")]
expect(len(names) >= 2, "Write at least 2 test methods in TestService. You have " + str(len(names)) + ".")
ok, n = _passes()
expect(ok, "Your tests should all pass on your project. Tap Run to see which one fails.")
_Bill = _sys.modules["bill"].Bill
_pct = _sys.modules["money"].percent_of
missed = []
def _try_method(name, fake):
    old = getattr(_Bill, name)
    setattr(_Bill, name, fake)
    try:
        ok, _n = _passes()
    except Exception:
        ok = False
    finally:
        setattr(_Bill, name, old)
    return not ok
if not _try_method("total", lambda self: self.subtotal() + self.tax() + self.tip()):
    missed.append("a total that forgets the service charge")
if not _try_method("service", lambda self: _pct(self.subtotal() + self.tax(), self.service_rate)):
    missed.append("a service charge on the total with tax instead of the subtotal (set a tax rate in your test bill)")
_real = _Bill.shares
def _first_pays(self):
    s = _real(self)
    total = sum(v.get("service", 0) for v in s.values())
    for i, p in enumerate(self.people):
        new = total if i == 0 else 0
        s[p]["total"] += new - s[p].get("service", 0)
        s[p]["service"] = new
    return s
if not _try_method("shares", _first_pays):
    missed.append("a split that gives the whole service charge to the first person")
expect(not missed, "Your tests didn't catch: " + "; ".join(missed) + ".")''',
    hints=[
        "A helper make_bill with a tax rate helps: bill.set_tax(\"10\") and bill.set_service(\"18\") on a $30 + $10 bill.",
        "self.assertEqual(bill.service(), 720) and self.assertEqual(bill.total(), 4000 + 400 + 720)",
        "If Ana had the $30 steak and Ben the $10 salad: self.assertEqual(shares[\"Ana\"][\"service\"], 540) and the same for Ben with 180.",
    ],
    solution=TESTS_3,
)


# ---------------------------------------------------------------- Make it yours: a coupon

BILL_7 = BILL_6
BILL_7 = _sub(BILL_7, '''        self.service_rate = "0"
''', '''        self.service_rate = "0"
        self.coupon_amount = 0
''')
BILL_7 = _sub(BILL_7, '''    def tax(self):
        return percent_of(self.subtotal(), self.tax_rate)
''', '''    def tax(self):
        return percent_of(self.subtotal() - self.coupon(), self.tax_rate)
''')
BILL_7 = _sub(BILL_7, '''        return self.subtotal() + self.tax() + self.tip() + self.service()
''', '''        return self.subtotal() - self.coupon() + self.tax() + self.tip() + self.service()
''')
BILL_7 = _sub(BILL_7, '''        tax = self.spread(self.tax(), food)
''', '''        coupon = self.spread(self.coupon(), food)
        tax = self.spread(self.tax(), [f - c for f, c in zip(food, coupon)])
''')
BILL_7 = _sub(BILL_7, '''        for person, f, t, p, s in zip(self.people, food, tax, tip, service):
            result[person] = {"items": f, "tax": t, "tip": p, "service": s, "total": f + t + p + s}
''', '''        for person, f, c, t, p, s in zip(self.people, food, coupon, tax, tip, service):
            result[person] = {"items": f, "coupon": c, "tax": t, "tip": p, "service": s, "total": f - c + t + p + s}
''')
BILL_7 += r'''
    def set_coupon(self, amount):
        """Sets a coupon: an amount off the food, before tax, like "$5"."""
        self.coupon_amount = to_cents(amount)

    def coupon(self):
        """The coupon in cents. It can't take off more than the food costs."""
        return min(self.coupon_amount, self.subtotal())
'''
BILL_7_STUB = r'''
    def set_coupon(self, amount):
        """Sets a coupon: an amount off the food, before tax, like "$5"."""

    def coupon(self):
        """The coupon in cents. It can't take off more than the food costs."""
'''

COUPON_BILL_TEST = r'''B = need("Bill", "class")
def make():
    b = B(["Ana", "Ben"])
    b.add("Steak", "30", ["Ana"])
    b.add("Salad", "10", ["Ben"])
    b.set_tax("10")
    b.set_tip("20")
    return b
b = make()
expect(getattr(b, "coupon_amount", None) == 0, "A new bill should start with self.coupon_amount = 0 (in __init__).")
expect(b.coupon() == 0 and b.tax() == 400 and b.total() == 5200, "With no coupon, nothing should change: tax 400, total 5200.")
expect(all(v.get("coupon") == 0 for v in b.shares().values()), "With no coupon, everyone's 'coupon' should be 0.")
b.set_coupon("$8")
expect(b.coupon_amount == 800 and b.coupon() == 800, "set_coupon('$8') should store 800 cents, and coupon() should be 800.")
expect(b.tax() == 320, "Tax comes after the coupon: 10% of $40.00 - $8.00 = 320. Yours: " + show(b.tax()))
expect(b.tip() == 800, "The tip stays on the food before the coupon: 20% of $40.00 = 800. Yours: " + show(b.tip()))
expect(b.total() == 4000 - 800 + 320 + 800, "total() should be 4000 - 800 + 320 + 800 = 4320. Yours: " + show(b.total()))
s = b.shares()
expect([s[p].get("coupon") for p in b.people] == [600, 200], "Split the coupon by items: Ana 600, Ben 200. Yours: " + show([s[p].get("coupon") for p in b.people]))
expect([s[p]["tax"] for p in b.people] == [240, 80], "Split the tax by items after the coupon (2400 and 800): Ana 240, Ben 80. Yours: " + show([s[p]["tax"] for p in b.people]))
expect([s[p]["total"] for p in b.people] == [3000 - 600 + 240 + 600, 1000 - 200 + 80 + 200], "Each total should be items - coupon + tax + tip + service: Ana 3240, Ben 1080. Yours: " + show([s[p]["total"] for p in b.people]))
b.set_coupon("$50")
expect(b.coupon() == 4000 and b.tax() == 0, "A $50 coupon on $40 of food should only take off 4000, leaving no tax.")
expect(b.total() == 800 and sum(v["total"] for v in b.shares().values()) == 800, "With the food free, only the tip is left: 800, and the shares should still add up.")
b.set_service("18")
b.set_coupon("$5")
expect(sum(v["total"] for v in b.shares().values()) == b.total(), "With a coupon and a service charge, the shares should still add up to the total.")
try:
    b.set_coupon("lots")
    raise CheckFail("set_coupon('lots') should raise ValueError.")
except ValueError:
    pass'''

lesson(
    id="T.28", title="A coupon", file="bill.py", part="bill", extra=True, section="A coupon",
    stub=BILL_7_STUB, stubIf="def set_coupon",
    body='''Next feature: a coupon, like "$8 off". It touches the same layers as the service charge: the bill, the receipt, saving, a command and tests. This time you know the pattern, so the lessons are shorter.

The interesting part is the rules, and they're worth deciding on purpose:

- **Tax comes after the coupon.** In most places a store's own coupon lowers the price you pay tax on, so tax is worked out on the food minus the coupon.
- **The tip stays on the full price.** The server did the same work, so the usual etiquette is to tip on what the food cost before the discount.
- **A coupon can't go below zero.** A $50 coupon on $40 of food takes off $40, not $50. `min()` does that in one step.

~~~
food, coupon = 4000, 5000
print(min(coupon, food))
~~~

The coupon is split among the people by what they ordered, like the tax. Each person's tax then follows what they ordered **after** their part of the coupon.''',
    task='''Add a coupon to `Bill`:

- In `__init__`, start `self.coupon_amount = 0`. `set_coupon(amount)` stores it in cents (use `to_cents`), and `coupon()` returns it, but never more than `subtotal()`. (Both are stubbed at the bottom.)
- `tax()` is the tax rate of the subtotal minus the coupon. The tip doesn't change.
- `total()` takes off the coupon.
- In `shares()`, split the coupon by items, split the tax by items minus each person's coupon, give each person a `"coupon"` amount, and take it off their `"total"`.''',
    starter=BILL_6 + BILL_7_STUB,
    test=COUPON_BILL_TEST,
    hints=[
        "coupon(): return min(self.coupon_amount, self.subtotal()). tax(): percent_of(self.subtotal() - self.coupon(), self.tax_rate)",
        "total(): self.subtotal() - self.coupon() + self.tax() + self.tip() + self.service()",
        "In shares(): coupon = self.spread(self.coupon(), food), then tax = self.spread(self.tax(), [f - c for f, c in zip(food, coupon)]). Zip coupon in too, and use f - c + t + p + s for the total.",
    ],
    solution=BILL_7,
)

REPORT_3 = _sub(REPORT_2, '''    lines.append(row("Subtotal", bill.subtotal()))
''', '''    lines.append(row("Subtotal", bill.subtotal()))
    if bill.coupon():
        lines.append(row("Coupon", -bill.coupon()))
''')
REPORT_3 = _sub(REPORT_3, '''        extra = f", service {fmt(share['service'])}" if bill.service() else ""
''', '''        extra = ""
        if bill.coupon():
            extra += f", coupon {fmt(-share['coupon'])}"
        if bill.service():
            extra += f", service {fmt(share['service'])}"
''')

lesson(
    id="T.29", title="The coupon on the receipt", file="app.py", part="report", extra=True,
    body='''A discount reads best as a negative amount, and `fmt` already handles those:

~~~
from money import fmt

print(fmt(-800))
~~~

The coupon line goes right under the subtotal, where people expect it on a receipt. Now a person's details can have two optional parts, the coupon and the service charge, so build the extra text up one piece at a time with `+=`.''',
    task='''Change your report functions:

- `receipt`: right after the `Subtotal` line, add a `Coupon` row with the coupon as a negative amount (like `-$8.00`) when `bill.coupon()` isn't 0.
- `person_lines`: when there's a coupon, add `, coupon -$6.00` after the tip, before any service charge: `Ana: $32.40 (items $30.00, tax $2.40, tip $6.00, coupon -$6.00)`.

Bills without a coupon should look exactly as before.''',
    starter=REPORT_2,
    test=r'''from bill import Bill as _B
need("receipt", "function"); need("person_lines", "function")
b = _B(["Ana", "Ben"])
b.add("Steak", "30", ["Ana"])
b.add("Salad", "10", ["Ben"])
b.set_tax("10")
b.set_tip("20")
plain_r, plain_p = receipt(b), person_lines(b)
expect("Coupon" not in plain_r and "coupon" not in plain_p, "Without a coupon, the receipt and person lines should look exactly as before.")
b.set_coupon("$8")
r = receipt(b).split("\n")
expect(len(r) == 7, "With a coupon, the receipt should have one more line. Yours:\n" + "\n".join(r))
expect(r[3].rstrip() == row("Coupon", -800), "Right after Subtotal, the receipt should show:\n" + row("Coupon", -800) + "\nYours:\n" + r[3])
expect(r[-1].rstrip() == row("Total", 4320), "The Total should include the coupon:\n" + row("Total", 4320))
p = person_lines(b).split("\n")
want = ["Ana: $32.40 (items $30.00, tax $2.40, tip $6.00, coupon -$6.00)", "Ben: $10.80 (items $10.00, tax $0.80, tip $2.00, coupon -$2.00)"]
expect(p == want, "person_lines should be:\n" + "\n".join(want) + "\nYours:\n" + "\n".join(p))
b.set_service("10")
p = person_lines(b).split("\n")
expect(p[0] == "Ana: $35.40 (items $30.00, tax $2.40, tip $6.00, coupon -$6.00, service $3.00)", "With both, the coupon comes before the service charge:\nAna: $35.40 (items $30.00, tax $2.40, tip $6.00, coupon -$6.00, service $3.00)\nYours:\n" + p[0])''',
    hints=[
        "In receipt, after the Subtotal line: if bill.coupon(): lines.append(row(\"Coupon\", -bill.coupon()))",
        "In person_lines, start with extra = \"\", then if bill.coupon(): extra += f\", coupon {fmt(-share['coupon'])}\"",
        "Then if bill.service(): extra += f\", service {fmt(share['service'])}\", and keep {extra} at the end of the line.",
    ],
    solution=REPORT_3,
)

SAVING_3 = _sub(SAVING_2, '''        "service": bill.service_rate,
''', '''        "service": bill.service_rate,
        "coupon": fmt(bill.coupon_amount),
''')
SAVING_3 = _sub(SAVING_3, '''    bill.set_service(data.get("service", "0"))
''', '''    bill.set_service(data.get("service", "0"))
    bill.set_coupon(data.get("coupon", "0"))
''')

lesson(
    id="T.30", title="Saving the coupon", file="app.py", part="saving", extra=True,
    body='''Same as the service charge: save the coupon, and make sure older saved tabs without one still load. Save the amount the person typed (`coupon_amount`), not the capped `coupon()`. If they add more food after loading, a big coupon should still apply in full.

~~~
data = {"tax": "8.875"}
print(data.get("coupon", "0"))
~~~''',
    task='''Change `to_dict` to save the coupon under `"coupon"` as `fmt` text of `bill.coupon_amount`, and `from_dict` to set it with `set_coupon`. A tab saved without a coupon should still load.''',
    starter=SAVING_2,
    test=r'''import json as _j
need("to_dict", "function"); need("from_dict", "function")
b = Bill(["Ana", "Ben"])
b.add("Tea", "4")
b.set_coupon("$10")
d = to_dict({"bill": b, "paid": {}})
expect(d.get("coupon") == "$10.00", "to_dict should save the coupon the person typed: 'coupon': '$10.00'. Yours: " + show(d.get("coupon")))
b2 = from_dict(_j.loads(_j.dumps(d)))["bill"]
expect(b2.coupon_amount == 1000, "Loading should bring back the full coupon, 1000 cents.")
b2.add("Cake", "20")
expect(b2.coupon() == 1000, "After loading, adding more food should let the full coupon apply.")
del d["coupon"]
try:
    b3 = from_dict(d)["bill"]
except KeyError:
    raise CheckFail("A tab saved before coupons existed has no 'coupon' key. Use data.get(\"coupon\", \"0\").")
expect(b3.coupon() == 0, "An old tab should load with no coupon.")
expect("service" in to_dict({"bill": b, "paid": {}}), "Keep saving the service charge too.")''',
    hints=[
        "In to_dict, add \"coupon\": fmt(bill.coupon_amount).",
        "In from_dict, after the service charge, call bill.set_coupon(...).",
        "bill.set_coupon(data.get(\"coupon\", \"0\"))",
    ],
    solution=SAVING_3,
)

COMMANDS_4 = _sub(COMMANDS_3, '''  service 18            a service charge in percent
''', '''  service 18            a service charge in percent
  coupon $8             an amount off before tax
''')
COMMANDS_4 = _sub(COMMANDS_4, '''    if command == "show":''', '''    if command == "coupon":
        if len(args) != 1:
            raise ValueError("Coupon needs an amount, like: coupon $8")
        bill.set_coupon(args[0])
        return f"Coupon {fmt(bill.coupon_amount)} off"
    if command == "show":''')

lesson(
    id="T.31", title="A coupon command", file="app.py", part="commands", extra=True,
    body='''The `coupon` command follows the same shape as `service`. `coupon 0` takes a coupon off again, with no extra code, because a coupon of 0 cents changes nothing.

Add it to `HELP` as well, lined up with the other lines.''',
    task='''Add a `coupon $8` command: set the bill's coupon and return `Coupon $8.00 off`. Raise `ValueError` when there isn't exactly one argument. Add `  coupon $8             an amount off before tax` to `HELP` after the service line.''',
    starter=COMMANDS_3,
    test=r'''f = need("run_command", "function")
expect(any(l.strip().startswith("coupon") for l in HELP.split("\n")), "Add a HELP line that starts with coupon.")
st = {"bill": None, "paid": {}}
for line in ["people Ana Ben", "add Steak 30 Ana", "add Salad 10 Ben", "tax 10", "tip 20"]:
    f(st, line)
r = f(st, "coupon $8")
expect(r == "Coupon $8.00 off", "coupon $8 should return 'Coupon $8.00 off'. Yours: " + show(r))
expect(st["bill"].total() == 4320, "The coupon should change the total to 4320.")
expect("Coupon" in f(st, "show"), "show should now include the Coupon line.")
expect(f(st, "coupon 0") == "Coupon $0.00 off" and st["bill"].coupon() == 0, "coupon 0 should take the coupon off.")
for bad in ["coupon", "coupon 5 6", "coupon free"]:
    try:
        f(st, bad)
        raise CheckFail(repr(bad) + " should raise ValueError.")
    except ValueError:
        pass
expect(f(st, "service 18") == "Service charge 18%", "The service command should still work.")''',
    hints=[
        "Copy the service command: if command == \"coupon\":, then check len(args) != 1.",
        "bill.set_coupon(args[0]), then return f\"Coupon {fmt(bill.coupon_amount)} off\"",
        "In HELP, add \"  coupon $8             an amount off before tax\" after the service line.",
    ],
    solution=COMMANDS_4,
)

TESTS_COUPON_STUB = r'''

class TestCoupon(unittest.TestCase):
    def make_bill(self):
        bill = Bill(["Ana", "Ben"])
        bill.add("Steak", "30", ["Ana"])
        bill.add("Salad", "10", ["Ben"])
        bill.set_tax("10")
        bill.set_tip("20")
        bill.set_coupon("$8")
        return bill
'''
TESTS_COUPON = TESTS_COUPON_STUB + r'''
    def test_tax_after_coupon(self):
        self.assertEqual(self.make_bill().tax(), 320)

    def test_tip_before_coupon(self):
        self.assertEqual(self.make_bill().tip(), 800)

    def test_total(self):
        self.assertEqual(self.make_bill().total(), 4000 - 800 + 320 + 800)

    def test_coupon_split_by_items(self):
        shares = self.make_bill().shares()
        self.assertEqual(shares["Ana"]["coupon"], 600)
        self.assertEqual(shares["Ben"]["coupon"], 200)

    def test_coupon_cannot_go_below_zero(self):
        bill = self.make_bill()
        bill.set_coupon("$50")
        self.assertEqual(bill.coupon(), 4000)
'''
TESTS_4 = TESTS_3.replace(TESTS_MAIN, "") + TESTS_COUPON + TESTS_MAIN

MUTANT_METHOD = r'''
_Bill = _sys.modules["bill"].Bill
_pct = _sys.modules["money"].percent_of
missed = []
def _try_method(name, fake):
    old = getattr(_Bill, name)
    setattr(_Bill, name, fake)
    try:
        ok, _n = _passes()
    except Exception:
        ok = False
    finally:
        setattr(_Bill, name, old)
    return not ok
'''

lesson(
    id="T.32", title="Testing the coupon", file="test_tab.py", part="tests", extra=True, boss=True, ship=True,
    stub=TESTS_COUPON_STUB, stubIf="class TestCoupon",
    body='''The coupon rules are exactly the kind of thing that breaks quietly. Someone "simplifies" the tax to use the full subtotal, and nobody notices for months. Tests that state the rules stop that.

A $30 steak for Ana, a $10 salad for Ben, 10% tax, a 20% tip and an $8 coupon: the tax is 10% of $32.00 = $3.20, the tip is 20% of $40.00 = $8.00, and the total is $43.20. The starter's `make_bill` builds that bill for you.''',
    task='''Add a `TestCase` class `TestCoupon` (started for you) with at least 3 tests. The check runs them against a tax on the full subtotal, a tip after the coupon, a coupon that can take off more than the food, and a coupon split evenly instead of by items.''',
    starter=TESTS_3.replace(TESTS_MAIN, "") + TESTS_COUPON_STUB + TESTS_MAIN,
    test=MUTANTS_SETUP + r'''expect("TestCoupon" in ns and isinstance(ns["TestCoupon"], type) and issubclass(ns["TestCoupon"], _u.TestCase), "Make a class TestCoupon(unittest.TestCase).")
expect(src.index("class TestCoupon") < src.index("__main__"), "Put class TestCoupon above the if __name__ == \"__main__\": lines.")
names = [n for n in dir(ns["TestCoupon"]) if n.startswith("test")]
expect(len(names) >= 3, "Write at least 3 test methods in TestCoupon. You have " + str(len(names)) + ".")
ok, n = _passes()
expect(ok, "Your tests should all pass on your project. Tap Run to see which one fails.")
''' + MUTANT_METHOD + r'''if not _try_method("tax", lambda self: _pct(self.subtotal(), self.tax_rate)):
    missed.append("tax on the full subtotal, ignoring the coupon")
_real_tip = _Bill.tip
def _tip_after(self):
    if self.tip_amount is not None:
        return self.tip_amount
    return _pct(self.subtotal() - self.coupon(), self.tip_rate)
if not _try_method("tip", _tip_after):
    missed.append("a tip worked out after the coupon")
if not _try_method("coupon", lambda self: self.coupon_amount):
    missed.append("a coupon that can take off more than the food costs")
_real_shares = _Bill.shares
def _even_coupon(self):
    s = _real_shares(self)
    parts = _sys.modules["money"].split_evenly(self.coupon(), len(self.people))
    for p, c in zip(self.people, parts):
        s[p]["total"] += s[p].get("coupon", 0) - c
        s[p]["coupon"] = c
    return s
if not _try_method("shares", _even_coupon):
    missed.append("a coupon split evenly instead of by what people ordered")
expect(not missed, "Your tests didn't catch: " + "; ".join(missed) + ".")''',
    hints=[
        "def test_tax_after_coupon(self): self.assertEqual(self.make_bill().tax(), 320). The tip should be 800.",
        "For the cap: bill.set_coupon(\"$50\") on the same bill, then self.assertEqual(bill.coupon(), 4000).",
        "For the split: shares = self.make_bill().shares(), then Ana's coupon is 600 and Ben's is 200.",
    ],
    solution=TESTS_4,
)

# ---------------------------------------------------------------- Make it yours: other currencies

TO_CENTS_3 = r'''import re
from decimal import Decimal, InvalidOperation, ROUND_HALF_UP

CENT = Decimal("0.01")
CURRENCIES = "$€£"


def to_cents(text):
    """Turns money text like "12.34", "$1,250", "€7" or "7" into whole cents: 1234."""
    cleaned = str(text).strip()
    for symbol in CURRENCIES:
        cleaned = cleaned.replace(symbol, "")
    cleaned = cleaned.strip()
    if "," in cleaned and not re.fullmatch(r"\d{1,3}(,\d{3})+(\.\d*)?", cleaned):
        raise ValueError(f"Use commas only between thousands, and a dot for cents: {text!r}")
    cleaned = cleaned.replace(",", "")
    try:
        amount = Decimal(cleaned)
    except InvalidOperation:
        raise ValueError(f"Not an amount of money: {text!r}")
    if not amount.is_finite():
        raise ValueError(f"Not an amount of money: {text!r}")
    if amount < 0:
        raise ValueError(f"Amounts can't be negative: {text!r}")
    return int(amount.quantize(CENT, rounding=ROUND_HALF_UP) * 100)
'''

lesson(
    id="T.33", title="Reading other currencies", file="money.py", part="to_cents", extra=True, section="Other currencies",
    body=r'''Last feature: euros and pounds. Back to the very first file. The math doesn't change at all, because cents are cents. Only reading and showing money does.

Reading first. `to_cents` should accept `€12.50` and `£12.50`. But there's a trap: in much of Europe people write twelve and a half euros as **12,50**, with a comma for the cents. Your `to_cents` removes commas, so it would read that as 1250 euros. A tab splitter that quietly charges 100 times too much is worse than one that refuses.

The safe rule: a comma is only allowed between groups of three digits, like `1,250.00`. Anything else is a mistake to report. A **regular expression** describes that pattern, and `re.fullmatch` checks that the whole text fits it:

~~~
import re

pattern = r"\d{1,3}(,\d{3})+(\.\d*)?"
for text in ["1,250.00", "12,345,678", "12,50", "1,2345"]:
    print(text, bool(re.fullmatch(pattern, text)))
~~~

`\d{1,3}` is one to three digits, `(,\d{3})+` is one or more groups of a comma and three digits, and `(\.\d*)?` is an optional dot and cents.''',
    task='''Change `to_cents`:

- Add `CURRENCIES = "$€£"` under `CENT`, and remove every one of those symbols, not just `$`. `to_cents("€12.50")` and `to_cents("£ 12.50")` are `1250`.
- Text with a comma that isn't a thousands separator, like `"12,50"`, raises `ValueError` with a message saying to use a dot for cents. `"1,250.50"` still works. (Add `import re` at the top.)''',
    starter=TO_CENTS_2,
    test=r'''f = need("to_cents", "function")
expect(ns.get("CURRENCIES") == "$€£", "Add CURRENCIES = \"$€£\" under CENT.")
def good(text, want):
    try:
        got = f(text)
    except Exception as e:
        raise CheckFail("to_cents(" + repr(text) + ") raised " + type(e).__name__ + ": " + str(e))
    expect(got == want, "to_cents(" + repr(text) + ") should be " + str(want) + ", not " + show(got) + ".")
for text, want in [("€12.50", 1250), ("£ 12.50", 1250), ("$12.50", 1250), ("12.50", 1250), ("1,250.50", 125050), ("€1,234,567", 123456700), ("7", 700), (7, 700), ("2.675", 268)]:
    good(text, want)
for text in ["12,50", "1,2345", ",5", "12,", "abc", "-5", "NaN"]:
    try:
        f(text)
        raise CheckFail("to_cents(" + repr(text) + ") should raise ValueError.")
    except ValueError as e:
        if text == "12,50":
            expect("dot" in str(e), "For '12,50', say to use a dot for cents. Yours: " + str(e))''',
    hints=[
        "cleaned = str(text).strip(), then for symbol in CURRENCIES: cleaned = cleaned.replace(symbol, \"\"), then strip again.",
        "if \",\" in cleaned and not re.fullmatch(r\"\\d{1,3}(,\\d{3})+(\\.\\d*)?\", cleaned): raise ValueError(...)",
        "Only after that check, remove the commas with cleaned.replace(\",\", \"\") and carry on as before.",
    ],
    solution=TO_CENTS_3,
)

FMT_2 = r'''SYMBOL = "$"


def set_currency(symbol):
    """Chooses the symbol fmt shows: one of CURRENCIES."""
    global SYMBOL
    if symbol not in list(CURRENCIES):
        raise ValueError(f"Pick one of {', '.join(CURRENCIES)}")
    SYMBOL = symbol


def currency():
    """The symbol fmt shows now."""
    return SYMBOL


def fmt(cents):
    """Shows cents as money: 123456 -> "$1,234.56"."""
    sign = "-" if cents < 0 else ""
    dollars, rest = divmod(abs(cents), 100)
    return f"{sign}{SYMBOL}{dollars:,}.{rest:02d}"
'''

lesson(
    id="T.34", title="Showing other currencies", file="money.py", part="fmt", extra=True,
    body='''Now showing money. Every part of the app shows amounts through `fmt`, which is why this change is small: one setting in money.py, and the receipt, the shares, settling up and saving all follow.

The setting is a **module-level variable**, `SYMBOL`. A function that changes it needs `global`, or Python makes a new local variable instead:

~~~
SYMBOL = "$"

def set_currency(symbol):
    global SYMBOL
    SYMBOL = symbol

set_currency("€")
print(SYMBOL)
~~~

There's a catch for other files. `from money import SYMBOL` copies the value at import time, so it wouldn't see a later change. That's why money.py also gets a small function, `currency()`, that returns the current symbol whenever it's called.

Different countries also write amounts differently, like `12,50 €` in Germany. This version keeps one style, `€12.50`, so what it shows is always something `to_cents` can read back.''',
    task='''Above `fmt`, add `SYMBOL = "$"`, `set_currency(symbol)` (set `SYMBOL`, or raise `ValueError` if the symbol isn't one of `CURRENCIES`) and `currency()` (return `SYMBOL`). Change `fmt` to use `SYMBOL` instead of `$`. After `set_currency("€")`, `fmt(123456)` is `€1,234.56`.''',
    starter=FMT,
    test=r'''need("fmt", "function"); need("set_currency", "function"); need("currency", "function")
expect(ns.get("SYMBOL") == "$", "Start with SYMBOL = \"$\".")
expect(fmt(123456) == "$1,234.56" and fmt(-5) == "-$0.05", "With the default currency, fmt should work exactly as before.")
set_currency("€")
expect(ns["SYMBOL"] == "€", "set_currency('€') should change SYMBOL. Did you write global SYMBOL inside it?")
expect(currency() == "€", "currency() should return the current symbol.")
expect(fmt(123456) == "€1,234.56", "After set_currency('€'), fmt(123456) should be €1,234.56. Yours: " + show(fmt(123456)))
expect(fmt(-320) == "-€3.20", "fmt(-320) should be -€3.20. Yours: " + show(fmt(-320)))
expect(to_cents(fmt(123456)) == 123456, "What fmt shows should read back with to_cents.")
set_currency("£")
expect(fmt(5) == "£0.05", "set_currency('£') then fmt(5) should be £0.05.")
for bad in ["X", "", "$€", "USD"]:
    try:
        set_currency(bad)
        raise CheckFail("set_currency(" + repr(bad) + ") should raise ValueError.")
    except ValueError:
        pass
set_currency("$")
expect(fmt(100) == "$1.00", "set_currency('$') should switch back.")''',
    hints=[
        "SYMBOL = \"$\" goes above the functions. In set_currency, the first line is global SYMBOL.",
        "if symbol not in list(CURRENCIES): raise ValueError(...). list() makes sure \"\" or \"$€\" don't count.",
        "In fmt, replace the $ in the f-string with {SYMBOL}: f\"{sign}{SYMBOL}{dollars:,}.{rest:02d}\"",
    ],
    solution=FMT_2,
)

COMMANDS_5 = _sub(COMMANDS_4, '''import json
from settle import settle
''', '''import json
from settle import settle
from money import CURRENCIES, set_currency, currency
''')
COMMANDS_5 = _sub(COMMANDS_5, '''  coupon $8             an amount off before tax
''', '''  coupon $8             an amount off before tax
  currency €            show € or £ instead of $
''')
COMMANDS_5 = _sub(COMMANDS_5, '''        if args[0].startswith("$"):''', '''        if args[0].startswith(tuple(CURRENCIES)):''')
COMMANDS_5 = _sub(COMMANDS_5, '''    if command == "load":''', '''    if command == "currency":
        if len(args) != 1:
            raise ValueError("Currency needs a symbol, like: currency €")
        set_currency(args[0])
        return f"Currency {currency()}"
    if command == "load":''')

lesson(
    id="T.35", title="A currency command", file="app.py", part="commands", extra=True,
    body='''The `currency` command doesn't need a tab, so like `load` it goes above the "Start a tab first" check.

One more place assumes dollars: `tip $10` means a fixed tip because it starts with `$`. With euros, `tip €10` should mean the same. `str.startswith` accepts a tuple, and matches if the text starts with any of them:

~~~
CURRENCIES = "$€£"
for text in ["$10", "€10", "20"]:
    print(text, text.startswith(tuple(CURRENCIES)))
~~~

`CURRENCIES` never changes, so importing it with `from money import CURRENCIES` is fine. For the current symbol, use `currency()`.

On a phone, type € by holding down the $ key on the keyboard.''',
    task='''In **app.py**'s commands part:

- Add `from money import CURRENCIES, set_currency, currency` at the top.
- Add a `currency €` command above the "Start a tab first" check: call `set_currency` and return `Currency €`. Raise `ValueError` without exactly one argument.
- Make `tip` treat an amount starting with any of `CURRENCIES` as a fixed tip.
- Add `  currency €            show € or £ instead of $` to `HELP` after the coupon line.''',
    starter=COMMANDS_4,
    test=r'''f = need("run_command", "function")
import sys as _sys
_m = _sys.modules["money"]
expect(any(l.strip().startswith("currency") for l in HELP.split("\n")), "Add a HELP line that starts with currency.")
st = {"bill": None, "paid": {}}
try:
    r = f(st, "currency €")
except ValueError as e:
    raise CheckFail("currency € should work before there's a tab. It raised: " + str(e))
expect(r == "Currency €", "currency € should return 'Currency €'. Yours: " + show(r))
expect(_m.currency() == "€", "The command should call set_currency.")
for line in ["people Ana Ben", "add Pizza €24", "tax 10"]:
    f(st, line)
expect(f(st, "tip €5") == "Tip €5.00", "tip €5 should be a fixed tip: 'Tip €5.00'. Yours: " + show(f(st, "tip €5")))
expect(st["bill"].tip() == 500, "tip €5 should set a fixed tip of 500 cents.")
expect("€31.40" in f(st, "show"), "show should use € now, with a total of €31.40.")
expect(f(st, "tip £3") == "Tip €3.00", "tip £3 should also be a fixed tip (shown in the current currency).")
expect(f(st, "tip 20") == "Tip 20% of the subtotal", "tip 20 should still be a percentage.")
for bad in ["currency", "currency X", "currency $ €"]:
    try:
        f(st, bad)
        raise CheckFail(repr(bad) + " should raise ValueError.")
    except ValueError:
        pass
expect(f(st, "currency $") == "Currency $", "currency $ should switch back.")''',
    hints=[
        "Put if command == \"currency\": right after the people command, before load.",
        "set_currency(args[0]), then return f\"Currency {currency()}\"",
        "In tip, change args[0].startswith(\"$\") to args[0].startswith(tuple(CURRENCIES)).",
    ],
    solution=COMMANDS_5,
)

SAVING_4 = _sub(SAVING_3, '''from bill import Bill
''', '''from bill import Bill
from money import set_currency, currency
''')
SAVING_4 = _sub(SAVING_4, '''    return {
        "people": bill.people,''', '''    return {
        "currency": currency(),
        "people": bill.people,''')
SAVING_4 = _sub(SAVING_4, '''    bill = Bill(data["people"])
''', '''    set_currency(data.get("currency", "$"))
    bill = Bill(data["people"])
''')

lesson(
    id="T.36", title="Saving the currency", file="app.py", part="saving", extra=True,
    body='''A tab saved in euros should open in euros. Save `currency()` with the tab, and set it again first thing when loading, so the amounts saved as text like `€24.00` are read in the right currency.

Older tabs have no `"currency"` key. They were all in dollars, so that's the default:

~~~
print({"tax": "10"}.get("currency", "$"))
~~~''',
    task='''Change `to_dict` to save `currency()` under `"currency"`, and `from_dict` to call `set_currency` with it before building the bill, using `"$"` when it's missing. Import `set_currency` and `currency` from money.''',
    starter=SAVING_3,
    test=r'''import json as _j, sys as _sys
need("to_dict", "function"); need("from_dict", "function")
_m = _sys.modules["money"]
_m.set_currency("€")
b = Bill(["Ana", "Ben"])
b.add("Pizza", "€24")
d = to_dict({"bill": b, "paid": {"Ana": 2400}})
expect(d.get("currency") == "€", "to_dict should save the currency: 'currency': '€'. Yours: " + show(d.get("currency")))
expect(d["items"][0]["price"] == "€24.00", "Prices are saved with fmt, so they should show €24.00 now.")
text = _j.dumps(d)
_m.set_currency("$")
s2 = from_dict(_j.loads(text))
expect(_m.currency() == "€", "Loading a euro tab should switch the currency to €.")
expect(s2["bill"].total() == 2400 and s2["paid"] == {"Ana": 2400}, "The loaded tab should have the same amounts.")
del d["currency"]
_m.set_currency("€")
d["items"][0]["price"] = "$24.00"
d["paid"] = {"Ana": "$24.00"}
from_dict(d)
expect(_m.currency() == "$", "An old tab without 'currency' was in dollars, so loading it should switch to $.")
expect("coupon" in to_dict({"bill": b, "paid": {}}), "Keep saving the coupon and service charge too.")''',
    hints=[
        "Add from money import set_currency, currency at the top, and \"currency\": currency() in to_dict.",
        "In from_dict, the first line should set the currency, before Bill(...).",
        "set_currency(data.get(\"currency\", \"$\"))",
    ],
    solution=SAVING_4,
)

TESTS_CURRENCY_STUB = r'''

class TestCurrency(unittest.TestCase):
    def setUp(self):
        self.addCleanup(set_currency, "$")
'''
TESTS_CURRENCY = TESTS_CURRENCY_STUB + r'''
    def test_euro(self):
        set_currency("€")
        self.assertEqual(fmt(123456), "€1,234.56")
        self.assertEqual(to_cents("€12.50"), 1250)

    def test_unknown_currency(self):
        with self.assertRaises(ValueError):
            set_currency("X")

    def test_decimal_comma_is_refused(self):
        with self.assertRaises(ValueError):
            to_cents("12,50")
        self.assertEqual(to_cents("1,250.50"), 125050)
'''
TESTS_5 = (TESTS_4.replace(TESTS_MAIN, "").replace("from money import to_cents, fmt, percent_of, allocate\n", "from money import to_cents, fmt, percent_of, allocate, set_currency\n")
           + TESTS_CURRENCY + TESTS_MAIN)

lesson(
    id="T.37", title="Testing currencies", file="test_tab.py", part="tests", extra=True, boss=True, ship=True,
    stub=TESTS_CURRENCY_STUB, stubIf="class TestCurrency",
    body='''Tests that change a setting have to put it back. If a currency test leaves the symbol on €, the next test, like `fmt(5) == "$0.05"`, fails for no reason of its own, and only when the tests happen to run in that order. Those are some of the most confusing bugs there are.

`unittest` has a tool for this. `setUp` runs before every test in the class, and `self.addCleanup(function, args)` runs that function after the test, even when the test fails:

~~~
import unittest
from money import set_currency, fmt

class TestEuro(unittest.TestCase):
    def setUp(self):
        self.addCleanup(set_currency, "$")

    def test_euro(self):
        set_currency("€")
        self.assertEqual(fmt(100), "€1.00")

unittest.TextTestRunner(verbosity=2).run(unittest.defaultTestLoader.loadTestsFromTestCase(TestEuro))
print("after the test:", fmt(100))
~~~

The starter has that `setUp` already, and `set_currency` is added to the import line at the top. Export the project once more from **Files**, and push it to your repository: your tab splitter now handles service charges, coupons and three currencies, all tested.''',
    task='''Add `set_currency` to the `from money import ...` line at the top, then write at least 3 tests in `TestCurrency` (started for you): `fmt` and `to_cents` with `€`, an unknown symbol raising `ValueError`, and `"12,50"` being refused. The check runs them against a `fmt` that always shows `$`, a `to_cents` that only knows `$`, one that reads `"12,50"` as 1250 euros, and a `set_currency` that accepts anything. Your tests must also leave the currency on `$` when they finish.''',
    starter=TESTS_4.replace(TESTS_MAIN, "").replace("from money import to_cents, fmt, percent_of, allocate\n", "from money import to_cents, fmt, percent_of, allocate, set_currency\n") + TESTS_CURRENCY_STUB + TESTS_MAIN,
    test=MUTANTS_SETUP + r'''expect("TestCurrency" in ns and isinstance(ns["TestCurrency"], type) and issubclass(ns["TestCurrency"], _u.TestCase), "Make a class TestCurrency(unittest.TestCase).")
expect("set_currency" in ns, "Import set_currency from money at the top of the file.")
expect(src.index("class TestCurrency") < src.index("__main__"), "Put class TestCurrency above the if __name__ == \"__main__\": lines.")
names = [n for n in dir(ns["TestCurrency"]) if n.startswith("test")]
expect(len(names) >= 3, "Write at least 3 test methods in TestCurrency. You have " + str(len(names)) + ".")
_m = _sys.modules["money"]
ok, n = _passes()
expect(ok, "Your tests should all pass on your project. Tap Run to see which one fails.")
expect(_m.currency() == "$", "After your tests run, the currency should be back on $. Keep the setUp with self.addCleanup(set_currency, \"$\").")
missed = []
_real_to_cents = _m.to_cents
def _dollar_only(text):
    if any(s in str(text) for s in "€£"):
        raise ValueError("unknown")
    return _real_to_cents(text)
def _comma_ok(text):
    return _real_to_cents(str(text).replace(",", ""))
def _fmt_dollar(cents):
    sign = "-" if cents < 0 else ""
    d, r = divmod(abs(cents), 100)
    return f"{sign}${d:,}.{r:02d}"
_real_set = _m.set_currency
def _set_anything(symbol):
    _m.SYMBOL = symbol
for mod_name, fake, what in [("fmt", _fmt_dollar, "a fmt that always shows $"), ("to_cents", _dollar_only, "a to_cents that only knows $"), ("to_cents", _comma_ok, "a to_cents that reads '12,50' as 1250 euros"), ("set_currency", _set_anything, "a set_currency that accepts any symbol")]:
    if not _caught("money", mod_name, fake):
        missed.append(what)
    _real_set("$")
expect(not missed, "Your tests didn't catch: " + "; ".join(missed) + ".")''',
    hints=[
        "def test_euro(self): set_currency(\"€\"), then self.assertEqual(fmt(123456), \"€1,234.56\") and self.assertEqual(to_cents(\"€12.50\"), 1250)",
        "with self.assertRaises(ValueError): set_currency(\"X\")",
        "with self.assertRaises(ValueError): to_cents(\"12,50\")",
    ],
    solution=TESTS_5,
)


# ---------------------------------------------------------------- A web page (W lessons, placed after T.22)

WEB_START = r'''from html import escape
from bill import Bill
from money import fmt


def new_state():
    """Everything the web page remembers: the tab, the payments and a message to show."""
    return {"bill": None, "paid": {}, "message": ""}


def who_text(bill, shares):
    """Who shared an item, in words."""
    if shares == {p: 1 for p in bill.people}:
        return "everyone"
    return ", ".join(p if w == 1 else f"{p} x{w}" for p, w in shares.items())


def item_rows(bill):
    """One table row per item: its name, who shared it, and its price."""
    rows = []
    for item in bill.items:
        name = escape(item.name)
        who = escape(who_text(bill, item.shares))
        rows.append(f'<tr><td>{name}<small>{who}</small></td><td class="num">{fmt(item.price)}</td></tr>')
    return "\n".join(rows)
'''

lesson(
    id="W.1", title="Same back end, new front end", file="web.py", part="start", section="A web page",
    body='''Your text app is finished, and it has a clean shape: **money.py**, **bill.py** and **settle.py** do the math, and **app.py** only reads commands and shows results. That split is what lets you build a second front end now, a web page with buttons that anyone can open on their phone, without changing a single line of the back end.

A web page is described in **HTML**: text with tags like `<table>`, `<tr>` (a table row) and `<td>` (a cell). Python can build HTML as strings, so the new file, **web.py**, works like `receipt` did: functions that take the bill and return text. A small page file, which the export adds for you, puts that text on the screen.

One rule matters more than anything else on the web. Anything a person typed must be **escaped** before it goes into HTML. Otherwise an item named `<b>Pizza</b>` turns bold, and a nastier name could run code on the page. `html.escape` turns the special characters into safe codes:

~~~
from html import escape

name = "<b>Fish & chips</b>"
print(escape(name))
print(f"<td>{escape(name)}</td>")
~~~

The browser shows `&lt;` as `<` and `&amp;` as `&`, so people still see exactly what they typed.''',
    task='''In **web.py**, write two functions. (`who_text` is there for you.)

- `new_state()` returns `{"bill": None, "paid": {}, "message": ""}`.
- `item_rows(bill)` returns one row per item, joined with `"\\n"`, like `<tr><td>Pizza<small>everyone</small></td><td class="num">$24.00</td></tr>`. Escape the item's name and the `who_text`.''',
    starter=r'''from html import escape
from bill import Bill
from money import fmt


def new_state():
    """Everything the web page remembers: the tab, the payments and a message to show."""


def who_text(bill, shares):
    """Who shared an item, in words."""
    if shares == {p: 1 for p in bill.people}:
        return "everyone"
    return ", ".join(p if w == 1 else f"{p} x{w}" for p, w in shares.items())


def item_rows(bill):
    """One table row per item: its name, who shared it, and its price."""
''',
    test=r'''need("new_state", "function"); need("item_rows", "function")
s = new_state()
expect(s == {"bill": None, "paid": {}, "message": ""}, "new_state() should return {'bill': None, 'paid': {}, 'message': ''}. Yours: " + show(s))
expect(new_state() is not s and new_state()["paid"] is not s["paid"], "Each call should make a new dictionary.")
b = Bill(["Ana", "Ben"])
expect(item_rows(b) == "", "With no items, item_rows should return ''.")
b.add("Pizza", "24.00")
b.add("Wings", "12", {"Ana": 2, "Ben": 1})
r = item_rows(b)
expect(isinstance(r, str), "item_rows should return a string.")
want = '<tr><td>Pizza<small>everyone</small></td><td class="num">$24.00</td></tr>\n<tr><td>Wings<small>Ana x2, Ben</small></td><td class="num">$12.00</td></tr>'
expect(r == want, "item_rows should return:\n" + want + "\nYours:\n" + r)
b.add("<b>Fish & chips</b>", "9", ["Ben"])
r = item_rows(b)
expect("<b>Fish" not in r and "&lt;b&gt;Fish &amp; chips&lt;/b&gt;" in r, "Escape the item name with escape(item.name). Yours: " + r.split("\n")[-1])
b2 = Bill(["<i>Zed</i>", "Ana"])
b2.add("Tea", "4", ["<i>Zed</i>"])
expect("<i>" not in item_rows(b2), "Escape who_text too: a person's name can have < and > in it.")''',
    hints=[
        "new_state is one line: return {\"bill\": None, \"paid\": {}, \"message\": \"\"}",
        "In item_rows, loop over bill.items and make name = escape(item.name) and who = escape(who_text(bill, item.shares)).",
        "rows.append(f'<tr><td>{name}<small>{who}</small></td><td class=\"num\">{fmt(item.price)}</td></tr>'), then return \"\\n\".join(rows)",
    ],
    solution=WEB_START,
)

WEB_SUMMARY = r'''def tip_label(bill):
    """How the tip is described: "Tip 20%", "Tip 20% of total" or "Tip"."""
    if bill.tip_amount is not None:
        return "Tip"
    if bill.tip_on == "total":
        return f"Tip {bill.tip_rate}% of total"
    return f"Tip {bill.tip_rate}%"


def summary(bill):
    """The bill's totals, then what each person owes."""
    rows = [("Subtotal", bill.subtotal()), (f"Tax {bill.tax_rate}%", bill.tax()), (tip_label(bill), bill.tip()), ("Total", bill.total())]
    table = "".join(f'<tr><th>{escape(label)}</th><td class="num">{fmt(cents)}</td></tr>' for label, cents in rows)
    people = []
    for person, share in bill.shares().items():
        details = f"items {fmt(share['items'])}, tax {fmt(share['tax'])}, tip {fmt(share['tip'])}"
        people.append(f'<li><b>{escape(person)}</b> <span class="num">{fmt(share["total"])}</span><small>{details}</small></li>')
    people_html = "".join(people)
    return f'<table class="totals">{table}</table>\n<ul class="people">{people_html}</ul>'
'''

lesson(
    id="W.2", title="Who owes what, as a page", file="web.py", part="summary",
    body='''Next, the part everyone at the table wants: the totals and each person's share. The numbers all come from the back end you already tested, `bill.shares()` and friends. web.py only decides how they look.

That's the payoff of keeping the math out of the front end. The text app and the web page can never disagree about who owes what, because neither one does any math of its own.

HTML lists use `<ul>` around `<li>` items. Building a list from a loop and joining it once is quicker and tidier than adding strings one by one:

~~~
from html import escape

people = {"Ana": 3995, "Ben": 3287}
items = "".join(f"<li><b>{escape(p)}</b> {cents}</li>" for p, cents in people.items())
print(f"<ul>{items}</ul>")
~~~''',
    task='''Write two functions:

- `tip_label(bill)`: `"Tip"` for a fixed tip, `"Tip 20% of total"` for a rate on the total, otherwise `"Tip 20%"`.
- `summary(bill)`: a `<table class="totals">` with a row `<tr><th>Subtotal</th><td class="num">$79.50</td></tr>` for each of Subtotal, Tax 8.875%, the tip label and Total, then a newline, then `<ul class="people">` with one `<li><b>Ana</b> <span class="num">$39.95</span><small>items $31.00, tax $2.75, tip $6.20</small></li>` per person. Escape the names.''',
    starter=r'''def tip_label(bill):
    """How the tip is described: "Tip 20%", "Tip 20% of total" or "Tip"."""


def summary(bill):
    """The bill's totals, then what each person owes."""
''',
    test=r'''need("tip_label", "function"); need("summary", "function")
b = Bill(["Ana", "Ben", "Cleo"])
b.add("Pizza", "24.00")
b.add("Wine", "30", ["Ana", "Cleo"])
b.add("Fish tacos", "13.50", ["Ben"])
b.add("Wings", "12", {"Ana": 2, "Ben": 1})
b.set_tax("8.875")
b.set_tip("20")
expect(tip_label(b) == "Tip 20%", "tip_label should be 'Tip 20%'. Yours: " + show(tip_label(b)))
b.set_tip("18", "total")
expect(tip_label(b) == "Tip 18% of total", "With the tip on the total: 'Tip 18% of total'. Yours: " + show(tip_label(b)))
b.set_tip_amount("$10")
expect(tip_label(b) == "Tip", "With a fixed tip: 'Tip'. Yours: " + show(tip_label(b)))
b.set_tip("20")
s = summary(b)
expect(isinstance(s, str) and "\n" in s, "summary should return the table, a newline, then the list.")
table, people = s.split("\n", 1)
wt = '<table class="totals"><tr><th>Subtotal</th><td class="num">$79.50</td></tr><tr><th>Tax 8.875%</th><td class="num">$7.06</td></tr><tr><th>Tip 20%</th><td class="num">$15.90</td></tr><tr><th>Total</th><td class="num">$102.46</td></tr></table>'
expect(table == wt, "The totals table should be:\n" + wt + "\nYours:\n" + table)
wp = '<ul class="people"><li><b>Ana</b> <span class="num">$39.95</span><small>items $31.00, tax $2.75, tip $6.20</small></li><li><b>Ben</b> <span class="num">$32.87</span><small>items $25.50, tax $2.27, tip $5.10</small></li><li><b>Cleo</b> <span class="num">$29.64</span><small>items $23.00, tax $2.04, tip $4.60</small></li></ul>'
expect(people == wp, "The people list should be:\n" + wp + "\nYours:\n" + people)
z = Bill(["<Zed>"])
z.add("Tea", "4")
expect("<Zed>" not in summary(z), "Escape each person's name in the list.")''',
    hints=[
        "tip_label is the same if / elif / else as the tip label in receipt, but it returns the text.",
        "rows = [(\"Subtotal\", bill.subtotal()), (f\"Tax {bill.tax_rate}%\", bill.tax()), (tip_label(bill), bill.tip()), (\"Total\", bill.total())], then join one <tr> per pair.",
        "For each person, share in bill.shares().items(), build the <li>. Join them into people_html first, then return f'<table class=\"totals\">{table}</table>\\n<ul class=\"people\">{people_html}</ul>'",
    ],
    solution=WEB_SUMMARY,
)

WEB_FORMS = r'''def start_form():
    """The first thing on the page: who is at the table."""
    return ('<form><input type="hidden" name="action" value="people">'
            '<label>Who is at the table?<input name="names" placeholder="Ana, Ben, Cleo" required></label>'
            '<button>Start a tab</button></form>')


def add_form(bill):
    """A form to add an item, with how many parts each person had."""
    shares = "".join(
        f'<label class="share">{escape(p)}<input type="number" name="share:{escape(p)}" value="1" min="0" step="1" inputmode="numeric"></label>'
        for p in bill.people
    )
    return ('<form><input type="hidden" name="action" value="add">'
            '<label>Item<input name="name" placeholder="Pizza" required></label>'
            '<label>Price<input name="price" placeholder="24.00" inputmode="decimal" required></label>'
            f'<fieldset><legend>Parts each (0 if they had none)</legend>{shares}</fieldset>'
            '<button>Add item</button></form>')


def rates_form(bill):
    """A form for tax and tip, filled in with the bill's settings."""
    tip = fmt(bill.tip_amount) if bill.tip_amount is not None else bill.tip_rate
    on_total = " selected" if bill.tip_on == "total" else ""
    return ('<form><input type="hidden" name="action" value="rates">'
            f'<label>Tax %<input name="tax" value="{escape(bill.tax_rate)}" inputmode="decimal"></label>'
            f'<label>Tip % (or $ for an amount)<input name="tip" value="{escape(tip)}" inputmode="decimal"></label>'
            '<label>Tip on<select name="tip_on"><option value="subtotal">the subtotal</option>'
            f'<option value="total"{on_total}>the total with tax</option></select></label>'
            '<button>Save tax and tip</button></form>')


def reset_form():
    """A button to start over."""
    return '<form><input type="hidden" name="action" value="reset"><button class="quiet">New tab</button></form>'


def clear_form():
    """A button to clear the payments, for when one was typed wrong."""
    return '<form><input type="hidden" name="action" value="clear_paid"><button class="quiet">Clear payments</button></form>'
'''

lesson(
    id="W.3", title="Forms", file="web.py", part="forms",
    body='''A page needs a way to take input. In the text app that was `input()`. On a web page it's a **form**: boxes (`<input>`), menus (`<select>`) and a button. When the button is tapped, the page sends the form's values to your Python as a dictionary, one entry per `name`:

~~~
form = '<form><input name="price" value="24.00"><button>Add</button></form>'
print(form)
print({"price": "24.00"})
~~~

Every form here gets a hidden field called `action`, which says what the form is for, the way the first word of a text command does. A form for adding an item sends `{"action": "add", "name": "Pizza", "price": "24.00", ...}`.

Instead of typing `Ana:2 Ben`, the web page can do better: a number box for each person with their parts, which starts at 1. That box's name is `share:Ana`, so the value comes back with the person's name in it.

Values that go **inside** an HTML attribute, like `value="..."`, need escaping too. `escape` also turns `"` into `&quot;`, so a quote in a name can't end the attribute early.

`inputmode="decimal"` tells a phone to show the number keyboard. Small touches like that are a big part of making a page pleasant to use.''',
    task='''Write `add_form(bill)` and `rates_form(bill)`. (`start_form`, `reset_form` and `clear_form` are done.)

- `add_form`: copy the shape of `start_form`, with `action` `add`, an input `name`, an input `price` (with `inputmode="decimal"`), and a `<fieldset>` with one `<input type="number" name="share:Ana" value="1" min="0">` per person, each inside a `<label>` with the person's name. Escape the names. End with a button.
- `rates_form`: `action` `rates`, an input `tax` with `value` set to the bill's tax rate, an input `tip` with the tip rate (or the fixed tip as `fmt` text), a `<select name="tip_on">` with options `subtotal` and `total` (mark the bill's choice with `selected`), and a button.''',
    starter=r'''def start_form():
    """The first thing on the page: who is at the table."""
    return ('<form><input type="hidden" name="action" value="people">'
            '<label>Who is at the table?<input name="names" placeholder="Ana, Ben, Cleo" required></label>'
            '<button>Start a tab</button></form>')


def add_form(bill):
    """A form to add an item, with how many parts each person had."""


def rates_form(bill):
    """A form for tax and tip, filled in with the bill's settings."""


def reset_form():
    """A button to start over."""
    return '<form><input type="hidden" name="action" value="reset"><button class="quiet">New tab</button></form>'


def clear_form():
    """A button to clear the payments, for when one was typed wrong."""
    return '<form><input type="hidden" name="action" value="clear_paid"><button class="quiet">Clear payments</button></form>'
''',
    test=r'''import re as _re
from html.parser import HTMLParser as _HP
need("add_form", "function"); need("rates_form", "function")
class _Fields(_HP):
    def __init__(self):
        super().__init__(); self.inputs = {}; self.selects = {}; self.options = []; self.sel = None; self.buttons = 0; self.forms = 0
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "form": self.forms += 1
        if tag == "input" and "name" in a: self.inputs[a["name"]] = a
        if tag == "select": self.sel = a.get("name"); self.selects[self.sel] = []
        if tag == "option" and self.sel: self.selects[self.sel].append(a)
        if tag == "button": self.buttons += 1
def fields(html):
    p = _Fields(); p.feed(html); return p
b = Bill(["Ana", "Ben", 'Q"ue'])
f = add_form(b)
expect(isinstance(f, str) and f.startswith("<form") and f.rstrip().endswith("</form>"), "add_form should return one <form>...</form>.")
p = fields(f)
expect(p.inputs.get("action", {}).get("value") == "add", "add_form needs <input type=\"hidden\" name=\"action\" value=\"add\">.")
expect("name" in p.inputs and "price" in p.inputs, "add_form needs inputs named name and price.")
expect(p.inputs["price"].get("inputmode") == "decimal", "Give the price input inputmode=\"decimal\", so phones show numbers.")
for person in b.people:
    box = p.inputs.get("share:" + person)
    expect(box is not None, "add_form needs a number box named share:" + person + " (escape the name in the attribute).")
    expect(box.get("type") == "number" and box.get("value") == "1" and box.get("min") == "0", "Each share box should be <input type=\"number\" name=\"share:...\" value=\"1\" min=\"0\">.")
expect("<fieldset" in f and 'Q&quot;ue' in f, "Put the share boxes in a <fieldset>, and escape each name (Q\"ue should appear as Q&quot;ue).")
expect(p.buttons >= 1, "End add_form with a button.")
b.set_tax("8.875")
b.set_tip("18", "total")
r = rates_form(b)
p = fields(r)
expect(p.inputs.get("action", {}).get("value") == "rates", "rates_form needs a hidden action input with value rates.")
expect(p.inputs.get("tax", {}).get("value") == "8.875", "The tax input should have value=\"8.875\", the bill's rate.")
expect(p.inputs.get("tip", {}).get("value") == "18", "The tip input should have value=\"18\", the bill's tip rate.")
opts = p.selects.get("tip_on")
expect(opts is not None and [o.get("value") for o in opts] == ["subtotal", "total"], "Add <select name=\"tip_on\"> with options subtotal and total.")
expect("selected" in opts[1] and "selected" not in opts[0], "With the tip on the total, the total option should have selected.")
b.set_tip("20")
opts = fields(rates_form(b)).selects["tip_on"]
expect("selected" not in opts[1], "With the tip on the subtotal, the total option shouldn't be selected.")
b.set_tip_amount("$10")
expect(fields(rates_form(b)).inputs["tip"].get("value") == "$10.00", "With a fixed tip, the tip input should show it: value=\"$10.00\".")
expect(fields(rates_form(b)).buttons >= 1, "End rates_form with a button.")''',
    hints=[
        "Build the share boxes first: shares = \"\".join(f'<label class=\"share\">{escape(p)}<input type=\"number\" name=\"share:{escape(p)}\" value=\"1\" min=\"0\"></label>' for p in bill.people)",
        "Then return the form in pieces, like start_form: '<form><input type=\"hidden\" name=\"action\" value=\"add\">' + inputs for name and price + f'<fieldset>{shares}</fieldset>' + '<button>Add item</button></form>'",
        "In rates_form: tip = fmt(bill.tip_amount) if bill.tip_amount is not None else bill.tip_rate, and on_total = \" selected\" if bill.tip_on == \"total\" else \"\", then put f'<option value=\"total\"{on_total}>' in the select.",
    ],
    solution=WEB_FORMS,
)

WEB_SETTLING = r'''from settle import settle


def paid_form(bill):
    """A form to say who paid the restaurant how much."""
    options = "".join(f'<option value="{escape(p)}">{escape(p)}</option>' for p in bill.people)
    return ('<form><input type="hidden" name="action" value="paid">'
            f'<label>Who paid<select name="person">{options}</select></label>'
            '<label>Amount<input name="amount" placeholder="50.00" inputmode="decimal" required></label>'
            '<button>Add payment</button></form>')


def settle_view(state):
    """Who has paid, and who pays whom to make everyone even."""
    bill, paid = state["bill"], state["paid"]
    if not paid:
        return '<p class="hint">Add who paid the restaurant to see who pays whom.</p>'
    paid_list = "".join(f"<li>{escape(p)} paid {fmt(c)}</li>" for p, c in paid.items())
    owed = {person: share["total"] for person, share in bill.shares().items()}
    try:
        payments = settle(owed, paid)
    except ValueError as e:
        return f'<ul class="paid">{paid_list}</ul><p class="hint">{escape(str(e))}</p>'
    if not payments:
        return f'<ul class="paid">{paid_list}</ul><p class="even">Everyone is even.</p>'
    moves = "".join(f"<li><b>{escape(a)}</b> pays <b>{escape(b)}</b> {fmt(c)}</li>" for a, b, c in payments)
    return f'<ul class="paid">{paid_list}</ul><ul class="moves">{moves}</ul>'
'''

lesson(
    id="W.4", title="Settling up on the page", file="web.py", part="settling",
    body='''Settling up, on the page. The math is `settle` from settle.py, unchanged. The page shows who has paid so far, then who pays whom.

While payments are still being entered, they won't add up to the bill yet, and `settle` raises `ValueError` with a message like "Payments add up to $50.00, but the bill is $102.46". In the text app that message was an error. On the page it's useful information, so show it as a hint instead:

~~~
def check(paid, total):
    try:
        if paid != total:
            raise ValueError(f"Payments add up to {paid}, but the bill is {total}")
        return "even"
    except ValueError as e:
        return "hint: " + str(e)

print(check(50, 100))
print(check(100, 100))
~~~''',
    task='''Write two functions:

- `paid_form(bill)`: `action` `paid`, a `<select name="person">` with an `<option>` per person (escaped), an input `amount`, and a button.
- `settle_view(state)`: with no payments, `<p class="hint">Add who paid the restaurant to see who pays whom.</p>`. Otherwise `<ul class="paid">` with `<li>Ana paid $50.00</li>` per payment, then either `<ul class="moves">` with `<li><b>Ben</b> pays <b>Ana</b> $32.87</li>` per payment from `settle`, `<p class="even">Everyone is even.</p>`, or, when `settle` raises `ValueError`, `<p class="hint">` with its message.''',
    starter=r'''from settle import settle


def paid_form(bill):
    """A form to say who paid the restaurant how much."""


def settle_view(state):
    """Who has paid, and who pays whom to make everyone even."""
''',
    test=r'''need("paid_form", "function"); need("settle_view", "function")
b = Bill(["Ana", "Ben", "Cleo"])
b.add("Pizza", "24.00")
b.add("Wine", "30", ["Ana", "Cleo"])
b.add("Fish tacos", "13.50", ["Ben"])
b.add("Wings", "12", {"Ana": 2, "Ben": 1})
b.set_tax("8.875")
b.set_tip("20")
f = paid_form(b)
expect(isinstance(f, str) and 'name="action" value="paid"' in f, "paid_form needs a hidden action input with value paid.")
expect('<select name="person">' in f and f.count("<option") == 3 and '<option value="Ben">Ben</option>' in f, "paid_form needs <select name=\"person\"> with an <option value=\"Ana\">Ana</option> for each person.")
expect('name="amount"' in f and "<button" in f, "paid_form needs an input named amount and a button.")
st = {"bill": b, "paid": {}, "message": ""}
expect(settle_view(st) == '<p class="hint">Add who paid the restaurant to see who pays whom.</p>', "With no payments, settle_view should return the hint.")
st["paid"] = {"Ana": 5000}
v = settle_view(st)
expect(v == '<ul class="paid"><li>Ana paid $50.00</li></ul><p class="hint">Payments add up to $50.00, but the bill is $102.46</p>', "When payments don't add up yet, show the paid list and settle's message as a hint. Yours:\n" + v)
st["paid"] = {"Ana": 10246}
v = settle_view(st)
want = '<ul class="paid"><li>Ana paid $102.46</li></ul><ul class="moves"><li><b>Ben</b> pays <b>Ana</b> $32.87</li><li><b>Cleo</b> pays <b>Ana</b> $29.64</li></ul>'
expect(v == want, "settle_view should be:\n" + want + "\nYours:\n" + v)
st["paid"] = {"Ana": 3995, "Ben": 3287, "Cleo": 2964}
expect(settle_view(st).endswith('<p class="even">Everyone is even.</p>'), "When nobody owes anyone, end with <p class=\"even\">Everyone is even.</p>")
z = Bill(["<Zed>"])
z.add("Tea", "4")
expect("<Zed>" not in paid_form(z) and "<Zed>" not in settle_view({"bill": z, "paid": {"<Zed>": 100}, "message": ""}), "Escape the names in both functions.")''',
    hints=[
        "options = \"\".join(f'<option value=\"{escape(p)}\">{escape(p)}</option>' for p in bill.people)",
        "In settle_view, make paid_list first. Then owed = {person: share[\"total\"] for person, share in bill.shares().items()} and payments = settle(owed, paid) inside a try.",
        "except ValueError as e: return the paid list plus f'<p class=\"hint\">{escape(str(e))}</p>'. Then handle no payments (even) and the moves list.",
    ],
    solution=WEB_SETTLING,
)

WEB_RENDER = r'''def render(state):
    """The whole page as HTML, from the state."""
    parts = []
    if state["message"]:
        parts.append(f'<p class="msg">{escape(state["message"])}</p>')
    bill = state["bill"]
    if bill is None:
        parts.append(start_form())
        return "\n".join(parts)
    parts.append("<h2>Items</h2>")
    if bill.items:
        parts.append(f'<table class="items">{item_rows(bill)}</table>')
    parts.append(add_form(bill))
    parts.append("<h2>Tax and tip</h2>")
    parts.append(rates_form(bill))
    parts.append("<h2>Who owes what</h2>")
    parts.append(summary(bill))
    parts.append("<h2>Settle up</h2>")
    parts.append(settle_view(state))
    parts.append(paid_form(bill))
    if state["paid"]:
        parts.append(clear_form())
    parts.append(reset_form())
    return "\n".join(parts)
'''

lesson(
    id="W.5", title="The whole page", file="web.py", part="render", preview=True,
    body='''Now one function puts it all together. `render(state)` builds the **whole page** from the state, every time. That's a simple and very common way to make a front end: the state is the single source of truth, and the page is just a picture of it. After anything changes, draw the page again from scratch.

It's the same idea as the text app's `show`, which built the receipt fresh each time instead of editing old text.

When there's no tab yet, the page only needs the start form. Once there is one, it shows every section in order, with a heading each:

~~~
parts = ["<h2>Items</h2>", "<table>...</table>"]
print("\\n".join(parts))
~~~

**Preview** under the editor shows the page your code makes, right here. The buttons won't do anything until the next lesson, which reads the forms.''',
    task='''Write `render(state)`. Start with `<p class="msg">` and the escaped message, if there is one. With no bill, add `start_form()` and stop. Otherwise add, in this order: `<h2>Items</h2>`, the items in `<table class="items">` (only if there are any), `add_form`, `<h2>Tax and tip</h2>`, `rates_form`, `<h2>Who owes what</h2>`, `summary`, `<h2>Settle up</h2>`, `settle_view`, `paid_form`, `clear_form` (only if there are payments) and `reset_form`. Join the parts with `"\\n"`.''',
    starter=r'''def render(state):
    """The whole page as HTML, from the state."""
''',
    test=r'''need("render", "function")
s = new_state()
r = render(s)
expect(r == start_form(), "With no tab and no message, render should return just start_form(). Yours:\n" + show(r))
s["message"] = "<hi>"
expect(render(s) == '<p class="msg">&lt;hi&gt;</p>\n' + start_form(), "Show the message first, escaped, in <p class=\"msg\">.")
b = Bill(["Ana", "Ben"])
s = {"bill": b, "paid": {}, "message": ""}
want = "\n".join(["<h2>Items</h2>", add_form(b), "<h2>Tax and tip</h2>", rates_form(b), "<h2>Who owes what</h2>", summary(b), "<h2>Settle up</h2>", settle_view(s), paid_form(b), reset_form()])
expect(render(s) == want, "With a tab and no items, render should have every section except the items table, in order.")
b.add("Pizza", "24")
s["message"] = "Added Pizza"
want = "\n".join(['<p class="msg">Added Pizza</p>', "<h2>Items</h2>", '<table class="items">' + item_rows(b) + "</table>", add_form(b), "<h2>Tax and tip</h2>", rates_form(b), "<h2>Who owes what</h2>", summary(b), "<h2>Settle up</h2>", settle_view(s), paid_form(b), reset_form()])
got = render(s)
if got != want:
    gl, wl = got.split("\n"), want.split("\n")
    for i, w in enumerate(wl):
        expect(i < len(gl) and gl[i] == w, "Part " + str(i + 1) + " of the page should be:\n" + w[:160] + "\nYours:\n" + (gl[i][:160] if i < len(gl) else "(missing)"))
    expect(False, "The page has extra parts at the end.")
s["paid"] = {"Ana": 1000}
got = render(s).split("\n")
expect(clear_form() in got and got.index(clear_form()) == got.index(paid_form(b)) + 1, "Once there are payments, put clear_form() right after paid_form(bill).")''',
    hints=[
        "parts = [], then if state[\"message\"]: parts.append(f'<p class=\"msg\">{escape(state[\"message\"])}</p>')",
        "bill = state[\"bill\"]. If it's None: parts.append(start_form()) and return \"\\n\".join(parts).",
        "Otherwise append each section in order, with if bill.items: around the items table, and return \"\\n\".join(parts).",
    ],
    solution=WEB_RENDER,
)

WEB_HANDLE_1 = r'''def handle(state, form):
    """Runs one form the person sent. A mistake becomes a message on the page, never a crash."""
    action = form.get("action", "")
    try:
        if action == "people":
            names = form.get("names", "").replace(",", " ").split()
            state["bill"] = Bill(names)
            state["paid"] = {}
            state["message"] = "New tab for " + ", ".join(names)
        elif action == "reset":
            state.update(new_state())
        elif state["bill"] is None:
            raise ValueError("Start a tab first")
        elif action == "add":
            bill = state["bill"]
            who = {}
            for person in bill.people:
                text = form.get("share:" + person, "0").strip() or "0"
                if not text.isdigit():
                    raise ValueError(f"{person}'s parts should be a whole number")
                if int(text) > 0:
                    who[person] = int(text)
            if not who:
                raise ValueError("Give at least one person a part of the item")
            item = bill.add(form.get("name", ""), form.get("price", ""), who)
            state["message"] = f"Added {item.name} {fmt(item.price)}"
        elif action == "rates":
            bill = state["bill"]
            bill.set_tax(form.get("tax", "").strip() or "0")
            tip = form.get("tip", "").strip() or "0"
            if tip.startswith("$"):
                bill.set_tip_amount(tip)
            else:
                bill.set_tip(tip, form.get("tip_on", "subtotal"))
            state["message"] = "Saved tax and tip"
        else:
            raise ValueError(f"Unknown action: {action}")
    except ValueError as e:
        state["message"] = f"Error: {e}"
'''

lesson(
    id="W.6", title="Reading the forms", file="web.py", part="handle", preview=True,
    body='''The last piece makes the page work. `handle(state, form)` gets the dictionary a form sent, does what it asks **by calling the back end**, and leaves a message for the next `render`. It's the web page's version of `run_command`, and it uses the very same `Bill` methods.

Form values always arrive as **text**, even from number boxes, and a box left empty arrives as `""`. So check and convert:

~~~
form = {"share:Ana": "2", "share:Ben": "", "share:Cleo": "0"}
who = {}
for person in ["Ana", "Ben", "Cleo"]:
    text = form.get("share:" + person, "0").strip() or "0"
    if int(text) > 0:
        who[person] = int(text)
print(who)
~~~

`text or "0"` gives `"0"` when `text` is empty, because an empty string counts as False.

A page should never crash. In the text app, `main` caught `ValueError` and printed it. Here, `handle` catches it and puts `Error: ...` in `state["message"]`, so the person sees what went wrong right on the page and can fix it.

Tap **Preview** and use your page: start a tab, add items, set tax and tip.''',
    task='''Write `handle(state, form)`. Read `form["action"]` (use `.get` in case it's missing), and inside a `try`:

- `people`: split `names` on commas and spaces, make a new `Bill`, clear the payments, and set the message `New tab for Ana, Ben, Cleo`.
- `reset`: put the state back to `new_state()` (`state.update` does that).
- Anything else with no bill raises `ValueError("Start a tab first")`.
- `add`: build `who` from the `share:<name>` fields (whole numbers, skipping 0; empty means 0). Raise `ValueError` if a value isn't a whole number or nobody has a part. Call `bill.add` and set the message `Added Pizza $24.00`.
- `rates`: `set_tax` (empty means `"0"`), then the tip: `set_tip_amount` if it starts with `$`, otherwise `set_tip` with `tip_on`. Set the message `Saved tax and tip`.
- Any other action raises `ValueError`.

Catch `ValueError` and set the message to `Error: ` and the error.''',
    starter=r'''def handle(state, form):
    """Runs one form the person sent. A mistake becomes a message on the page, never a crash."""
''',
    test=r'''need("handle", "function")
s = new_state()
def go(form):
    try:
        handle(s, form)
    except Exception as e:
        raise CheckFail("handle(state, " + show(form) + ") raised " + type(e).__name__ + ": " + str(e) + ". Catch ValueError inside handle and put it in the message.")
    return s["message"]
expect(go({"action": "add", "name": "Pizza", "price": "24"}) == "Error: Start a tab first", "Before a tab exists, handle should set the message 'Error: Start a tab first'. Yours: " + show(s["message"]))
expect(go({"action": "people", "names": "Ana, Ben  Cleo"}) == "New tab for Ana, Ben, Cleo", "people should make a tab and set 'New tab for Ana, Ben, Cleo'. Yours: " + show(s["message"]))
expect(s["bill"] is not None and s["bill"].people == ["Ana", "Ben", "Cleo"], "people should split the names on commas and spaces.")
expect(go({"action": "add", "name": "Pizza", "price": "24.00", "share:Ana": "1", "share:Ben": "1", "share:Cleo": "1"}) == "Added Pizza $24.00", "add should set 'Added Pizza $24.00'. Yours: " + show(s["message"]))
go({"action": "add", "name": "Wings", "price": "12", "share:Ana": "2", "share:Ben": "1", "share:Cleo": "0"})
expect(s["bill"].items[-1].shares == {"Ana": 2, "Ben": 1}, "add should use the share: boxes and skip 0: {'Ana': 2, 'Ben': 1}. Yours: " + show(s["bill"].items[-1].shares))
go({"action": "add", "name": "Soup", "price": "6", "share:Ana": "", "share:Ben": "1", "share:Cleo": ""})
expect(s["bill"].items[-1].shares == {"Ben": 1}, "An empty box means 0 parts.")
n = len(s["bill"].items)
for form, part in [({"action": "add", "name": "Tea", "price": "4", "share:Ana": "0", "share:Ben": "0", "share:Cleo": "0"}, "Error: "), ({"action": "add", "name": "Tea", "price": "4", "share:Ana": "1.5"}, "Error: "), ({"action": "add", "name": "Tea", "price": "free", "share:Ana": "1"}, "Error: "), ({"action": "add", "name": "", "price": "4", "share:Ana": "1"}, "Error: ")]:
    expect(go(form).startswith(part), "handle(state, " + show(form) + ") should set an Error: message. Yours: " + show(s["message"]))
expect(len(s["bill"].items) == n, "A form with a mistake shouldn't add anything.")
expect(go({"action": "rates", "tax": "8.875", "tip": "20", "tip_on": "subtotal"}) == "Saved tax and tip", "rates should set 'Saved tax and tip'. Yours: " + show(s["message"]))
expect(s["bill"].tax_rate == "8.875" and s["bill"].tip_rate == "20" and s["bill"].tip_on == "subtotal", "rates should set the tax and tip.")
go({"action": "rates", "tax": "", "tip": "18", "tip_on": "total"})
expect(s["bill"].tax_rate == "0" and s["bill"].tip_on == "total", "An empty tax means 0, and tip_on should be used.")
go({"action": "rates", "tax": "7", "tip": "$10", "tip_on": "subtotal"})
expect(s["bill"].tip_amount == 1000, "A tip starting with $ should be a fixed tip.")
expect(go({"action": "rates", "tax": "lots", "tip": "20"}).startswith("Error: "), "A bad tax should become an Error: message.")
expect(go({"action": "dance"}).startswith("Error: "), "An unknown action should become an Error: message.")
expect(go({}).startswith("Error: "), "A form with no action should become an Error: message.")
go({"action": "reset"})
expect(s == new_state(), "reset should put the state back to new_state().")''',
    hints=[
        "action = form.get(\"action\", \"\"), then try: with if action == \"people\": / elif action == \"reset\": / elif state[\"bill\"] is None: raise ValueError(\"Start a tab first\") / elif action == \"add\": ... and except ValueError as e: state[\"message\"] = f\"Error: {e}\"",
        "people: names = form.get(\"names\", \"\").replace(\",\", \" \").split(). add: for each person, text = form.get(\"share:\" + person, \"0\").strip() or \"0\", check text.isdigit(), and keep it when int(text) > 0.",
        "rates: bill.set_tax(form.get(\"tax\", \"\").strip() or \"0\"), then tip = form.get(\"tip\", \"\").strip() or \"0\" and if tip.startswith(\"$\"): bill.set_tip_amount(tip) else: bill.set_tip(tip, form.get(\"tip_on\", \"subtotal\"))",
    ],
    solution=WEB_HANDLE_1,
)

WEB_HANDLE_2 = _sub(WEB_HANDLE_1, '''        else:
            raise ValueError(f"Unknown action: {action}")''', '''        elif action == "paid":
            bill = state["bill"]
            person = form.get("person", "")
            if person not in bill.people:
                raise ValueError(f"{person} isn't on this tab")
            state["paid"][person] = state["paid"].get(person, 0) + to_cents(form.get("amount", ""))
            state["message"] = f"{person} paid {fmt(state['paid'][person])}"
        elif action == "clear_paid":
            state["paid"] = {}
            state["message"] = "Cleared the payments"
        else:
            raise ValueError(f"Unknown action: {action}")''')
WEB_HANDLE_2 = "from money import to_cents\n\n\n" + WEB_HANDLE_2

lesson(
    id="W.7", title="Paying on the page", file="web.py", part="handle", preview=True,
    body='''One more action to handle: payments, from `paid_form`. It's the same as the text app's `paid` command: check the person is on the tab, read the amount with `to_cents`, and add it to what they've paid so far.

Payments are easy to get wrong when you're typing on a phone, so also add a way to start the payments over, `clear_paid`. `render` already shows a **Clear payments** button once there are payments, from `clear_form`. It's a tiny form of its own:

~~~
print('<form><input type="hidden" name="action" value="clear_paid"><button class="quiet">Clear payments</button></form>')
~~~

Then try the whole page in **Preview**: start a tab, add a dinner, set tax and tip, and enter who paid. The settle-up section updates as you go, first with a hint, then with who pays whom.''',
    task='''Add `from money import to_cents` at the top, then two actions to `handle`, before the final `else`:

- `paid`: `person` must be on the tab (otherwise `ValueError`). Add `to_cents(amount)` to their entry in `state["paid"]`, and set the message `Ana paid $50.00` with their total so far.
- `clear_paid`: empty `state["paid"]` and set the message `Cleared the payments`.''',
    starter=WEB_HANDLE_1,
    test=r'''need("handle", "function")
s = new_state()
handle(s, {"action": "people", "names": "Ana Ben Cleo"})
for form in [{"action": "add", "name": "Pizza", "price": "24.00", "share:Ana": "1", "share:Ben": "1", "share:Cleo": "1"}, {"action": "add", "name": "Wine", "price": "30", "share:Ana": "1", "share:Ben": "0", "share:Cleo": "1"}, {"action": "add", "name": "Fish tacos", "price": "13.50", "share:Ben": "1"}, {"action": "add", "name": "Wings", "price": "12", "share:Ana": "2", "share:Ben": "1"}, {"action": "rates", "tax": "8.875", "tip": "20", "tip_on": "subtotal"}]:
    handle(s, form)
expect(s["bill"].total() == 10246, "The earlier actions should still work (the bill should total $102.46).")
handle(s, {"action": "paid", "person": "Ana", "amount": "60"})
expect(s["message"] == "Ana paid $60.00" and s["paid"] == {"Ana": 6000}, "paid should add the payment and set 'Ana paid $60.00'. Yours: " + show(s["message"]) + ", " + show(s["paid"]))
handle(s, {"action": "paid", "person": "Ana", "amount": "$42.46"})
expect(s["message"] == "Ana paid $102.46" and s["paid"] == {"Ana": 10246}, "Paying again should add up: 'Ana paid $102.46'. Yours: " + show(s["message"]))
expect("<b>Ben</b> pays <b>Ana</b> $32.87" in render(s), "The page should now show who pays whom.")
handle(s, {"action": "paid", "person": "Zed", "amount": "5"})
expect(s["message"].startswith("Error: ") and "Zed" not in s["paid"], "Someone not on the tab should become an Error: message.")
handle(s, {"action": "paid", "person": "Ben", "amount": "lots"})
expect(s["message"].startswith("Error: ") and "Ben" not in s["paid"], "A bad amount should become an Error: message.")
handle(s, {"action": "clear_paid"})
expect(s["paid"] == {} and s["message"] == "Cleared the payments", "clear_paid should empty the payments and set 'Cleared the payments'.")''',
    hints=[
        "elif action == \"paid\": bill = state[\"bill\"]; person = form.get(\"person\", \"\"), and raise ValueError if person not in bill.people.",
        "state[\"paid\"][person] = state[\"paid\"].get(person, 0) + to_cents(form.get(\"amount\", \"\"))",
        "elif action == \"clear_paid\": state[\"paid\"] = {} and state[\"message\"] = \"Cleared the payments\". Both go before the final else.",
    ],
    solution=WEB_HANDLE_2,
)

TEST_WEB = r'''import unittest
from web import new_state, handle, render


class TestWeb(unittest.TestCase):
    def setUp(self):
        self.state = new_state()
        handle(self.state, {"action": "people", "names": "Ana, Ben"})

    def test_add_item(self):
        handle(self.state, {"action": "add", "name": "Wings", "price": "12", "share:Ana": "2", "share:Ben": "1"})
        item = self.state["bill"].items[0]
        self.assertEqual(item.price, 1200)
        self.assertEqual(item.shares, {"Ana": 2, "Ben": 1})
        self.assertIn("Wings", render(self.state))

    def test_names_are_escaped(self):
        handle(self.state, {"action": "add", "name": "<b>Pie</b>", "price": "5", "share:Ana": "1"})
        page = render(self.state)
        self.assertNotIn("<b>Pie</b>", page)
        self.assertIn("&lt;b&gt;Pie&lt;/b&gt;", page)

    def test_mistakes_become_messages(self):
        handle(self.state, {"action": "add", "name": "Tea", "price": "free", "share:Ana": "1"})
        self.assertTrue(self.state["message"].startswith("Error:"))
        self.assertEqual(self.state["bill"].items, [])


if __name__ == "__main__":
    unittest.main()
'''

lesson(
    id="W.8", title="Test it and put it online", file="test_web.py", part="web_tests", boss=True, ship=True, shipMsg="Your web page is finished.",
    body='''The web page gets its own test file, **test_web.py**. Because `render` and `handle` are plain Python functions that take a state and a dictionary, you can test the whole page without a browser: send a form to `handle`, then look at what `render` returns.

The most important web test checks that names are **escaped**. If that ever breaks, anyone who can type an item name can change the page.

**Putting it online.** When this check passes, tap **Files** at the top of the editor and export the project again. The zip now also has **index.html** and **style.css**. index.html loads Python into the browser with Pyodide, the same tool this game uses, then imports your web.py. Each time a form is sent, it calls your `handle` and puts your `render` on the screen. It's about 30 lines, and worth a read.

To make it a website anyone can open:

- Put all the files in a GitHub repository, as before.
- On github.com, open the repository's **Settings**, then **Pages**. Under **Build and deployment**, set the source to **Deploy from a branch**, pick the **main** branch and the **/ (root)** folder, and save.
- After a minute or two, the page is at `https://your-name.github.io/your-repository/`. Open it on your phone and add it to your Home Screen.

The first visit downloads Python, so it takes a few seconds. To try it on a computer first, run `python -m http.server` in the folder and open `http://localhost:8000`.''',
    task='''In **test_web.py**, write a `TestCase` class `TestWeb` with at least 3 tests: adding an item through `handle` (check its price and shares), names being escaped in `render`, and a mistake becoming an `Error:` message instead of a crash. The check runs your tests against a page that doesn't escape names, a `handle` that ignores the share boxes, and a `handle` that hides its errors.''',
    starter=r'''import unittest
from web import new_state, handle, render


class TestWeb(unittest.TestCase):
    def setUp(self):
        self.state = new_state()
        handle(self.state, {"action": "people", "names": "Ana, Ben"})


if __name__ == "__main__":
    unittest.main()
''',
    test=MUTANTS_SETUP + r'''expect("TestWeb" in ns and isinstance(ns["TestWeb"], type) and issubclass(ns["TestWeb"], _u.TestCase), "Make a class TestWeb(unittest.TestCase).")
expect("unittest.main()" in src and "__main__" in src, "End the file with the unittest.main() lines.")
names = [n for n in dir(ns["TestWeb"]) if n.startswith("test")]
expect(len(names) >= 3, "Write at least 3 test methods in TestWeb. You have " + str(len(names)) + ".")
ok, n = _passes()
expect(ok, "Your tests should all pass on your web.py. Tap Run to see which one fails.")
_w = _sys.modules["web"]
missed = []
if not _caught("web", "escape", lambda s, quote=True: s):
    missed.append("a page that doesn't escape names")
_real = _w.handle
def _no_shares(state, form):
    f = dict(form)
    if f.get("action") == "add" and state.get("bill") is not None:
        for p in state["bill"].people:
            f["share:" + p] = "1"
    return _real(state, f)
if not _caught("web", "handle", _no_shares):
    missed.append("a handle that ignores the share boxes (gives everyone 1 part)")
def _quiet(state, form):
    _real(state, form)
    if state["message"].startswith("Error"):
        state["message"] = ""
if not _caught("web", "handle", _quiet):
    missed.append("a handle that hides its errors instead of showing Error: messages")
expect(not missed, "Your tests didn't catch: " + "; ".join(missed) + ".")''',
    hints=[
        "def test_add_item(self): handle(self.state, {\"action\": \"add\", \"name\": \"Wings\", \"price\": \"12\", \"share:Ana\": \"2\", \"share:Ben\": \"1\"}), then check self.state[\"bill\"].items[0].shares is {\"Ana\": 2, \"Ben\": 1}.",
        "For escaping: add an item named \"<b>Pie</b>\", then self.assertNotIn(\"<b>Pie</b>\", render(self.state)).",
        "For mistakes: send a price of \"free\", then self.assertTrue(self.state[\"message\"].startswith(\"Error:\")).",
    ],
    solution=TEST_WEB,
)

INDEX_HTML = r'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Tab splitter">
<title>Tab splitter</title>
<link rel="stylesheet" href="style.css">
</head>
<body>
<main>
  <h1>Tab splitter</h1>
  <div id="app"><p class="hint">Loading Python...</p></div>
</main>
<script type="module">
// Loads Python in the browser (Pyodide), then runs the Python files next to this page.
// Your web.py does the rest: render(state) draws the page, handle(state, form) reads the forms.
import { loadPyodide } from "https://cdn.jsdelivr.net/npm/pyodide@314.0.8/pyodide.mjs";

const FILES = ["money.py", "bill.py", "settle.py", "web.py"];
const app = document.getElementById("app");

try {
  const py = await loadPyodide({ indexURL: "https://cdn.jsdelivr.net/npm/pyodide@314.0.8/" });
  for (const name of FILES) {
    const response = await fetch(name, { cache: "no-store" });
    if (!response.ok) throw new Error("Couldn't load " + name);
    py.FS.writeFile(name, await response.text());
  }
  py.runPython("import sys; sys.path.insert(0, '.')");
  const web = py.pyimport("web");
  const state = web.new_state();
  const draw = () => { app.innerHTML = web.render(state); };

  // Every form on the page is sent to handle() as a dictionary of its fields.
  app.addEventListener("submit", (event) => {
    event.preventDefault();
    const form = {};
    new FormData(event.target).forEach((value, key) => { form[key] = String(value); });
    const pyForm = py.toPy(form);
    web.handle(state, pyForm);
    pyForm.destroy();
    draw();
  });
  draw();
} catch (error) {
  app.textContent = "Something went wrong: " + error.message;
}
</script>
</body>
</html>
'''

STYLE_CSS = r'''/* Tab splitter: a simple page that fits any phone, including the notch and home bar. */
:root { color-scheme: light dark; --ink: #1f2a1c; --soft: #5f6b59; --line: #d9dfd2; --bg: #f6f7f2; --card: #ffffff; --accent: #2f6f4f; --bad: #a33a2a; }
@media (prefers-color-scheme: dark) { :root { --ink: #eef2ea; --soft: #a9b5a4; --line: #34403a; --bg: #121815; --card: #1b2420; --accent: #7cc49a; --bad: #ff9a85; } }
* { box-sizing: border-box; }
body { margin: 0; background: var(--bg); color: var(--ink); font: 16px/1.45 system-ui, -apple-system, "Segoe UI", sans-serif; -webkit-text-size-adjust: 100%; }
main { max-width: 560px; margin: 0 auto; padding: max(16px, env(safe-area-inset-top)) max(16px, env(safe-area-inset-right)) max(24px, env(safe-area-inset-bottom)) max(16px, env(safe-area-inset-left)); }
h1 { font-size: 26px; margin: 4px 0 12px; }
h2 { font-size: 13px; text-transform: uppercase; letter-spacing: .06em; color: var(--soft); margin: 22px 0 8px; }
form { background: var(--card); border: 1px solid var(--line); border-radius: 14px; padding: 12px; margin: 8px 0; display: grid; gap: 10px; }
label { display: grid; gap: 4px; font-size: 14px; color: var(--soft); }
input, select, button { font: inherit; font-size: 16px; min-height: 44px; border-radius: 10px; border: 1px solid var(--line); padding: 8px 10px; background: var(--bg); color: var(--ink); width: 100%; }
button { background: var(--accent); color: #fff; border: 0; font-weight: 700; cursor: pointer; }
button.quiet { background: transparent; color: var(--accent); border: 1px solid var(--line); }
fieldset { border: 1px solid var(--line); border-radius: 10px; margin: 0; padding: 8px 10px 10px; display: grid; grid-template-columns: repeat(auto-fill, minmax(110px, 1fr)); gap: 8px; }
legend { font-size: 13px; color: var(--soft); padding: 0 4px; }
label.share { color: var(--ink); }
table { width: 100%; border-collapse: collapse; background: var(--card); border: 1px solid var(--line); border-radius: 14px; overflow: hidden; }
td, th { padding: 10px 12px; border-bottom: 1px solid var(--line); text-align: left; vertical-align: top; font-weight: normal; }
tr:last-child td, tr:last-child th { border-bottom: 0; }
.totals tr:last-child { font-weight: 700; }
td small, li small { display: block; color: var(--soft); font-size: 13px; }
.num { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }
ul { list-style: none; margin: 8px 0; padding: 0; background: var(--card); border: 1px solid var(--line); border-radius: 14px; }
li { padding: 10px 12px; border-bottom: 1px solid var(--line); }
li:last-child { border-bottom: 0; }
.people li { display: grid; grid-template-columns: 1fr auto; }
.people li small { grid-column: 1 / -1; }
.msg { background: var(--card); border-left: 4px solid var(--accent); border-radius: 10px; padding: 10px 12px; margin: 8px 0; }
.hint, .even { color: var(--soft); margin: 8px 2px; }
/* Computers and tablets: a wider page, with the sections in two columns once a tab is started. */
@media (min-width: 960px) {
  main { max-width: 1040px; }
  h1 { font-size: 32px; }
  #app:has(h2) { column-count: 2; column-gap: 28px; }
  #app .msg { column-span: all; }
  #app form, #app table, #app ul, #app .hint, #app .even { break-inside: avoid; }
  #app h2 { break-after: avoid; }
  #app h2:first-of-type { margin-top: 4px; }
  #app > form:only-child { max-width: 480px; }
}
'''



README = '''# Tab splitter

A small command line app that splits a restaurant bill: even splits, per-item splits, shared and uneven items, tax, and tips on the subtotal, on the total or as a fixed amount. Every amount is worked out in whole cents, and everyone's shares add up to the bill exactly.

Built step by step in the Tab splitter project of Learn Python.

## Run it

You need Python 3.

```
python app.py
```

Then type commands, for example:

```
people Ana Ben Cleo
add Pizza 24.00
add Wine 30 Ana Cleo
add Wings 12 Ana:2 Ben
tax 8.875
tip 20
show
paid Ana 102.46
settle
```

Type `help` for every command, and `quit` to stop.

## Test it

```
python -m unittest
```

## Files

| File | What it does |
| ---- | ------------ |
| `money.py` | Money math in whole cents: reading amounts, showing them, percentages and fair splits |
| `bill.py` | The bill: people, items, tax, tip and each person's share |
| `settle.py` | Who paid, and the payments that make everyone even |
| `app.py` | The command line app |
| `test_tab.py` | Tests |

## Make it yours

Every feature touches the same layers: the math in `money.py` or `bill.py`, the receipt and commands in `app.py`, saving in `to_dict` and `from_dict`, and a test in `test_tab.py`. If you did Make it yours, you've added a service charge, a coupon and other currencies that way. Ideas to try next:

- **Tax on the service charge:** if you added the service charge in Make it yours, some places tax it too. Change `tax()` to include it.
- **Remove an item:** a `remove Pizza` command that takes an item off the bill.
- **Friendlier names:** let `paid ana 20` find Ana, by comparing names with `.lower()`.
- **Round for cash:** show each share rounded up to the nearest dollar, and how much extra that leaves for the tip. Keep the exact shares too, so they still add up.
- **Local number style:** show amounts the way your country writes them, like `12,50 €`, in `fmt` only, and keep reading them with a dot.
- **A history:** save every tab to a folder and add a `list` command.

After each change, run `python -m unittest`. If an old test fails, you changed something you didn't mean to.
'''


README_WEB = '''## The web page

`web.py` is a second front end for the same back end, and `index.html` and `style.css` put it in a browser. index.html loads Python with [Pyodide](https://pyodide.org), then calls `render(state)` to draw the page and `handle(state, form)` each time a form is sent.

To try it on your computer, run this in the folder and open http://localhost:8000:

```
python -m http.server
```

To put it online with GitHub Pages: in the repository's **Settings**, open **Pages**, set the source to **Deploy from a branch**, pick **main** and **/ (root)**, and save. After a minute or two it's at `https://your-name.github.io/your-repository/`. The first visit downloads Python, so it takes a few seconds.

| File | What it does |
| ---- | ------------ |
| `web.py` | The page, as HTML built from the bill, and the forms |
| `index.html` | Loads Python in the browser and runs `web.py` |
| `style.css` | How the page looks, on phones and computers |
| `test_web.py` | Tests for the page |

'''


def build():
    out = dict(PROJECT)
    out["readme"] = README
    out["readmeWeb"] = README_WEB
    out["static"] = [{"name": "index.html", "text": INDEX_HTML}, {"name": "style.css", "text": STYLE_CSS}]
    out["gitignore"] = "__pycache__/\n*.pyc\n"
    # The web page lessons come right after the text app (T.22), before Make it yours.
    order = [x for x in L if x["id"].startswith("T.") and not x.get("extra")]
    order += [x for x in L if x["id"].startswith("W.")]
    order += [x for x in L if x["id"].startswith("T.") and x.get("extra")]
    assert len(order) == len(L)
    lessons = []
    for raw in order:
        x = dict(raw)
        x.setdefault("inputs", [])
        x.setdefault("extra", False)
        lessons.append(x)
    chapter = {
        "id": "p-tab", "title": "Tab splitter",
        "blurb": "Build an app that splits a restaurant bill to the cent, then export it to GitHub.",
        "project": out,
        "lessons": lessons,
    }
    return chapter


if __name__ == "__main__":
    here = os.path.dirname(os.path.abspath(__file__))
    chapter = build()
    text = ("/* Learn Python: project courses. Built by tools/tab_course.py, so edit that file and rebuild.\n"
            "   A project lesson edits one part of one file (file, part). Lessons that share a part keep\n"
            "   building on the learner's code; stub is added when the learner's code doesn't have stubIf yet. */\n"
            "window.COURSE.push(" + json.dumps(chapter, indent=1, ensure_ascii=False) + ");\n")
    with open(os.path.join(here, "..", "projects.js"), "w") as f:
        f.write(text)
    print("wrote projects.js:", len(chapter["lessons"]), "lessons")
