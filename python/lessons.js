/* Learn Python: the course.
   Each lesson has a short explanation (body), a task, starter code, a hidden check written in Python,
   three hints and a solution. Bodies use a tiny Markdown: blank lines between paragraphs, **bold**,
   \`inline code\`, "- " list items, and ~~~ fences around runnable examples.

   Checks run after the player's code. They can use: out (what the code printed), src (the code),
   ns (the code's variables), expect(cond, msg), same(a, b), lines(text), run(inputs) (runs the code
   again with new input() answers and returns what it printed), need(name, kind), uses("For", ...)
   (Python ast node names), calls("len"). In checks, input() prompts are not printed. */
window.COURSE = [
{
  id: "c1", title: "First steps", blurb: "Printing, numbers, variables, text and input.",
  lessons: [
  {
    id: "1.1", title: "Hello, Python",
    body: `A Python program is a list of instructions that run from top to bottom. The first one everyone learns is \`print()\`, which shows something on the screen.

~~~
print("Hello!")
print("I am learning Python.")
~~~

Text goes inside quotes. Python calls a piece of text a **string**. Tap **Run** on the example above to see what it does.`,
    task: `Print exactly this: \`Hello, world!\``,
    starter: `# Write your code below\n`,
    test: `expect(out.strip() != "", "Nothing was printed yet. Use print(...).")
expect(same(out, "Hello, world!"), "It should print exactly Hello, world! (with the comma and the exclamation mark). Yours printed: " + out.strip())`,
    hints: [
      "Use print() with the text inside the brackets.",
      "Text needs quotes around it: \"Hello, world!\"",
      "Check capitals and punctuation: capital H, a comma after Hello, a space, then world!",
    ],
    solution: `print("Hello, world!")\n`,
  },
  {
    id: "1.2", title: "Comments",
    body: `A line that starts with \`#\` is a **comment**. Python skips it. Comments are notes for people reading the code.

~~~
# This line is skipped
print("This one runs")  # a comment can also sit at the end of a line
~~~

Putting \`#\` in front of a line is also a quick way to switch it off without deleting it.`,
    task: `This program prints three lines. Turn the middle line into a comment, so only \`Ready\` and \`Go\` are printed.`,
    starter: `print("Ready")\nprint("Set")\nprint("Go")\n`,
    test: `expect("Set" in src, "Keep the middle line, just turn it into a comment with #.")
expect(lines() == ["Ready", "Go"], "It should print Ready and then Go, and nothing else.")`,
    hints: [
      "A comment starts with the # symbol.",
      "Put # at the very start of the second line.",
      "The second line should read: # print(\"Set\")",
    ],
    solution: `print("Ready")\n# print("Set")\nprint("Go")\n`,
  },
  {
    id: "1.3", title: "Numbers and math",
    body: `Python is a very good calculator. Numbers don't need quotes.

~~~
print(7 + 3)    # add
print(7 - 3)    # subtract
print(7 * 3)    # multiply
print(7 / 2)    # divide: always gives a decimal
print(7 // 2)   # whole-number divide: drops the remainder
print(7 % 2)    # remainder
print(2 ** 10)  # power
~~~

Whole numbers are called **int** and numbers with a decimal point are called **float**. Brackets work like in math: \`(2 + 3) * 4\` is 20.`,
    task: `Print how many seconds there are in one day. Let Python work it out from 24 hours, 60 minutes and 60 seconds, instead of typing the answer.`,
    starter: `# 24 hours, 60 minutes in an hour, 60 seconds in a minute\n`,
    test: `expect("86400" not in src, "Let Python do the math: multiply 24, 60 and 60 instead of typing the answer.")
expect(lines() == ["86400"], "It should print 86400.")`,
    hints: [
      "Multiplication uses the * symbol.",
      "You can multiply more than two numbers in one go: a * b * c",
      "print(24 * 60 * 60)",
    ],
    solution: `print(24 * 60 * 60)\n`,
  },
  {
    id: "1.4", title: "Variables",
    body: `A **variable** is a name that holds a value. You create one with \`=\`.

~~~
cats = 3
dogs = 2
pets = cats + dogs
print(pets)
~~~

Read \`=\` as "becomes": \`pets\` becomes \`cats + dogs\`. Names can use letters, digits and underscores, can't start with a digit, and are case sensitive, so \`Cats\` and \`cats\` are different. Python style is lowercase with underscores, like \`total_price\`.

A variable can change later: \`cats = cats + 1\` adds one to it.`,
    task: `Make a variable \`apples\` set to 12 and a variable \`friends\` set to 4. Then make \`each\`, the number of apples each friend gets, by dividing them with \`//\`. Print \`each\`.`,
    starter: `apples = \nfriends = \n`,
    test: `a = need("apples"); f = need("friends"); e = need("each")
expect(a == 12, "apples should be 12.")
expect(f == 4, "friends should be 4.")
expect(e == 3, "each should be 3. Use apples // friends.")
expect("//" in src, "Work out each from the variables: each = apples // friends")
expect(lines() == ["3"], "Print each at the end, so the program prints 3.")`,
    hints: [
      "Write apples = 12 on the first line and friends = 4 on the second.",
      "each = apples // friends",
      "Finish with print(each)",
    ],
    solution: `apples = 12\nfriends = 4\neach = apples // friends\nprint(each)\n`,
  },
  {
    id: "1.5", title: "Working with text",
    body: `Strings can be joined with \`+\` and repeated with \`*\`. \`len()\` tells you how many characters a string has, spaces included.

~~~
greeting = "Hi"
name = "Sam"
print(greeting + ", " + name)
print("ha" * 3)
print(len("Sam"))
~~~

You can use double or single quotes. Use one kind to wrap text that contains the other: \`"It's fine"\`.`,
    task: `You're given \`first\` and \`last\`. Make \`full\` by joining them with a space between, so it's \`Ada Lovelace\`. Print \`full\`, then on the next line print how many characters it has.`,
    starter: `first = "Ada"\nlast = "Lovelace"\n`,
    test: `full = need("full")
expect(full == "Ada Lovelace", "full should be 'Ada Lovelace', with one space. Yours is " + show(full))
expect("Ada Lovelace" not in src, "Build full from first and last with +, instead of typing it.")
expect(calls("len"), "Use len() for the length.")
expect(lines() == ["Ada Lovelace", "12"], "It should print Ada Lovelace, then 12.")`,
    hints: [
      "Join strings with +. The space is a string too: \" \"",
      "full = first + \" \" + last",
      "Then print(full) and print(len(full))",
    ],
    solution: `first = "Ada"\nlast = "Lovelace"\nfull = first + " " + last\nprint(full)\nprint(len(full))\n`,
  },
  {
    id: "1.6", title: "Mixing text and numbers",
    body: `Every value has a **type**. \`type()\` tells you which.

~~~
print(type(5))
print(type(2.5))
print(type("5"))
~~~

\`"5"\` is text, not a number, so \`"5" + 1\` is an error. Convert with \`int()\`, \`float()\` and \`str()\`:

~~~
print(int("5") + 1)
print("Level " + str(3))
~~~

The easiest way to put values inside text is an **f-string**: put \`f\` before the quotes and the values in curly brackets.

~~~
level = 3
lives = 2
print(f"Level {level}, {lives} lives left")
~~~`,
    task: `\`age_text\` holds an age as text. Turn it into a number, add 1, and print \`Next year you'll be 30\` using the result.`,
    starter: `age_text = "29"\n`,
    test: `expect("30" not in src, "Work out 30 from age_text instead of typing it.")
expect(same(out, "Next year you'll be 30"), "It should print: Next year you'll be 30")`,
    hints: [
      "int(age_text) turns \"29\" into the number 29.",
      "next_year = int(age_text) + 1",
      "print(f\"Next year you'll be {next_year}\")  (double quotes outside, because of the apostrophe)",
    ],
    solution: `age_text = "29"\nnext_year = int(age_text) + 1\nprint(f"Next year you'll be {next_year}")\n`,
  },
  {
    id: "1.7", title: "Asking questions",
    body: `\`input()\` waits for the user to type an answer and gives it back as a string. Whatever you put in the brackets is shown as the question.

~~~
name = input("What's your name? ")
print(f"Nice to meet you, {name}")
~~~

In this game, the answers come from the **Input** box under the editor, one answer per line, so you can change them and run again.

\`input()\` always gives text. To do math with the answer, convert it: \`int(input("How old are you? "))\`.`,
    task: `Ask for a name with \`input()\` and print \`Hello, \` followed by the name and \`!\`. For the name Ada it should print \`Hello, Ada!\``,
    starter: `name = input("What's your name? ")\n`,
    inputs: ["Ada"],
    test: `for who in ["Ada", "Sam", "Mia Rose"]:
    o = run([who])
    expect(lines(o)[-1:] == ["Hello, " + who + "!"] if lines(o) else False, "With the name " + who + " it should print: Hello, " + who + "!")`,
    hints: [
      "The starter already stores the answer in name.",
      "Use an f-string: f\"Hello, {name}!\"",
      "print(f\"Hello, {name}!\")",
    ],
    solution: `name = input("What's your name? ")\nprint(f"Hello, {name}!")\n`,
  },
  {
    id: "1.8", title: "Challenge: tip calculator", boss: true,
    body: `Time to put the chapter together. This program asks for two numbers, does some math and prints the results.

\`float()\` turns text like \`"42.50"\` into a decimal number. \`round(x, 2)\` rounds to 2 decimal places.

~~~
price = float("19.99")
print(round(price * 3, 2))
~~~`,
    task: `Ask for the bill amount, then the tip percent. Print the tip and the total, both rounded to 2 places, like this for a bill of 50 and a 15 percent tip:

~~~
Tip: 7.5
Total: 57.5
~~~`,
    starter: `bill = float(input("Bill: "))\npercent = float(input("Tip percent: "))\n`,
    inputs: ["50", "15"],
    test: `for b, p in [("50", "15"), ("80", "20"), ("23.40", "18")]:
    tip = round(float(b) * float(p) / 100, 2)
    total = round(float(b) + float(b) * float(p) / 100, 2)
    o = run([b, p])
    want = ["Tip: " + str(tip), "Total: " + str(total)]
    expect(lines(o) == want, "For a bill of " + b + " and " + p + " percent it should print " + " / ".join(want) + ". Yours printed " + " / ".join(lines(o)))`,
    hints: [
      "The tip is bill * percent / 100.",
      "tip = round(bill * percent / 100, 2) and total = round(bill + bill * percent / 100, 2)",
      "print(f\"Tip: {tip}\") then print(f\"Total: {total}\")",
    ],
    solution: `bill = float(input("Bill: "))\npercent = float(input("Tip percent: "))\ntip = bill * percent / 100\nprint(f"Tip: {round(tip, 2)}")\nprint(f"Total: {round(bill + tip, 2)}")\n`,
  },
  ],
},
{
  id: "c2", title: "Decisions", blurb: "True and False, if, elif, else, and, or, not.",
  lessons: [
  {
    id: "2.1", title: "True and False",
    body: `A comparison gives back \`True\` or \`False\`. These are called **booleans**.

~~~
print(5 > 3)
print(5 == 3)   # == asks "is equal?"
print(5 != 3)   # != asks "is not equal?"
print("cat" == "cat")
~~~

The comparisons are \`==\`, \`!=\`, \`<\`, \`>\`, \`<=\` and \`>=\`. Careful: one \`=\` stores a value, two \`==\` compares.`,
    task: `Make a variable \`passed\` that is \`True\` when \`score\` is 60 or more. Use a comparison, not the word True. Print \`passed\`.`,
    starter: `score = 72\n`,
    test: `p = need("passed")
expect(uses("Compare"), "Make passed from a comparison, like score >= 60.")
expect(p is True, "passed should be True when score is 72.")
expect(lines() == ["True"], "Print passed, so the program prints True.")`,
    hints: [
      "\"60 or more\" is >= 60.",
      "passed = score >= 60",
      "Then print(passed)",
    ],
    solution: `score = 72\npassed = score >= 60\nprint(passed)\n`,
  },
  {
    id: "2.2", title: "if",
    body: `\`if\` runs a block of code only when a condition is \`True\`. The line ends with a colon, and the lines inside are **indented** by 4 spaces. That indentation is how Python knows what's inside.

~~~
battery = 15
if battery < 20:
    print("Low battery")
    print("Plug in soon")
print("This line always runs")
~~~

After typing a line that ends in \`:\` and pressing return, the editor indents the next line for you. The **Tab** key on the key row adds 4 spaces and **⇤** removes them.`,
    task: `Read a temperature with \`int(input())\`. If it's above 30, print \`Stay in the shade\`. Otherwise print nothing.`,
    starter: `temp = int(input("Temperature: "))\n`,
    inputs: ["34"],
    test: `expect(uses("If"), "Use an if statement.")
for t, want in [("34", ["Stay in the shade"]), ("31", ["Stay in the shade"]), ("30", []), ("12", [])]:
    o = run([t])
    expect(lines(o) == want, "With " + t + " it should print " + (want[0] if want else "nothing") + ".")`,
    hints: [
      "\"Above 30\" is > 30, so 30 itself prints nothing.",
      "if temp > 30:",
      "The print goes on the next line, indented by 4 spaces.",
    ],
    solution: `temp = int(input("Temperature: "))\nif temp > 30:\n    print("Stay in the shade")\n`,
  },
  {
    id: "2.3", title: "else",
    body: `\`else\` gives the other path: it runs when the \`if\` condition is \`False\`. It lines up with the \`if\` and also ends with a colon.

~~~
age = 15
if age >= 18:
    print("You can vote")
else:
    print("Not yet")
~~~

A handy trick: \`n % 2\` is the remainder after dividing by 2, so it's 0 for even numbers and 1 for odd ones.`,
    task: `Read a whole number. Print \`even\` if it's even and \`odd\` if it's odd.`,
    starter: `n = int(input("Number: "))\n`,
    inputs: ["7"],
    test: `expect(uses("If"), "Use if and else.")
for n in [7, 10, 0, 1, 999, -4]:
    want = "even" if n % 2 == 0 else "odd"
    expect(lines(run([str(n)])) == [want], "For " + str(n) + " it should print " + want + ".")`,
    hints: [
      "A number is even when n % 2 == 0.",
      "if n % 2 == 0:  then print(\"even\") indented",
      "else: lines up with the if, then print(\"odd\") indented.",
    ],
    solution: `n = int(input("Number: "))\nif n % 2 == 0:\n    print("even")\nelse:\n    print("odd")\n`,
  },
  {
    id: "2.4", title: "elif",
    body: `When there are more than two paths, use \`elif\` ("else if"). Python checks each condition from top to bottom and runs only the **first** one that's \`True\`.

~~~
speed = 72
if speed > 100:
    print("Way too fast")
elif speed > 65:
    print("A bit fast")
else:
    print("Fine")
~~~

Order matters. If \`speed\` were 120, it would be above 65 too, but Python stops at the first match and prints only \`Way too fast\`.`,
    task: `Read a score and print a grade: \`A\` for 90 or more, \`B\` for 80 or more, \`C\` for 70 or more, and \`Keep practicing\` for anything lower.`,
    starter: `score = int(input("Score: "))\n`,
    inputs: ["85"],
    test: `expect(uses("If"), "Use if, elif and else.")
for s in [100, 90, 89, 80, 79, 70, 69, 0]:
    want = "A" if s >= 90 else "B" if s >= 80 else "C" if s >= 70 else "Keep practicing"
    expect(lines(run([str(s)])) == [want], "For " + str(s) + " it should print " + want + ".")`,
    hints: [
      "Start with the highest grade: if score >= 90:",
      "Then elif score >= 80: and elif score >= 70:",
      "Finish with else: print(\"Keep practicing\")",
    ],
    solution: `score = int(input("Score: "))\nif score >= 90:\n    print("A")\nelif score >= 80:\n    print("B")\nelif score >= 70:\n    print("C")\nelse:\n    print("Keep practicing")\n`,
  },
  {
    id: "2.5", title: "and, or, not",
    body: `Combine conditions with \`and\`, \`or\` and \`not\`:

- \`a and b\` is True only when both are True.
- \`a or b\` is True when at least one is True.
- \`not a\` flips True and False.

~~~
hungry = True
has_money = False
if hungry and has_money:
    print("Buy lunch")
elif hungry and not has_money:
    print("Make a sandwich")
~~~`,
    task: `Read an age, then whether the person has a ticket (\`yes\` or \`no\`). Print \`Welcome in\` if they're 18 or older **and** the answer is \`yes\`. Otherwise print \`Sorry\`.`,
    starter: `age = int(input("Age: "))\nticket = input("Ticket? ")\n`,
    inputs: ["21", "yes"],
    test: `expect(uses("BoolOp") or "and" in src, "Use and to join the two conditions.")
for a, t in [("21", "yes"), ("18", "yes"), ("17", "yes"), ("30", "no"), ("10", "no")]:
    want = "Welcome in" if int(a) >= 18 and t == "yes" else "Sorry"
    expect(lines(run([a, t])) == [want], "Age " + a + " with ticket " + t + " should print " + want + ".")`,
    hints: [
      "Compare text with ==: ticket == \"yes\"",
      "if age >= 18 and ticket == \"yes\":",
      "Then print(\"Welcome in\"), and else: print(\"Sorry\")",
    ],
    solution: `age = int(input("Age: "))\nticket = input("Ticket? ")\nif age >= 18 and ticket == "yes":\n    print("Welcome in")\nelse:\n    print("Sorry")\n`,
  },
  {
    id: "2.6", title: "in, and empty values",
    body: `\`in\` checks whether one string appears inside another:

~~~
word = "pizza"
print("z" in word)
print("x" in word)
~~~

Python also treats some values as False in an \`if\`: the empty string \`""\`, the number \`0\`, \`None\`, and (as you'll see in chapter 5) empty lists and dictionaries. Almost everything else counts as True. So \`if word:\` means "if word isn't empty".

~~~
answer = ""
if not answer:
    print("You didn't type anything")
~~~`,
    task: `Read a word. If it's empty, print \`You typed nothing\`. If it contains the letter \`z\`, print \`Has a z\`. Otherwise print \`No z\`.`,
    starter: `word = input("Word: ")\n`,
    inputs: ["pizza"],
    test: `for w in ["pizza", "zebra", "apple", "", "Z"]:
    want = "You typed nothing" if w == "" else ("Has a z" if "z" in w else "No z")
    expect(lines(run([w])) == [want], "For " + (repr(w) if w else "an empty answer") + " it should print " + want + ".")`,
    hints: [
      "Check for empty first: if not word: (or if word == \"\":)",
      "elif \"z\" in word:",
      "Only lowercase z counts, so \"Z\" prints No z.",
    ],
    solution: `word = input("Word: ")\nif not word:\n    print("You typed nothing")\nelif "z" in word:\n    print("Has a z")\nelse:\n    print("No z")\n`,
  },
  {
    id: "2.7", title: "Challenge: rock, paper, scissors", boss: true,
    body: `Rock beats scissors, scissors beats paper, and paper beats rock. If both players pick the same thing, it's a tie.

Long conditions can be split over lines inside brackets:

~~~
a, b = "rock", "scissors"
if (a == "rock" and b == "scissors") or (a == "paper" and b == "rock"):
    print("first wins")
~~~`,
    task: `Read player 1's move, then player 2's move (each is \`rock\`, \`paper\` or \`scissors\`). Print \`Tie\`, \`Player 1 wins\` or \`Player 2 wins\`.`,
    starter: `p1 = input("Player 1: ")\np2 = input("Player 2: ")\n`,
    inputs: ["rock", "scissors"],
    test: `beats = {"rock": "scissors", "scissors": "paper", "paper": "rock"}
for a in beats:
    for b in beats:
        want = "Tie" if a == b else ("Player 1 wins" if beats[a] == b else "Player 2 wins")
        expect(lines(run([a, b])) == [want], a + " against " + b + " should print " + want + ".")`,
    hints: [
      "Check for a tie first: if p1 == p2:",
      "Player 1 wins in three cases. Join them with or, each in brackets.",
      "elif (p1 == \"rock\" and p2 == \"scissors\") or (p1 == \"scissors\" and p2 == \"paper\") or (p1 == \"paper\" and p2 == \"rock\"):",
    ],
    solution: `p1 = input("Player 1: ")\np2 = input("Player 2: ")\nif p1 == p2:\n    print("Tie")\nelif (p1 == "rock" and p2 == "scissors") or (p1 == "scissors" and p2 == "paper") or (p1 == "paper" and p2 == "rock"):\n    print("Player 1 wins")\nelse:\n    print("Player 2 wins")\n`,
  },
  ],
},
{
  id: "c3", title: "Loops", blurb: "while, for, range, break and continue.",
  lessons: [
  {
    id: "3.1", title: "while",
    body: `A \`while\` loop repeats its block as long as its condition is \`True\`.

~~~
n = 1
while n <= 3:
    print(n)
    n = n + 1
print("done")
~~~

Something inside the loop must change, or the condition stays True forever. If that happens here, the game stops your code after a few seconds.

\`n += 1\` is a shorter way to write \`n = n + 1\`. There's also \`-=\`, \`*=\` and so on.`,
    task: `Count down from 5 to 1 with a \`while\` loop, one number per line, then print \`Liftoff!\``,
    starter: `n = 5\n`,
    test: `expect(uses("While"), "Use a while loop.")
expect(lines() == ["5", "4", "3", "2", "1", "Liftoff!"], "It should print 5, 4, 3, 2, 1 on separate lines, then Liftoff!")`,
    hints: [
      "Keep looping while n is at least 1: while n >= 1:",
      "Inside the loop, print(n), then n -= 1",
      "print(\"Liftoff!\") goes after the loop, not indented.",
    ],
    solution: `n = 5\nwhile n >= 1:\n    print(n)\n    n -= 1\nprint("Liftoff!")\n`,
  },
  {
    id: "3.2", title: "for and range",
    body: `When you know how many times to repeat, use \`for\` with \`range()\`.

~~~
for i in range(3):
    print(i)
~~~

\`range(3)\` gives 0, 1, 2: it starts at 0 and stops **before** 3. You can choose the start and a step too:

~~~
for i in range(1, 6):
    print(i)        # 1 to 5
for i in range(10, 0, -2):
    print(i)        # 10, 8, 6, 4, 2
~~~`,
    task: `Print the 7 times table from 1 to 10, like \`7 x 1 = 7\` up to \`7 x 10 = 70\`.`,
    starter: ``,
    test: `expect(uses("For"), "Use a for loop.")
want = ["7 x " + str(i) + " = " + str(7 * i) for i in range(1, 11)]
expect(lines() == want, "It should print 10 lines, from 7 x 1 = 7 to 7 x 10 = 70.")`,
    hints: [
      "range(1, 11) gives 1 to 10.",
      "for i in range(1, 11):",
      "print(f\"7 x {i} = {7 * i}\")",
    ],
    solution: `for i in range(1, 11):\n    print(f"7 x {i} = {7 * i}")\n`,
  },
  {
    id: "3.3", title: "Adding up",
    body: `A common loop pattern: start a variable at 0 before the loop, and add to it each time around. This is called an **accumulator**.

~~~
total = 0
for price in [3, 5, 2]:
    total += price
print(total)
~~~

The same idea works for counting (add 1) or multiplying (start at 1, use \`*=\`).`,
    task: `Read a number \`n\` and print the sum of every whole number from 1 to \`n\`. For 4 that's 1 + 2 + 3 + 4 = 10. Use a loop, not \`sum()\`.`,
    starter: `n = int(input("n: "))\n`,
    inputs: ["4"],
    test: `expect(uses("For") or uses("While"), "Use a loop.")
expect(not calls("sum"), "Use a loop and a total variable instead of sum().")
for n in [4, 1, 10, 100]:
    expect(lines(run([str(n)])) == [str(n * (n + 1) // 2)], "For " + str(n) + " it should print " + str(n * (n + 1) // 2) + ".")`,
    hints: [
      "Start with total = 0 before the loop.",
      "for i in range(1, n + 1):  (the + 1 makes n included)",
      "Inside the loop: total += i. After the loop: print(total)",
    ],
    solution: `n = int(input("n: "))\ntotal = 0\nfor i in range(1, n + 1):\n    total += i\nprint(total)\n`,
  },
  {
    id: "3.4", title: "Looping over text",
    body: `A \`for\` loop can walk through a string one character at a time.

~~~
for letter in "hey":
    print(letter)
~~~

Combine it with \`in\` to test each character:

~~~
count = 0
for ch in "banana":
    if ch == "a":
        count += 1
print(count)
~~~`,
    task: `Read a word and print how many vowels it has (a, e, i, o, u, lowercase only).`,
    starter: `word = input("Word: ")\n`,
    inputs: ["education"],
    test: `expect(uses("For") or uses("While"), "Loop over the word.")
for w in ["education", "sky", "banana", "queue", ""]:
    n = sum(1 for c in w if c in "aeiou")
    expect(lines(run([w])) == [str(n)], "For " + (w or "an empty word") + " it should print " + str(n) + ".")`,
    hints: [
      "Start with count = 0 and loop with for ch in word:",
      "A string of vowels makes the test easy: if ch in \"aeiou\":",
      "Add 1 inside the if, and print(count) after the loop.",
    ],
    solution: `word = input("Word: ")\ncount = 0\nfor ch in word:\n    if ch in "aeiou":\n        count += 1\nprint(count)\n`,
  },
  {
    id: "3.5", title: "break and continue",
    body: `\`break\` leaves a loop right away. \`continue\` skips the rest of this turn and goes to the next one.

~~~
for n in range(1, 10):
    if n == 3:
        continue    # skip 3
    if n == 6:
        break       # stop at 6
    print(n)
~~~

\`while True:\` loops forever on purpose, and a \`break\` inside decides when to stop. It's great for reading input until the user says they're done.`,
    task: `Keep reading numbers until the user types \`done\`. Then print the total of all the numbers.`,
    starter: `total = 0\nwhile True:\n    answer = input("Number or done: ")\n`,
    inputs: ["4", "10", "done"],
    test: `expect(uses("Break"), "Use break to leave the loop when the answer is done.")
for ins in [["4", "10", "done"], ["done"], ["1", "2", "3", "4", "done"], ["-5", "5", "7", "done"]]:
    want = str(sum(int(x) for x in ins[:-1]))
    expect(lines(run(ins)) == [want], "With " + ", ".join(ins) + " it should print " + want + ".")`,
    hints: [
      "Inside the loop, check the answer first: if answer == \"done\": break",
      "Otherwise add it: total += int(answer)",
      "print(total) goes after the loop, not indented.",
    ],
    solution: `total = 0\nwhile True:\n    answer = input("Number or done: ")\n    if answer == "done":\n        break\n    total += int(answer)\nprint(total)\n`,
  },
  {
    id: "3.6", title: "Loops inside loops",
    body: `A loop can sit inside another loop. The inner loop runs completely for every turn of the outer one.

~~~
for row in range(1, 4):
    line = ""
    for col in range(1, 4):
        line += str(row * col) + " "
    print(line)
~~~

\`print\` normally ends with a new line. \`print("x", end="")\` stays on the same line.`,
    task: `Read a number \`n\` and print a triangle of stars with \`n\` rows. For 3:

~~~
*
**
***
~~~`,
    starter: `n = int(input("Rows: "))\n`,
    inputs: ["4"],
    test: `expect(uses("For") or uses("While"), "Use a loop.")
for n in [3, 1, 5]:
    want = ["*" * i for i in range(1, n + 1)]
    expect(lines(run([str(n)])) == want, "For " + str(n) + " it should print " + str(n) + " rows, from * up to " + "*" * n + ".")`,
    hints: [
      "Row 1 has 1 star, row 2 has 2, and so on: for row in range(1, n + 1):",
      "\"*\" * row makes a string with row stars.",
      "Or build each row with an inner loop and print(\"*\", end=\"\"), then print() to end the line.",
    ],
    solution: `n = int(input("Rows: "))\nfor row in range(1, n + 1):\n    print("*" * row)\n`,
  },
  {
    id: "3.7", title: "Challenge: guessing game", boss: true,
    body: `One player picks a secret number, the other guesses until they get it. Each wrong guess gets a clue.

Everything you need is from the last three chapters: \`input()\`, \`int()\`, \`if\`/\`elif\`/\`else\`, a loop, \`break\` and a counter.`,
    task: `Read the secret number first. Then keep reading guesses. For each guess print \`Too low\` or \`Too high\`, or, when it's right, print \`Got it in N guesses\` and stop.

For the secret 42 and the guesses 50, 30, 42 it prints:

~~~
Too high
Too low
Got it in 3 guesses
~~~`,
    starter: `secret = int(input("Secret: "))\n`,
    inputs: ["42", "50", "30", "42"],
    test: `def play(secret, guesses):
    res = []
    for i, g in enumerate(guesses, 1):
        if g < secret: res.append("Too low")
        elif g > secret: res.append("Too high")
        else:
            res.append("Got it in " + str(i) + " guesses"); break
    return res
for s, gs in [(42, [50, 30, 42]), (7, [7]), (10, [1, 2, 3, 20, 15, 10]), (100, [99, 101, 100])]:
    want = play(s, gs)
    got = lines(run([str(s)] + [str(g) for g in gs]))
    expect(got == want, "Secret " + str(s) + " with guesses " + ", ".join(map(str, gs)) + " should print: " + " / ".join(want) + ". Yours: " + " / ".join(got))`,
    hints: [
      "Count guesses with a variable that starts at 0, and loop with while True:",
      "Inside: read guess = int(input(\"Guess: \")), add 1 to the count, then compare with if / elif / else.",
      "In the else (the right guess): print(f\"Got it in {count} guesses\") and break.",
    ],
    solution: `secret = int(input("Secret: "))\ncount = 0\nwhile True:\n    guess = int(input("Guess: "))\n    count += 1\n    if guess < secret:\n        print("Too low")\n    elif guess > secret:\n        print("Too high")\n    else:\n        print(f"Got it in {count} guesses")\n        break\n`,
  },
  ],
},
{
  id: "c4", title: "Strings in depth", blurb: "Indexing, slicing, string methods, formatting.",
  lessons: [
  {
    id: "4.1", title: "Indexing",
    body: `Each character in a string has a position, called an **index**. Counting starts at 0. Negative indexes count from the end, so \`-1\` is the last character.

~~~
word = "python"
print(word[0])
print(word[1])
print(word[-1])
print(word[-2])
~~~

An index past the end is an error:

~~~
word = "python"
print(word[6])
~~~

Strings can't be changed in place. \`word[0] = "P"\` is a \`TypeError\`. Instead, you build a new string.`,
    task: `Read a word and print its first letter, then its last letter, on separate lines.`,
    starter: `word = input("Word: ")\n`,
    inputs: ["garden"],
    test: `expect(uses("Subscript"), "Use indexes like word[0].")
for w in ["garden", "python", "a", "OK"]:
    expect(lines(run([w])) == [w[0], w[-1]], "For " + w + " it should print " + w[0] + " and then " + w[-1] + ".")`,
    hints: [
      "The first character is at index 0.",
      "The last character is at index -1, whatever the length.",
      "print(word[0]) and then print(word[-1])",
    ],
    solution: `word = input("Word: ")\nprint(word[0])\nprint(word[-1])\n`,
  },
  {
    id: "4.2", title: "Slicing",
    body: `A **slice** takes a piece of a string: \`text[start:stop]\`. It includes \`start\` and stops **before** \`stop\`, just like \`range()\`.

~~~
text = "sunflower"
print(text[0:3])
print(text[3:])
print(text[:3])
print(text[-5:])
~~~

Leave out \`start\` to begin at the start, or \`stop\` to go to the end. A third number is the step: \`text[::2]\` takes every second character, and \`text[::-1]\` walks backwards, which reverses the string.

~~~
text = "sunflower"
print(text[::2])
print(text[::-1])
~~~

Unlike indexing, slices never raise an error for being out of range. \`text[5:100]\` just gives what's there.`,
    task: `Read a word and print it backwards, using a slice.`,
    starter: `word = input("Word: ")\n`,
    inputs: ["stressed"],
    test: `expect(uses("Slice"), "Use a slice, like word[::-1].")
for w in ["stressed", "python", "a", "racecar"]:
    expect(lines(run([w])) == [w[::-1]], "For " + w + " it should print " + w[::-1] + ".")`,
    hints: [
      "A slice has up to three parts: [start:stop:step].",
      "A step of -1 walks backwards.",
      "print(word[::-1])",
    ],
    solution: `word = input("Word: ")\nprint(word[::-1])\n`,
  },
  {
    id: "4.3", title: "String methods",
    body: `Strings come with built-in **methods**, called with a dot after the value:

~~~
name = "  ada LOVELACE  "
print(name.upper())
print(name.lower())
print(name.strip())
print(name.strip().title())
print("cats and cats".replace("cats", "dogs"))
~~~

- \`upper()\` and \`lower()\` change the case.
- \`strip()\` removes spaces (and other whitespace) from both ends.
- \`title()\` capitalizes the first letter of each word.
- \`replace(old, new)\` swaps every match.

Because strings can't change, a method gives back a **new** string. The original stays the same unless you store the result: \`name = name.strip()\`.`,
    task: `Read a name that may have extra spaces and messy capitals, like \`  ada LOVELACE  \`. Print it tidy: no spaces at the ends, and each word capitalized, so \`Ada Lovelace\`.`,
    starter: `name = input("Name: ")\n`,
    inputs: ["  ada LOVELACE  "],
    test: `for n in ["  ada LOVELACE  ", "grace hopper", "  GUIDO van rossum", "alan"]:
    want = n.strip().title()
    got = run([n]).rstrip("\\n")
    expect(got == want, "For " + repr(n) + " it should print " + repr(want) + ". Yours printed " + repr(got) + ".")`,
    hints: [
      "Two methods do the work: strip() and title().",
      "Methods can be chained: name.strip().title()",
      "print(name.strip().title())",
    ],
    solution: `name = input("Name: ")\nprint(name.strip().title())\n`,
  },
  {
    id: "4.4", title: "Searching in text",
    body: `A few methods answer questions about a string:

~~~
file = "notes.backup.txt"
print(file.startswith("notes"))
print(file.endswith(".txt"))
print(file.count("."))
print(file.find("backup"))
print(file.find("zip"))
~~~

- \`startswith()\` and \`endswith()\` give True or False.
- \`count()\` says how many times a piece appears (without overlaps).
- \`find()\` gives the index where a piece first appears, or \`-1\` if it isn't there.

There are also checks like \`"42".isdigit()\`, \`"abc".isalpha()\` and \`"ABC".isupper()\`.`,
    task: `Read a file name. Print \`Python file\` if it ends with \`.py\`, \`Text file\` if it ends with \`.txt\`, and \`Other file\` for anything else.`,
    starter: `name = input("File name: ")\n`,
    inputs: ["game.py"],
    test: `expect(calls("endswith"), "Use endswith().")
for f in ["game.py", "notes.txt", "photo.png", "py", "old.py.txt", "README"]:
    want = "Python file" if f.endswith(".py") else "Text file" if f.endswith(".txt") else "Other file"
    expect(lines(run([f])) == [want], "For " + f + " it should print " + want + ".")`,
    hints: [
      "name.endswith(\".py\") is True or False, so it fits right in an if.",
      "Use if, elif and else for the three answers.",
      "if name.endswith(\".py\"): ... elif name.endswith(\".txt\"): ... else: ...",
    ],
    solution: `name = input("File name: ")\nif name.endswith(".py"):\n    print("Python file")\nelif name.endswith(".txt"):\n    print("Text file")\nelse:\n    print("Other file")\n`,
  },
  {
    id: "4.5", title: "split and join",
    body: `\`split()\` breaks a string into a **list** of pieces. With no argument it splits on any run of spaces, tabs or new lines, and ignores spaces at the ends. With an argument it splits on exactly that text.

~~~
print("learn   python  today".split())
print("red,green,,blue".split(","))
~~~

\`join()\` goes the other way. It's called on the separator, and glues a list of strings together:

~~~
words = ["learn", "python", "today"]
print("-".join(words))
print(" ".join(words))
~~~

You'll learn much more about lists in chapter 5. For now, \`len()\` gives how many items a list has.`,
    task: `Read a sentence. Print how many words it has, then print the words joined with dashes. For \`learn python today\` that's \`3\` and then \`learn-python-today\`.`,
    starter: `sentence = input("Sentence: ")\n`,
    inputs: ["learn python today"],
    test: `expect(calls("split") and calls("join"), "Use split() and join().")
for s in ["learn python today", "  hello   world ", "one"]:
    w = s.split()
    want = [str(len(w)), "-".join(w)]
    expect(lines(run([s])) == want, "For " + repr(s) + " it should print " + want[0] + " and then " + want[1] + ".")`,
    hints: [
      "words = sentence.split() gives a list of the words.",
      "len(words) is the number of words.",
      "print(\"-\".join(words))",
    ],
    solution: `sentence = input("Sentence: ")\nwords = sentence.split()\nprint(len(words))\nprint("-".join(words))\n`,
  },
  {
    id: "4.6", title: "Formatting numbers",
    body: `Inside an f-string, a colon after the value adds a **format**:

~~~
price = 4.5
big = 1234567
share = 0.256
print(f"{price:.2f}")
print(f"{big:,}")
print(f"{share:.1%}")
~~~

- \`.2f\` shows exactly 2 decimal places.
- \`,\` adds thousands separators.
- \`.1%\` multiplies by 100 and shows it as a percent with 1 decimal place.

You can also set a width and alignment, which lines things up in columns. \`<\` is left, \`>\` is right and \`^\` is center:

~~~
print(f"[{'tea':<8}]")
print(f"[{'tea':>8}]")
print(f"[{'tea':^8}]")
~~~

A handy debugging trick: \`f"{x=}"\` prints the name and the value, like \`x=5\`.`,
    task: `Read a price and a quantity. Print the total with exactly 2 decimal places, like \`Total: $12.50\` for a price of 2.5 and a quantity of 5.`,
    starter: `price = float(input("Price: "))\nquantity = int(input("Quantity: "))\n`,
    inputs: ["2.5", "5"],
    test: `for p, q in [("2.5", "5"), ("3", "3"), ("19.99", "2"), ("0.1", "3")]:
    want = "Total: $" + format(float(p) * int(q), ".2f")
    expect(lines(run([p, q])) == [want], "For " + p + " x " + q + " it should print " + want + ".")`,
    hints: [
      "The total is price * quantity.",
      "The format for 2 decimal places is :.2f",
      "print(f\"Total: \${price * quantity:.2f}\")",
    ],
    solution: `price = float(input("Price: "))\nquantity = int(input("Quantity: "))\nprint(f"Total: \${price * quantity:.2f}")\n`,
  },
  {
    id: "4.7", title: "Special characters",
    body: `A backslash starts an **escape sequence**, a way to type characters that are hard to type directly:

- \`\\n\` is a new line.
- \`\\t\` is a tab.
- \`\\"\` and \`\\'\` are quotes that don't end the string.
- \`\\\\\` is one backslash.

~~~
print("one\\ntwo")
print("Name:\\tAda")
print("She said \\"hi\\"")
~~~

Triple quotes make a string that can span several lines:

~~~
poem = """Roses are red,
violets are blue."""
print(poem)
~~~`,
    task: `Using **one** \`print()\` call, print these two lines, with a tab between the label and the value:

~~~
Name:	Ada
Lang:	Python
~~~`,
    starter: `# One print() call, using \\n and \\t\n`,
    test: `import ast as _a
n = sum(1 for x in _a.walk(_a.parse(src)) if isinstance(x, _a.Call) and getattr(x.func, "id", "") == "print")
expect(n == 1, "Use exactly one print() call.")
expect(out == "Name:\\tAda\\nLang:\\tPython\\n", "It should print Name:, a tab, Ada, then a new line, then Lang:, a tab, Python.")`,
    hints: [
      "\\n starts a new line and \\t is a tab.",
      "Everything goes in one string: \"Name:\\tAda...\"",
      "print(\"Name:\\tAda\\nLang:\\tPython\")",
    ],
    solution: `print("Name:\\tAda\\nLang:\\tPython")\n`,
  },
  {
    id: "4.8", title: "Challenge: secret code", boss: true,
    body: `Every character has a number. \`ord()\` gives a character's number and \`chr()\` turns a number back into a character. The lowercase letters a to z are 97 to 122, in order.

~~~
print(ord("a"), ord("b"), ord("z"))
print(chr(97), chr(100))
~~~

To shift a letter by some amount and wrap around after \`z\`, turn it into a position from 0 to 25, add the shift, use \`% 26\`, and turn it back:

~~~
letter = "y"
pos = ord(letter) - ord("a")
new = (pos + 3) % 26
print(chr(new + ord("a")))
~~~

This is the Caesar cipher, a code said to have been used by Julius Caesar.`,
    task: `Read a message, then a shift number. Shift every lowercase letter forward by that amount, wrapping from \`z\` back to \`a\`. Leave everything else (spaces, capitals, punctuation) as it is. Print the result. With \`hello, world!\` and 3 the answer is \`khoor, zruog!\``,
    starter: `message = input("Message: ")\nshift = int(input("Shift: "))\n`,
    inputs: ["hello, world!", "3"],
    test: `def enc(m, k):
    r = ""
    for c in m:
        if "a" <= c <= "z":
            r += chr((ord(c) - 97 + k) % 26 + 97)
        else:
            r += c
    return r
for m, k in [("hello, world!", 3), ("xyz", 2), ("Python 3", 13), ("abc", 26), ("zoo", -1)]:
    want = enc(m, k)
    got = run([m, str(k)]).rstrip("\\n")
    expect(got == want, "For " + repr(m) + " with shift " + str(k) + " it should print " + repr(want) + ". Yours printed " + repr(got) + ".")`,
    hints: [
      "Build the answer in a new string that starts empty, adding one character per loop.",
      "A character c is a lowercase letter when \"a\" <= c <= \"z\". Only those get shifted.",
      "Shifted: chr((ord(c) - ord(\"a\") + shift) % 26 + ord(\"a\"))",
    ],
    solution: `message = input("Message: ")\nshift = int(input("Shift: "))\nresult = ""\nfor c in message:\n    if "a" <= c <= "z":\n        pos = (ord(c) - ord("a") + shift) % 26\n        result += chr(pos + ord("a"))\n    else:\n        result += c\nprint(result)\n`,
  },
  ],
},
{
  id: "c5", title: "Collections", blurb: "Lists, tuples, dictionaries and sets.",
  lessons: [
  {
    id: "5.1", title: "Lists",
    body: `A **list** holds several values in order, inside square brackets. Indexing and slicing work just like with strings.

~~~
fruits = ["apple", "banana", "cherry"]
print(fruits[0])
print(fruits[-1])
print(len(fruits))
print(fruits[1:])
~~~

Unlike strings, lists **can** change. You can replace an item, or add one to the end with \`append()\`:

~~~
fruits = ["apple", "banana", "cherry"]
fruits[0] = "apricot"
fruits.append("date")
print(fruits)
~~~

A list can hold any mix of values, even other lists. An empty list is \`[]\`.`,
    task: `Start with the given list. Add \`"tea"\` to the end, change the first item to \`"oat milk"\`, then print the list.`,
    starter: `shopping = ["milk", "bread", "eggs"]\n`,
    test: `s = need("shopping")
expect(calls("append"), "Add tea with append().")
expect(s == ["oat milk", "bread", "eggs", "tea"], "shopping should end up as ['oat milk', 'bread', 'eggs', 'tea']. Yours is " + show(s))
expect(lines() == [str(s)], "Print the list at the end.")`,
    hints: [
      "shopping.append(\"tea\") adds to the end.",
      "shopping[0] = \"oat milk\" replaces the first item.",
      "Finish with print(shopping)",
    ],
    solution: `shopping = ["milk", "bread", "eggs"]\nshopping.append("tea")\nshopping[0] = "oat milk"\nprint(shopping)\n`,
  },
  {
    id: "5.2", title: "Working with lists",
    body: `Some useful list tools:

~~~
nums = [5, 2, 9, 1]
print(min(nums), max(nums), sum(nums))
print(9 in nums)
nums.insert(0, 7)     # put 7 at index 0
nums.remove(2)        # remove the first 2
last = nums.pop()     # take the last item off and return it
print(nums, last)
~~~

There are two ways to sort. \`sorted(nums)\` gives back a **new** sorted list and leaves the original alone. \`nums.sort()\` sorts the list itself and returns \`None\`, so don't write \`nums = nums.sort()\`.

~~~
nums = [5, 2, 9, 1]
print(sorted(nums))
print(nums)
nums.sort(reverse=True)
print(nums)
~~~`,
    task: `You're given a list of scores. Print the highest score, the lowest score, and the average rounded to 1 decimal place, each on its own line.`,
    starter: `scores = [72, 95, 88, 61, 79]\n`,
    test: `expect(calls("max") and calls("min"), "Use max() and min().")
expect("95" not in src.split("\\n", 1)[1] if "\\n" in src else True, "Let Python work out the answers from the list.")
expect(lines() == ["95", "61", "79.0"], "It should print 95, then 61, then 79.0.")`,
    hints: [
      "max(scores) and min(scores) give the highest and lowest.",
      "The average is sum(scores) / len(scores).",
      "print(round(sum(scores) / len(scores), 1))",
    ],
    solution: `scores = [72, 95, 88, 61, 79]\nprint(max(scores))\nprint(min(scores))\nprint(round(sum(scores) / len(scores), 1))\n`,
  },
  {
    id: "5.3", title: "Building lists in a loop",
    body: `A common pattern: start with an empty list, loop over something, and \`append\` a result each time.

~~~
words = ["sun", "moon", "star"]
lengths = []
for w in words:
    lengths.append(len(w))
print(lengths)
~~~

You can also loop with positions using \`range(len(...))\`, though looping over the items directly is usually cleaner.`,
    task: `Convert each temperature in \`celsius\` to Fahrenheit (multiply by 9, divide by 5, add 32) and collect the results in a new list called \`fahrenheit\`. Print it.`,
    starter: `celsius = [0, 25, 100, -40]\n`,
    test: `f = need("fahrenheit")
expect(uses("For"), "Use a for loop.")
expect(f == [32.0, 77.0, 212.0, -40.0], "fahrenheit should be [32.0, 77.0, 212.0, -40.0]. Yours is " + show(f))
expect(lines() == [str(f)], "Print fahrenheit at the end.")`,
    hints: [
      "Start with fahrenheit = [] before the loop.",
      "for c in celsius:  then  fahrenheit.append(c * 9 / 5 + 32)",
      "print(fahrenheit) after the loop.",
    ],
    solution: `celsius = [0, 25, 100, -40]\nfahrenheit = []\nfor c in celsius:\n    fahrenheit.append(c * 9 / 5 + 32)\nprint(fahrenheit)\n`,
  },
  {
    id: "5.4", title: "Tuples",
    body: `A **tuple** is like a list that can't be changed. It uses round brackets.

~~~
point = (3, 4)
print(point[0])
print(len(point))
~~~

Tuples are good for values that belong together, like coordinates or a date. A tuple with one item needs a trailing comma: \`(5,)\`.

**Unpacking** splits a tuple (or list) into separate variables. It also makes swapping two variables easy:

~~~
point = (3, 4)
x, y = point
print(x, y)
a, b = 1, 2
a, b = b, a
print(a, b)
~~~`,
    task: `Unpack \`point\` into \`x\` and \`y\`, then print the distance from the origin: the square root of x² + y². (Raising to the power 0.5 is a square root.)`,
    starter: `point = (3, 4)\n`,
    test: `x = need("x"); y = need("y")
expect((x, y) == (3, 4), "x should be 3 and y should be 4. Unpack with x, y = point")
expect(uses("Tuple"), "Unpack with x, y = point")
expect(lines() == ["5.0"], "It should print 5.0.")`,
    hints: [
      "x, y = point",
      "x squared is x ** 2.",
      "print((x ** 2 + y ** 2) ** 0.5)",
    ],
    solution: `point = (3, 4)\nx, y = point\nprint((x ** 2 + y ** 2) ** 0.5)\n`,
  },
  {
    id: "5.5", title: "Dictionaries",
    body: `A **dictionary** stores pairs of **keys** and **values**, so you can look a value up by its key. It uses curly brackets.

~~~
ages = {"Ada": 36, "Alan": 41}
print(ages["Ada"])
ages["Grace"] = 85      # add a new pair
ages["Ada"] = 37        # change a value
print(ages)
print(len(ages))
~~~

Looking up a key that isn't there is a \`KeyError\`. Two safe ways around that: check with \`in\` (which looks at the keys), or use \`get()\`, which gives \`None\` or a default you choose.

~~~
ages = {"Ada": 36}
print("Bob" in ages)
print(ages.get("Bob"))
print(ages.get("Bob", 0))
~~~`,
    task: `Read the name of an item. If it's on the menu, print its price like \`$3.50\`. If not, print \`Not on the menu\`.`,
    starter: `menu = {"coffee": 2.0, "tea": 1.5, "cake": 3.5}\nitem = input("Item: ")\n`,
    inputs: ["cake"],
    test: `menu = {"coffee": 2.0, "tea": 1.5, "cake": 3.5}
for it in ["cake", "tea", "coffee", "pizza", "Cake"]:
    want = "$" + format(menu[it], ".2f") if it in menu else "Not on the menu"
    expect(lines(run([it])) == [want], "For " + it + " it should print " + want + ".")`,
    hints: [
      "if item in menu: checks the keys.",
      "menu[item] is the price. Format it with :.2f",
      "print(f\"\${menu[item]:.2f}\") and else: print(\"Not on the menu\")",
    ],
    solution: `menu = {"coffee": 2.0, "tea": 1.5, "cake": 3.5}\nitem = input("Item: ")\nif item in menu:\n    print(f"\${menu[item]:.2f}")\nelse:\n    print("Not on the menu")\n`,
  },
  {
    id: "5.6", title: "Looping over dictionaries",
    body: `Looping over a dictionary gives its keys. \`items()\` gives key and value pairs, which you can unpack right in the loop:

~~~
stock = {"apples": 4, "pears": 0, "plums": 7}
for fruit, count in stock.items():
    print(fruit, count)
print(list(stock.keys()))
print(list(stock.values()))
~~~

Dictionaries remember the order keys were added in (this has been guaranteed since Python 3.7).

Counting things is a classic use. \`get(key, 0)\` gives 0 the first time a key is seen:

~~~
counts = {}
for letter in "banana":
    counts[letter] = counts.get(letter, 0) + 1
print(counts)
~~~`,
    task: `Read a sentence and count how many times each word appears. Print one line per word, like \`the: 2\`, in the order each word first appears.`,
    starter: `sentence = input("Sentence: ")\n`,
    inputs: ["the cat saw the dog"],
    test: `for s in ["the cat saw the dog", "a a a", "one two three two one"]:
    c = {}
    for w in s.split():
        c[w] = c.get(w, 0) + 1
    want = [k + ": " + str(v) for k, v in c.items()]
    expect(lines(run([s])) == want, "For " + repr(s) + " it should print " + " / ".join(want) + ".")`,
    hints: [
      "Make an empty dictionary, then loop over sentence.split().",
      "counts[word] = counts.get(word, 0) + 1",
      "Then: for word, n in counts.items(): print(f\"{word}: {n}\")",
    ],
    solution: `sentence = input("Sentence: ")\ncounts = {}\nfor word in sentence.split():\n    counts[word] = counts.get(word, 0) + 1\nfor word, n in counts.items():\n    print(f"{word}: {n}")\n`,
  },
  {
    id: "5.7", title: "Sets",
    body: `A **set** holds values with no duplicates and no particular order. Make one with curly brackets or \`set()\`. (Empty \`{}\` is a dictionary, so an empty set is \`set()\`.)

~~~
colors = {"red", "blue", "red"}
print(len(colors))
print(sorted(set("hello")))
~~~

Sets are fast at answering "is this in here?" and can combine with other sets:

~~~
a = {1, 2, 3, 4}
b = {3, 4, 5}
print(a & b)   # in both
print(a | b)   # in either
print(a - b)   # in a but not b
~~~

Because a set has no order, use \`sorted()\` when you need to print its items in a predictable order. It gives back a sorted list.`,
    task: `Read two lines of words. Print, as a sorted list, the words that appear in **both** lines.`,
    starter: `first = input("First line: ")\nsecond = input("Second line: ")\n`,
    inputs: ["red green blue", "blue yellow red"],
    test: `for a, b in [("red green blue", "blue yellow red"), ("a b c", "d e f"), ("x x y", "y x")]:
    want = str(sorted(set(a.split()) & set(b.split())))
    expect(lines(run([a, b])) == [want], "For " + repr(a) + " and " + repr(b) + " it should print " + want + ".")`,
    hints: [
      "set(first.split()) makes a set of the first line's words.",
      "& gives the items in both sets.",
      "print(sorted(set(first.split()) & set(second.split())))",
    ],
    solution: `first = input("First line: ")\nsecond = input("Second line: ")\ncommon = set(first.split()) & set(second.split())\nprint(sorted(common))\n`,
  },
  {
    id: "5.8", title: "Challenge: gradebook", boss: true,
    body: `Collections can be nested. A dictionary whose values are lists is a natural way to group things:

~~~
book = {}
for name, score in [("Ada", 90), ("Alan", 80), ("Ada", 100)]:
    if name not in book:
        book[name] = []
    book[name].append(score)
print(book)
~~~

\`sorted()\` on a dictionary gives its keys in order.`,
    task: `Read lines like \`Ada 90\` (a name and a score) until the line \`done\`. A student can appear more than once. Then, for each student in alphabetical order, print their average with 1 decimal place, like \`Ada: 95.0\`.`,
    starter: `book = {}\nwhile True:\n    line = input("Name and score, or done: ")\n    if line == "done":\n        break\n`,
    inputs: ["Ada 90", "Alan 80", "Ada 100", "done"],
    test: `cases = [["Ada 90", "Alan 80", "Ada 100", "done"], ["Zoe 70", "done"], ["Bo 1", "Al 2", "Bo 2", "Al 3", "done"], ["done"]]
for ins in cases:
    b = {}
    for l in ins[:-1]:
        n, s = l.split()
        b.setdefault(n, []).append(int(s))
    want = [n + ": " + format(sum(v) / len(v), ".1f") for n, v in sorted(b.items())]
    got = lines(run(ins))
    expect(got == want, "With " + ", ".join(ins) + " it should print " + (" / ".join(want) or "nothing") + ". Yours: " + (" / ".join(got) or "nothing"))`,
    hints: [
      "Split each line: name, score = line.split(), then int(score).",
      "Keep a list of scores per name in book, like the example above.",
      "After the loop: for name in sorted(book): scores = book[name] and print(f\"{name}: {sum(scores) / len(scores):.1f}\")",
    ],
    solution: `book = {}\nwhile True:\n    line = input("Name and score, or done: ")\n    if line == "done":\n        break\n    name, score = line.split()\n    if name not in book:\n        book[name] = []\n    book[name].append(int(score))\nfor name in sorted(book):\n    scores = book[name]\n    print(f"{name}: {sum(scores) / len(scores):.1f}")\n`,
  },
  ],
},
{
  id: "c6", title: "Functions", blurb: "def, parameters, return, scope, *args and lambda.",
  lessons: [
  {
    id: "6.1", title: "Making a function",
    body: `A **function** is a named block of code you can run whenever you want by **calling** it. You've used many already, like \`print()\` and \`len()\`. Now you'll make your own with \`def\`:

~~~
def cheer():
    print("Hip hip")
    print("Hooray!")

cheer()
cheer()
~~~

The code inside only runs when the function is called. A function can take **parameters**, values passed in the brackets:

~~~
def greet(name):
    print(f"Hi, {name}")

greet("Ada")
greet("Alan")
~~~`,
    task: `Make a function \`greet(name)\` that prints \`Hello, \` then the name and \`!\`. Then call it with \`"Ada"\`.`,
    starter: `def greet(name):\n    \n`,
    test: `g = need("greet", "function")
for n in ["Ada", "Sam"]:
    printed, _ = capture(g, n)
    expect(printed.strip() == "Hello, " + n + "!", "greet(" + repr(n) + ") should print Hello, " + n + "!")
expect(lines() == ["Hello, Ada!"], "Call greet(\\"Ada\\") once, so the program prints Hello, Ada!")`,
    hints: [
      "The body of the function is indented under the def line.",
      "Inside: print(f\"Hello, {name}!\")",
      "After the function, not indented: greet(\"Ada\")",
    ],
    solution: `def greet(name):\n    print(f"Hello, {name}!")\n\ngreet("Ada")\n`,
  },
  {
    id: "6.2", title: "return",
    body: `\`return\` sends a value back to whoever called the function, so it can be stored or used in an expression. The function stops as soon as it returns.

~~~
def double(n):
    return n * 2

x = double(5)
print(x)
print(double(x) + 1)
~~~

Printing and returning are different. \`print\` shows a value on screen; \`return\` hands it back to the code. A function without a \`return\` gives back \`None\`:

~~~
def shout(word):
    print(word.upper())

result = shout("hey")
print(result)
~~~`,
    task: `Write \`area(width, height)\` that **returns** the area of a rectangle. Then print \`area(3, 4)\`.`,
    starter: `def area(width, height):\n    \n`,
    test: `a = need("area", "function")
for w, h in [(3, 4), (10, 2), (0, 5), (2.5, 2)]:
    printed, r = capture(a, w, h)
    expect(r == w * h, "area(" + str(w) + ", " + str(h) + ") should return " + str(w * h) + ", but it returned " + show(r) + ". Use return, not print.")
expect(lines() == ["12"], "Print area(3, 4) at the end, so the program prints 12.")`,
    hints: [
      "The area is width * height.",
      "Inside the function: return width * height",
      "After it: print(area(3, 4))",
    ],
    solution: `def area(width, height):\n    return width * height\n\nprint(area(3, 4))\n`,
  },
  {
    id: "6.3", title: "Default and keyword arguments",
    body: `A parameter can have a **default value**, used when the caller leaves it out:

~~~
def greet(name, greeting="Hello"):
    return f"{greeting}, {name}!"

print(greet("Ada"))
print(greet("Ada", "Welcome"))
print(greet(greeting="Hi", name="Alan"))
~~~

The last call uses **keyword arguments**: naming each parameter, so the order doesn't matter. Parameters with defaults must come after those without.

One trap: a default is created once, when the function is defined. So don't use a list or dictionary as a default. Use \`None\` and make a new one inside.`,
    task: `Write \`power(base, exponent=2)\` that returns \`base\` raised to \`exponent\`. With no exponent it squares the base.`,
    starter: `def power(base, exponent):\n    return base ** exponent\n`,
    test: `p = need("power", "function")
expect(p(3, 3) == 27, "power(3, 3) should be 27.")
try:
    r = p(5)
except TypeError:
    expect(False, "power(5) should work and return 25. Give exponent a default of 2.")
expect(r == 25, "power(5) should return 25.")
expect(p(2, exponent=10) == 1024, "power(2, exponent=10) should be 1024.")`,
    hints: [
      "A default goes in the def line: name=value",
      "def power(base, exponent=2):",
      "The body stays the same: return base ** exponent",
    ],
    solution: `def power(base, exponent=2):\n    return base ** exponent\n`,
  },
  {
    id: "6.4", title: "Scope",
    body: `Variables created inside a function are **local**: they exist only while the function runs, and can't be seen outside.

~~~
def make():
    secret = 42
    return secret

print(make())
print("secret" in globals())
~~~

A function can **read** a variable from outside, but if it **assigns** to a name anywhere in its body, Python treats that name as local throughout the whole function. That's why this fails:

~~~
total = 0
def add(points):
    total = total + points
add(5)
~~~

You could write \`global total\` inside the function, but the clearer habit is to pass values in and \`return\` the result.`,
    task: `Fix the program. Change \`add_points\` so it takes the current total and the points, and **returns** the new total. Then use it to update \`total\` and print it, so the program prints \`5\`.`,
    starter: `total = 0\n\ndef add_points(points):\n    total = total + points\n\nadd_points(5)\nprint(total)\n`,
    test: `f = need("add_points", "function")
try:
    r = f(10, 3)
except TypeError:
    expect(False, "add_points should take two values: add_points(total, points).")
expect(r == 13, "add_points(10, 3) should return 13.")
expect("global" not in src, "Solve it by passing total in and returning the result, without global.")
expect(lines() == ["5"], "The program should print 5.")`,
    hints: [
      "def add_points(total, points):",
      "Inside: return total + points",
      "Call it and store the result: total = add_points(total, 5)",
    ],
    solution: `total = 0\n\ndef add_points(total, points):\n    return total + points\n\ntotal = add_points(total, 5)\nprint(total)\n`,
  },
  {
    id: "6.5", title: "Functions working together",
    body: `Small functions that each do one thing can be combined into bigger ones. That makes code easier to read and test.

A string right under the \`def\` line is a **docstring**, a short description of what the function does. \`help()\` shows it.

~~~
def is_vowel(letter):
    """Return True if letter is a lowercase vowel."""
    return letter in "aeiou"

def count_vowels(text):
    count = 0
    for ch in text:
        if is_vowel(ch):
            count += 1
    return count

print(count_vowels("functions"))
~~~

Notice \`is_vowel\` returns the comparison directly. There's no need for \`if ...: return True else: return False\`.`,
    task: `Write \`is_even(n)\` that returns True for even numbers. Then write \`count_evens(numbers)\` that uses \`is_even\` to return how many numbers in the list are even.`,
    starter: `def is_even(n):\n    \n\ndef count_evens(numbers):\n    \n`,
    test: `e = need("is_even", "function"); c = need("count_evens", "function")
for n in [0, 1, 2, 7, -4]:
    expect(e(n) == (n % 2 == 0), "is_even(" + str(n) + ") should return " + str(n % 2 == 0) + ".")
for l in [[1, 2, 3, 4], [], [1, 3], [2, 2, 2]]:
    expect(c(l) == sum(1 for n in l if n % 2 == 0), "count_evens(" + str(l) + ") should return " + str(sum(1 for n in l if n % 2 == 0)) + ".")
import ast as _a
body = [n for n in _a.walk(_a.parse(src)) if isinstance(n, _a.FunctionDef) and n.name == "count_evens"]
expect(body and any(isinstance(x, _a.Call) and getattr(x.func, "id", "") == "is_even" for x in _a.walk(body[0])), "count_evens should call is_even.")`,
    hints: [
      "is_even can be one line: return n % 2 == 0",
      "In count_evens, start a counter at 0 and loop over numbers.",
      "if is_even(n): count += 1, and return count after the loop.",
    ],
    solution: `def is_even(n):\n    return n % 2 == 0\n\ndef count_evens(numbers):\n    count = 0\n    for n in numbers:\n        if is_even(n):\n            count += 1\n    return count\n`,
  },
  {
    id: "6.6", title: "Any number of arguments",
    body: `A parameter written \`*args\` collects any number of positional arguments into a **tuple**. \`**kwargs\` collects keyword arguments into a **dictionary**. (The names \`args\` and \`kwargs\` are just a convention; the stars do the work.)

~~~
def show(*args, **kwargs):
    print(args)
    print(kwargs)

show(1, 2, 3, color="red")
~~~

The star also works the other way, spreading a list into separate arguments:

~~~
def add(a, b, c):
    return a + b + c

nums = [1, 2, 3]
print(add(*nums))
~~~`,
    task: `Write \`average(*numbers)\` that returns the average of however many numbers it's given, and returns \`0\` when it's given none.`,
    starter: `def average(*numbers):\n    \n`,
    test: `a = need("average", "function")
for args in [(2, 4), (1, 2, 3, 4), (5,), (), (1.5, 2.5)]:
    want = sum(args) / len(args) if args else 0
    got = a(*args)
    expect(got == want, "average(" + ", ".join(map(str, args)) + ") should return " + str(want) + ", not " + show(got) + ".")`,
    hints: [
      "numbers is a tuple, so len() and sum() work on it.",
      "Check for no numbers first: if not numbers: return 0",
      "return sum(numbers) / len(numbers)",
    ],
    solution: `def average(*numbers):\n    if not numbers:\n        return 0\n    return sum(numbers) / len(numbers)\n`,
  },
  {
    id: "6.7", title: "Functions as values and lambda",
    body: `Functions are values too. You can store them in variables and pass them to other functions. \`sorted()\`, \`min()\` and \`max()\` accept a \`key\` function that decides what to compare:

~~~
words = ["kiwi", "fig", "banana"]
print(sorted(words))
print(sorted(words, key=len))
print(max(words, key=len))
~~~

A **lambda** is a small function written in one expression, handy for keys:

~~~
people = [("Ada", 36), ("Alan", 41), ("Grace", 85)]
print(sorted(people, key=lambda p: p[1], reverse=True))
~~~

\`lambda p: p[1]\` means the same as a \`def\` that takes \`p\` and returns \`p[1]\`. A key can return a tuple to sort by more than one thing: first by the first item, and by the second when the first ties.`,
    task: `Print \`words\` sorted by length, shortest first. Words with the same length should be in alphabetical order.`,
    starter: `words = ["pear", "fig", "apple", "kiwi", "date", "plum"]\n`,
    test: `expect(calls("sorted") or calls("sort"), "Use sorted() or sort() with a key.")
expect(lines() == [str(sorted(["pear", "fig", "apple", "kiwi", "date", "plum"], key=lambda w: (len(w), w)))], "It should print ['fig', 'date', 'kiwi', 'pear', 'plum', 'apple'].")`,
    hints: [
      "Sort by two things with a key that returns a tuple.",
      "key=lambda w: (len(w), w)",
      "print(sorted(words, key=lambda w: (len(w), w)))",
    ],
    solution: `words = ["pear", "fig", "apple", "kiwi", "date", "plum"]\nprint(sorted(words, key=lambda w: (len(w), w)))\n`,
  },
  {
    id: "6.8", title: "Challenge: password checker", boss: true,
    body: `\`any()\` is True if at least one item is True, and \`all()\` is True only if every item is. Together with string checks like \`isdigit()\` they make short work of rules:

~~~
pw = "garden42"
print(any(c.isdigit() for c in pw))
print(all(c.islower() for c in pw))
~~~

The bit inside \`any(...)\` is a generator expression; it's covered properly in chapter 8. For now, read it as "for each c in pw, is c a digit?".`,
    task: `Write \`check(password)\` that returns a **list** of problems, in this order, including only the ones that apply:

- \`"too short"\` if it has fewer than 8 characters
- \`"needs a digit"\` if it has no digit
- \`"needs a capital"\` if it has no uppercase letter

A good password gives an empty list.`,
    starter: `def check(password):\n    problems = []\n    \n    return problems\n`,
    test: `c = need("check", "function")
def ref(p):
    r = []
    if len(p) < 8: r.append("too short")
    if not any(ch.isdigit() for ch in p): r.append("needs a digit")
    if not any(ch.isupper() for ch in p): r.append("needs a capital")
    return r
for p in ["abc", "abcdefgh", "Abcdefg1", "ABCDEFGH", "12345678", "Ab1", "", "Garden42"]:
    got = c(p)
    expect(got == ref(p), "check(" + repr(p) + ") should return " + show(ref(p)) + ", not " + show(got) + ".")`,
    hints: [
      "Three separate if statements, each appending its message.",
      "if len(password) < 8: problems.append(\"too short\")",
      "if not any(ch.isdigit() for ch in password): ... and the same with isupper()",
    ],
    solution: `def check(password):\n    problems = []\n    if len(password) < 8:\n        problems.append("too short")\n    if not any(ch.isdigit() for ch in password):\n        problems.append("needs a digit")\n    if not any(ch.isupper() for ch in password):\n        problems.append("needs a capital")\n    return problems\n`,
  },
  ],
},

{ id: "c7", title: "Errors", blurb: "Reading tracebacks, try and except, raising errors.", soon: true, lessons: [] },
{ id: "c8", title: "Pythonic code", blurb: "Comprehensions, enumerate, zip, sorting and unpacking.", soon: true, lessons: [] },
{ id: "c9", title: "Objects", blurb: "Classes, methods, inheritance, dunder methods, dataclasses.", soon: true, lessons: [] },
{ id: "c10", title: "The standard library", blurb: "import, math, random, collections, itertools, datetime, json.", soon: true, lessons: [] },
{ id: "c11", title: "Iterators and generators", blurb: "yield, generator expressions, closures, decorators.", soon: true, lessons: [] },
{ id: "c12", title: "Advanced Python", blurb: "Type hints, context managers, recursion, testing, a final project.", soon: true, lessons: [] },
];
