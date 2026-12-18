"""Source for the extras added on top of the Learn Python chapters.

Run `python3 python/tools/extras.py` to rebuild python/extras.js from this file.

Additions only: nothing here changes an existing lesson's text, task, check or number, so saved progress
(which is keyed by lesson number) is never touched. extras.js runs after lessons.js and adds:

- fact: a short "Did you know?" line under the lesson text. Every fact is true and checked (numbers that
  Python can work out are run in the game's own Python by tools/check_extras.mjs).
- warm: a "What does this print?" question shown before the task. Tapping an answer shows whether it was
  right and why. It saves nothing and is never required. check_extras.mjs runs every warm-up and makes sure
  the right choice is exactly what Python prints.
- bonus lessons: one real-world lesson at the end of each chapter, with a new number (like 2.8). They are
  marked bonus, so they don't count toward the chapter's or the course's totals: a finished chapter stays
  finished and 100% stays 100%.
"""

import json
import os

FACTS = {
    "1.1": "The habit of printing \"hello, world\" as a first program comes from Brian Kernighan. He used it in a 1972 tutorial, and his 1978 book The C Programming Language made it famous.",
    "1.2": "Python is named after the British comedy show Monty Python's Flying Circus, not the snake. That's why examples in Python's own documentation often use the words spam and eggs.",
    "1.3": "Python's whole numbers have no size limit. `2 ** 1000` prints all 302 digits, while many languages would overflow.",
    "1.4": "Python has 35 keywords, like `if`, `for` and `True`, that can't be used as variable names. `import keyword` and `print(keyword.kwlist)` lists them.",
    "1.5": "Ada Lovelace published notes in 1843 on Charles Babbage's Analytical Engine, a mechanical computer that was never finished. Her notes include a method for computing Bernoulli numbers, often called the first computer program.",
    "1.6": "f-strings arrived in Python 3.6, released in December 2016. Before that, people wrote things like `\"Level {}\".format(3)`.",
    "1.7": "In the old Python 2, `input()` ran whatever the user typed as Python code. Python 3 (2008) made `input()` always return plain text, which is much safer.",
    "1.8": "`round(2.675, 2)` gives `2.67`, not `2.68`. Computers store decimals in binary, and 2.675 is really stored as a hair less than 2.675.",
    "2.1": "True and False are called booleans after George Boole, whose 1854 book The Laws of Thought set out the algebra of true and false that every computer uses.",
    "2.2": "Python uses indentation instead of the curly brackets many languages use. As a joke, `from __future__ import braces` answers with `SyntaxError: not a chance`.",
    "2.3": "`%` in Python always gives a remainder with the same sign as the number you divide by, so `-7 % 2` is `1`. In JavaScript and C it's `-1`.",
    "2.4": "For 30 years Python had only `if`/`elif` for many-way choices. `match` and `case` arrived in Python 3.10, in October 2021.",
    "2.5": "`and` and `or` stop as soon as they know the answer, and give back one of the values: `\"\" or \"guest\"` is `\"guest\"`. That's a common way to fill in a default.",
    "2.6": "`in` finds whole pieces of text too, not just single letters: `\"thon\" in \"Python\"` is `True`.",
    "2.7": "In 2005 a Japanese company let two auction houses, Christie's and Sotheby's, play rock, paper, scissors to decide who would sell its art collection. Christie's picked scissors and won.",
    "3.1": "Apple's old headquarters in Cupertino, California had the address 1 Infinite Loop.",
    "3.2": "`range()` doesn't build a list. It works each number out when asked, so `range(1_000_000_000)` is made instantly and takes almost no memory.",
    "3.3": "A famous story says young Carl Friedrich Gauss added up 1 to 100 in seconds by pairing numbers: 1 + 100, 2 + 99, and so on. The shortcut is `n * (n + 1) // 2`, which gives 5050.",
    "3.4": "Python strings are Unicode, so loops work letter by letter even with accents and emoji: `len(\"café\")` is 4.",
    "3.5": "Python loops can have an `else` block. It runs only if the loop finished without hitting `break`.",
    "3.6": "An old legend puts 1 grain of wheat on the first square of a chessboard and doubles it on each of the 64 squares. The total is `2 ** 64 - 1`: 18,446,744,073,709,551,615 grains.",
    "3.7": "If each guess cuts the range in half, any number from 1 to 100 takes at most 7 guesses, because 2 to the power 7 is 128.",
    "4.1": "Counting from 0 makes an index mean \"how far from the start\". The computer scientist Edsger Dijkstra argued for it in a 1982 note, Why numbering should start at zero.",
    "4.2": "`tattarrattat`, James Joyce's word for a knock on the door in Ulysses (1922), is the longest one-word palindrome in the Oxford English Dictionary. `word == word[::-1]` checks any palindrome.",
    "4.3": "`title()` isn't perfect: `\"it's\".title()` gives `\"It'S\"`, because it treats the apostrophe as the end of a word.",
    "4.4": "`find()` gives `-1` when the text isn't there, but `index()` raises a `ValueError` instead. Pick whichever suits your code.",
    "4.5": "Python calls `join()` on the separator: `\"-\".join(words)`. JavaScript does it the other way round, `words.join(\"-\")`, which trips up people who use both.",
    "4.6": "You can put underscores in numbers to make them easier to read: `1_000_000` is the same as `1000000`. This came in Python 3.6.",
    "4.7": "`\\n` is called a line feed. Old teleprinters needed two moves to start a new line, carriage return (`\\r`) and line feed (`\\n`), which is why Windows text files still end lines with both.",
    "4.8": "The Roman historian Suetonius wrote that Julius Caesar used a shift of 3 in his letters. A shift of 13, called ROT13, undoes itself when you apply it twice.",
    "5.1": "A Python list can hold different kinds of values at once, even other lists: `[1, \"two\", 3.0, [4]]` is fine.",
    "5.2": "Python's sort started as Timsort, written by Tim Peters for Python in 2002. Java later adopted it for sorting objects.",
    "5.3": "-40 is the one temperature that is the same in Celsius and Fahrenheit: -40 times 9, divided by 5, plus 32 is -40.",
    "5.4": "Tuples can be dictionary keys and lists can't, because a key must never change. `{(18.4, -66.1): \"San Juan\"}` works.",
    "5.5": "Python runs on dictionaries. A module's variables live in one, and `globals()` shows it.",
    "5.6": "`keys()`, `values()` and `items()` are live views: if the dictionary changes, a view you made earlier shows the change.",
    "5.7": "Checking `x in some_set` takes about the same time whether the set has 10 items or 10 million, because sets find items by a hash instead of looking through them.",
    "5.8": "The median, the middle score, is less thrown off by one extreme score than the average is. `import statistics` gives you both: `statistics.mean()` and `statistics.median()`.",
    "6.1": "Functions are values like any other. `print(len)` shows `<built-in function len>`.",
    "6.2": "`print()` itself returns `None`, so `print(print(\"hi\"))` shows `hi` and then `None`.",
    "6.3": "`print()` has keyword arguments with defaults: `sep=\" \"` goes between values and `end=\"\\n\"` goes at the end. `print(1, 2, sep=\"-\")` shows `1-2`.",
    "6.4": "Python looks names up in the order LEGB: Local, then Enclosing functions, then Global, then Built-in. That's how your own variable called `len` can hide the real `len()`.",
    "6.5": "`help(len)` shows the docstring of a built-in function. Your own functions get the same treatment when you give them a docstring.",
    "6.6": "`print()` uses `*args`. That's why it takes any number of values: `print(\"a\", \"b\", \"c\")`.",
    "6.7": "The name lambda comes from lambda calculus, a math system for describing functions that Alonzo Church created in the 1930s.",
    "6.8": "Length beats tricks. The US standards body NIST advises against forcing rules like \"must include a symbol\", and recommends long passphrases and checking them against lists of leaked passwords.",
    "7.1": "On September 9, 1947, operators of the Harvard Mark II computer found a moth stuck in a relay and taped it into their logbook as the \"First actual case of bug being found\". Engineers already said bug, which is why the note was funny.",
    "7.2": "Python's style is called EAFP: Easier to Ask Forgiveness than Permission. Try the thing and catch the error, instead of checking everything first.",
    "7.3": "Errors form a family tree. `except Exception` catches almost everything, but not `KeyboardInterrupt` (pressing Ctrl+C), so you can still stop a program.",
    "7.4": "`finally` runs even when the `try` block uses `return`. Python finishes the clean-up before handing the value back.",
    "7.5": "In 1996 the first Ariane 5 rocket broke up about 37 seconds after launch. Its software converted a number too big to fit, and nothing handled the error.",
    "7.6": "Python's own library makes its own error types too. `json.JSONDecodeError` is a kind of `ValueError`, so `except ValueError` catches it.",
    "7.7": "Running Python with the `-O` option skips every `assert`. That's why `assert` is for catching your own mistakes and not for checking what users type.",
    "7.8": "`1 / 0` stops a Python program with `ZeroDivisionError`. JavaScript quietly gives `Infinity` instead.",
    "8.1": "List comprehensions came in Python 2.0 (2000). The idea was borrowed from Haskell, another programming language.",
    "8.2": "Dictionary and set comprehensions came later than list ones, in Python 2.7 and 3.0.",
    "8.3": "Since Python 3.10, `zip(a, b, strict=True)` raises an error when the lists have different lengths instead of quietly stopping at the shorter one.",
    "8.4": "Starred unpacking like `first, *rest = items` arrived in Python 3.0.",
    "8.5": "`sum(n * n for n in range(1_000_000))` adds a million squares without ever keeping a million numbers in memory at once.",
    "8.6": "`a if condition else b` came in Python 2.5 (2006). There was a long debate about how it should look, and Guido van Rossum picked the final form himself.",
    "8.7": "Python keeps one copy of each small whole number from -5 to 256, so `is` can seem to work on them by luck. Always compare values with `==`.",
    "8.8": "Zipf's law: in a big pile of text, the second most common word appears about half as often as the first, the third about a third as often, and so on. In English the top word is \"the\".",
    "9.1": "Everything in Python is an object, even numbers: `(255).bit_length()` gives `8`.",
    "9.2": "`self` is only a convention. Any name would work, but every Python programmer uses `self`, so use it too.",
    "9.3": "`vars(obj)` shows an object's attributes as a dictionary, handy for seeing what an object holds right now.",
    "9.4": "Methods are class attributes too. A method is just a function stored on the class, shared by every object.",
    "9.5": "`bool` is a subclass of `int`, so `True + True` is `2`. Every class ultimately inherits from `object`.",
    "9.6": "\"Dunder\" is short for double underscore. `len(x)` really calls `x.__len__()`, and `a + b` calls `a.__add__(b)`.",
    "9.7": "Dataclasses were added in Python 3.7, in 2018.",
    "9.8": "Melvil Dewey published his Dewey Decimal system for arranging library books in 1876. Many libraries still use it.",
    "10.1": "Type `import this` to see The Zen of Python, 19 short rules of Python style written by Tim Peters, like \"Readability counts.\"",
    "10.2": "Python's `random` uses the Mersenne Twister, whose sequence only repeats after 2 ** 19937 - 1 numbers. It's still predictable, so passwords use the `secrets` module.",
    "10.3": "Counting letters is how simple codes like Caesar's are broken: in English text, `e` is the most common letter.",
    "10.4": "`math.comb(52, 5)` shows there are 2,598,960 different 5-card poker hands. `combinations` lists them one by one.",
    "10.5": "Britain and its American colonies skipped 11 days in September 1752 to switch calendars: September 2 was followed by September 14. Python's `date` ignores that and uses today's calendar for every date.",
    "10.6": "JSON came out of JavaScript and was popularized by Douglas Crockford in the early 2000s. It's now an official standard, RFC 8259.",
    "10.7": "Python reads its own `.py` files as UTF-8 text by default, so you can use accents and emoji in strings.",
    "10.8": "Python's `logging` module has the levels DEBUG, INFO, WARNING, ERROR and CRITICAL, numbered 10, 20, 30, 40 and 50.",
    "11.1": "Calling `iter()` on an iterator gives back the same iterator. That's why a `for` loop over an iterator uses it up.",
    "11.2": "`yield` arrived in Python 2.2, in 2001.",
    "11.3": "In the Fibonacci numbers (1, 1, 2, 3, 5, 8 and so on), each number divided by the one before gets closer and closer to the golden ratio, about 1.618.",
    "11.4": "Doug McIlroy came up with Unix pipes, which feed one program's output into the next, and they were added to Unix in 1973. Generator pipelines work the same way.",
    "11.5": "The computer scientist Peter Landin coined the word closure in 1964.",
    "11.6": "The `@` decorator syntax arrived in Python 2.4, in 2004. Since Python 3.5, `@` between two values also means matrix multiplication.",
    "11.7": "Absolute zero is -273.15 °C, or -459.67 °F. A property setter could refuse anything colder.",
    "11.8": "Euclid proved around 300 BC that the primes never run out. In October 2024 Luke Durant found the prime 2 ** 136279841 - 1, which has 41,024,320 digits, the largest known at the time.",
    "12.1": "Type hints came in Python 3.5 (2015). Python itself ignores them when the code runs. Tools like mypy read them to catch mistakes before you run anything.",
    "12.2": "`with` came in Python 2.5 (2006), to make sure clean-up like closing a file always happens.",
    "12.3": "Search Google for \"recursion\" and it asks \"Did you mean: recursion\". Python stops after about 1000 levels of calls by default, which `sys.getrecursionlimit()` shows.",
    "12.4": "In 2006 Joshua Bloch reported a bug in Java's own binary search that had gone unnoticed for about nine years: `(low + high) / 2` overflowed on huge lists. Python's whole numbers can't overflow, so `(low + high) // 2` is safe.",
    "12.5": "Python 3.6 redesigned dictionaries to use less memory, and that redesign is also what made them keep the order keys were added in.",
    "12.6": "`unittest` was modeled on JUnit, the Java testing tool by Kent Beck and Erich Gamma.",
    "12.7": "The Python Package Index (PyPI) holds hundreds of thousands of free packages, all installable with `pip install`.",
    "12.8": "Instagram's back end is built on Django, a web framework written in Python.",
}

# code, choices, index of the right choice, why. Choices are exactly what Python prints.
WARM = {
    "1.1": ('print("Hi")\nprint("there")', ["Hi there", "Hi\nthere", "Hithere"], 1, "Each print() ends with a new line, so the second one starts on the next line."),
    "1.2": ('# print("A")\nprint("B")  # print("C")', ["A\nB", "B", "B\nC"], 1, "Python skips everything after #, so only the middle print runs."),
    "1.3": ("print(7 // 2)\nprint(7 % 2)", ["3.5\n1", "3\n1", "3\n0.5"], 1, "// drops the remainder, so 7 // 2 is 3. % gives what's left over: 1."),
    "1.4": ("x = 5\nx = x + 2\nprint(x)", ["5", "7", "x + 2"], 1, "x = x + 2 works out the right side first (5 + 2), then stores 7 in x."),
    "1.5": ('print("ab" * 3)\nprint(len("hi there"))', ["ababab\n8", "ab3\n7", "ababab\n7"], 0, "* repeats text, and len() counts the space too: 8 characters."),
    "1.6": ('print("5" + "5")\nprint(int("5") + 5)', ["10\n10", "55\n10", "55\n55"], 1, "+ joins two strings, so \"5\" + \"5\" is \"55\". After int() it's real math."),
    "1.7": ('n = "4"   # what input() gives back\nprint(n * 2)', ["8", "44", "n2"], 1, "input() gives text, and text times 2 repeats it. Convert with int() to do math."),
    "1.8": ("print(round(2.5))\nprint(round(3.5))", ["3\n4", "2\n4", "2\n3"], 1, "Python rounds exact halves to the nearest even number, called banker's rounding. It avoids always pushing halves up."),
    "2.1": ('print(3 == 3.0)\nprint("3" == 3)', ["True\nTrue", "True\nFalse", "False\nFalse"], 1, "3 and 3.0 are the same number. \"3\" is text, and text is never equal to a number."),
    "2.2": ('t = 10\nif t > 20:\n    print("hot")\nprint("done")', ["hot\ndone", "done", "hot"], 1, "10 > 20 is False, so the indented line is skipped. The last line isn't indented, so it always runs."),
    "2.3": ('n = 7\nif n % 2 == 0:\n    print("even")\nelse:\n    print("odd")', ["even", "odd", "even\nodd"], 1, "7 % 2 is 1, so the if is False and the else runs. Only one of the two ever runs."),
    "2.4": ('score = 95\nif score >= 70:\n    print("C")\nelif score >= 90:\n    print("A")\nelse:\n    print("F")', ["A", "C", "C\nA"], 1, "95 >= 70 is True, so Python prints C and skips the rest. Put the strictest test first."),
    "2.5": ("print(True and False)\nprint(True or False)\nprint(not True)", ["False\nTrue\nFalse", "True\nTrue\nFalse", "False\nFalse\nTrue"], 0, "and needs both, or needs one, and not flips the value."),
    "2.6": ('print("Py" in "Python")\nprint("py" in "Python")', ["True\nTrue", "True\nFalse", "False\nFalse"], 1, "in is case sensitive: lowercase py doesn't appear in Python."),
    "2.7": ('a = "paper"\nb = "rock"\nif a == b:\n    print("Tie")\nelif a == "paper" and b == "rock":\n    print("A wins")\nelse:\n    print("B wins")', ["Tie", "A wins", "B wins"], 1, "Paper covers rock, and that's exactly the elif's condition."),
    "3.1": ("n = 3\nwhile n > 0:\n    print(n)\n    n -= 1", ["3\n2\n1", "3\n2\n1\n0", "2\n1\n0"], 0, "When n reaches 0, n > 0 is False, so the loop stops before printing 0."),
    "3.2": ("for i in range(2, 8, 2):\n    print(i)", ["2\n4\n6\n8", "2\n4\n6", "0\n2\n4\n6"], 1, "range stops before the end number, so 8 is left out."),
    "3.3": ("total = 1\nfor n in [2, 3, 4]:\n    total *= n\nprint(total)", ["9", "10", "24"], 2, "It multiplies: 1 × 2 × 3 × 4 = 24. Starting at 1 matters, since starting at 0 would give 0."),
    "3.4": ('count = 0\nfor ch in "Mississippi":\n    if ch == "s":\n        count += 1\nprint(count)', ["2", "4", "11"], 1, "Mississippi has four s's: Mi-ss-i-ss-ippi."),
    "3.5": ("for n in range(5):\n    if n == 1:\n        continue\n    if n == 3:\n        break\n    print(n)", ["0\n2", "0\n2\n4", "0\n1\n2"], 0, "1 is skipped by continue, and at 3 break ends the loop, so 4 never comes."),
    "3.6": ("count = 0\nfor a in range(3):\n    for b in range(4):\n        count += 1\nprint(count)", ["7", "12", "4"], 1, "The inner loop runs 4 times for each of the 3 outer turns: 3 × 4 = 12."),
    "3.7": ("tries = 0\nwhile True:\n    tries += 1\n    if tries == 3:\n        break\nprint(tries)", ["2", "3", "It never stops"], 1, "while True would run forever, but break leaves the loop once tries reaches 3."),
    "4.1": ('word = "Python"\nprint(word[1])\nprint(word[-1])', ["P\nn", "y\nn", "y\no"], 1, "Index 0 is P, so index 1 is y. -1 is always the last character."),
    "4.2": ('s = "boricua"\nprint(s[:4])\nprint(s[-3:])', ["bori\ncua", "boric\ncua", "bor\nua"], 0, "[:4] takes indexes 0 to 3. [-3:] takes the last three characters."),
    "4.3": ('s = "hello"\ns.upper()\nprint(s)', ["HELLO", "hello", "Hello"], 1, "upper() gives back a new string, but it isn't stored anywhere. s = s.upper() would keep it."),
    "4.4": ('f = "song.mp3"\nprint(f.find("."))\nprint(f.find("x"))', ["4\n-1", "5\n0", "4\nError"], 0, "The dot is at index 4 (s-o-n-g are 0 to 3). find() gives -1 when there's no match."),
    "4.5": ('print("a,b,,c".split(","))', ["['a', 'b', 'c']", "['a', 'b', '', 'c']", "['a,b,,c']"], 1, "With a separator, split() keeps the empty piece between two commas in a row."),
    "4.6": ('x = 3.14159\nprint(f"{x:.2f}")\nprint(f"{1500000:,}")', ["3.14\n1,500,000", "3.1\n1500000", "3.14159\n1,500,000"], 0, ".2f keeps 2 decimal places, and , adds thousands separators."),
    "4.7": ('print(len("a\\nb"))', ["3", "4", "2"], 0, "\\n is typed as two characters, but it's one character in the string: a new line."),
    "4.8": ('print(chr(ord("a") + 2))', ["c", "b", "99"], 0, "ord(\"a\") is 97, plus 2 is 99, and chr(99) is c."),
    "5.1": ('songs = ["a", "b", "c"]\nsongs.append("d")\nprint(len(songs), songs[-1])', ["3 c", "4 d", "4 c"], 1, "append() adds to the end, so the list grows to 4 and the last item is d."),
    "5.2": ("nums = [3, 1, 2]\nresult = nums.sort()\nprint(result)\nprint(nums)", ["[1, 2, 3]\n[1, 2, 3]", "None\n[1, 2, 3]", "[1, 2, 3]\n[3, 1, 2]"], 1, "sort() changes the list itself and returns None. sorted() is the one that gives back a new list."),
    "5.3": ('out = []\nfor w in ["hi", "yo"]:\n    out.append(w * 2)\nprint(out)', ["['hihi', 'yoyo']", "['hi', 'yo', 'hi', 'yo']", "['hi2', 'yo2']"], 0, "Each word is doubled first, then the result is appended as one item."),
    "5.4": ("a, b = 1, 2\na, b = b, a\nprint(a, b)", ["1 2", "2 1", "2 2"], 1, "The right side is worked out first, as (2, 1), and then unpacked. That's how Python swaps in one line."),
    "5.5": ('d = {"a": 1}\nd["a"] = 5\nd["b"] = 2\nprint(d)', ["{'a': 1, 'b': 2}", "{'a': 5, 'b': 2}", "{'a': 1, 'a': 5, 'b': 2}"], 1, "Keys are unique. Assigning to an existing key replaces its value."),
    "5.6": ('stock = {"mango": 3, "guava": 0}\nfor fruit in stock:\n    print(fruit)', ["mango\nguava", "3\n0", "mango 3\nguava 0"], 0, "Looping over a dictionary gives its keys. Use items() to get the values too."),
    "5.7": ("print(len({1, 2, 2, 3, 3, 3}))", ["6", "3", "1"], 1, "A set keeps one of each value, so only 1, 2 and 3 stay."),
    "5.8": ('book = {"Ada": [90]}\nbook["Ada"].append(100)\nprint(sum(book["Ada"]) / len(book["Ada"]))', ["95", "95.0", "190"], 1, "/ always gives a float, even when the answer is a whole number."),
    "6.1": ('def hi():\n    print("hi")\nprint("start")', ["hi\nstart", "start", "start\nhi"], 1, "def only defines the function. It never runs unless something calls hi()."),
    "6.2": ('def f(x):\n    return x * 2\n    print("never")\nprint(f(3))', ["6", "never\n6", "6\nnever"], 0, "return ends the function right away, so the print after it never runs."),
    "6.3": ('def tag(text, mark="!"):\n    return text + mark\nprint(tag("Hi"))\nprint(tag("Hi", mark="?"))', ["Hi!\nHi?", "Hi!\nHi!", "Hi\nHi?"], 0, "The default ! is used when mark is left out, and replaced when it's given."),
    "6.4": ("x = 1\ndef f():\n    x = 2\n    return x\nprint(f(), x)", ["2 2", "2 1", "1 1"], 1, "The x inside f is a separate, local x. The outside x stays 1."),
    "6.5": ("def double(n):\n    return n * 2\ndef quad(n):\n    return double(double(n))\nprint(quad(3))", ["6", "12", "9"], 1, "double(3) is 6, and double(6) is 12."),
    "6.6": ("def count(*args):\n    return len(args)\nprint(count(1, 2, 3), count())", ["3 0", "3 Error", "1 0"], 0, "*args collects every argument into a tuple, and with none it's an empty tuple."),
    "6.7": ('words = ["bb", "a", "ccc"]\nprint(sorted(words, key=len))', ["['a', 'bb', 'ccc']", "['ccc', 'bb', 'a']", "['bb', 'a', 'ccc']"], 0, "key=len sorts by length, shortest first."),
    "6.8": ("print(any([False, True]), all([False, True]))", ["True True", "True False", "False False"], 1, "any needs one True. all needs every one to be True."),
    "7.1": ('print("Score: " + 10)', ["Score: 10", "TypeError", "NameError"], 1, "+ can't join text and a number. str(10) or an f-string fixes it.", True),
    "7.2": ('try:\n    n = int("ten")\n    print("A")\nexcept ValueError:\n    print("B")\nprint("C")', ["A\nB\nC", "B\nC", "A\nC"], 1, "int(\"ten\") fails, so Python jumps straight to except and skips print(\"A\")."),
    "7.3": ('try:\n    [1, 2][5]\nexcept KeyError:\n    print("key")\nexcept IndexError:\n    print("index")', ["key", "index", "key\nindex"], 1, "A list position that isn't there is an IndexError, so only that block runs."),
    "7.4": ('def f():\n    try:\n        return "try"\n    finally:\n        print("finally")\nprint(f())', ["try", "try\nfinally", "finally\ntry"], 2, "finally runs before the function hands back its value, so finally prints first."),
    "7.5": ('def check(n):\n    if n < 0:\n        raise ValueError("negative")\n    return n\ntry:\n    print(check(-2))\nexcept ValueError as e:\n    print("Error:", e)', ["-2", "Error: negative", "negative"], 1, "raise stops check() and the except catches it. e prints as its message."),
    "7.6": ('class OopsError(Exception):\n    pass\ntry:\n    raise OopsError("spilled")\nexcept Exception as e:\n    print(type(e).__name__, e)', ["Exception spilled", "OopsError spilled", "spilled"], 1, "except Exception also catches every kind of Exception, and the error keeps its own type."),
    "7.7": ('x = 3\nassert x < 5, "too big"\nprint("ok")', ["ok", "AssertionError", "too big"], 0, "3 < 5 is True, so assert does nothing and the program carries on."),
    "7.8": ("print(10 / 4)\nprint(10 // 4)", ["2.5\n2", "2.5\n2.5", "2\n2"], 0, "/ gives the exact answer as a float. // drops the remainder."),
    "8.1": ("print([n * n for n in range(4) if n % 2 == 1])", ["[1, 9]", "[0, 4]", "[0, 1, 4, 9]"], 0, "Only odd n (1 and 3) pass the if, and they're squared."),
    "8.2": ('print({w: len(w) for w in ["sol", "luna"]})', ["{'sol': 3, 'luna': 4}", "{3: 'sol', 4: 'luna'}", "['sol', 'luna']"], 0, "The part before the colon is the key, and the part after is the value."),
    "8.3": ('for i, c in enumerate("ab", start=1):\n    print(i, c)', ["0 a\n1 b", "1 a\n2 b", "a 1\nb 2"], 1, "start=1 makes the count begin at 1, and enumerate gives the number first."),
    "8.4": ("a, *b = [1, 2, 3]\nprint(a, b)", ["1 2", "1 [2, 3]", "[1] [2, 3]"], 1, "The starred name collects everything left over into a list."),
    "8.5": ("print(all([]), any([]))", ["True False", "False False", "True True"], 0, "all of nothing has nothing that fails, so it's True. any of nothing has nothing True."),
    "8.6": ('n = 0\nprint("none" if n == 0 else "some")', ["none", "some", "0"], 0, "n == 0 is True, so the value before if is picked."),
    "8.7": ("a = [1]\nb = a\nc = a.copy()\nb.append(2)\nprint(a, c)", ["[1] [1]", "[1, 2] [1]", "[1, 2] [1, 2]"], 1, "b is another name for the same list as a. c is a separate copy, made before the append."),
    "8.8": ('pairs = [("b", 2), ("a", 2), ("c", 5)]\nprint(sorted(pairs, key=lambda p: (-p[1], p[0])))', ["[('c', 5), ('a', 2), ('b', 2)]", "[('a', 2), ('b', 2), ('c', 5)]", "[('c', 5), ('b', 2), ('a', 2)]"], 0, "-p[1] puts the highest count first, and p[0] breaks the tie alphabetically."),
    "9.1": ('class Dog:\n    def __init__(self, name):\n        self.name = name\na = Dog("Coco")\nb = Dog("Toby")\nprint(b.name)', ["Coco", "Toby", "name"], 1, "Each object keeps its own attributes."),
    "9.2": ("class Square:\n    def __init__(self, side):\n        self.side = side\n    def area(self):\n        return self.side * self.side\nprint(Square(3).area())", ["9", "6", "3"], 0, "Python passes the object in as self, so self.side is 3."),
    "9.3": ("class Jar:\n    def __init__(self):\n        self.coins = 0\n    def add(self, n):\n        self.coins += n\na = Jar()\nb = Jar()\na.add(5)\na.add(2)\nprint(a.coins, b.coins)", ["7 7", "7 0", "2 0"], 1, "Only a got coins. b is a different jar that still has 0."),
    "9.4": ("class C:\n    n = 0\nx = C()\ny = C()\nx.n = 5\nprint(x.n, y.n, C.n)", ["5 5 5", "5 0 0", "5 0 5"], 1, "x.n = 5 gives x its own n. The class's n, and y's, stay 0."),
    "9.5": ('class A:\n    def hi(self):\n        return "A"\nclass B(A):\n    pass\nprint(B().hi())', ["A", "B", "AttributeError"], 0, "B has no hi() of its own, so it uses the one it inherits from A."),
    "9.6": ("class Box:\n    def __init__(self, items):\n        self.items = items\n    def __len__(self):\n        return len(self.items)\nprint(len(Box([1, 2, 3])))", ["3", "1", "TypeError"], 0, "len() calls __len__, which counts the items."),
    "9.7": ("from dataclasses import dataclass\n@dataclass\nclass P:\n    x: int\n    y: int = 0\nprint(P(1))", ["P(x=1, y=0)", "P(1, 0)", "P(x=1)"], 0, "A dataclass writes a readable __repr__ for you, with every field, defaults included."),
    "9.8": ('class Shelf:\n    def __init__(self):\n        self.books = []\na = Shelf()\nb = Shelf()\na.books.append("Dune")\nprint(len(a.books), len(b.books))', ["1 1", "1 0", "0 0"], 1, "Each Shelf makes its own new list in __init__, so they don't share books."),
    "10.1": ("import math\nprint(math.floor(-2.5), math.ceil(-2.5))", ["-2 -3", "-3 -2", "-2 -2"], 1, "floor goes down the number line to -3, and ceil goes up to -2."),
    "10.2": ("import random\nrandom.seed(1)\na = random.randint(1, 100)\nrandom.seed(1)\nb = random.randint(1, 100)\nprint(a == b)", ["True", "False", "It changes every run"], 0, "The same seed gives the same sequence, so both picks match."),
    "10.3": ('from collections import Counter\nprint(Counter("banana").most_common(1))', ["[('a', 3)]", "[('b', 1)]", "[('n', 2)]"], 0, "banana has three a's, more than any other letter."),
    "10.4": ('from itertools import combinations\nprint(len(list(combinations("ABCD", 2))))', ["6", "12", "4"], 0, "Pairs where order doesn't matter: AB AC AD BC BD CD."),
    "10.5": ("from datetime import date\nprint((date(2026, 3, 1) - date(2026, 2, 1)).days)", ["28", "29", "30"], 0, "2026 isn't a leap year, so February has 28 days."),
    "10.6": ('import json\nprint(json.loads("[true, null]"))', ["[True, None]", "['true', 'null']", "[true, null]"], 0, "JSON's true becomes True and null becomes None."),
    "10.7": ('with open("t.txt", "w") as f:\n    f.write("a")\n    f.write("b")\nwith open("t.txt") as f:\n    print(f.read())', ["ab", "a\nb", "b"], 0, "write() doesn't add a new line, so the two pieces end up side by side."),
    "10.8": ('line = "2026-03-01 ERROR disk is full"\nprint(line.split(" ", 2)[2])', ["disk is full", "disk", "ERROR"], 0, "Splitting at most twice keeps the rest of the message together as the third piece."),
    "11.1": ("it = iter([1, 2, 3])\nnext(it)\nprint(list(it))\nprint(list(it))", ["[2, 3]\n[]", "[1, 2, 3]\n[1, 2, 3]", "[2, 3]\n[2, 3]"], 0, "next() used up 1, list() used up the rest, and an iterator never starts over."),
    "11.2": ("def g():\n    yield 1\n    yield 2\nx = g()\nprint(next(x), next(x))", ["1 1", "1 2", "2 2"], 1, "Each next() resumes the generator where it paused, at the next yield."),
    "11.3": ("from itertools import count, islice\nprint(list(islice(count(10, 5), 3)))", ["[10, 15, 20]", "[10, 11, 12]", "[5, 10, 15]"], 0, "count(10, 5) counts from 10 in steps of 5 forever, and islice takes the first 3."),
    "11.4": ("nums = (n * 2 for n in [1, 2, 3])\nprint(sum(nums))\nprint(sum(nums))", ["12\n12", "12\n0", "6\n6"], 1, "A generator can only be used once. The second sum finds nothing left."),
    "11.5": ("def make_adder(n):\n    def add(x):\n        return x + n\n    return add\nplus5 = make_adder(5)\nprint(plus5(10))", ["15", "10", "5"], 0, "add remembers n = 5 even after make_adder has finished."),
    "11.6": ('def twice(func):\n    def wrapper():\n        func()\n        func()\n    return wrapper\n@twice\ndef hi():\n    print("hi")\nhi()', ["hi", "hi\nhi", "Nothing is printed"], 1, "@twice swaps hi for wrapper, which calls the original hi two times."),
    "11.7": ("class T:\n    def __init__(self):\n        self.c = 100\n    @property\n    def f(self):\n        return self.c * 9 / 5 + 32\nprint(T().f)", ["212.0", "212", "100"], 0, "A property is read like an attribute, with no brackets. / makes it a float."),
    "11.8": ("print(next(n for n in range(10, 20) if n % 7 == 0))", ["14", "7", "21"], 0, "The first number from 10 up that divides by 7 is 14."),
    "12.1": ('def add(a: int, b: int) -> int:\n    return a + b\nprint(add("4", "2"))', ["6", "42", "TypeError"], 1, "Python doesn't enforce type hints, so it happily joins two strings."),
    "12.2": ('from contextlib import contextmanager\n@contextmanager\ndef box():\n    print("[")\n    yield\n    print("]")\nwith box():\n    print("hi")', ["[\nhi\n]", "hi\n[\n]", "[\n]\nhi"], 0, "The code before yield runs first, then the with block, then the code after yield."),
    "12.3": ("def f(n):\n    if n == 0:\n        return 0\n    return n + f(n - 1)\nprint(f(4))", ["10", "4", "0"], 0, "4 + 3 + 2 + 1 + 0 = 10. Each call hands the smaller problem down."),
    "12.4": ("steps = 0\nsize = 1000\nwhile size > 0:\n    size //= 2\n    steps += 1\nprint(steps)", ["10", "500", "1000"], 0, "Halving 1000 reaches 0 after 10 steps. That's why binary search is so fast."),
    "12.5": ('print(3 in {1: "a", 3: "b"})', ["True", "False", "b"], 0, "in on a dictionary checks its keys, and 3 is a key."),
    "12.6": ("print(0.1 + 0.2 == 0.3)", ["True", "False", "0.3"], 1, "0.1 + 0.2 is 0.30000000000000004 in binary floats. Tests compare floats with assertAlmostEqual."),
    "12.7": ("print(__name__)", ["__main__", "main", "None"], 0, "A file you run directly is named __main__. An imported one gets its module name."),
    "12.8": ('print("done 3".partition(" "))', ["('done', ' ', '3')", "['done', '3']", "('done', '3')"], 0, "partition always gives three parts: before, the separator, and after."),
}

B = []


def bonus(ch, **kw):
    kw["ch"] = ch
    B.append(kw)


bonus("c1", id="1.9", title="A day on Mars",
      body="""A day on Mars is called a **sol**. NASA's rovers run on Mars time, and a sol lasts 24 hours, 39 minutes and 35 seconds. That's a little longer than a day on Earth, so the mission teams' working hours shift later every day.

~~~
earth_day = 24 * 60 * 60
print(earth_day)
~~~

You already know everything you need: `*`, `+`, `-` and variables.""",
      task="""Make a variable `sol` holding the number of seconds in a sol, worked out from 24 hours, 39 minutes and 35 seconds. Then print `sol`, and on the next line print how many seconds longer a sol is than an Earth day.

It should print:

~~~
88775
2375
~~~""",
      starter="# 24 hours, 39 minutes and 35 seconds\n",
      test="""s = need("sol")
expect("88775" not in src and "2375" not in src, "Let Python work out both answers instead of typing them.")
expect(s == 88775, "sol should be 24 * 60 * 60 + 39 * 60 + 35, which is 88775. Yours is " + show(s))
expect(lines() == ["88775", "2375"], "It should print 88775, then 2375 (sol minus 24 * 60 * 60).")""",
      hints=["An hour is 60 * 60 seconds and a minute is 60 seconds.",
             "sol = 24 * 60 * 60 + 39 * 60 + 35",
             "print(sol) then print(sol - 24 * 60 * 60)"],
      solution="sol = 24 * 60 * 60 + 39 * 60 + 35\nprint(sol)\nprint(sol - 24 * 60 * 60)\n",
      wrong=["print(88775)\nprint(2375)\n", "sol = 24 * 60 * 60 + 39 * 60 + 35\nprint(sol)\n"],
      source="NASA: a Mars solar day lasts 24 hours, 39 minutes and 35 seconds.")

bonus("c2", id="2.8", title="Hurricane categories",
      body="""Forecasters at the US National Hurricane Center rate hurricanes on the **Saffir-Simpson scale**, using the storm's top sustained wind speed in miles per hour:

- Category 5: 157 or more
- Category 4: 130 to 156
- Category 3: 111 to 129
- Category 2: 96 to 110
- Category 1: 74 to 95
- Below 74 it isn't a hurricane yet: 39 to 73 is a **tropical storm**, and below 39 a **tropical depression**.

Hurricane Maria hit Puerto Rico on September 20, 2017 with winds of about 155 mph, a strong Category 4.

This is a job for `elif`: check from the strongest down, and the first match wins.

~~~
wind = 100
if wind >= 157:
    print("Category 5")
elif wind >= 130:
    print("Category 4")
else:
    print("Weaker than Category 4")
~~~""",
      task="""Read a wind speed with `int(input())` and print its rating, exactly like one of these:

~~~
Category 5
Category 4
Category 3
Category 2
Category 1
Tropical storm
Tropical depression
~~~

For 155 (Maria) it prints `Category 4`. The edges count: 74 is `Category 1` and 73 is `Tropical storm`. Check tries many speeds.""",
      starter='wind = int(input("Wind speed in mph: "))\n',
      inputs=["155"],
      test="""def want(w):
    if w >= 157: return "Category 5"
    if w >= 130: return "Category 4"
    if w >= 111: return "Category 3"
    if w >= 96: return "Category 2"
    if w >= 74: return "Category 1"
    if w >= 39: return "Tropical storm"
    return "Tropical depression"
for w in [155, 157, 156, 130, 129, 111, 110, 96, 95, 74, 73, 39, 38, 20, 185]:
    got = lines(run([str(w)]))
    expect(got == [want(w)], "For a wind of " + str(w) + " mph it should print " + want(w) + ". Yours printed " + (" / ".join(got) or "nothing"))""",
      hints=["Start with the strongest: if wind >= 157, then elif wind >= 130, and so on down.",
             "Each elif only needs the lower edge, because the bigger speeds were already caught above it.",
             "After elif wind >= 74: print(\"Category 1\") comes elif wind >= 39: print(\"Tropical storm\") and else: print(\"Tropical depression\")."],
      solution='wind = int(input("Wind speed in mph: "))\nif wind >= 157:\n    print("Category 5")\nelif wind >= 130:\n    print("Category 4")\nelif wind >= 111:\n    print("Category 3")\nelif wind >= 96:\n    print("Category 2")\nelif wind >= 74:\n    print("Category 1")\nelif wind >= 39:\n    print("Tropical storm")\nelse:\n    print("Tropical depression")\n',
      wrong=['wind = int(input())\nif wind > 157:\n    print("Category 5")\nelif wind > 130:\n    print("Category 4")\nelif wind > 111:\n    print("Category 3")\nelif wind > 96:\n    print("Category 2")\nelif wind > 74:\n    print("Category 1")\nelif wind > 39:\n    print("Tropical storm")\nelse:\n    print("Tropical depression")\n'],
      source="NOAA National Hurricane Center, Saffir-Simpson Hurricane Wind Scale; NHC report on Hurricane Maria (2017).")

bonus("c3", id="3.8", title="The 3n + 1 mystery",
      body="""Here's a real unsolved problem in math, posed by Lothar Collatz in 1937. Pick any whole number above 0 and repeat:

- If it's even, halve it.
- If it's odd, multiply by 3 and add 1.

Every number anyone has tried eventually reaches 1, and computers have checked every number into the quintillions (billions of billions). But nobody has proved it always happens. 6 takes 8 steps: 6, 3, 10, 5, 16, 8, 4, 2, 1. Tiny 27 takes 111 steps and climbs as high as 9232 on the way.

A `while` loop is perfect, because you don't know how many steps it will take:

~~~
n = 6
while n != 1:
    if n % 2 == 0:
        n = n // 2
    else:
        n = 3 * n + 1
    print(n)
~~~""",
      task="""Read a whole number `n` and count how many steps it takes to reach 1. Print `Steps: ` and the count, then `Highest: ` and the biggest number reached along the way (counting the start).

For 6 it should print:

~~~
Steps: 8
Highest: 16
~~~

For 1 it's `Steps: 0` and `Highest: 1`. Use `//` to halve, so the numbers stay whole (`6 // 2` is `3`, while `6 / 2` is `3.0`).""",
      starter='n = int(input("Start at: "))\n',
      inputs=["6"],
      test="""def collatz(n):
    steps, top = 0, n
    while n != 1:
        n = n // 2 if n % 2 == 0 else 3 * n + 1
        steps += 1
        top = max(top, n)
    return ["Steps: " + str(steps), "Highest: " + str(top)]
expect(uses("While"), "Use a while loop: you don't know ahead of time how many steps it takes.")
for n in [6, 27, 1, 7, 16]:
    got = lines(run([str(n)]))
    expect(got == collatz(n), "For " + str(n) + " it should print " + " / ".join(collatz(n)) + ". Yours printed " + (" / ".join(got) or "nothing"))""",
      hints=["Keep two counters before the loop: steps = 0 and highest = n.",
             "Inside while n != 1: change n, add 1 to steps, and if n > highest, set highest = n.",
             "After the loop: print(f\"Steps: {steps}\") and print(f\"Highest: {highest}\")."],
      solution='n = int(input("Start at: "))\nsteps = 0\nhighest = n\nwhile n != 1:\n    if n % 2 == 0:\n        n = n // 2\n    else:\n        n = 3 * n + 1\n    steps += 1\n    if n > highest:\n        highest = n\nprint(f"Steps: {steps}")\nprint(f"Highest: {highest}")\n',
      wrong=['n = int(input())\nsteps = 0\nhighest = 0\nwhile n != 1:\n    if n % 2 == 0:\n        n = n // 2\n    else:\n        n = 3 * n + 1\n    steps += 1\n    if n > highest:\n        highest = n\nprint(f"Steps: {steps}")\nprint(f"Highest: {highest}")\n'],
      source="Collatz conjecture (Lothar Collatz, 1937), still unproved; 27 takes 111 steps and peaks at 9232.")

bonus("c4", id="4.9", title="Palindrome sentences",
      body="""A **palindrome** reads the same backwards. Single words are easy with a slice, `word == word[::-1]`, but famous sentence palindromes only work if you ignore spaces, punctuation and capitals:

- A man, a plan, a canal: Panama!
- Was it a car or a cat I saw?
- Never odd or even.

So first build a cleaned-up version with only the letters, all lowercase. `isalpha()` tells you whether a character is a letter:

~~~
text = "Hi, Ana!"
letters = ""
for c in text.lower():
    if c.isalpha():
        letters += c
print(letters)
print(letters == letters[::-1])
~~~""",
      task="""Read a sentence. Ignoring everything that isn't a letter, and ignoring capitals, print `Palindrome` if it reads the same backwards and `Not a palindrome` if it doesn't.

`A man, a plan, a canal: Panama!` prints `Palindrome`, and `Hello there` prints `Not a palindrome`.""",
      starter='text = input("Sentence: ")\n',
      inputs=["A man, a plan, a canal: Panama!"],
      test="""cases = [("A man, a plan, a canal: Panama!", True), ("Was it a car or a cat I saw?", True), ("Never odd or even.", True),
         ("Hello there", False), ("tattarrattat", True), ("Race car", True), ("Palindrome", False), ("ab, BA", True), ("abc, CBA!", True), ("abca", False)]
for t, ok in cases:
    got = lines(run([t]))
    w = "Palindrome" if ok else "Not a palindrome"
    expect(got == [w], "For " + repr(t) + " it should print " + w + ". Yours printed " + (" / ".join(got) or "nothing"))""",
      hints=["Make a new string with only the letters: loop over text.lower() and keep c when c.isalpha().",
             "A string is a palindrome when it equals its reverse: letters == letters[::-1]",
             "Then if letters == letters[::-1]: print(\"Palindrome\") else: print(\"Not a palindrome\")"],
      solution='text = input("Sentence: ")\nletters = ""\nfor c in text.lower():\n    if c.isalpha():\n        letters += c\nif letters == letters[::-1]:\n    print("Palindrome")\nelse:\n    print("Not a palindrome")\n',
      wrong=['text = input()\nif text == text[::-1]:\n    print("Palindrome")\nelse:\n    print("Not a palindrome")\n',
             'text = input().replace(" ", "")\nif text.lower() == text.lower()[::-1]:\n    print("Palindrome")\nelse:\n    print("Not a palindrome")\n'],
      source="Classic English palindromes; tattarrattat (James Joyce, Ulysses).")

bonus("c5", id="5.9", title="Scrabble scores",
      body="""In the English edition of Scrabble every letter has a point value. Common letters are cheap and rare ones are worth a lot:

- 1 point: A E I O U L N S T R
- 2: D G
- 3: B C M P
- 4: F H V W Y
- 5: K
- 8: J X
- 10: Q Z

A dictionary is the natural way to look those up. Building one from a few strings saves typing all 26 letters by hand:

~~~
groups = {"aeioulnstr": 1, "dg": 2}
points = {}
for letters, value in groups.items():
    for letter in letters:
        points[letter] = value
print(points["d"], points["e"])
~~~""",
      task="""The starter builds `points`, a dictionary from every lowercase letter to its value. Read a word and print its score, like `quiz: 22` (q 10 + u 1 + i 1 + z 10).

Capitals count the same as lowercase, so `Quiz` also scores 22, and the word is printed in lowercase: `quiz: 22`.""",
      starter='groups = {"aeioulnstr": 1, "dg": 2, "bcmp": 3, "fhvwy": 4, "k": 5, "jx": 8, "qz": 10}\npoints = {}\nfor letters, value in groups.items():\n    for letter in letters:\n        points[letter] = value\n\nword = input("Word: ")\n',
      inputs=["quiz"],
      test="""vals = {}
for ls, v in {"aeioulnstr": 1, "dg": 2, "bcmp": 3, "fhvwy": 4, "k": 5, "jx": 8, "qz": 10}.items():
    for l in ls: vals[l] = v
for w in ["quiz", "Python", "jazz", "a", "Oxyphenbutazone", "coqui"]:
    want = w.lower() + ": " + str(sum(vals[c] for c in w.lower()))
    got = lines(run([w]))
    expect(got == [want], "For " + w + " it should print " + want + ". Yours printed " + (" / ".join(got) or "nothing"))""",
      hints=["Lowercase the word first: word = word.lower()",
             "Start total = 0 and loop over the word, adding points[letter] each time.",
             "print(f\"{word}: {total}\")"],
      solution='groups = {"aeioulnstr": 1, "dg": 2, "bcmp": 3, "fhvwy": 4, "k": 5, "jx": 8, "qz": 10}\npoints = {}\nfor letters, value in groups.items():\n    for letter in letters:\n        points[letter] = value\n\nword = input("Word: ").lower()\ntotal = 0\nfor letter in word:\n    total += points[letter]\nprint(f"{word}: {total}")\n',
      wrong=['groups = {"aeioulnstr": 1, "dg": 2, "bcmp": 3, "fhvwy": 4, "k": 5, "jx": 8, "qz": 10}\npoints = {}\nfor letters, value in groups.items():\n    for letter in letters:\n        points[letter] = value\nword = input()\nprint(f"{word}: {sum(points.get(c, 0) for c in word)}")\n'],
      source="Standard English-language Scrabble letter values (Hasbro/Mattel).")

bonus("c6", id="6.9", title="Catching card typos",
      body="""Credit card numbers have a built-in typo check called the **Luhn algorithm**, invented by IBM scientist Hans Peter Luhn (patented in 1960). Shops run it before ever contacting the bank. It catches every single mistyped digit, and most swaps of two neighboring digits:

- Start from the **rightmost** digit and move left.
- Double every **second** digit (the 2nd from the right, the 4th, and so on). If doubling gives more than 9, subtract 9.
- Add up all the digits, changed and unchanged. The number is valid when the total ends in 0 (`total % 10 == 0`).

`reversed()` walks through a string from the end, and `enumerate()` numbers the steps, so `i % 2 == 1` picks every second digit:

~~~
for i, d in enumerate(reversed("1234")):
    print(i, d)
~~~

The classic example `79927398713` is valid. It's a test number, not a real card.""",
      task="""Write `luhn(number)` that takes the number as text and returns `True` if it passes the Luhn check and `False` if not. Spaces are allowed and ignored, like `"4539 1488 0343 6467"`.

`luhn("79927398713")` is `True`, and changing any one digit, like `luhn("79927398710")`, makes it `False`.""",
      starter="def luhn(number):\n    digits = number.replace(\" \", \"\")\n",
      test="""f = need("luhn", "function")
def real(s):
    s = s.replace(" ", ""); t = 0
    for i, ch in enumerate(reversed(s)):
        d = int(ch)
        if i % 2 == 1:
            d *= 2
            if d > 9: d -= 9
        t += d
    return t % 10 == 0
for s in ["79927398713", "79927398710", "4539 1488 0343 6467", "4539 1488 0343 6468", "0", "18", "59", "1234567812345670", "1234567812345678", "4111 1111 1111 1111"]:
    got = f(s)
    expect(got is real(s), "luhn(" + repr(s) + ") should be " + str(real(s)) + ", not " + show(got) + ".")""",
      hints=["Keep a total. Loop with for i, ch in enumerate(reversed(digits)): and turn each ch into int(ch).",
             "When i % 2 == 1, double the digit, and if it's now more than 9, subtract 9.",
             "Add each digit to the total, and at the end return total % 10 == 0"],
      solution="def luhn(number):\n    digits = number.replace(\" \", \"\")\n    total = 0\n    for i, ch in enumerate(reversed(digits)):\n        d = int(ch)\n        if i % 2 == 1:\n            d *= 2\n            if d > 9:\n                d -= 9\n        total += d\n    return total % 10 == 0\n",
      wrong=["def luhn(number):\n    digits = number.replace(\" \", \"\")\n    total = 0\n    for i, ch in enumerate(digits):\n        d = int(ch)\n        if i % 2 == 1:\n            d *= 2\n            if d > 9:\n                d -= 9\n        total += d\n    return total % 10 == 0\n",
             "def luhn(number):\n    digits = number.replace(\" \", \"\")\n    total = 0\n    for i, ch in enumerate(reversed(digits)):\n        d = int(ch)\n        if i % 2 == 1:\n            d *= 2\n        total += d\n    return total % 10 == 0\n"],
      source="Luhn algorithm, H. P. Luhn, US patent 2,950,048 (1960); ISO/IEC 7812 card numbers.")

bonus("c7", id="7.9", title="A weather station's bad readings",
      body="""Real sensors glitch. A weather station's log might hold good readings like `29.5` mixed with junk like `ERR`, `--` or an empty line when the sensor dropped out. A program that crashes on the first bad line is useless, so the usual fix is: try to read each value, and count the ones you had to skip.

~~~
readings = ["29.5", "ERR", "31"]
for r in readings:
    try:
        print(float(r))
    except ValueError:
        print("skipped", r)
~~~""",
      task="""Read lines until `end`. Each line should be a temperature, but some are junk. Print the average of the good ones with 1 decimal place, then how many lines were skipped, like this for the sample input:

~~~
Average: 30.2
Skipped: 2
~~~

Use `try` and `except ValueError`. If no line was good, print `No good readings` and then the `Skipped:` line.""",
      starter="",
      inputs=["29.5", "ERR", "31.0", "", "30.1", "end"],
      test="""expect(uses("Try"), "Use try and except to skip lines that aren't numbers.")
def want(ls):
    good, bad = [], 0
    for x in ls:
        try: good.append(float(x))
        except ValueError: bad += 1
    return ([f"Average: {sum(good) / len(good):.1f}"] if good else ["No good readings"]) + [f"Skipped: {bad}"]
for ls in [["29.5", "ERR", "31.0", "", "30.1"], ["25", "26", "27"], ["--", "ERR"], [], ["-3.5", "oops", "4.5", "N/A"]]:
    got = lines(run(ls + ["end"]))
    expect(got == want(ls), "With " + ", ".join(repr(x) for x in ls) + " it should print " + " / ".join(want(ls)) + ". Yours printed " + (" / ".join(got) or "nothing"))""",
      hints=["Make good = [] and skipped = 0, then loop with while True: and break when the line is \"end\".",
             "Inside the loop: try: good.append(float(line)) and except ValueError: skipped += 1",
             "After the loop: if good: print(f\"Average: {sum(good) / len(good):.1f}\") else print(\"No good readings\"). Then print(f\"Skipped: {skipped}\")."],
      solution='good = []\nskipped = 0\nwhile True:\n    line = input()\n    if line == "end":\n        break\n    try:\n        good.append(float(line))\n    except ValueError:\n        skipped += 1\nif good:\n    print(f"Average: {sum(good) / len(good):.1f}")\nelse:\n    print("No good readings")\nprint(f"Skipped: {skipped}")\n',
      wrong=['good = []\nskipped = 0\nwhile True:\n    line = input()\n    if line == "end":\n        break\n    try:\n        good.append(float(line))\n    except ValueError:\n        skipped += 1\nprint(f"Average: {sum(good) / len(good):.1f}")\nprint(f"Skipped: {skipped}")\n'])

bonus("c8", id="8.9", title="The Olympic medal table",
      body="""At the Paris 2024 Olympics, the United States and China both won 40 gold medals. Most medal tables rank countries by golds first, then silvers to break a tie, then bronzes. The US had more silvers (44 to 27), so it finished first.

A sort key that returns a tuple does exactly that ranking, and the minus signs put the biggest numbers first:

~~~
teams = [("B", 2, 1, 0), ("A", 2, 3, 0), ("C", 5, 0, 0)]
for name, g, s, b in sorted(teams, key=lambda t: (-t[1], -t[2], -t[3])):
    print(name, g, s, b)
~~~""",
      task="""`medals` holds the real final counts for seven countries as `(country, gold, silver, bronze)`, in no particular order. Print them ranked (most golds, then silvers, then bronzes), numbered from 1, like `1. United States 40-44-42`. Use `sorted()` with a key and `enumerate()`.

Then print the country with the most medals in total, like `Most medals: United States (126)`. Notice Great Britain: 65 medals in total, but only 14 golds.""",
      starter='medals = [\n    ("France", 16, 26, 22),\n    ("China", 40, 27, 24),\n    ("Great Britain", 14, 22, 29),\n    ("Japan", 20, 12, 13),\n    ("United States", 40, 44, 42),\n    ("Netherlands", 15, 7, 12),\n    ("Australia", 18, 19, 16),\n]\n',
      test="""want = ["1. United States 40-44-42", "2. China 40-27-24", "3. Japan 20-12-13", "4. Australia 18-19-16", "5. France 16-26-22", "6. Netherlands 15-7-12", "7. Great Britain 14-22-29", "Most medals: United States (126)"]
expect(calls("sorted"), "Use sorted() with a key to rank the countries.")
expect(calls("enumerate"), "Use enumerate(..., start=1) for the numbers.")
expect("126" not in src, "Work out the 126 from the medal counts instead of typing it.")
got = lines()
expect(got[:7] == want[:7], "The ranking should be: " + " / ".join(want[:7]) + ". Yours printed " + (" / ".join(got[:7]) or "nothing"))
expect(got == want, "After the ranking, print: Most medals: United States (126)")""",
      hints=["Rank with sorted(medals, key=lambda t: (-t[1], -t[2], -t[3]))",
             "for i, (name, g, s, b) in enumerate(ranked, start=1): print(f\"{i}. {name} {g}-{s}-{b}\")",
             "top = max(medals, key=lambda t: t[1] + t[2] + t[3]), then print(f\"Most medals: {top[0]} ({top[1] + top[2] + top[3]})\")"],
      solution='medals = [\n    ("France", 16, 26, 22),\n    ("China", 40, 27, 24),\n    ("Great Britain", 14, 22, 29),\n    ("Japan", 20, 12, 13),\n    ("United States", 40, 44, 42),\n    ("Netherlands", 15, 7, 12),\n    ("Australia", 18, 19, 16),\n]\nranked = sorted(medals, key=lambda t: (-t[1], -t[2], -t[3]))\nfor i, (name, g, s, b) in enumerate(ranked, start=1):\n    print(f"{i}. {name} {g}-{s}-{b}")\ntop = max(medals, key=lambda t: t[1] + t[2] + t[3])\nprint(f"Most medals: {top[0]} ({top[1] + top[2] + top[3]})")\n',
      wrong=['medals = [\n    ("France", 16, 26, 22),\n    ("China", 40, 27, 24),\n    ("Great Britain", 14, 22, 29),\n    ("Japan", 20, 12, 13),\n    ("United States", 40, 44, 42),\n    ("Netherlands", 15, 7, 12),\n    ("Australia", 18, 19, 16),\n]\nranked = sorted(medals, key=lambda t: -t[1])\nfor i, (name, g, s, b) in enumerate(ranked, start=1):\n    print(f"{i}. {name} {g}-{s}-{b}")\ntop = max(medals, key=lambda t: t[1] + t[2] + t[3])\nprint(f"Most medals: {top[0]} ({top[1] + top[2] + top[3]})")\n'],
      source="Paris 2024 final medal table (IOC; NPR, Aug 11 2024).")

bonus("c9", id="9.9", title="A fraction class",
      body="""Computers store decimals in binary, so `0.1 + 0.2` isn't exactly `0.3`. Fractions avoid that by keeping a whole-number top and bottom. Python has a built-in `fractions.Fraction`, but building your own is a great way to practice special methods.

Fractions should always be stored in lowest terms, so `2/4` becomes `1/2`. `math.gcd()` gives the greatest common divisor, the biggest number that divides both:

~~~
import math
print(math.gcd(2, 4), math.gcd(6, 9))
print(0.1 + 0.2)
~~~

To add fractions: a/b + c/d = (a × d + c × b) / (b × d), then simplify.""",
      task="""Make a class `Fraction`:

- `__init__(self, top, bottom)` stores `top` and `bottom` divided by their gcd, so `Fraction(2, 4)` stores 1 and 2. (Bottoms are always positive here.)
- `__str__` returns text like `1/2`.
- `__add__` returns a new Fraction for the sum.
- `__eq__` is True when both tops and both bottoms match.

Then print `Fraction(1, 10) + Fraction(2, 10)`, which shows `3/10`.""",
      starter="import math\n\n\nclass Fraction:\n    def __init__(self, top, bottom):\n        pass\n",
      test="""F = need("Fraction", "class")
expect(str(F(2, 4)) == "1/2", "str(Fraction(2, 4)) should be 1/2, in lowest terms. Yours is " + show(str(F(2, 4))))
expect(F(2, 4).top == 1 and F(2, 4).bottom == 2, "Fraction(2, 4) should store top 1 and bottom 2.")
expect(str(F(1, 10) + F(2, 10)) == "3/10", "Fraction(1, 10) + Fraction(2, 10) should be 3/10.")
expect(str(F(1, 2) + F(1, 3)) == "5/6", "Fraction(1, 2) + Fraction(1, 3) should be 5/6.")
expect(str(F(1, 2) + F(1, 2)) == "1/1", "Fraction(1, 2) + Fraction(1, 2) should be 1/1 after simplifying.")
expect(F(1, 2) == F(3, 6), "Fraction(1, 2) == Fraction(3, 6) should be True.")
expect(not (F(1, 2) == F(2, 3)), "Fraction(1, 2) == Fraction(2, 3) should be False.")
expect(isinstance(F(1, 2) + F(1, 3), F), "__add__ should return a new Fraction.")
expect(lines()[-1:] == ["3/10"], "Finish by printing Fraction(1, 10) + Fraction(2, 10), which shows 3/10.")""",
      hints=["In __init__: g = math.gcd(top, bottom), then self.top = top // g and self.bottom = bottom // g",
             "__add__ returns Fraction(self.top * other.bottom + other.top * self.bottom, self.bottom * other.bottom). __init__ simplifies it.",
             "__str__ returns f\"{self.top}/{self.bottom}\" and __eq__ returns self.top == other.top and self.bottom == other.bottom"],
      solution='import math\n\n\nclass Fraction:\n    def __init__(self, top, bottom):\n        g = math.gcd(top, bottom)\n        self.top = top // g\n        self.bottom = bottom // g\n\n    def __str__(self):\n        return f"{self.top}/{self.bottom}"\n\n    def __add__(self, other):\n        return Fraction(self.top * other.bottom + other.top * self.bottom, self.bottom * other.bottom)\n\n    def __eq__(self, other):\n        return self.top == other.top and self.bottom == other.bottom\n\n\nprint(Fraction(1, 10) + Fraction(2, 10))\n',
      wrong=['class Fraction:\n    def __init__(self, top, bottom):\n        self.top = top\n        self.bottom = bottom\n\n    def __str__(self):\n        return f"{self.top}/{self.bottom}"\n\n    def __add__(self, other):\n        return Fraction(self.top * other.bottom + other.top * self.bottom, self.bottom * other.bottom)\n\n    def __eq__(self, other):\n        return self.top == other.top and self.bottom == other.bottom\n\n\nprint(Fraction(1, 10) + Fraction(2, 10))\n'])

bonus("c10", id="10.9", title="What day was it?",
      body="""`datetime` knows the calendar, leap years included, so it can tell you the weekday of any date. Apollo 11's lunar module landed on the Moon on July 20, 1969, a Sunday:

~~~
from datetime import date
d = date(1969, 7, 20)
print(d.strftime("%A"))
print((date(2026, 7, 20) - d).days)
~~~

`%A` is the weekday's full name. `%B` is the month's name and `%d` the day of the month with a leading zero, so `d.day` is handier when you want `5` instead of `05`.""",
      task="""Read a date like `1969-07-20`. Print the weekday, then how many days ago it was, counting from `today`, which the starter sets to December 17, 2026 (so your answer doesn't change each day):

~~~
Sunday
20969 days ago
~~~

Use `date.fromisoformat()` and `strftime("%A")`.""",
      starter='from datetime import date\n\ntoday = date(2026, 12, 17)\n',
      inputs=["1969-07-20"],
      test="""from datetime import date as _d
expect(calls("strftime"), "Use strftime(\\"%A\\") for the weekday.")
expect("20969" not in src, "Work out the number of days with date subtraction.")
for s in ["1969-07-20", "2017-09-20", "2000-01-01", "2026-12-17", "1952-07-25"]:
    d = _d.fromisoformat(s)
    want = [d.strftime("%A"), str((_d(2026, 12, 17) - d).days) + " days ago"]
    got = lines(run([s]))
    expect(got == want, "For " + s + " it should print " + " / ".join(want) + ". Yours printed " + (" / ".join(got) or "nothing"))""",
      hints=["d = date.fromisoformat(input(\"Date: \"))",
             "print(d.strftime(\"%A\"))",
             "print(f\"{(today - d).days} days ago\")"],
      solution='from datetime import date\n\ntoday = date(2026, 12, 17)\nd = date.fromisoformat(input("Date: "))\nprint(d.strftime("%A"))\nprint(f"{(today - d).days} days ago")\n',
      wrong=['from datetime import date\n\ntoday = date.today()\nd = date.fromisoformat(input("Date: "))\nprint(d.strftime("%A"))\nprint(f"{(today - d).days + 1} days ago")\n'],
      source="Apollo 11 landing: Sunday, July 20, 1969 (NASA).")

bonus("c11", id="11.9", title="Fibonacci and the golden ratio",
      body="""The Fibonacci numbers start 1, 1, and each next one is the sum of the two before: 1, 1, 2, 3, 5, 8, 13, 21 and so on. They're named after Leonardo of Pisa, known as Fibonacci, whose 1202 book Liber Abaci used them in a puzzle about breeding rabbits. They show up in nature too, like the spiral counts in sunflower heads and pine cones.

Divide each Fibonacci number by the one before it and the answers close in on the **golden ratio**, (1 + √5) / 2, about 1.6180339887.

An endless generator fits perfectly, because the sequence never stops. Unpacking updates both numbers at once:

~~~
a, b = 1, 1
a, b = b, a + b
print(a, b)
~~~""",
      task="""Write an endless generator `fib()` that yields 1, 1, 2, 3, 5, 8 and so on. Then:

- print the first 10 as a list, using `islice`
- print the 40th Fibonacci number divided by the 39th, rounded to 10 decimal places

~~~
[1, 1, 2, 3, 5, 8, 13, 21, 34, 55]
1.6180339887
~~~""",
      starter="from itertools import islice\n\n\ndef fib():\n    a, b = 1, 1\n",
      test="""g = need("fib", "function")
from itertools import islice as _isl
expect(uses("Yield"), "fib() should use yield.")
expect(list(_isl(g(), 12)) == [1, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144], "fib() should yield 1, 1, 2, 3, 5, 8, 13 and so on.")
expect(list(_isl(g(), 50))[-1] == 12586269025, "fib() should keep going forever; the 50th value should be 12586269025.")
expect("1.6180339887" not in src, "Work out the ratio from fib() instead of typing it.")
expect(lines() == ["[1, 1, 2, 3, 5, 8, 13, 21, 34, 55]", "1.6180339887"], "It should print the first 10 as a list, then 1.6180339887.")""",
      hints=["Inside fib: while True: yield a, then a, b = b, a + b",
             "print(list(islice(fib(), 10)))",
             "first40 = list(islice(fib(), 40)), then print(round(first40[39] / first40[38], 10))"],
      solution="from itertools import islice\n\n\ndef fib():\n    a, b = 1, 1\n    while True:\n        yield a\n        a, b = b, a + b\n\n\nprint(list(islice(fib(), 10)))\nfirst40 = list(islice(fib(), 40))\nprint(round(first40[39] / first40[38], 10))\n",
      wrong=["from itertools import islice\n\n\ndef fib():\n    a, b = 1, 1\n    for _ in range(10):\n        yield a\n        a, b = b, a + b\n\n\nprint(list(islice(fib(), 10)))\nprint(1.6180339887)\n"],
      source="Fibonacci, Liber Abaci (1202); golden ratio (1 + sqrt 5) / 2.")

bonus("c12", id="12.9", title="The Tower of Hanoi",
      body="""The Tower of Hanoi is a puzzle invented by the French mathematician Édouard Lucas in 1883. You have 3 pegs and a stack of disks, smallest on top. Move the whole stack to another peg, one disk at a time, never putting a bigger disk on a smaller one.

Lucas told a legend about priests moving 64 golden disks, with the world ending when they finish. The fewest moves for n disks is `2 ** n - 1`, so 64 disks at one move per second would take about 585 billion years.

The recursive answer is short. To move n disks from `start` to `end`:

- Move the top n - 1 disks out of the way, to `spare`.
- Move the biggest disk to `end`.
- Move the n - 1 disks from `spare` onto it.

~~~
print(2 ** 64 - 1)
print(round((2 ** 64 - 1) / (365.25 * 24 * 60 * 60) / 1_000_000_000), "billion years")
~~~""",
      task="""Write a recursive `hanoi(n, start, spare, end)` that prints each move like `A -> C` and **returns** how many moves it made. With 0 disks it does nothing and returns 0.

Then call `hanoi(3, "A", "B", "C")` and print `Moves: 7`, using what it returned.

For 2 disks the moves are `A -> B`, `A -> C`, `B -> C`.""",
      starter="def hanoi(n, start, spare, end):\n    if n == 0:\n        return 0\n",
      test="""h = need("hanoi", "function")
def sim(n):
    moves = []
    def go(k, a, b, c):
        if k == 0: return
        go(k - 1, a, c, b); moves.append(a + " -> " + c); go(k - 1, b, a, c)
    go(n, "A", "B", "C")
    return moves
for n in [0, 1, 2, 3, 5]:
    printed, ret = capture(h, n, "A", "B", "C")
    expect(lines(printed) == sim(n), "hanoi(" + str(n) + ", \\"A\\", \\"B\\", \\"C\\") should print " + str(2 ** n - 1) + " moves: " + (", ".join(sim(n)[:7]) or "none") + ("..." if n > 3 else "") + ". Yours printed " + (", ".join(lines(printed)[:7]) or "nothing"))
    expect(ret == 2 ** n - 1, "With " + str(n) + " disks hanoi should return " + str(2 ** n - 1) + ", the number of moves. Yours returned " + show(ret))
pegs = {"A": [3, 2, 1], "B": [], "C": []}
for m in sim(3):
    a, c = m.split(" -> ")
    disk = pegs[a].pop()
    expect(not pegs[c] or pegs[c][-1] > disk, "A move put a bigger disk on a smaller one.")
    pegs[c].append(disk)
expect(lines()[-1:] == ["Moves: 7"], "Finish by printing Moves: 7, from what hanoi(3, \\"A\\", \\"B\\", \\"C\\") returns.")
expect("Moves: 7" not in src, "Print the count that hanoi returns, instead of typing 7.")""",
      hints=["Recursive step: moves = hanoi(n - 1, start, end, spare) moves the small stack onto the spare peg.",
             "Then print(f\"{start} -> {end}\") for the big disk, and add hanoi(n - 1, spare, start, end) for the rest.",
             "Return the first count + 1 + the second count. Then: print(f\"Moves: {hanoi(3, 'A', 'B', 'C')}\")"],
      solution='def hanoi(n, start, spare, end):\n    if n == 0:\n        return 0\n    moves = hanoi(n - 1, start, end, spare)\n    print(f"{start} -> {end}")\n    moves += 1\n    moves += hanoi(n - 1, spare, start, end)\n    return moves\n\n\ntotal = hanoi(3, "A", "B", "C")\nprint(f"Moves: {total}")\n',
      wrong=['def hanoi(n, start, spare, end):\n    if n == 0:\n        return 0\n    moves = hanoi(n - 1, start, spare, end)\n    print(f"{start} -> {end}")\n    moves += 1\n    moves += hanoi(n - 1, spare, start, end)\n    return moves\n\n\ntotal = hanoi(3, "A", "B", "C")\nprint(f"Moves: {total}")\n'],
      source="Édouard Lucas, 1883 (as N. Claus de Siam); minimum moves 2^n - 1.")


# ---------------------------------------------------------------- new topics (kind="topic")
# Topics the chapters don't cover yet. Like bonus lessons, they don't count toward totals.

bonus("c2", id="2.9", kind="topic", title="match and case",
      body="""When one value can be many different things, a long chain of `elif x == ...` gets hard to read. Python 3.10 (October 2021) added `match`, which compares one value against a list of **patterns**:

~~~
light = "yellow"
match light:
    case "green":
        print("Go")
    case "yellow":
        print("Slow down")
    case "red":
        print("Stop")
~~~

How it works, step by step:

- `match light:` names the value to look at. It ends with a colon, and the `case` lines are indented under it.
- Each `case` gives one pattern, ends with a colon, and has its own indented block.
- Python tries the cases **from top to bottom** and runs only the **first** one that matches. Then it skips the rest, just like `elif`.

Two more tricks:

- `|` means "or" inside a pattern: `case "yellow" | "amber":` matches either word.
- `case _:` matches **anything**, so it works like `else`. Put it last, because a case after it could never be reached.

~~~
for word in ["amber", "purple"]:
    match word:
        case "yellow" | "amber":
            print(word, "means slow down")
        case _:
            print(word, "is not a traffic light color")
~~~

If no case matches and there's no `case _:`, nothing happens and the program carries on.""",
      task="""Build a voice command reader for a music player. Read one command with `input()` and use `match` to print the right reply:

- `play` prints `Playing`
- `pause` or `stop` prints `Paused` (use `|` so both share one case)
- `next` or `skip` prints `Next song`
- `back` prints `Previous song`
- anything else prints `Sorry, I didn't catch that`

Steps:

1. Store the command: `command = input("Command: ")`.
2. Write `match command:` and one `case` for each reply above.
3. Finish with `case _:` for everything else.

Commands are lowercase, so `Play` with a capital P counts as "anything else". Check tries every command, plus a few it doesn't know.""",
      starter='command = input("Command: ")\n',
      inputs=["skip"],
      test="""expect(uses("Match"), "Use a match statement with case lines, not if and elif.")
want = {"play": "Playing", "pause": "Paused", "stop": "Paused", "next": "Next song", "skip": "Next song", "back": "Previous song",
        "rewind": "Sorry, I didn't catch that", "Play": "Sorry, I didn't catch that", "": "Sorry, I didn't catch that"}
for c, w in want.items():
    got = lines(run([c]))
    expect(got == [w], "For the command " + repr(c) + " it should print " + w + ". Yours printed " + (" / ".join(got) or "nothing"))""",
      hints=["Start with match command: and under it case \"play\": with print(\"Playing\") indented one more level.",
             "Two words can share a case: case \"pause\" | \"stop\":",
             "The last case is case _: print(\"Sorry, I didn't catch that\") (double quotes outside, because of the apostrophe)."],
      solution='command = input("Command: ")\nmatch command:\n    case "play":\n        print("Playing")\n    case "pause" | "stop":\n        print("Paused")\n    case "next" | "skip":\n        print("Next song")\n    case "back":\n        print("Previous song")\n    case _:\n        print("Sorry, I didn\'t catch that")\n',
      wrong=['command = input()\nif command == "play":\n    print("Playing")\nelif command in ("pause", "stop"):\n    print("Paused")\nelif command in ("next", "skip"):\n    print("Next song")\nelif command == "back":\n    print("Previous song")\nelse:\n    print("Sorry, I didn\'t catch that")\n',
             'command = input()\nmatch command:\n    case "play":\n        print("Playing")\n    case "pause":\n        print("Paused")\n    case "next" | "skip":\n        print("Next song")\n    case "back":\n        print("Previous song")\n    case _:\n        print("Sorry, I didn\'t catch that")\n'],
      source="PEP 634/636, Python 3.10 (released October 4, 2021).")

bonus("c10", id="10.10", kind="topic", title="Why 0.1 + 0.2 isn't 0.3",
      body="""Try this, and be surprised:

~~~
print(0.1 + 0.2)
print(0.1 + 0.2 == 0.3)
~~~

This isn't a Python bug. Almost every language (JavaScript, Java, C and more) prints the same thing, because they all store decimals the same way, as **binary floating point** (the IEEE 754 standard).

**Why it happens.** Computers count in binary, powers of 2. Some fractions can't be written exactly in a number system: in normal decimal, 1/3 is 0.3333... forever. In binary, 1/10 is one of those never-ending numbers. So `0.1` is stored as the closest binary number, which is a tiny bit off. The tiny errors usually hide, but adding can make them show.

**Money is where it hurts.** Add a dime ten times and you don't quite get a dollar:

~~~
total = 0
for i in range(10):
    total += 0.1
print(total)
print(total == 1.0)
~~~

**The fix: Decimal.** The `decimal` module stores numbers in base 10, exactly like you write them. Three rules make it work:

- Make a Decimal from **text**: `Decimal("0.1")`. `Decimal(0.1)` copies the float's error.
- Decimals add, subtract and compare exactly.
- `quantize(Decimal("0.01"))` rounds to cents, and `ROUND_HALF_UP` rounds halves up, the way stores do. (`round()` rounds exact halves to the nearest even digit.)

~~~
from decimal import Decimal, ROUND_HALF_UP
print(Decimal("0.1") + Decimal("0.2"))
print(Decimal("0.1") + Decimal("0.2") == Decimal("0.3"))
print(Decimal(0.1))
print(Decimal("2.675").quantize(Decimal("0.01"), rounding=ROUND_HALF_UP))
~~~

For floats that only need to be close, like measurements, `math.isclose(a, b)` asks "close enough?" instead of `==`.""",
      task="""Write a register that adds up prices exactly. Read prices like `0.10` until the line `done`. Then print the total in dollars and cents, then a 7% tax rounded half up to the cent, then the grand total:

~~~
Total: $0.30
Tax: $0.02
Grand total: $0.32
~~~

That's for the prices `0.10` and `0.20`. Steps:

1. Import `Decimal` and `ROUND_HALF_UP` from `decimal`.
2. Start `total = Decimal("0")`. In a `while True` loop, read a line, `break` on `done`, and otherwise add `Decimal(line)`.
3. Work out `tax = (total * Decimal("0.07")).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)`.
4. Print each amount with `quantize(Decimal("0.01"))`, so whole dollars still show two decimals: `$5.00`, not `$5`.

Check tries lists where floats go wrong, like ten dimes. If `done` comes first, every amount is `$0.00`.""",
      starter='from decimal import Decimal, ROUND_HALF_UP\n\ntotal = Decimal("0")\n',
      inputs=["0.10", "0.20", "done"],
      test="""from decimal import Decimal as _D, ROUND_HALF_UP as _H
expect("Decimal(" in src, "Add the prices as Decimal values, like Decimal(line).")
def want(ps):
    t = sum((_D(p) for p in ps), _D("0")); c = _D("0.01")
    tax = (t * _D("0.07")).quantize(c, rounding=_H)
    return ["Total: $" + str(t.quantize(c)), "Tax: $" + str(tax), "Grand total: $" + str((t + tax).quantize(c))]
for ps in [["0.10", "0.20"], ["0.10"] * 10, ["19.99", "5.01"], ["2.50"], ["1.50"], [], ["0.07", "0.07", "0.07"], ["1.10", "2.20", "3.30"]]:
    got = lines(run(ps + ["done"]))
    expect(got == want(ps), "With the prices " + (", ".join(ps) or "none") + " it should print " + " / ".join(want(ps)) + ". Yours printed " + (" / ".join(got) or "nothing"))""",
      hints=["Loop: while True: line = input(), if line == \"done\": break, else total += Decimal(line)",
             "tax = (total * Decimal(\"0.07\")).quantize(Decimal(\"0.01\"), rounding=ROUND_HALF_UP)",
             "cents = Decimal(\"0.01\"), then print(f\"Total: ${total.quantize(cents)}\"), print(f\"Tax: ${tax}\") and print(f\"Grand total: ${(total + tax).quantize(cents)}\")"],
      solution='from decimal import Decimal, ROUND_HALF_UP\n\ntotal = Decimal("0")\nwhile True:\n    line = input("Price: ")\n    if line == "done":\n        break\n    total += Decimal(line)\ncents = Decimal("0.01")\ntax = (total * Decimal("0.07")).quantize(cents, rounding=ROUND_HALF_UP)\nprint(f"Total: ${total.quantize(cents)}")\nprint(f"Tax: ${tax}")\nprint(f"Grand total: ${(total + tax).quantize(cents)}")\n',
      wrong=['total = 0\nwhile True:\n    line = input()\n    if line == "done":\n        break\n    total += float(line)\ntax = round(total * 0.07, 2)\nprint(f"Total: ${total:.2f}")\nprint(f"Tax: ${tax:.2f}")\nprint(f"Grand total: ${total + tax:.2f}")\n',
             'from decimal import Decimal, ROUND_HALF_UP\n\ntotal = Decimal("0")\nwhile True:\n    line = input()\n    if line == "done":\n        break\n    total += Decimal(line)\ncents = Decimal("0.01")\ntax = (total * Decimal("0.07")).quantize(cents)\nprint(f"Total: ${total.quantize(cents)}")\nprint(f"Tax: ${tax}")\nprint(f"Grand total: ${(total + tax).quantize(cents)}")\n'],
      source="IEEE 754 binary floating point; Python docs, Floating-Point Arithmetic: Issues and Limitations; decimal module.")

bonus("c10", id="10.11", kind="topic", title="Finding patterns with regex",
      body="""`find()` and `in` look for one exact piece of text. A **regular expression** (regex) describes a **pattern** instead, like "five digits in a row" or "a word that starts with #". The `re` module handles them, and the same pattern language works in JavaScript, text editors, spreadsheets and the command line.

The building blocks you need most:

- `\\d` is any digit, 0 to 9. `\\w` is any letter, digit or underscore. `.` is any character at all.
- `+` means "one or more of the thing before". `{5}` means "exactly 5 of it". `?` means "maybe one".
- `\\b` is a **word boundary**, the edge of a word, so `\\b\\d{5}\\b` won't grab 5 digits out of the middle of a longer number.
- Write patterns as **raw strings**, `r"..."`, so Python leaves the backslashes alone.

The three functions to start with:

- `re.findall(pattern, text)` gives a list of every match.
- `re.search(pattern, text)` finds the first match, or `None`. `.group()` gives the matched text.
- `re.sub(pattern, new, text)` replaces every match.

~~~
import re
post = "Beach day! #sun #PuertoRico costs $12.50, call 787-555-0100"
print(re.findall(r"#\\w+", post))
print(re.findall(r"\\d+", post))
print(re.search(r"\\d{3}-\\d{3}-\\d{4}", post).group())
print(re.sub(r"\\d", "*", "PIN 1234"))
~~~

Notice that `\\d+` grabbed `12` and `50` separately: `.` isn't a digit, so the match stops there.""",
      task="""US ZIP codes are 5 digits, and Puerto Rico's begin with `006`, `007` or `009` (the US Virgin Islands use `008`). Read a line of text, then:

1. Use `re.findall(r"\\b\\d{5}\\b", text)` to find every 5-digit ZIP code.
2. Print each one on its own line, in the order they appear.
3. Print `Puerto Rico: ` and how many of them start with `006`, `007` or `009`. `zip_code.startswith(("006", "007", "009"))` checks all three at once.

For `Ship to 00901 San Juan, or 10001 New York, or 00680 Mayagüez` it prints:

~~~
00901
10001
00680
Puerto Rico: 2
~~~

Longer numbers like the phone number `7875550100` must not count, which is what `\\b` takes care of. If there are no ZIP codes, it prints only `Puerto Rico: 0`.""",
      starter='import re\n\ntext = input("Text: ")\n',
      inputs=["Ship to 00901 San Juan, or 10001 New York, or 00680 Mayagüez"],
      test="""import re as _re
expect(calls("findall"), "Use re.findall() to find the ZIP codes.")
for t in ["Ship to 00901 San Juan, or 10001 New York, or 00680 Mayagüez", "No codes here", "Call 7875550100 or mail 00725 Caguas",
          "St. Thomas 00802 and Ponce 00731", "90210, 00936.", "1234 is too short"]:
    zs = _re.findall(r"\\b\\d{5}\\b", t)
    want = zs + ["Puerto Rico: " + str(sum(z.startswith(("006", "007", "009")) for z in zs))]
    got = lines(run([t]))
    expect(got == want, "For " + repr(t) + " it should print " + " / ".join(want) + ". Yours printed " + (" / ".join(got) or "nothing"))""",
      hints=["zips = re.findall(r\"\\b\\d{5}\\b\", text) gives a list of strings.",
             "Loop over zips and print each one. Count the Puerto Rico ones as you go.",
             "if z.startswith((\"006\", \"007\", \"009\")): count += 1, then print(f\"Puerto Rico: {count}\") after the loop."],
      solution='import re\n\ntext = input("Text: ")\nzips = re.findall(r"\\b\\d{5}\\b", text)\ncount = 0\nfor z in zips:\n    print(z)\n    if z.startswith(("006", "007", "009")):\n        count += 1\nprint(f"Puerto Rico: {count}")\n',
      wrong=['import re\n\ntext = input()\nzips = re.findall(r"\\d{5}", text)\ncount = 0\nfor z in zips:\n    print(z)\n    if z.startswith(("006", "007", "009")):\n        count += 1\nprint(f"Puerto Rico: {count}")\n',
             'import re\n\ntext = input()\nzips = re.findall(r"\\b\\d{5}\\b", text)\ncount = 0\nfor z in zips:\n    print(z)\n    if z.startswith("00"):\n        count += 1\nprint(f"Puerto Rico: {count}")\n'],
      source="USPS: ZIP codes 006-007 and 009 serve Puerto Rico, 008 the US Virgin Islands.")

bonus("c10", id="10.12", kind="topic", title="Reading CSV files",
      body="""**CSV** (comma-separated values) is the plain-text format spreadsheets use to share tables. Excel, Google Sheets and Numbers all export it. Each line is a row and commas split the columns. The first line is usually the **header**, the column names:

~~~
print("item,qty,price")
print("Café con leche,2,3.50")
print('"Quesito, guava",3,1.75')
~~~

Why not just `split(",")`? Look at row 3. When a value contains a comma, CSV wraps it in quotes, and `split` cuts it in the wrong place:

~~~
print('"Quesito, guava",3,1.75'.split(","))
~~~

The `csv` module understands the quotes. `csv.DictReader` reads the header for you and gives each row as a dictionary keyed by column name:

~~~
import csv
with open("sales.csv", "w") as f:
    f.write('item,qty,price\\nCafé con leche,2,3.50\\n"Quesito, guava",3,1.75\\n')
with open("sales.csv", newline="") as f:
    for row in csv.DictReader(f):
        print(row["item"], "|", row["qty"], "|", row["price"])
~~~

Two things to remember:

- Open CSV files with `newline=""`. The csv module handles line endings itself.
- Every value comes back as **text**. Convert with `int()` or `float()` (or `Decimal()` for money) before doing math.

`csv.writer(f).writerow([...])` writes a row and adds the quotes where they're needed.""",
      task="""The starter writes a bakery's sales log to `sales.csv`. Read it back with `csv.DictReader` and work out the money each item brought in (`qty` times `price`). Then:

1. Print each item and its revenue with 2 decimals, highest revenue first, like `Pan sobao: $18.00`.
2. Print `Total: ` and the whole day's revenue with 2 decimals.

An item can appear on more than one row, so add its rows together (a dictionary with `get(item, 0)` works well). It should print:

~~~
Quesito, guava: $26.25
Pan sobao: $18.00
Café con leche: $14.00
Mallorca: $11.25
Total: $69.50
~~~

Don't change how the file is written, and read it with `csv`, not `split()`.""",
      starter='import csv\n\nwith open("sales.csv", "w", newline="") as f:\n    f.write("item,qty,price\\n")\n    f.write("Café con leche,2,3.50\\n")\n    f.write(\'"Quesito, guava",5,1.75\\n\')\n    f.write("Pan sobao,4,4.50\\n")\n    f.write("Mallorca,3,3.75\\n")\n    f.write(\'"Quesito, guava",10,1.75\\n\')\n    f.write("Café con leche,2,3.50\\n")\n\n# Read sales.csv below\n',
      test="""expect(calls("DictReader") or calls("reader"), "Read the file with csv.DictReader (or csv.reader).")
expect(lines() == ["Quesito, guava: $26.25", "Pan sobao: $18.00", "Café con leche: $14.00", "Mallorca: $11.25", "Total: $69.50"],
       "It should print the four items, highest revenue first, then Total: $69.50. Yours printed " + (" / ".join(lines()) or "nothing"))""",
      hints=["with open(\"sales.csv\", newline=\"\") as f: and loop for row in csv.DictReader(f):",
             "money = int(row[\"qty\"]) * float(row[\"price\"]), then revenue[row[\"item\"]] = revenue.get(row[\"item\"], 0) + money",
             "for item, amount in sorted(revenue.items(), key=lambda p: -p[1]): print(f\"{item}: ${amount:.2f}\"), then print(f\"Total: ${sum(revenue.values()):.2f}\")"],
      solution='import csv\n\nwith open("sales.csv", "w", newline="") as f:\n    f.write("item,qty,price\\n")\n    f.write("Café con leche,2,3.50\\n")\n    f.write(\'"Quesito, guava",5,1.75\\n\')\n    f.write("Pan sobao,4,4.50\\n")\n    f.write("Mallorca,3,3.75\\n")\n    f.write(\'"Quesito, guava",10,1.75\\n\')\n    f.write("Café con leche,2,3.50\\n")\n\nrevenue = {}\nwith open("sales.csv", newline="") as f:\n    for row in csv.DictReader(f):\n        money = int(row["qty"]) * float(row["price"])\n        revenue[row["item"]] = revenue.get(row["item"], 0) + money\nfor item, amount in sorted(revenue.items(), key=lambda p: -p[1]):\n    print(f"{item}: ${amount:.2f}")\nprint(f"Total: ${sum(revenue.values()):.2f}")\n',
      wrong=['import csv\n\nwith open("sales.csv", "w", newline="") as f:\n    f.write("item,qty,price\\n")\n    f.write("Café con leche,2,3.50\\n")\n    f.write(\'"Quesito, guava",5,1.75\\n\')\n    f.write("Pan sobao,4,4.50\\n")\n    f.write("Mallorca,3,3.75\\n")\n    f.write(\'"Quesito, guava",10,1.75\\n\')\n    f.write("Café con leche,2,3.50\\n")\n\nrevenue = {}\nwith open("sales.csv", newline="") as f:\n    for row in csv.DictReader(f):\n        revenue[row["item"]] = int(row["qty"]) * float(row["price"])\nfor item, amount in sorted(revenue.items(), key=lambda p: -p[1]):\n    print(f"{item}: ${amount:.2f}")\nprint(f"Total: ${sum(revenue.values()):.2f}")\n'],
      source="RFC 4180 (CSV); Python csv module docs.")


# ---------------------------------------------------------------- fix the bug (kind="fix")
FIX_INTRO = "**How to fix a bug**, the same way every time:\n\n1. **Run** the code and read what it prints (or the error's last line).\n2. **Compare** it with what it should print. Where does it first go wrong?\n3. **Find** the line responsible. Add a `print()` to look at a value if you're not sure.\n4. **Change as little as you can**, then run again."

bonus("c1", id="1.10", kind="fix", title="Pizza party",
      body="""This program plans a pizza party: it asks how many people are coming and works out how many slices to order, at 3 slices each. Somebody tested it with 4 people and got a very strange answer.

""" + FIX_INTRO + """

A clue: remember what `input()` always gives back, and what `*` does to text.

~~~
print("4" * 3)
print(int("4") * 3)
~~~""",
      task="""Fix the program so that for 4 people it prints:

~~~
Slices: 12
Pizzas: 2
~~~

A pizza has 8 slices, and you can't order part of a pizza, so the starter rounds up with `(slices + 7) // 8`. Leave that line alone. There's **one** bug, and it's a small one. Check tries other numbers of people too.""",
      starter='people = input("How many people? ")\nslices = people * 3\npizzas = (slices + 7) // 8\nprint(f"Slices: {slices}")\nprint(f"Pizzas: {pizzas}")\n',
      inputs=["4"],
      test="""for n in [4, 1, 8, 10, 3]:
    s = n * 3
    want = ["Slices: " + str(s), "Pizzas: " + str((s + 7) // 8)]
    got = lines(run([str(n)]))
    expect(got == want, "For " + str(n) + " people it should print " + " / ".join(want) + ". Yours printed " + (" / ".join(got) or "nothing"))""",
      hints=["Run it with 4. Slices should be 12, but what does it print?",
             "people is the text \"4\", and \"4\" * 3 is \"444\".",
             "Convert the answer: people = int(input(\"How many people? \"))"],
      solution='people = int(input("How many people? "))\nslices = people * 3\npizzas = (slices + 7) // 8\nprint(f"Slices: {slices}")\nprint(f"Pizzas: {pizzas}")\n',
      wrong=['people = int(input())\nslices = people * 3\npizzas = slices // 8\nprint(f"Slices: {slices}")\nprint(f"Pizzas: {pizzas}")\n'])

bonus("c2", id="2.10", kind="fix", title="Sunscreen warning",
      body="""Weather apps show the **UV index**, a measure of how strong the sun's burning rays are. The World Health Organization's scale is:

- 0 to 2: Low
- 3 to 5: Moderate
- 6 to 7: High
- 8 to 10: Very high
- 11 or more: Extreme

In Puerto Rico the midday UV index regularly reaches the very high and extreme range, which is why this app matters. But it says a UV index of 9 is only Moderate.

""" + FIX_INTRO + """

A clue: with `elif`, the **first** true condition wins, and Python never looks at the rest.""",
      task="""Fix the program so it prints the right level for every UV index from 0 to 15. For 9 it prints `Very high`, for 6 `High`, for 11 `Extreme`.

There are **two** bugs:

- One is about the **order** of the checks.
- One is about a single **edge**: try 8, which is the first Very high number.

Keep the same messages. Check tries every whole number from 0 to 15.""",
      starter='uv = int(input("UV index: "))\nif uv >= 3:\n    print("Moderate")\nelif uv >= 6:\n    print("High")\nelif uv > 8:\n    print("Very high")\nelif uv >= 11:\n    print("Extreme")\nelse:\n    print("Low")\n',
      inputs=["9"],
      test="""def want(u):
    return "Extreme" if u >= 11 else "Very high" if u >= 8 else "High" if u >= 6 else "Moderate" if u >= 3 else "Low"
for u in range(16):
    got = lines(run([str(u)]))
    expect(got == [want(u)], "For a UV index of " + str(u) + " it should print " + want(u) + ". Yours printed " + (" / ".join(got) or "nothing"))""",
      hints=["Run it with 9. uv >= 3 is already True, so Moderate wins before the others get a turn.",
             "Put the strongest check first: Extreme (>= 11), then Very high, then High, then Moderate.",
             "Very high starts at 8, so it needs uv >= 8, not uv > 8."],
      solution='uv = int(input("UV index: "))\nif uv >= 11:\n    print("Extreme")\nelif uv >= 8:\n    print("Very high")\nelif uv >= 6:\n    print("High")\nelif uv >= 3:\n    print("Moderate")\nelse:\n    print("Low")\n',
      wrong=['uv = int(input())\nif uv >= 11:\n    print("Extreme")\nelif uv > 8:\n    print("Very high")\nelif uv >= 6:\n    print("High")\nelif uv >= 3:\n    print("Moderate")\nelse:\n    print("Low")\n'],
      source="WHO Global Solar UV Index: A Practical Guide (2002) exposure categories.")

bonus("c3", id="3.9", kind="fix", title="Weekly step average",
      body="""A fitness tracker stores your step counts for the 7 days of the week, and this program should print the total and the daily average. Health guides often mention 10,000 steps a day, which started as a 1960s Japanese pedometer ad. Studies since have found real benefits starting well below that.

Something's off: the total is far too small, and one day seems to be missing.

""" + FIX_INTRO + """

A clue: put `print(day, total)` inside the loop, run it, and watch how `total` changes each time around.""",
      task="""Fix the program so that it prints:

~~~
Total: 58835
Average: 8405
~~~

There are **two** bugs:

1. The total is reset at the wrong moment. An accumulator should start **once**, before the loop.
2. The loop skips one day. Remember that `range` stops **before** its end number, and that list positions start at 0.

The average is rounded down with `//`. Keep that. Check also tries a different week.""",
      starter='steps = [8432, 12010, 6580, 9945, 7120, 4388, 10360]\nfor day in range(1, 7):\n    total = 0\n    total += steps[day]\nprint(f"Total: {total}")\nprint(f"Average: {total // 7}")\n',
      test="""expect(lines() == ["Total: 58835", "Average: 8405"], "It should print Total: 58835 and Average: 8405. Yours printed " + (" / ".join(lines()) or "nothing"))
ns2 = src.replace("[8432, 12010, 6580, 9945, 7120, 4388, 10360]", "[1000, 2000, 3000, 4000, 5000, 6000, 7000]")
expect(ns2 != src, "Keep the steps list as it is, so Check can try another week too.")
o = capture(exec, ns2, {"__builtins__": __builtins__})[0]
expect(lines(o) == ["Total: 28000", "Average: 4000"], "With another week, 1000 to 7000 steps, it should print Total: 28000 and Average: 4000. Yours printed " + (" / ".join(lines(o)) or "nothing"))""",
      hints=["Add print(day, total) in the loop. total goes back to 0 every turn, so only the last day survives.",
             "Move total = 0 above the for line.",
             "range(1, 7) gives 1 to 6, so steps[0] is never added. Use range(7), or loop for s in steps: directly."],
      solution='steps = [8432, 12010, 6580, 9945, 7120, 4388, 10360]\ntotal = 0\nfor day in range(7):\n    total += steps[day]\nprint(f"Total: {total}")\nprint(f"Average: {total // 7}")\n',
      wrong=['steps = [8432, 12010, 6580, 9945, 7120, 4388, 10360]\ntotal = 0\nfor day in range(1, 7):\n    total += steps[day]\nprint(f"Total: {total}")\nprint(f"Average: {total // 7}")\n'],
      source="Tudor-Locke et al. and Lee et al. (JAMA Intern Med 2019) on step counts; 'manpo-kei' pedometer marketing, Japan 1965.")

bonus("c4", id="4.10", kind="fix", title="Hashtag maker",
      body="""This program turns an event name into a hashtag: all lowercase, an underscore `_` between words, and `#` in front. Typed as `  Puerto Rico Day Parade  `, it should give `#puerto_rico_day_parade`.

Instead it prints something long and strange that mentions a "built-in method".

""" + FIX_INTRO + """

Two clues:

~~~
name = "  Hi  "
name.strip()
print("[" + name + "]")
print("Hi".lower)
print("Hi".lower())
~~~

A string method gives back a **new** string, and a method needs its brackets `()` to actually run.""",
      task="""Fix the program so that `  Puerto Rico Day Parade  ` prints `#puerto_rico_day_parade`, with no underscores at the ends.

There are **two** bugs, and both are about how methods work:

1. One method's result is thrown away instead of stored.
2. One method is never called.

Keep the program's steps in the same order. Check tries other names too, with extra spaces and capitals.""",
      starter='name = input("Event name: ")\nname.strip()\ntag = name.replace(" ", "_")\nprint("#" + tag.lower)\n',
      inputs=["  Puerto Rico Day Parade  "],
      test="""for t in ["  Puerto Rico Day Parade  ", "Fiestas de la Calle San Sebastián", "PYTHON", " a b c ", "Noche"]:
    want = "#" + t.strip().replace(" ", "_").lower()
    got = lines(run([t]))
    expect(got == [want], "For " + repr(t) + " it should print " + want + ". Yours printed " + (" / ".join(got) or "nothing"))""",
      hints=["Run it: the message about a built-in method means a method was used without its brackets.",
             "tag.lower has no (), so Python prints the method itself. Write tag.lower()",
             "Without strip, the spaces at the ends become underscores. name.strip() on its own line does nothing lasting. Store it: name = name.strip()"],
      solution='name = input("Event name: ")\nname = name.strip()\ntag = name.replace(" ", "_")\nprint("#" + tag.lower())\n',
      wrong=['name = input()\nname.strip()\ntag = name.replace(" ", "_")\nprint("#" + tag.lower())\n'])

bonus("c5", id="5.10", kind="fix", title="Most played song",
      body="""A music app keeps a list with one entry for every time a song was played. This program should count the plays per song and name the most played one. Instead every song shows 0 plays, and the "most played" song isn't the right one.

""" + FIX_INTRO + """

Two clues:

~~~
counts = {}
counts["a"] = counts.get("a", 0)
print(counts)
print(max({"zebra": 1, "apple": 50}))
~~~

`max()` on a dictionary compares its **keys**, alphabetically for text. To compare by value, give it a key function: `max(counts, key=counts.get)`.""",
      task="""Fix the program so it prints each song's plays in the order the songs first appear, then the most played one:

~~~
Despacito: 3
Gasolina: 2
Vivir Mi Vida: 1
Most played: Despacito
~~~

There are **two** bugs:

1. The counting line never actually adds a play.
2. `max()` picks the wrong song.

Check also tries a different play list.""",
      starter='plays = ["Despacito", "Gasolina", "Despacito", "Vivir Mi Vida", "Gasolina", "Despacito"]\ncounts = {}\nfor song in plays:\n    counts[song] = counts.get(song, 0)\nfor song, n in counts.items():\n    print(f"{song}: {n}")\nprint(f"Most played: {max(counts)}")\n',
      test="""expect(lines() == ["Despacito: 3", "Gasolina: 2", "Vivir Mi Vida: 1", "Most played: Despacito"], "It should print Despacito: 3, Gasolina: 2, Vivir Mi Vida: 1, then Most played: Despacito. Yours printed " + (" / ".join(lines()) or "nothing"))
old = '["Despacito", "Gasolina", "Despacito", "Vivir Mi Vida", "Gasolina", "Despacito"]'
expect(old in src, "Keep the plays list as it is, so Check can try another one too.")
o = capture(exec, src.replace(old, '["Azul", "Ojitos Lindos", "Ojitos Lindos"]'), {"__builtins__": __builtins__})[0]
expect(lines(o) == ["Azul: 1", "Ojitos Lindos: 2", "Most played: Ojitos Lindos"], "With another list (Azul once, Ojitos Lindos twice) it should print Azul: 1, Ojitos Lindos: 2, Most played: Ojitos Lindos. Yours printed " + (" / ".join(lines(o)) or "nothing"))""",
      hints=["counts.get(song, 0) reads the old count, but nothing adds 1 to it.",
             "counts[song] = counts.get(song, 0) + 1",
             "max(counts) compares the names alphabetically. Use max(counts, key=counts.get)."],
      solution='plays = ["Despacito", "Gasolina", "Despacito", "Vivir Mi Vida", "Gasolina", "Despacito"]\ncounts = {}\nfor song in plays:\n    counts[song] = counts.get(song, 0) + 1\nfor song, n in counts.items():\n    print(f"{song}: {n}")\nprint(f"Most played: {max(counts, key=counts.get)}")\n',
      wrong=['plays = ["Despacito", "Gasolina", "Despacito", "Vivir Mi Vida", "Gasolina", "Despacito"]\ncounts = {}\nfor song in plays:\n    counts[song] = counts.get(song, 0) + 1\nfor song, n in counts.items():\n    print(f"{song}: {n}")\nprint(f"Most played: {max(counts)}")\n'])

bonus("c6", id="6.10", kind="fix", title="Shopping carts",
      body="""An online store gives each shopper a cart. This code should make two separate carts, but items added to Ana's cart also show up in Luis's, and the total comes out as `None`.

""" + FIX_INTRO + """

The first bug is one of Python's most famous traps, mentioned back in 6.3: a **default value is made once**, when the function is defined, not each time it's called. So a list as a default is one shared list:

~~~
def add(item, bag=[]):
    bag.append(item)
    return bag
print(add("a"))
print(add("b"))
~~~

The usual fix is `bag=None`, then `if bag is None: bag = []` inside, which makes a fresh list on every call.""",
      task="""Fix the program so that it prints:

~~~
Ana: ['rice', 'beans']
Luis: ['coffee']
Total: 9.75
~~~

There are **two** bugs:

1. In `new_cart`, the default list is shared between calls. Use `None` as the default and make a new list inside.
2. `total()` works the answer out but never hands it back.

Keep the function names and parameters. Check also calls `new_cart()` on its own and `total()` with other prices.""",
      starter='PRICES = {"rice": 2.50, "beans": 1.75, "coffee": 5.50}\n\n\ndef new_cart(items=[]):\n    return items\n\n\ndef add(cart, item):\n    cart.append(item)\n\n\ndef total(cart):\n    amount = 0\n    for item in cart:\n        amount += PRICES[item]\n\n\nana = new_cart()\nluis = new_cart()\nadd(ana, "rice")\nadd(ana, "beans")\nadd(luis, "coffee")\nprint("Ana:", ana)\nprint("Luis:", luis)\nprint("Total:", total(ana) + total(luis))\n',
      test="""nc = need("new_cart", "function"); tot = need("total", "function")
expect(lines() == ["Ana: ['rice', 'beans']", "Luis: ['coffee']", "Total: 9.75"], "It should print Ana: ['rice', 'beans'], Luis: ['coffee'] and Total: 9.75. Yours printed " + (" / ".join(lines()) or "nothing"))
a = nc(); a.append("rice"); b = nc()
expect(b == [] and a is not b, "Every call to new_cart() should give a brand new empty list.")
expect(nc(["coffee"]) == ["coffee"], "new_cart([\\"coffee\\"]) should still start with coffee in it.")
expect(tot(["coffee", "coffee"]) == 11.0, "total([\\"coffee\\", \\"coffee\\"]) should return 11.0.")
expect(tot([]) == 0, "total([]) should return 0.")""",
      hints=["Run it: Ana's items appear for Luis too, because both carts are the very same default list.",
             "def new_cart(items=None): then if items is None: items = [] before return items",
             "total() needs return amount at the end, after the loop (lined up with for, not inside it)."],
      solution='PRICES = {"rice": 2.50, "beans": 1.75, "coffee": 5.50}\n\n\ndef new_cart(items=None):\n    if items is None:\n        items = []\n    return items\n\n\ndef add(cart, item):\n    cart.append(item)\n\n\ndef total(cart):\n    amount = 0\n    for item in cart:\n        amount += PRICES[item]\n    return amount\n\n\nana = new_cart()\nluis = new_cart()\nadd(ana, "rice")\nadd(ana, "beans")\nadd(luis, "coffee")\nprint("Ana:", ana)\nprint("Luis:", luis)\nprint("Total:", total(ana) + total(luis))\n',
      wrong=['PRICES = {"rice": 2.50, "beans": 1.75, "coffee": 5.50}\n\n\ndef new_cart(items=[]):\n    return items\n\n\ndef add(cart, item):\n    cart.append(item)\n\n\ndef total(cart):\n    amount = 0\n    for item in cart:\n        amount += PRICES[item]\n    return amount\n\n\nana = new_cart()\nluis = new_cart()\nadd(ana, "rice")\nadd(ana, "beans")\nadd(luis, "coffee")\nprint("Ana:", ana)\nprint("Luis:", luis)\nprint("Total:", total(ana) + total(luis))\n'])

bonus("c7", id="7.10", kind="fix", title="5K race times",
      body="""A running club logs 5K finishing times as `minutes:seconds`, like `24:30`. This program reads the times, skips any line that isn't a valid time, and prints the fastest. One runner typed `twenty` by mistake, and the whole program crashed.

""" + FIX_INTRO + """

A clue: an `except` only catches the error **type** it names. Run this and read the last line of the error:

~~~
try:
    int("twenty")
except TypeError:
    print("caught it")
~~~

The real error is a `ValueError`, so `except TypeError` lets it straight through.""",
      task="""Fix the program so that, for the sample input, it prints:

~~~
Skipped: twenty
Skipped: 25
Fastest: 22:05
~~~

There are **two** bugs:

1. The `except` names the wrong error type.
2. A line with no colon, like `25`, should be skipped too. Splitting it gives only one piece, and unpacking one piece into two names also raises a `ValueError`, so once bug 1 is fixed, think about which line raises it and whether it's inside the `try`.

Times stay as written, so `22:05` prints with its zero. Check tries other lists too. If no time is valid, print `Fastest: none`.""",
      starter='best = None\nbest_text = ""\nwhile True:\n    line = input()\n    if line == "end":\n        break\n    parts = line.split(":")\n    minutes, seconds = parts\n    try:\n        total = int(minutes) * 60 + int(seconds)\n    except TypeError:\n        print(f"Skipped: {line}")\n        continue\n    if best is None or total < best:\n        best = total\n        best_text = line\nprint(f"Fastest: {best_text if best is not None else \'none\'}")\n',
      inputs=["24:30", "twenty", "22:05", "25", "23:59", "end"],
      test="""def want(ls):
    best, bt, out = None, "", []
    for l in ls:
        try:
            m, s = l.split(":"); t = int(m) * 60 + int(s)
        except ValueError:
            out.append("Skipped: " + l); continue
        if best is None or t < best: best, bt = t, l
    return out + ["Fastest: " + (bt if best is not None else "none")]
for ls in [["24:30", "twenty", "22:05", "25", "23:59"], ["30:00", "29:59"], ["x", "1:2:3"], [], ["19:07", "19:7", "nope"]]:
    got = lines(run(ls + ["end"]))
    expect(got == want(ls), "With " + (", ".join(ls) or "no times") + " it should print " + " / ".join(want(ls)) + ". Yours printed " + (" / ".join(got) or "nothing"))""",
      hints=["int(\"twenty\") raises ValueError, so change except TypeError to except ValueError.",
             "minutes, seconds = parts can fail too (for 25 or 1:2:3), but it sits above the try.",
             "Move parts = line.split(\":\") and minutes, seconds = parts inside the try block, above the total line."],
      solution='best = None\nbest_text = ""\nwhile True:\n    line = input()\n    if line == "end":\n        break\n    try:\n        parts = line.split(":")\n        minutes, seconds = parts\n        total = int(minutes) * 60 + int(seconds)\n    except ValueError:\n        print(f"Skipped: {line}")\n        continue\n    if best is None or total < best:\n        best = total\n        best_text = line\nprint(f"Fastest: {best_text if best is not None else \'none\'}")\n',
      wrong=['best = None\nbest_text = ""\nwhile True:\n    line = input()\n    if line == "end":\n        break\n    parts = line.split(":")\n    minutes, seconds = parts\n    try:\n        total = int(minutes) * 60 + int(seconds)\n    except ValueError:\n        print(f"Skipped: {line}")\n        continue\n    if best is None or total < best:\n        best = total\n        best_text = line\nprint(f"Fastest: {best_text if best is not None else \'none\'}")\n'])

bonus("c8", id="8.10", kind="fix", title="Tic-tac-toe board",
      body="""This program makes an empty 3 by 3 tic-tac-toe board and places one `X` in the middle. But the X appears in **every** row.

""" + FIX_INTRO + """

The clue is lesson 8.7, names and copies. `[row] * 3` doesn't make three rows. It makes a list holding the **same** row three times, so changing one changes them all. `is` proves it:

~~~
board = [["."] * 3] * 3
print(board[0] is board[1])
~~~

A list comprehension runs its expression again for each item, so each row is a brand new list:

~~~
board = [["."] * 3 for _ in range(3)]
print(board[0] is board[1])
~~~

(`["."] * 3` on its own is fine: the dots are strings, which can't change, so sharing them is harmless.)""",
      task="""Fix the line that builds `board`, so the program prints:

~~~
. . .
. X .
. . .
~~~

There's **one** bug. Use a list comprehension for the rows, and keep the rest of the program as it is. Check also places marks on its own to make sure each row is separate.""",
      starter='board = [["."] * 3] * 3\nboard[1][1] = "X"\nfor row in board:\n    print(" ".join(row))\n',
      test="""b = need("board")
expect(lines() == [". . .", ". X .", ". . ."], "It should print the board with one X in the middle. Yours printed " + (" / ".join(lines()) or "nothing"))
expect(b[0] is not b[1] and b[1] is not b[2] and b[0] is not b[2], "Each row should be its own list.")
expect(uses("ListComp"), "Build the rows with a list comprehension.")
b[0][0] = "O"
expect(b[2][0] == ".", "Putting O in the top-left corner also changed another row, so the rows are still shared.")""",
      hints=["print(board[0] is board[1]) shows True: all three rows are one list.",
             "Make a new row each time with a list comprehension.",
             "board = [[\".\"] * 3 for _ in range(3)]"],
      solution='board = [["."] * 3 for _ in range(3)]\nboard[1][1] = "X"\nfor row in board:\n    print(" ".join(row))\n',
      wrong=['board = [["."] * 3] * 3\nboard[1][1] = "X"\nboard[0][1] = "."\nboard[2][1] = "."\nfor row in board:\n    print(" ".join(row))\n'])

bonus("c9", id="9.10", kind="fix", title="Shared team roster",
      body="""A sports app has a `Team` class. The Cangrejeros get one player and the Criollos get another, yet both teams end up with both players. And asking for the roster size crashes.

""" + FIX_INTRO + """

The clue is lesson 9.4, class attributes. A value written in the **class body** belongs to the class and is shared by every object. That's fine for something that never changes, but a list in the class body is **one** list for all teams:

~~~
class Box:
    items = []
a = Box()
b = Box()
a.items.append("x")
print(b.items)
~~~

Each object's own data belongs in `__init__`, on `self`.""",
      task="""Fix `Team` so the program prints:

~~~
Cangrejeros: ['Rivera'] (1 players)
Criollos: ['Ortiz'] (1 players)
~~~

There are **two** bugs:

1. `players` is shared by every team. Give each team its own list in `__init__`.
2. `size()` crashes when it's called. Read the error message: Python passes the object in automatically, so the method needs a parameter to receive it.

Keep the method names. Check also makes new teams of its own.""",
      starter='class Team:\n    players = []\n\n    def __init__(self, name):\n        self.name = name\n\n    def sign(self, player):\n        self.players.append(player)\n\n    def size():\n        return len(self.players)\n\n\nsanturce = Team("Cangrejeros")\ncaguas = Team("Criollos")\nsanturce.sign("Rivera")\ncaguas.sign("Ortiz")\nfor team in [santurce, caguas]:\n    print(f"{team.name}: {team.players} ({team.size()} players)")\n',
      test="""T = need("Team", "class")
expect(lines() == ["Cangrejeros: ['Rivera'] (1 players)", "Criollos: ['Ortiz'] (1 players)"], "It should print each team with only its own player. Yours printed " + (" / ".join(lines()) or "nothing"))
a = T("A"); b = T("B"); a.sign("x"); a.sign("y")
expect(b.players == [] and a.players == ["x", "y"], "A new team should start with its own empty list.")
expect(a.size() == 2 and b.size() == 0, "size() should give how many players the team has.")
expect("players" in vars(a), "Store the list on self in __init__: self.players = []")""",
      hints=["The list in the class body is shared. Move it into __init__ as self.players = []",
             "The error says size() takes 0 positional arguments but 1 was given: that 1 is the object itself.",
             "def size(self): return len(self.players)"],
      solution='class Team:\n    def __init__(self, name):\n        self.name = name\n        self.players = []\n\n    def sign(self, player):\n        self.players.append(player)\n\n    def size(self):\n        return len(self.players)\n\n\nsanturce = Team("Cangrejeros")\ncaguas = Team("Criollos")\nsanturce.sign("Rivera")\ncaguas.sign("Ortiz")\nfor team in [santurce, caguas]:\n    print(f"{team.name}: {team.players} ({team.size()} players)")\n',
      wrong=['class Team:\n    players = []\n\n    def __init__(self, name):\n        self.name = name\n\n    def sign(self, player):\n        self.players.append(player)\n\n    def size(self):\n        return len(self.players)\n\n\nsanturce = Team("Cangrejeros")\ncaguas = Team("Criollos")\nsanturce.sign("Rivera")\ncaguas.sign("Ortiz")\nfor team in [santurce, caguas]:\n    print(f"{team.name}: {team.players} ({team.size()} players)")\n'])

bonus("c10", id="10.13", kind="fix", title="Trip countdown",
      body="""This program shows a trip's date in a friendly format and counts the days left. Leaving on 2027-03-14, counting from 2027-01-01, it should say `Sunday 14/03/2027` and `72 days to go`. Instead the month shows as `00`, and the count is negative.

""" + FIX_INTRO + """

Clues, from lesson 10.5:

- `strftime` codes are case sensitive. `%m` is the **month** number, but `%M` is the **minutes**, and a plain date has 0 minutes.
- Subtracting dates is like subtracting numbers: `later - earlier` is positive.

~~~
from datetime import date
d = date(2027, 3, 14)
print(d.strftime("%d/%m/%Y"), d.strftime("%d/%M/%Y"))
~~~""",
      task="""Fix the program so it prints:

~~~
Trip day: Sunday 14/03/2027
72 days to go
~~~

There are **two** bugs: one letter in the format, and the order of a subtraction. Keep `today` fixed at 2027-01-01, so the answer doesn't change each day. Check also tries other trip dates.""",
      starter='from datetime import date\n\ntoday = date(2027, 1, 1)\ntrip = date.fromisoformat(input("Trip date: "))\nprint("Trip day:", trip.strftime("%A %d/%M/%Y"))\nprint(f"{(today - trip).days} days to go")\n',
      inputs=["2027-03-14"],
      test="""from datetime import date as _d
for s in ["2027-03-14", "2027-12-25", "2027-01-02", "2028-02-29"]:
    t = _d.fromisoformat(s)
    want = ["Trip day: " + t.strftime("%A %d/%m/%Y"), str((t - _d(2027, 1, 1)).days) + " days to go"]
    got = lines(run([s]))
    expect(got == want, "For " + s + " it should print " + " / ".join(want) + ". Yours printed " + (" / ".join(got) or "nothing"))""",
      hints=["The month shows as 00, so look at the strftime codes: which one is the month?",
             "Use %m (month) instead of %M (minutes).",
             "Days left is trip - today, not today - trip."],
      solution='from datetime import date\n\ntoday = date(2027, 1, 1)\ntrip = date.fromisoformat(input("Trip date: "))\nprint("Trip day:", trip.strftime("%A %d/%m/%Y"))\nprint(f"{(trip - today).days} days to go")\n',
      wrong=['from datetime import date\n\ntoday = date(2027, 1, 1)\ntrip = date.fromisoformat(input())\nprint("Trip day:", trip.strftime("%A %d/%m/%Y"))\nprint(f"{abs((today - trip).days) + 1} days to go")\n'])

bonus("c11", id="11.10", kind="fix", title="Sensor average",
      body="""A home weather sensor sends temperature lines, some of them blank. This pipeline cleans them up with generator expressions, then prints how many readings there were and their average. But the count comes out as 0, and then the program crashes with `ZeroDivisionError`.

""" + FIX_INTRO + """

The clue is lesson 11.1: an iterator, including a generator, can be used **only once**. After `sum()` reads every value, nothing is left for the next step:

~~~
g = (n for n in [1, 2, 3])
print(sum(g))
print(list(g))
~~~

When you need the values more than once, keep them in a **list**: `values = list(g)` or a list comprehension.""",
      task="""Fix the program so it prints:

~~~
Readings: 4
Average: 28.4
~~~

There's **one** bug: `temps` is used up by `sum()` before `len(list(temps))` runs. Turn `temps` into a list (keep the cleaning steps as generator expressions), so it can be counted and summed. Check also tries other readings.""",
      starter='raw = ["27.5\\n", "", "29.0\\n", "  ", "28.1\\n", "29.0\\n"]\ncleaned = (line.strip() for line in raw)\nfilled = (line for line in cleaned if line)\ntemps = (float(line) for line in filled)\ntotal = sum(temps)\ncount = len(list(temps))\nprint(f"Readings: {count}")\nprint(f"Average: {total / count:.1f}")\n',
      test="""expect(lines() == ["Readings: 4", "Average: 28.4"], "It should print Readings: 4 and Average: 28.4. Yours printed " + (" / ".join(lines()) or "nothing"))
old = '["27.5\\\\n", "", "29.0\\\\n", "  ", "28.1\\\\n", "29.0\\\\n"]'
expect(old in src, "Keep the raw list as it is, so Check can try other readings too.")
o = capture(exec, src.replace(old, '["10\\\\n", "", "20\\\\n"]'), {"__builtins__": __builtins__})[0]
expect(lines(o) == ["Readings: 2", "Average: 15.0"], "With other readings (10 and 20) it should print Readings: 2 and Average: 15.0. Yours printed " + (" / ".join(lines(o)) or "nothing"))""",
      hints=["print(list(temps)) right after total = sum(temps) shows an empty list.",
             "Make temps a list, so it can be read more than once.",
             "temps = [float(line) for line in filled], then count = len(temps)"],
      solution='raw = ["27.5\\n", "", "29.0\\n", "  ", "28.1\\n", "29.0\\n"]\ncleaned = (line.strip() for line in raw)\nfilled = (line for line in cleaned if line)\ntemps = [float(line) for line in filled]\ntotal = sum(temps)\ncount = len(temps)\nprint(f"Readings: {count}")\nprint(f"Average: {total / count:.1f}")\n',
      wrong=['raw = ["27.5\\n", "", "29.0\\n", "  ", "28.1\\n", "29.0\\n"]\ncleaned = (line.strip() for line in raw)\nfilled = (line for line in cleaned if line)\ntemps = (float(line) for line in filled)\ntotal = sum(temps)\ncount = 4\nprint(f"Readings: {count}")\nprint(f"Average: {total / count:.1f}")\n'])

bonus("c12", id="12.10", kind="fix", title="Folder sizes",
      body="""Folders hold files and other folders, which hold more files and folders, as deep as you like. That's a natural fit for recursion (lesson 12.3). Here a folder is a list. A number is a file's size in MB, and a nested list is a subfolder.

This function should add up every file at every depth. For the photo folder below the answer is 30 MB, but it says 14, and on an empty folder deep inside it would crash.

""" + FIX_INTRO + """

A clue: `isinstance(x, list)` is True when `x` is a list. Trace by hand what happens to the value the recursive call returns:

~~~
print(isinstance([1, 2], list), isinstance(5, list))
~~~""",
      task="""Fix `folder_size(folder)` so it returns the total size of every file inside, at any depth. The program should print:

~~~
Photos: 30 MB
~~~

There's **one** bug, on the line with the recursive call: what the call returns has to be **added** to the running total. Check also tries empty folders, folders inside folders inside folders, and a folder with no subfolders.""",
      starter='def folder_size(folder):\n    total = 0\n    for item in folder:\n        if isinstance(item, list):\n            folder_size(item)\n        else:\n            total += item\n    return total\n\n\nphotos = [4, [3, 5, [2, 6]], 10, [], [[0, 0]]]\nprint(f"Photos: {folder_size(photos)} MB")\n',
      test="""f = need("folder_size", "function")
expect(lines() == ["Photos: 30 MB"], "It should print Photos: 30 MB. Yours printed " + (" / ".join(lines()) or "nothing"))
for fo, w in [([], 0), ([[[]]], 0), ([1, 2, 3], 6), ([[[[7]]], 1], 8), ([[1, [2, [3, [4]]]]], 10)]:
    expect(f(fo) == w, "folder_size(" + repr(fo) + ") should be " + str(w) + ", not " + show(f(fo)) + ".")
expect("folder_size(" in src.split("def folder_size", 1)[1].split("photos =")[0], "Keep folder_size recursive: it should call itself for subfolders.")""",
      hints=["folder_size(item) works out the subfolder's size, but the answer is thrown away.",
             "Add it to the running total, like you do for a file.",
             "total += folder_size(item)"],
      solution='def folder_size(folder):\n    total = 0\n    for item in folder:\n        if isinstance(item, list):\n            total += folder_size(item)\n        else:\n            total += item\n    return total\n\n\nphotos = [4, [3, 5, [2, 6]], 10, [], [[0, 0]]]\nprint(f"Photos: {folder_size(photos)} MB")\n',
      wrong=['def folder_size(folder):\n    total = 0\n    for item in folder:\n        if isinstance(item, list):\n            total = folder_size(item)\n        else:\n            total += item\n    return total\n\n\nphotos = [4, [3, 5, [2, 6]], 10, [], [[0, 0]]]\nprint(f"Photos: {folder_size(photos)} MB")\n'])


def build():
    warm = {}
    for k, v in WARM.items():
        w = {"code": v[0], "choices": v[1], "answer": v[2], "why": v[3]}
        if len(v) > 4 and v[4]:
            w["error"] = True
        warm[k] = w
    bonus_out = []
    for b in B:
        b = dict(b)
        b["bonus"] = True
        b.setdefault("kind", "real")
        b.setdefault("inputs", [])
        bonus_out.append(b)
    data = {"facts": FACTS, "warm": warm, "bonus": bonus_out}
    here = os.path.dirname(os.path.abspath(__file__))
    out = os.path.join(here, "..", "extras.js")
    with open(out, "w", encoding="utf-8") as f:
        f.write("/* Learn Python extras: Did you know facts, What does this print warm-ups and bonus lessons.\n"
                "   Built by tools/extras.py (edit that file, then run it). Additions only: existing lessons keep their\n"
                "   text, checks and numbers. Bonus lessons don't count toward chapter or course totals. */\n"
                "(function () {\n"
                "  var X = " + json.dumps(data, indent=1, ensure_ascii=False) + ";\n"
                "  window.COURSE.forEach(function (ch) {\n"
                "    if (ch.project) return;\n"
                "    ch.lessons.forEach(function (L) {\n"
                "      if (X.facts[L.id]) L.fact = X.facts[L.id];\n"
                "      if (X.warm[L.id]) L.warm = X.warm[L.id];\n"
                "    });\n"
                "    X.bonus.forEach(function (b) {\n"
                "      if (b.ch !== ch.id || ch.lessons.some(function (L) { return L.id === b.id; })) return;\n"
                "      var L = {}; Object.keys(b).forEach(function (k) { if (k !== \"ch\" && k !== \"wrong\" && k !== \"source\") L[k] = b[k]; });\n"
                "      ch.lessons.push(L);\n"
                "    });\n"
                "  });\n"
                "  window.EXTRAS_BONUS = X.bonus;\n"
                "})();\n")
    print("wrote", os.path.normpath(out), len(FACTS), "facts,", len(warm), "warm-ups,", len(bonus_out), "bonus lessons")


if __name__ == "__main__":
    build()
