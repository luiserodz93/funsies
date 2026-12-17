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

\`float()\` turns text like \`"42.50"\` into a decimal number.

Python never rounds for you. It prints every digit it has, so \`23.40 * 18 / 100\` prints \`4.212\`. When you want cents, round it yourself with \`round(x, 2)\`, which keeps 2 decimal places. It drops zeros at the end, so \`round(7.50, 2)\` prints \`7.5\`.

~~~
print(23.40 * 18 / 100)
print(round(23.40 * 18 / 100, 2))
~~~`,
    task: `Ask for the bill amount, then the tip percent. Print the tip and the total, each **rounded to 2 decimal places with round(x, 2)**.

For a bill of 23.40 and an 18 percent tip, the tip is 4.212, so it should print:

~~~
Tip: 4.21
Total: 27.61
~~~

For a bill of 50 and a 15 percent tip it prints \`Tip: 7.5\` and \`Total: 57.5\`. Check tries a few bills like these, so make sure every answer is rounded.`,
    starter: `bill = float(input("Bill: "))\npercent = float(input("Tip percent: "))\n`,
    inputs: ["23.40", "18"],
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
    task: `Read an age, then whether the person has a ticket (\`yes\` or \`no\`). Print \`Welcome in\` if they're 18 or older **and** the answer is \`yes\`. Otherwise print \`Sorry\`.\n\nText has to match exactly: \`ticket == "yes"\` is False for \`Yes\` or for \`yes \` with a space after it. Type \`yes\` in lowercase, with no space, in the Input box.`,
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
    task: `Read a word. If it's empty, print \`You typed nothing\`. If it contains a lowercase \`z\`, print \`Has a z\`. Otherwise print \`No z\` (a capital \`Z\` doesn't count).`,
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
    task: `Print the 7 times table from 1 to 10, like \`7 x 1 = 7\` up to \`7 x 10 = 70\`. Use a \`for\` loop.`,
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
    task: `Read a word and print how many vowels it has (a, e, i, o, u, lowercase only). Loop over the word and count them.`,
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
    task: `Keep reading whole numbers (like \`4\` or \`-5\`) until the user types \`done\`. Then print the total as a whole number, like \`14\`. If \`done\` comes first, the total is \`0\`.`,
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

\`print\` normally ends with a new line. \`print("x", end="")\` stays on the same line. \`print\` can also take several values separated by commas, and puts a space between them: \`print("Row", 2)\` shows \`Row 2\`.`,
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
~~~

If the first guess is right, \`Got it in 1 guess\` and \`Got it in 1 guesses\` both count.`,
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
    got = [g + "es" if g == "Got it in 1 guess" else g for g in lines(run([str(s)] + [str(g) for g in gs]))]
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
    task: `Read a file name. Print \`Python file\` if it ends with \`.py\`, \`Text file\` if it ends with \`.txt\`, and \`Other file\` for anything else. Use \`endswith()\`.`,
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
    task: `Read a sentence. Print how many words it has, then print the words joined with dashes. For \`learn python today\` that's \`3\` and then \`learn-python-today\`. Use \`split()\` and \`join()\`.`,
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

Because characters compare by these numbers, \`"a" <= c <= "z"\` is True exactly when \`c\` is a lowercase letter from a to z. Writing two comparisons in a row like that means both must be True: \`"a" <= c and c <= "z"\`.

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
    task: `Start with the given list. Add \`"tea"\` to the end with \`append()\`, change the first item to \`"oat milk"\`, then print the list.`,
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
    task: `You're given a list of scores. Print the highest score, the lowest score, and the average rounded to 1 decimal place, each on its own line. Use \`max()\` and \`min()\`, and let Python work out every answer from the list instead of typing it.`,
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
    task: `Convert each temperature in \`celsius\` to Fahrenheit (multiply by 9, divide by 5, add 32) and collect the results in a new list called \`fahrenheit\`, using a \`for\` loop. Print it.`,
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
    task: `Read lines like \`Ada 90\` (a name and a score) until the line \`done\`. A student can appear more than once. Then, for each student in alphabetical order, print their average with 1 decimal place, like \`Ada: 95.0\`. Scores are whole numbers. If \`done\` is the first line, print nothing.`,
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

{
  id: "c7", title: "Errors", blurb: "Reading tracebacks, try and except, raising errors.",
  lessons: [
  {
    id: "7.1", title: "Reading errors",
    body: `Errors are normal. Every programmer sees them all day. When Python hits a problem it stops and shows a **traceback**. The most useful part is the last line: the **type** of error, then a message.

~~~
age = 30
print("Age: " + age)
~~~

Read it from the bottom: a \`TypeError\`, because \`+\` can't join a string and a number. Above that, Python shows which line caused it. In this game the line number is shown first, like \`Line 2\`.

Common types you'll see:

- \`SyntaxError\`: Python can't read the code at all, like a missing bracket or colon.
- \`NameError\`: a name that doesn't exist yet, often a typo.
- \`TypeError\`: the wrong type for an operation.
- \`ValueError\`: the right type but a bad value, like \`int("abc")\`.
- \`IndexError\` and \`KeyError\`: a position or key that isn't there.`,
    task: `This program crashes. Read the error, fix the bug, and make it print \`You are 30 years old\`.`,
    starter: `age = 30\nprint("You are " + age + " years old")\n`,
    test: `expect("age" in src.split("print", 1)[-1], "Keep using the age variable inside the print.")
expect(lines() == ["You are 30 years old"], "It should print: You are 30 years old")`,
    hints: [
      "The error is a TypeError: text and a number can't be joined with +.",
      "Turn the number into text with str(age), or use an f-string.",
      "print(f\"You are {age} years old\")",
    ],
    solution: `age = 30\nprint(f"You are {age} years old")\n`,
  },
  {
    id: "7.2", title: "try and except",
    body: `Some errors can't be avoided by careful coding, like a user typing letters when you asked for a number. \`try\` and \`except\` let you **handle** an error instead of crashing:

~~~
text = "abc"
try:
    n = int(text)
    print("Got", n)
except ValueError:
    print("That's not a whole number")
print("The program carries on")
~~~

Python runs the \`try\` block. If an error of the named type happens, it jumps straight to the \`except\` block. If no error happens, the \`except\` block is skipped.

Name the specific error you expect. A bare \`except:\` catches everything, including mistakes you'd rather see.`,
    task: `Read a value. If it's a whole number, print it doubled. If not, print \`That's not a number\`. Use \`try\` and \`except\`.`,
    starter: `value = input("Number: ")\n`,
    inputs: ["21"],
    test: `expect(uses("Try"), "Use try and except.")
for v, want in [("21", "42"), ("-3", "-6"), ("abc", "That's not a number"), ("4.5", "That's not a number"), ("", "That's not a number")]:
    expect(lines(run([v])) == [want], "For " + repr(v) + " it should print " + want + ".")`,
    hints: [
      "int(value) raises a ValueError when value isn't a whole number.",
      "Put the conversion and the print inside try:",
      "except ValueError: print(\"That's not a number\")",
    ],
    solution: `value = input("Number: ")\ntry:\n    n = int(value)\n    print(n * 2)\nexcept ValueError:\n    print("That's not a number")\n`,
  },
  {
    id: "7.3", title: "Catching different errors",
    body: `A \`try\` can have several \`except\` blocks, one per error type. \`as e\` gives you the error itself, and \`str(e)\` is its message:

~~~
def get_item(items, i):
    try:
        return items[i]
    except IndexError:
        return "no item there"
    except TypeError as e:
        return "bad index: " + str(e)

print(get_item(["a", "b"], 1))
print(get_item(["a", "b"], 5))
print(get_item(["a", "b"], "x"))
~~~

You can catch several types in one block with a tuple: \`except (ValueError, TypeError):\`.`,
    task: `Write \`safe_divide(a, b)\` that returns \`a / b\`, but returns \`None\` when \`b\` is zero. Use try and except.`,
    starter: `def safe_divide(a, b):\n    return a / b\n`,
    test: `f = need("safe_divide", "function")
expect(uses("Try"), "Use try and except ZeroDivisionError.")
expect(f(10, 4) == 2.5, "safe_divide(10, 4) should return 2.5.")
expect(f(1, 0) is None, "safe_divide(1, 0) should return None.")
expect(f(0, 5) == 0, "safe_divide(0, 5) should return 0.0.")`,
    hints: [
      "Dividing by zero raises ZeroDivisionError.",
      "Wrap the return in try:",
      "except ZeroDivisionError: return None",
    ],
    solution: `def safe_divide(a, b):\n    try:\n        return a / b\n    except ZeroDivisionError:\n        return None\n`,
  },
  {
    id: "7.4", title: "else and finally",
    body: `A \`try\` can have two more parts:

- \`else\` runs only if the \`try\` block raised **no** error.
- \`finally\` runs no matter what, error or not. It's used for clean-up, like closing a file.

~~~
for text in ["12", "twelve"]:
    try:
        n = int(text)
    except ValueError:
        print(text, "is not a number")
    else:
        print(text, "is fine")
    finally:
        print("checked", text)
~~~

A common pattern is to keep asking until the answer is valid: a \`while True\` loop that \`break\`s in the \`else\`.`,
    task: `Keep asking for a whole number until one is entered, then print \`Thanks, got 12\` (with the number). Ignore bad answers silently. Use \`try\` and \`except\` inside the loop.`,
    starter: `while True:\n    answer = input("Whole number: ")\n`,
    inputs: ["abc", "4.5", "12"],
    test: `expect(uses("Try"), "Use try and except inside the loop.")
for ins, n in [(["abc", "4.5", "12"], 12), (["7"], 7), (["", "x", "-2"], -2)]:
    expect(lines(run(ins)) == ["Thanks, got " + str(n)], "With " + ", ".join(repr(x) for x in ins) + " it should print only: Thanks, got " + str(n))`,
    hints: [
      "Inside the loop: try: n = int(answer)",
      "except ValueError: continue, and else: break",
      "After the loop: print(f\"Thanks, got {n}\")",
    ],
    solution: `while True:\n    answer = input("Whole number: ")\n    try:\n        n = int(answer)\n    except ValueError:\n        continue\n    else:\n        break\nprint(f"Thanks, got {n}")\n`,
  },
  {
    id: "7.5", title: "Raising errors",
    body: `Your own code can raise errors with \`raise\`. This is how a function says "you called me wrong" instead of quietly giving a bad answer:

~~~
def sqrt(x):
    if x < 0:
        raise ValueError("can't take the square root of a negative number")
    return x ** 0.5

print(sqrt(9))
try:
    sqrt(-1)
except ValueError as e:
    print("Error:", e)
~~~

Pick the type that fits: \`ValueError\` for a bad value, \`TypeError\` for a wrong type.`,
    task: `Write \`set_age(age)\` that returns \`age\` when it's from 0 to 150, and otherwise raises a \`ValueError\` with the message \`age must be between 0 and 150\`.`,
    starter: `def set_age(age):\n    \n`,
    test: `f = need("set_age", "function")
for a in [0, 30, 150]:
    expect(f(a) == a, "set_age(" + str(a) + ") should return " + str(a) + ".")
for a in [-1, 151, 1000]:
    try:
        f(a)
        expect(False, "set_age(" + str(a) + ") should raise a ValueError.")
    except ValueError as e:
        expect(str(e) == "age must be between 0 and 150", "The message should be exactly: age must be between 0 and 150")`,
    hints: [
      "Check if the age is out of range: if age < 0 or age > 150:",
      "raise ValueError(\"age must be between 0 and 150\")",
      "After the if, return age",
    ],
    solution: `def set_age(age):\n    if age < 0 or age > 150:\n        raise ValueError("age must be between 0 and 150")\n    return age\n`,
  },
  {
    id: "7.6", title: "Your own error types",
    body: `You can make your own error type, so callers can catch exactly that problem. It takes two lines:

~~~
class OutOfStockError(Exception):
    pass

def buy(stock):
    if stock == 0:
        raise OutOfStockError("sold out")
    return stock - 1

try:
    buy(0)
except OutOfStockError as e:
    print("Sorry:", e)
~~~

\`class\` makes a new type, and \`(Exception)\` means it's a kind of Exception. \`pass\` means "nothing else to add". Classes get a full chapter soon (chapter 9).`,
    task: `Make an error type \`InsufficientFundsError\`. Then write \`withdraw(balance, amount)\` that returns the new balance, or raises \`InsufficientFundsError\` if \`amount\` is more than \`balance\`.`,
    starter: `def withdraw(balance, amount):\n    return balance - amount\n`,
    test: `E = need("InsufficientFundsError", "class")
expect(isinstance(E, type) and issubclass(E, Exception), "InsufficientFundsError should be a class based on Exception.")
w = need("withdraw", "function")
expect(w(100, 30) == 70, "withdraw(100, 30) should return 70.")
expect(w(50, 50) == 0, "withdraw(50, 50) should return 0.")
try:
    w(10, 20)
    expect(False, "withdraw(10, 20) should raise InsufficientFundsError.")
except E:
    pass`,
    hints: [
      "class InsufficientFundsError(Exception): followed by an indented pass",
      "In withdraw, check if amount > balance first.",
      "raise InsufficientFundsError(\"not enough money\")",
    ],
    solution: `class InsufficientFundsError(Exception):\n    pass\n\ndef withdraw(balance, amount):\n    if amount > balance:\n        raise InsufficientFundsError("not enough money")\n    return balance - amount\n`,
  },
  {
    id: "7.7", title: "assert and debugging",
    body: `\`assert\` checks that something is True, and raises an \`AssertionError\` with your message if it isn't. It's a quick way to test your own functions:

~~~
def add(a, b):
    return a + b

assert add(2, 2) == 4, "2 + 2 should be 4"
assert add(-1, 1) == 0, "-1 + 1 should be 0"
print("All tests passed")
~~~

When something's wrong, printing values helps. \`f"{x=}"\` prints the name and value together:

~~~
nums = [3, 5]
total = sum(nums)
print(f"{nums=} {total=}")
~~~

(Assertions are meant for catching your own mistakes, not for checking user input: Python can be run with a setting that skips them.)`,
    task: `The asserts at the bottom catch a bug in \`average\`. Find it and fix the function, so the program prints \`All good\`.`,
    starter: `def average(nums):\n    total = 0\n    for n in nums:\n        total += n\n    return total / (len(nums) - 1)\n\nassert average([2, 4]) == 3, "average([2, 4]) should be 3"\nassert average([5]) == 5, "average([5]) should be 5"\nprint("All good")\n`,
    test: `f = need("average", "function")
expect(f([1, 2, 3, 4]) == 2.5, "average([1, 2, 3, 4]) should be 2.5.")
expect("assert" in src, "Keep the asserts.")
expect(lines() == ["All good"], "It should print All good.")`,
    hints: [
      "Run it and read the AssertionError message.",
      "An average divides the total by how many numbers there are.",
      "return total / len(nums)",
    ],
    solution: `def average(nums):\n    total = 0\n    for n in nums:\n        total += n\n    return total / len(nums)\n\nassert average([2, 4]) == 3, "average([2, 4]) should be 3"\nassert average([5]) == 5, "average([5]) should be 5"\nprint("All good")\n`,
  },
  {
    id: "7.8", title: "Challenge: calculator that never crashes", boss: true,
    body: `Real programs have to survive whatever people type. This one reads sums like \`8 / 2\` and must handle every kind of bad input with a clear message instead of a traceback.

Remember that \`split()\` gives a list, and unpacking a list of the wrong length is a \`ValueError\`:

~~~
parts = "8 / 2".split()
print(parts, len(parts))
~~~`,
    task: `Read lines until \`quit\`. Each line should be a number, an operator (\`+\`, \`-\`, \`*\` or \`/\`) and a number, separated by spaces. Print the result as a float, like \`4.0\`. For problems, print the first one that applies:

- \`Bad input\` if the line doesn't have exactly 3 parts
- \`Bad number\` if either number can't be read with \`float()\`
- \`Unknown operator\` if the operator isn't one of the four
- \`Can't divide by zero\` for division by zero`,
    starter: `while True:\n    line = input("> ")\n    if line == "quit":\n        break\n`,
    inputs: ["8 / 2", "2 + 3", "1 / 0", "5 x 3", "two * 4", "7", "quit"],
    test: `def calc(line):
    p = line.split()
    if len(p) != 3: return "Bad input"
    try:
        a = float(p[0]); b = float(p[2])
    except ValueError:
        return "Bad number"
    op = p[1]
    if op not in "+-*/" or len(op) != 1: return "Unknown operator"
    if op == "/" and b == 0: return "Can't divide by zero"
    return str({"+": a + b, "-": a - b, "*": a * b, "/": a / b if b else 0}[op])
cases = [["8 / 2", "2 + 3", "1 / 0", "5 x 3", "two * 4", "7", "quit"], ["10 - 2.5", "3 * 3", "1 2 3 4", "quit"], ["x x x", "0 / 1", "quit"], ["quit"]]
for ins in cases:
    want = [calc(l) for l in ins[:-1]]
    got = lines(run(ins))
    expect(got == want, "With " + " | ".join(ins) + " it should print " + (" / ".join(want) or "nothing") + ". Yours: " + (" / ".join(got) or "nothing"))`,
    hints: [
      "Check the parts first: parts = line.split(), and if len(parts) != 3: print(\"Bad input\") and continue.",
      "Wrap a = float(parts[0]) and b = float(parts[2]) in try / except ValueError.",
      "Then check the operator with if / elif, testing for b == 0 before dividing.",
    ],
    solution: `while True:\n    line = input("> ")\n    if line == "quit":\n        break\n    parts = line.split()\n    if len(parts) != 3:\n        print("Bad input")\n        continue\n    try:\n        a = float(parts[0])\n        b = float(parts[2])\n    except ValueError:\n        print("Bad number")\n        continue\n    op = parts[1]\n    if op == "+":\n        print(a + b)\n    elif op == "-":\n        print(a - b)\n    elif op == "*":\n        print(a * b)\n    elif op == "/":\n        if b == 0:\n            print("Can't divide by zero")\n        else:\n            print(a / b)\n    else:\n        print("Unknown operator")\n`,
  },
  ],
},
{
  id: "c8", title: "Pythonic code", blurb: "Comprehensions, enumerate, zip, sorting and unpacking.",
  lessons: [
  {
    id: "8.1", title: "List comprehensions",
    body: `A **list comprehension** builds a list in one line. These two do the same thing:

~~~
nums = [1, 2, 3, 4]
doubled = []
for n in nums:
    doubled.append(n * 2)
print(doubled)
print([n * 2 for n in nums])
~~~

Add an \`if\` at the end to keep only some items:

~~~
nums = [1, 2, 3, 4, 5, 6]
print([n for n in nums if n % 2 == 0])
print([w.upper() for w in ["hi", "yo"]])
~~~

Read it as "**this** for each item in **that**, if **condition**". Keep comprehensions short; if one gets hard to read, a normal loop is better.`,
    task: `Using one list comprehension, make \`squares_of_evens\`: the square of every even number in \`nums\`. Print it.`,
    starter: `nums = [1, 2, 3, 4, 5, 6, 7, 8]\n`,
    test: `s = need("squares_of_evens")
expect(uses("ListComp"), "Use a list comprehension: [... for n in nums if ...]")
expect(s == [4, 16, 36, 64], "squares_of_evens should be [4, 16, 36, 64]. Yours is " + show(s))
expect(lines() == [str(s)], "Print squares_of_evens.")`,
    hints: [
      "The shape is [expression for n in nums if condition].",
      "The expression is n ** 2 and the condition is n % 2 == 0.",
      "squares_of_evens = [n ** 2 for n in nums if n % 2 == 0]",
    ],
    solution: `nums = [1, 2, 3, 4, 5, 6, 7, 8]\nsquares_of_evens = [n ** 2 for n in nums if n % 2 == 0]\nprint(squares_of_evens)\n`,
  },
  {
    id: "8.2", title: "Dictionary and set comprehensions",
    body: `The same idea works for dictionaries and sets, using curly brackets. A dictionary comprehension has \`key: value\`:

~~~
words = ["sun", "moon", "sky"]
print({w: len(w) for w in words})
print({len(w) for w in words})
~~~

It's a neat way to flip or filter a dictionary:

~~~
prices = {"tea": 2, "cake": 4, "pie": 5}
print({item: p for item, p in prices.items() if p > 3})
print({p: item for item, p in prices.items()})
~~~`,
    task: `Using a dictionary comprehension, make \`lengths\`, which maps each word in \`words\` to its length. Print it.`,
    starter: `words = ["python", "is", "fun"]\n`,
    test: `l = need("lengths")
expect(uses("DictComp"), "Use a dictionary comprehension: {w: ... for w in words}")
expect(l == {"python": 6, "is": 2, "fun": 3}, "lengths should be {'python': 6, 'is': 2, 'fun': 3}.")
expect(lines() == [str(l)], "Print lengths.")`,
    hints: [
      "The shape is {key: value for w in words}.",
      "The key is w and the value is len(w).",
      "lengths = {w: len(w) for w in words}",
    ],
    solution: `words = ["python", "is", "fun"]\nlengths = {w: len(w) for w in words}\nprint(lengths)\n`,
  },
  {
    id: "8.3", title: "enumerate and zip",
    body: `\`enumerate()\` gives each item together with its position, so you don't need \`range(len(...))\`:

~~~
for i, color in enumerate(["red", "green"]):
    print(i, color)
for i, color in enumerate(["red", "green"], start=1):
    print(i, color)
~~~

\`zip()\` walks through several lists side by side, stopping at the shortest:

~~~
names = ["Ada", "Alan"]
years = [1815, 1912]
for name, year in zip(names, years):
    print(name, year)
print(dict(zip(names, years)))
~~~`,
    task: `Print a numbered results list, starting from 1, like \`1. Ada - 90\`. Use \`enumerate\` and \`zip\` together.`,
    starter: `names = ["Ada", "Grace", "Alan"]\nscores = [90, 85, 78]\n`,
    test: `expect(calls("enumerate") and calls("zip"), "Use enumerate() and zip().")
expect(lines() == ["1. Ada - 90", "2. Grace - 85", "3. Alan - 78"], "It should print 1. Ada - 90, 2. Grace - 85 and 3. Alan - 78.")`,
    hints: [
      "zip(names, scores) gives pairs like (\"Ada\", 90).",
      "enumerate(..., start=1) numbers them, so each item is (number, (name, score)).",
      "for i, (name, score) in enumerate(zip(names, scores), start=1): print(f\"{i}. {name} - {score}\")",
    ],
    solution: `names = ["Ada", "Grace", "Alan"]\nscores = [90, 85, 78]\nfor i, (name, score) in enumerate(zip(names, scores), start=1):\n    print(f"{i}. {name} - {score}")\n`,
  },
  {
    id: "8.4", title: "More unpacking",
    body: `A starred name in unpacking collects "everything else" into a list:

~~~
first, *rest = [10, 20, 30, 40]
print(first, rest)
first, *middle, last = [10, 20, 30, 40]
print(first, middle, last)
~~~

By convention, \`_\` is the name for a value you don't need:

~~~
name, _, city = ("Ada", 36, "London")
print(name, city)
~~~

Unpacking works anywhere you assign, including \`for\` loops, as you saw with \`items()\` and \`zip()\`.`,
    task: `Unpack \`readings\` into \`first\`, \`middle\` and \`last\` in one line. Print \`middle\`, then print \`first + last\`.`,
    starter: `readings = [3, 8, 1, 9, 4]\n`,
    test: `f = need("first"); m = need("middle"); l = need("last")
expect(uses("Starred"), "Use a starred name: first, *middle, last = readings")
expect((f, m, l) == (3, [8, 1, 9], 4), "first should be 3, middle [8, 1, 9] and last 4.")
expect(lines() == ["[8, 1, 9]", "7"], "It should print [8, 1, 9] and then 7.")`,
    hints: [
      "The star goes on the name that should collect the middle items.",
      "first, *middle, last = readings",
      "print(middle) and print(first + last)",
    ],
    solution: `readings = [3, 8, 1, 9, 4]\nfirst, *middle, last = readings\nprint(middle)\nprint(first + last)\n`,
  },
  {
    id: "8.5", title: "Generator expressions, any and all",
    body: `Drop the square brackets from a comprehension and pass it straight to a function, and you have a **generator expression**. It produces values one at a time instead of building a whole list first, which saves memory:

~~~
nums = [3, 4, 5]
print(sum(n * n for n in nums))
print(max(len(w) for w in ["a", "abc", "ab"]))
~~~

\`any()\` and \`all()\` pair well with them. Both stop as soon as they know the answer:

~~~
words = ["pear", "plum", "fig"]
print(any(w.startswith("f") for w in words))
print(all(len(w) == 4 for w in words))
print(all([]))
~~~

Note that \`all()\` of nothing is True: there's nothing that fails.`,
    task: `Print two lines: whether **every** word in \`words\` is lowercase, then whether **any** word starts with \`p\`. Use \`all()\` and \`any()\` with generator expressions.`,
    starter: `words = ["python", "snake", "Plants", "code"]\n`,
    test: `expect(calls("all") and calls("any"), "Use all() and any().")
expect(uses("GeneratorExp"), "Pass a generator expression, like all(w.islower() for w in words).")
expect(lines() == ["False", "True"], "It should print False (Plants has a capital) and then True (python starts with p).")`,
    hints: [
      "w.islower() is True when w has no capital letters.",
      "print(all(w.islower() for w in words))",
      "print(any(w.startswith(\"p\") for w in words))",
    ],
    solution: `words = ["python", "snake", "Plants", "code"]\nprint(all(w.islower() for w in words))\nprint(any(w.startswith("p") for w in words))\n`,
  },
  {
    id: "8.6", title: "Conditional expressions",
    body: `A **conditional expression** picks one of two values in a single line: \`a if condition else b\`.

~~~
n = 7
label = "even" if n % 2 == 0 else "odd"
print(label)
~~~

It fits nicely inside comprehensions and f-strings:

~~~
nums = [3, 12, 7, 20]
print(["big" if n >= 10 else "small" for n in nums])
items = 1
print(f"{items} item{'' if items == 1 else 's'}")
~~~

Comparisons can also be **chained**: \`0 <= x < 10\` means \`0 <= x and x < 10\`.`,
    task: `Make \`labels\`, a list with \`"cold"\` for each temperature below 15, \`"mild"\` for 15 up to (but not including) 25, and \`"hot"\` for 25 or more. Use a list comprehension with conditional expressions. Print it.`,
    starter: `temps = [5, 15, 24, 25, 31]\n`,
    test: `l = need("labels")
expect(uses("ListComp") and uses("IfExp"), "Use a list comprehension with a conditional expression (a if ... else b).")
expect(l == ["cold", "mild", "mild", "hot", "hot"], "labels should be ['cold', 'mild', 'mild', 'hot', 'hot']. Yours is " + show(l))
expect(lines() == [str(l)], "Print labels.")`,
    hints: [
      "Conditional expressions can be nested: a if x else b if y else c",
      "\"cold\" if t < 15 else \"mild\" if t < 25 else \"hot\"",
      "labels = [\"cold\" if t < 15 else \"mild\" if t < 25 else \"hot\" for t in temps]",
    ],
    solution: `temps = [5, 15, 24, 25, 31]\nlabels = ["cold" if t < 15 else "mild" if t < 25 else "hot" for t in temps]\nprint(labels)\n`,
  },
  {
    id: "8.7", title: "Names, copies and is",
    body: `A variable is a **name** pointing at a value. Assigning a list to a second name doesn't copy it. Both names point at the **same** list:

~~~
a = [1, 2]
b = a
b.append(3)
print(a)
print(a is b)
~~~

\`is\` asks "the very same object?" and \`==\` asks "equal values?". To get a separate list, make a copy with \`a.copy()\`, \`list(a)\` or \`a[:]\`:

~~~
a = [1, 2]
c = a.copy()
c.append(3)
print(a, c)
print(a == [1, 2], a is c)
~~~

These copies are **shallow**: a list inside the list is still shared. The \`copy\` module's \`deepcopy()\` copies all the way down.

Use \`is\` mainly to compare with \`None\`: \`if result is None:\`.`,
    task: `The backup is supposed to keep the original three numbers, but it changes too. Fix it so the program prints \`[1, 2, 3]\`.`,
    starter: `original = [1, 2, 3]\nbackup = original\noriginal.append(4)\nprint(backup)\n`,
    test: `o = need("original"); b = need("backup")
expect(o == [1, 2, 3, 4], "Keep the line that appends 4 to original.")
expect(b is not o, "backup should be a copy, not another name for the same list.")
expect(lines() == ["[1, 2, 3]"], "It should print [1, 2, 3].")`,
    hints: [
      "backup = original makes both names point at one list.",
      "Make a copy before original changes.",
      "backup = original.copy()",
    ],
    solution: `original = [1, 2, 3]\nbackup = original.copy()\noriginal.append(4)\nprint(backup)\n`,
  },
  {
    id: "8.8", title: "Challenge: word report", boss: true,
    body: `Time to use the whole toolkit: string methods, comprehensions, dictionaries and sorting with a key.

\`strip()\` with an argument removes any of those characters from both ends:

~~~
print("Hello!!".strip("!"))
print("...wait, what?".strip(".,!?"))
~~~

To sort by count from high to low and then alphabetically, a key can return a tuple with a negative number: \`key=lambda pair: (-pair[1], pair[0])\`.`,
    task: `Read some text. Treat words case-insensitively and strip \`.,!?\` from their ends. Print the number of different words, then the 3 most common words as \`word: count\`, highest count first, ties in alphabetical order. (If there are fewer than 3 different words, print them all.)`,
    starter: `text = input("Text: ")\n`,
    inputs: ["The cat and the hat. The end!"],
    test: `def rep(t):
    ws = [w.strip(".,!?").lower() for w in t.split()]
    ws = [w for w in ws if w]
    c = {}
    for w in ws: c[w] = c.get(w, 0) + 1
    top = sorted(c.items(), key=lambda p: (-p[1], p[0]))[:3]
    return [str(len(c))] + [k + ": " + str(v) for k, v in top]
for t in ["The cat and the hat. The end!", "b a c b a", "Hi!", "Go, go, GO! Stop. stop?"]:
    want = rep(t)
    got = lines(run([t]))
    expect(got == want, "For " + repr(t) + " it should print " + " / ".join(want) + ". Yours: " + " / ".join(got))`,
    hints: [
      "words = [w.strip(\".,!?\").lower() for w in text.split()]",
      "Count them in a dictionary with counts.get(w, 0) + 1, then print(len(counts)).",
      "for w, n in sorted(counts.items(), key=lambda p: (-p[1], p[0]))[:3]: print(f\"{w}: {n}\")",
    ],
    solution: `text = input("Text: ")\nwords = [w.strip(".,!?").lower() for w in text.split()]\nwords = [w for w in words if w]\ncounts = {}\nfor w in words:\n    counts[w] = counts.get(w, 0) + 1\nprint(len(counts))\nfor w, n in sorted(counts.items(), key=lambda p: (-p[1], p[0]))[:3]:\n    print(f"{w}: {n}")\n`,
  },
  ],
},
{
  id: "c9", title: "Objects", blurb: "Classes, methods, inheritance, dunder methods, dataclasses.",
  lessons: [
  {
    id: "9.1", title: "Classes and objects",
    body: `A **class** is a blueprint for making **objects**: values that bundle data together. Every value in Python is already an object; \`"hi"\` is an object of class \`str\`. Now you'll make your own class:

~~~
class Dog:
    def __init__(self, name, age):
        self.name = name
        self.age = age

rex = Dog("Rex", 3)
fido = Dog("Fido", 5)
print(rex.name, rex.age)
print(fido.name)
~~~

- \`Dog("Rex", 3)\` creates a new object, an **instance** of \`Dog\`.
- \`__init__\` runs automatically when the object is created, to set it up.
- \`self\` is the object being set up. \`self.name = name\` stores an **attribute** on it.

Class names are written in CapitalizedWords by convention.`,
    task: `Make a class \`Book\` whose \`__init__\` takes a \`title\` and an \`author\` and stores them as attributes. Create a book called \`book\` for \`Dune\` by \`Frank Herbert\`, and print \`Dune by Frank Herbert\` using its attributes.`,
    starter: `class Book:\n    def __init__(self, title, author):\n        \n`,
    test: `B = need("Book", "class")
b = B("Emma", "Jane Austen")
expect(getattr(b, "title", None) == "Emma" and getattr(b, "author", None) == "Jane Austen", "Book(title, author) should store self.title and self.author.")
bk = need("book")
expect(isinstance(bk, B) and bk.title == "Dune", "book should be Book(\\"Dune\\", \\"Frank Herbert\\").")
expect("book.title" in src and "book.author" in src, "Print using book.title and book.author.")
expect(lines() == ["Dune by Frank Herbert"], "It should print Dune by Frank Herbert.")`,
    hints: [
      "Inside __init__: self.title = title and self.author = author",
      "Create it with book = Book(\"Dune\", \"Frank Herbert\") (not indented).",
      "print(f\"{book.title} by {book.author}\")",
    ],
    solution: `class Book:\n    def __init__(self, title, author):\n        self.title = title\n        self.author = author\n\nbook = Book("Dune", "Frank Herbert")\nprint(f"{book.title} by {book.author}")\n`,
  },
  {
    id: "9.2", title: "Methods",
    body: `A **method** is a function defined inside a class. Its first parameter is \`self\`, the object it was called on, so it can use the object's attributes:

~~~
class Circle:
    def __init__(self, radius):
        self.radius = radius

    def diameter(self):
        return self.radius * 2

c = Circle(5)
print(c.diameter())
~~~

When you call \`c.diameter()\`, Python passes \`c\` in as \`self\` for you. That's why you don't write it in the call.`,
    task: `Add two methods to \`Rectangle\`: \`area()\` returns width times height, and \`perimeter()\` returns the distance around (2 × width + 2 × height).`,
    starter: `class Rectangle:\n    def __init__(self, width, height):\n        self.width = width\n        self.height = height\n`,
    test: `R = need("Rectangle", "class")
for w, h in [(3, 4), (1, 1), (10, 2)]:
    r = R(w, h)
    expect(hasattr(r, "area") and r.area() == w * h, "Rectangle(" + str(w) + ", " + str(h) + ").area() should return " + str(w * h) + ".")
    expect(hasattr(r, "perimeter") and r.perimeter() == 2 * (w + h), "Rectangle(" + str(w) + ", " + str(h) + ").perimeter() should return " + str(2 * (w + h)) + ".")`,
    hints: [
      "Methods are indented inside the class, at the same level as __init__.",
      "def area(self): return self.width * self.height",
      "def perimeter(self): return 2 * self.width + 2 * self.height",
    ],
    solution: `class Rectangle:\n    def __init__(self, width, height):\n        self.width = width\n        self.height = height\n\n    def area(self):\n        return self.width * self.height\n\n    def perimeter(self):\n        return 2 * self.width + 2 * self.height\n`,
  },
  {
    id: "9.3", title: "Objects that change",
    body: `Methods can change an object's attributes. Each object keeps its own state:

~~~
class Counter:
    def __init__(self):
        self.value = 0

    def click(self):
        self.value += 1

a = Counter()
b = Counter()
a.click()
a.click()
b.click()
print(a.value, b.value)
~~~

Putting the rules inside methods means the rest of the program can't easily put the object into a bad state.`,
    task: `Make a class \`BankAccount\`. It starts with a \`balance\` of 0. \`deposit(amount)\` adds to it. \`withdraw(amount)\` takes money out and returns True, but if there isn't enough it changes nothing and returns False.`,
    starter: `class BankAccount:\n    def __init__(self):\n        self.balance = 0\n`,
    test: `A = need("BankAccount", "class")
a = A()
expect(a.balance == 0, "A new account should have a balance of 0.")
a.deposit(100)
expect(a.balance == 100, "After deposit(100) the balance should be 100.")
expect(a.withdraw(30) is True and a.balance == 70, "withdraw(30) should return True and leave 70.")
expect(a.withdraw(500) is False and a.balance == 70, "withdraw(500) should return False and leave the balance at 70.")
expect(a.withdraw(70) is True and a.balance == 0, "Withdrawing the whole balance should work.")
b = A()
expect(b.balance == 0, "Each account needs its own balance.")`,
    hints: [
      "def deposit(self, amount): self.balance += amount",
      "In withdraw, check first: if amount > self.balance: return False",
      "Otherwise: self.balance -= amount and return True",
    ],
    solution: `class BankAccount:\n    def __init__(self):\n        self.balance = 0\n\n    def deposit(self, amount):\n        self.balance += amount\n\n    def withdraw(self, amount):\n        if amount > self.balance:\n            return False\n        self.balance -= amount\n        return True\n`,
  },
  {
    id: "9.4", title: "Class attributes",
    body: `An attribute set on \`self\` belongs to one object. An attribute set directly in the class body belongs to the **class**, and is shared by all its objects:

~~~
class Cat:
    sound = "meow"          # shared by every Cat
    def __init__(self, name):
        self.name = name     # each cat's own

a = Cat("Tom")
b = Cat("Kit")
print(a.sound, b.sound)
Cat.sound = "purr"
print(a.sound, b.sound)
~~~

To change a class attribute, assign through the class (\`Cat.sound = ...\`). Assigning \`a.sound = ...\` would instead give just that one object its own \`sound\`.`,
    task: `Make a class \`Player\` with a class attribute \`count\` that starts at 0. Each time a Player is created, \`__init__\` stores its \`name\` and adds 1 to \`Player.count\`.`,
    starter: `class Player:\n    def __init__(self, name):\n        self.name = name\n`,
    test: `P = need("Player", "class")
expect("count" in P.__dict__, "Player needs a class attribute count, set in the class body.")
before = P.count
p1 = P("Ada"); p2 = P("Alan")
expect(p1.name == "Ada", "Each player should store its name.")
expect(P.count == before + 2, "Creating two players should add 2 to Player.count.")
expect("count" not in p1.__dict__, "Change the class attribute with Player.count += 1, not self.count.")`,
    hints: [
      "Put count = 0 in the class body, above __init__.",
      "Inside __init__, change it through the class name.",
      "Player.count += 1",
    ],
    solution: `class Player:\n    count = 0\n\n    def __init__(self, name):\n        self.name = name\n        Player.count += 1\n`,
  },
  {
    id: "9.5", title: "Inheritance",
    body: `A class can **inherit** from another, getting all its methods, and then add or change some. The new class is a **subclass**:

~~~
class Animal:
    def __init__(self, name):
        self.name = name

    def speak(self):
        return "..."

    def intro(self):
        return f"{self.name} says {self.speak()}"

class Dog(Animal):
    def speak(self):
        return "Woof"

print(Animal("Generic").intro())
print(Dog("Rex").intro())
print(isinstance(Dog("Rex"), Animal))
~~~

\`Dog\` **overrides** \`speak\`, and the inherited \`intro\` uses the new version. To reuse the parent's version of a method, call it through \`super()\`, as in \`super().__init__(name)\`.`,
    task: `Make \`Square\` a subclass of \`Rectangle\`. Its \`__init__\` takes one \`side\` and calls \`super().__init__(side, side)\`, so \`area()\` works without being rewritten.`,
    starter: `class Rectangle:\n    def __init__(self, width, height):\n        self.width = width\n        self.height = height\n\n    def area(self):\n        return self.width * self.height\n\n`,
    test: `R = need("Rectangle", "class"); S = need("Square", "class")
s = S(3)
expect(isinstance(s, R), "Square should inherit from Rectangle: class Square(Rectangle):")
expect(s.area() == 9 and S(5).area() == 25, "Square(3).area() should be 9.")
expect("super()" in src, "Call super().__init__(side, side).")
expect("area" not in S.__dict__, "Don't rewrite area(). It's inherited.")`,
    hints: [
      "class Square(Rectangle):",
      "def __init__(self, side):",
      "super().__init__(side, side)",
    ],
    solution: `class Rectangle:\n    def __init__(self, width, height):\n        self.width = width\n        self.height = height\n\n    def area(self):\n        return self.width * self.height\n\nclass Square(Rectangle):\n    def __init__(self, side):\n        super().__init__(side, side)\n`,
  },
  {
    id: "9.6", title: "Special methods",
    body: `Methods with double underscores on both sides, like \`__init__\`, are called **special** or **dunder** methods. Python calls them for you to make your objects work with built-in features:

- \`__str__\` is what \`print()\` and \`str()\` show.
- \`__repr__\` is the developer view, used in lists and the console.
- \`__eq__\` makes \`==\` compare your objects.
- \`__add__\` makes \`+\` work.
- \`__len__\` makes \`len()\` work.

~~~
class Money:
    def __init__(self, cents):
        self.cents = cents
    def __str__(self):
        return f"\${self.cents / 100:.2f}"
    def __add__(self, other):
        return Money(self.cents + other.cents)
    def __eq__(self, other):
        return self.cents == other.cents

total = Money(250) + Money(199)
print(total)
print(Money(5) == Money(5))
~~~

Without \`__eq__\`, \`==\` on two objects only checks if they are the very same object.`,
    task: `Give \`Vector\` three special methods: \`__add__\` returns a new Vector with the x values added and the y values added; \`__eq__\` is True when both x and y match; \`__str__\` returns text like \`Vector(4, 6)\`.`,
    starter: `class Vector:\n    def __init__(self, x, y):\n        self.x = x\n        self.y = y\n`,
    test: `V = need("Vector", "class")
s = V(1, 2) + V(3, 4)
expect(isinstance(s, V) and (s.x, s.y) == (4, 6), "Vector(1, 2) + Vector(3, 4) should give a new Vector with x 4 and y 6.")
expect(V(1, 2) == V(1, 2), "Vector(1, 2) == Vector(1, 2) should be True.")
expect(not (V(1, 2) == V(2, 1)), "Vector(1, 2) == Vector(2, 1) should be False.")
expect(str(V(4, 6)) == "Vector(4, 6)", "str(Vector(4, 6)) should be 'Vector(4, 6)', not " + repr(str(V(4, 6))) + ".")`,
    hints: [
      "Each one is a method with two underscores on both sides. __add__ and __eq__ take self and other.",
      "def __add__(self, other): return Vector(self.x + other.x, self.y + other.y)",
      "def __str__(self): return f\"Vector({self.x}, {self.y})\"",
    ],
    solution: `class Vector:\n    def __init__(self, x, y):\n        self.x = x\n        self.y = y\n\n    def __add__(self, other):\n        return Vector(self.x + other.x, self.y + other.y)\n\n    def __eq__(self, other):\n        return self.x == other.x and self.y == other.y\n\n    def __str__(self):\n        return f"Vector({self.x}, {self.y})"\n`,
  },
  {
    id: "9.7", title: "Dataclasses",
    body: `Classes that mostly hold data need a lot of repetitive code: \`__init__\`, \`__repr__\`, \`__eq__\`. The \`dataclasses\` module writes them for you. You list the fields with **type hints** (\`name: str\`), and put \`@dataclass\` above the class:

~~~
from dataclasses import dataclass

@dataclass
class Point:
    x: int
    y: int = 0

p = Point(3, 4)
print(p)
print(p == Point(3, 4))
print(Point(5))
~~~

Fields with defaults must come after fields without. You can still add your own methods. (The \`@\` line is a **decorator**; chapter 11 shows how they work.)`,
    task: `Make a dataclass \`Item\` with fields \`name\` (str), \`price\` (float) and \`quantity\` (int, default 1). Add a method \`total()\` that returns price times quantity.`,
    starter: `from dataclasses import dataclass\n\n`,
    test: `import dataclasses as _dc
I = need("Item", "class")
expect(_dc.is_dataclass(I), "Put @dataclass on the line above class Item.")
expect([f.name for f in _dc.fields(I)] == ["name", "price", "quantity"], "The fields should be name, price and quantity, in that order.")
a = I("pen", 1.5, 4)
expect(a.total() == 6.0, "Item(\\"pen\\", 1.5, 4).total() should be 6.0.")
b = I("book", 12.0)
expect(b.quantity == 1 and b.total() == 12.0, "quantity should default to 1.")
expect(I("x", 1.0) == I("x", 1.0), "Two equal Items should compare equal (dataclasses do this for you).")`,
    hints: [
      "@dataclass goes on the line right above class Item:",
      "Fields: name: str, price: float, quantity: int = 1 (one per line).",
      "def total(self): return self.price * self.quantity",
    ],
    solution: `from dataclasses import dataclass\n\n@dataclass\nclass Item:\n    name: str\n    price: float\n    quantity: int = 1\n\n    def total(self):\n        return self.price * self.quantity\n`,
  },
  {
    id: "9.8", title: "Challenge: library", boss: true,
    body: `Objects can hold other objects. A library has many books, and each book knows whether it's checked out:

~~~
class Shelf:
    def __init__(self):
        self.items = []
    def add(self, item):
        self.items.append(item)

s = Shelf()
s.add("vase")
print(s.items)
~~~`,
    task: `Make two classes.

\`Book(title, author)\` stores both, plus \`checked_out\`, which starts as \`False\`.

\`Library()\` holds books, with these methods:

- \`add(book)\` adds a Book.
- \`checkout(title)\` marks that book as checked out and returns True. It returns False if there's no such book or it's already out.
- \`return_book(title)\` marks it as back in and returns True, or returns False if there's no such book or it wasn't out.
- \`available()\` returns a sorted list of the titles that are not checked out.`,
    starter: `class Book:\n    def __init__(self, title, author):\n        pass\n\n\nclass Library:\n    def __init__(self):\n        self.books = []\n`,
    test: `B = need("Book", "class"); L = need("Library", "class")
b = B("Dune", "Frank Herbert")
expect(getattr(b, "title", None) == "Dune" and getattr(b, "author", None) == "Frank Herbert" and getattr(b, "checked_out", None) is False, "Book should store title, author, and checked_out = False.")
lib = L()
for t, a in [("Dune", "Frank Herbert"), ("Emma", "Jane Austen"), ("Beloved", "Toni Morrison")]:
    lib.add(B(t, a))
expect(lib.available() == ["Beloved", "Dune", "Emma"], "available() should list every title, sorted, at first.")
expect(lib.checkout("Dune") is True, "checkout(\\"Dune\\") should return True.")
expect(lib.available() == ["Beloved", "Emma"], "After checking out Dune, available() should be ['Beloved', 'Emma'].")
expect(lib.checkout("Dune") is False, "Checking out Dune again should return False.")
expect(lib.checkout("Ulysses") is False, "checkout of a title that isn't there should return False.")
expect(lib.return_book("Emma") is False, "Returning a book that isn't out should return False.")
expect(lib.return_book("Dune") is True, "return_book(\\"Dune\\") should return True.")
expect(lib.available() == ["Beloved", "Dune", "Emma"], "After returning Dune it should be available again.")
expect(L().available() == [], "A new Library should start empty.")`,
    hints: [
      "Book's __init__: self.title = title, self.author = author, self.checked_out = False",
      "In checkout, loop over self.books looking for book.title == title. If found and not checked out, set it True and return True. After the loop, return False.",
      "available(): return sorted(b.title for b in self.books if not b.checked_out)",
    ],
    solution: `class Book:\n    def __init__(self, title, author):\n        self.title = title\n        self.author = author\n        self.checked_out = False\n\n\nclass Library:\n    def __init__(self):\n        self.books = []\n\n    def add(self, book):\n        self.books.append(book)\n\n    def find(self, title):\n        for book in self.books:\n            if book.title == title:\n                return book\n        return None\n\n    def checkout(self, title):\n        book = self.find(title)\n        if book is None or book.checked_out:\n            return False\n        book.checked_out = True\n        return True\n\n    def return_book(self, title):\n        book = self.find(title)\n        if book is None or not book.checked_out:\n            return False\n        book.checked_out = False\n        return True\n\n    def available(self):\n        return sorted(b.title for b in self.books if not b.checked_out)\n`,
  },
  ],
},

{
  id: "c10", title: "The standard library", blurb: "import, math, random, collections, itertools, datetime, json, files.",
  lessons: [
  {
    id: "10.1", title: "Importing modules",
    body: `Python comes with a large **standard library**: ready-made modules for math, dates, files, data formats and much more. You load a module with \`import\`:

~~~
import math
print(math.sqrt(16))
print(math.pi)
print(math.floor(2.7), math.ceil(2.1))
~~~

There are a few ways to import:

~~~
from math import sqrt, pi
print(sqrt(25), round(pi, 2))
import statistics as stats
print(stats.mean([1, 2, 3, 4]))
~~~

\`from module import name\` lets you use the name directly. \`import module as short\` gives the module a nickname. Imports usually go at the top of a file.`,
    task: `Read a circle's radius and print its area (π × radius²) with 2 decimal places. Use \`math.pi\`.`,
    starter: `radius = float(input("Radius: "))\n`,
    inputs: ["3"],
    test: `import math as _m
expect("pi" in src and "import" in src, "Import math and use math.pi.")
for r in ["3", "1", "0.5", "10"]:
    want = format(_m.pi * float(r) ** 2, ".2f")
    expect(lines(run([r])) == [want], "For a radius of " + r + " it should print " + want + ".")`,
    hints: [
      "import math at the top.",
      "The area is math.pi * radius ** 2.",
      "print(f\"{math.pi * radius ** 2:.2f}\")",
    ],
    solution: `import math\n\nradius = float(input("Radius: "))\nprint(f"{math.pi * radius ** 2:.2f}")\n`,
  },
  {
    id: "10.2", title: "random",
    body: `The \`random\` module makes random choices:

~~~
import random
print(random.randint(1, 6))       # 1 to 6, both included
print(random.choice(["rock", "paper", "scissors"]))
cards = [1, 2, 3, 4, 5]
random.shuffle(cards)            # shuffles the list in place
print(cards)
print(random.random())           # a float from 0 up to (not including) 1
~~~

Run it a few times and the results change. \`random.seed(42)\` makes the sequence repeat exactly, which helps when testing. (These numbers are fine for games but not for passwords or security; the \`secrets\` module is for that.)`,
    task: `Write \`roll_dice(n)\` that returns a list of \`n\` random dice rolls, each a whole number from 1 to 6.`,
    starter: `import random\n\ndef roll_dice(n):\n    \n`,
    test: `f = need("roll_dice", "function")
r = f(600)
expect(isinstance(r, list) and len(r) == 600, "roll_dice(600) should return a list of 600 rolls.")
expect(all(isinstance(x, int) and 1 <= x <= 6 for x in r), "Every roll should be a whole number from 1 to 6.")
expect(set(r) == {1, 2, 3, 4, 5, 6}, "Over 600 rolls, every face from 1 to 6 should show up. Use random.randint(1, 6).")
expect(f(0) == [], "roll_dice(0) should return an empty list.")`,
    hints: [
      "random.randint(1, 6) gives one roll.",
      "A list comprehension can repeat it n times.",
      "return [random.randint(1, 6) for _ in range(n)]",
    ],
    solution: `import random\n\ndef roll_dice(n):\n    return [random.randint(1, 6) for _ in range(n)]\n`,
  },
  {
    id: "10.3", title: "Counter and defaultdict",
    body: `The \`collections\` module has upgraded containers. \`Counter\` counts things for you:

~~~
from collections import Counter
c = Counter("mississippi")
print(c)
print(c["s"])
print(c.most_common(2))
~~~

\`most_common(n)\` gives the \`n\` most common items as (item, count) pairs. Items with equal counts come in the order they were first seen.

\`defaultdict\` creates a default value the first time a missing key is used, so you don't need to check first:

~~~
from collections import defaultdict
groups = defaultdict(list)
for word in ["apple", "avocado", "banana"]:
    groups[word[0]].append(word)
print(dict(groups))
~~~`,
    task: `Read some text and print the 2 most common characters, ignoring spaces, as \`character: count\`, one per line. Use \`Counter\` and its \`most_common()\`. When two characters have the same count, the one that appears first in the text comes first (\`most_common()\` does this for you).`,
    starter: `from collections import Counter\n\ntext = input("Text: ")\n`,
    inputs: ["hello world"],
    test: `from collections import Counter as _C
expect("Counter" in src.split("import", 1)[-1], "Use Counter.")
for t in ["hello world", "banana bread", "aabbcc", "zz top"]:
    want = [k + ": " + str(v) for k, v in _C(t.replace(" ", "")).most_common(2)]
    expect(lines(run([t])) == want, "For " + repr(t) + " it should print " + " / ".join(want) + ".")`,
    hints: [
      "Remove spaces first: text.replace(\" \", \"\")",
      "Counter(...).most_common(2) gives two (character, count) pairs.",
      "for ch, n in Counter(text.replace(\" \", \"\")).most_common(2): print(f\"{ch}: {n}\")",
    ],
    solution: `from collections import Counter\n\ntext = input("Text: ")\nfor ch, n in Counter(text.replace(" ", "")).most_common(2):\n    print(f"{ch}: {n}")\n`,
  },
  {
    id: "10.4", title: "itertools",
    body: `\`itertools\` has tools for looping in clever ways. A few favorites:

~~~
from itertools import combinations, permutations, product, accumulate
print(list(combinations("ABC", 2)))    # pairs, order doesn't matter
print(list(permutations("AB")))        # every ordering
print(list(product([0, 1], repeat=2))) # every mix, like nested loops
print(list(accumulate([1, 2, 3, 4])))  # running totals
~~~

They return iterators, values made one at a time, which is why the examples wrap them in \`list()\` to see them all. Chapter 11 explains iterators.`,
    task: `Print every pair of different items from \`menu\` as \`tea + cake\`, one per line, in the order \`combinations\` gives them.`,
    starter: `from itertools import combinations\n\nmenu = ["tea", "cake", "pie"]\n`,
    test: `expect(calls("combinations"), "Use combinations(menu, 2).")
expect(lines() == ["tea + cake", "tea + pie", "cake + pie"], "It should print tea + cake, tea + pie and cake + pie.")`,
    hints: [
      "combinations(menu, 2) gives pairs like (\"tea\", \"cake\").",
      "Unpack each pair in the loop: for a, b in combinations(menu, 2):",
      "print(f\"{a} + {b}\")",
    ],
    solution: `from itertools import combinations\n\nmenu = ["tea", "cake", "pie"]\nfor a, b in combinations(menu, 2):\n    print(f"{a} + {b}")\n`,
  },
  {
    id: "10.5", title: "Dates and times",
    body: `The \`datetime\` module handles dates and times. Subtracting two dates gives a \`timedelta\`, and adding a timedelta moves a date:

~~~
from datetime import date, timedelta
d = date(2026, 1, 15)
print(d)
print(d + timedelta(days=30))
print(date(2026, 12, 25) - d)
print((date(2026, 12, 25) - d).days)
print(d.strftime("%A %d %B %Y"))
~~~

\`date.fromisoformat("2026-01-15")\` reads a date written as year-month-day. \`strftime\` formats a date: \`%A\` is the weekday name, \`%d\` the day, \`%B\` the month name, \`%Y\` the year. \`date.today()\` gives today's date.

Subtracting a later date from an earlier one gives a negative number of days. \`abs()\` turns a negative number positive: \`abs(-344)\` is \`344\`.`,
    task: `Read two dates written like \`2026-01-15\` and print how many days apart they are, as a positive number.`,
    starter: `from datetime import date\n\nfirst = input("First date: ")\nsecond = input("Second date: ")\n`,
    inputs: ["2026-01-15", "2026-12-25"],
    test: `from datetime import date as _d
for a, b in [("2026-01-15", "2026-12-25"), ("2024-03-01", "2024-02-01"), ("2000-01-01", "2000-01-01"), ("1999-12-31", "2000-01-01")]:
    want = str(abs((_d.fromisoformat(b) - _d.fromisoformat(a)).days))
    expect(lines(run([a, b])) == [want], "From " + a + " to " + b + " it should print " + want + ".")`,
    hints: [
      "date.fromisoformat(first) turns the text into a date.",
      "Subtracting dates gives a timedelta, and .days is the number of days.",
      "print(abs((date.fromisoformat(second) - date.fromisoformat(first)).days))",
    ],
    solution: `from datetime import date\n\nfirst = input("First date: ")\nsecond = input("Second date: ")\ngap = date.fromisoformat(second) - date.fromisoformat(first)\nprint(abs(gap.days))\n`,
  },
  {
    id: "10.6", title: "JSON",
    body: `**JSON** is a text format for data, used by most web services. The \`json\` module converts between JSON text and Python values:

~~~
import json
text = '{"name": "Ada", "langs": ["Python", "C"], "active": true, "boss": null}'
data = json.loads(text)
print(data)
print(data["langs"][0])
print(json.dumps({"score": 10, "tags": ["a", "b"]}))
~~~

JSON objects become dictionaries, arrays become lists, \`true\`/\`false\` become \`True\`/\`False\`, and \`null\` becomes \`None\`. \`json.dumps\` goes the other way; \`indent=2\` makes it easier to read.`,
    task: `Read a line of JSON describing a person, like the one in the Input box. Print \`Ada knows 2 languages\`, using the \`name\` and the length of \`langs\`. Use \`json.loads()\`.`,
    starter: `import json\n\ntext = input("JSON: ")\n`,
    inputs: ['{"name": "Ada", "langs": ["Python", "C"]}'],
    test: `expect(calls("loads"), "Use json.loads().")
for t, want in [('{"name": "Ada", "langs": ["Python", "C"]}', "Ada knows 2 languages"), ('{"langs": ["Go", "Rust", "C++"], "name": "Ken"}', "Ken knows 3 languages"), ('{"name": "Bo", "langs": []}', "Bo knows 0 languages")]:
    expect(lines(run([t])) == [want], "For " + t + " it should print " + want + ".")`,
    hints: [
      "data = json.loads(text) gives a dictionary.",
      "data[\"name\"] and len(data[\"langs\"])",
      "print(f\"{data['name']} knows {len(data['langs'])} languages\")",
    ],
    solution: `import json\n\ntext = input("JSON: ")\ndata = json.loads(text)\nprint(f"{data['name']} knows {len(data['langs'])} languages")\n`,
  },
  {
    id: "10.7", title: "Files",
    body: `\`open()\` opens a file. The second argument is the mode: \`"r"\` to read (the default), \`"w"\` to write (replacing what was there), and \`"a"\` to add to the end. Use it in a \`with\` block, which closes the file for you when the block ends, even if there's an error:

~~~
with open("hello.txt", "w") as f:
    f.write("first line\\n")
    f.write("second line\\n")

with open("hello.txt") as f:
    print(f.read())

with open("hello.txt") as f:
    for line in f:
        print(line.strip().upper())
~~~

\`write()\` doesn't add new lines for you, so include \`\\n\`. Looping over a file gives one line at a time, each still ending in \`\\n\`, which \`strip()\` removes. \`f.readlines()\` gives all the lines at once, as a list. (Files here live in the page's memory and vanish when it reloads.)`,
    task: `Write the three items in \`items\` to a file called \`list.txt\`, one per line. Then open it again, read it, and print how many lines it has. Use \`with open(...)\` both times.`,
    starter: `items = ["milk", "eggs", "bread"]\n`,
    test: `expect(calls("open"), "Use open().")
expect(uses("With"), "Use with open(...) as f:")
import os as _os
expect(_os.path.exists("list.txt"), "Write a file called list.txt.")
expect(open("list.txt").read().split() == ["milk", "eggs", "bread"], "list.txt should hold milk, eggs and bread, one per line.")
expect(lines() == ["3"], "Read the file back and print 3.")`,
    hints: [
      "with open(\"list.txt\", \"w\") as f:  then loop and f.write(item + \"\\n\")",
      "Read it in a second with block: with open(\"list.txt\") as f:",
      "print(len(f.readlines()))",
    ],
    solution: `items = ["milk", "eggs", "bread"]\nwith open("list.txt", "w") as f:\n    for item in items:\n        f.write(item + "\\n")\n\nwith open("list.txt") as f:\n    print(len(f.readlines()))\n`,
  },
  {
    id: "10.8", title: "Challenge: log report", boss: true,
    body: `Programs often have to summarize logs: lines of text with a date, a level and a message.

~~~
line = "2026-03-01 ERROR disk full"
day, level, message = line.split(" ", 2)
print(day, level, message, sep=" | ")
~~~

\`split(" ", 2)\` splits at most twice, so the message keeps its spaces. \`sep=" | "\` tells \`print\` what to put between the values instead of a space.`,
    task: `Read log lines until \`end\`. Each line is a date, a level and a message. Print a count for each level, most common first and ties in alphabetical order, like \`ERROR: 2\`. Then print \`Busiest day: \` and the date with the most lines (the earliest date if there's a tie). Use \`Counter\`.`,
    starter: `from collections import Counter\n\n`,
    inputs: ["2026-03-01 ERROR disk full", "2026-03-01 INFO started", "2026-03-02 ERROR timeout", "2026-03-02 WARNING slow", "2026-03-02 INFO started", "end"],
    test: `from collections import Counter as _C
def rep(ins):
    lv = _C(); dy = _C()
    for l in ins[:-1]:
        d, v, _ = l.split(" ", 2)
        lv[v] += 1; dy[d] += 1
    out = [k + ": " + str(n) for k, n in sorted(lv.items(), key=lambda p: (-p[1], p[0]))]
    if dy:
        out.append("Busiest day: " + sorted(dy.items(), key=lambda p: (-p[1], p[0]))[0][0])
    return out
cases = [["2026-03-01 ERROR disk full", "2026-03-01 INFO started", "2026-03-02 ERROR timeout", "2026-03-02 WARNING slow", "2026-03-02 INFO started", "end"],
         ["2026-05-02 INFO a b c", "2026-05-01 INFO x", "end"],
         ["2025-12-31 DEBUG one", "end"]]
for ins in cases:
    want = rep(ins)
    got = lines(run(ins))
    expect(got == want, "With " + " | ".join(ins) + " it should print " + " / ".join(want) + ". Yours: " + " / ".join(got))`,
    hints: [
      "Keep two Counters, one for levels and one for days, and add 1 to each per line.",
      "sorted(levels.items(), key=lambda p: (-p[1], p[0])) gives the order the task wants.",
      "The busiest day is the first item of sorted(days.items(), key=lambda p: (-p[1], p[0])).",
    ],
    solution: `from collections import Counter\n\nlevels = Counter()\ndays = Counter()\nwhile True:\n    line = input("Log: ")\n    if line == "end":\n        break\n    day, level, message = line.split(" ", 2)\n    levels[level] += 1\n    days[day] += 1\nfor level, n in sorted(levels.items(), key=lambda p: (-p[1], p[0])):\n    print(f"{level}: {n}")\nbusiest = sorted(days.items(), key=lambda p: (-p[1], p[0]))[0][0]\nprint(f"Busiest day: {busiest}")\n`,
  },
  ],
},
{
  id: "c11", title: "Iterators and generators", blurb: "yield, generator expressions, closures, decorators.",
  lessons: [
  {
    id: "11.1", title: "Iterators",
    body: `Anything you can loop over is an **iterable**: lists, strings, dictionaries, files, ranges. \`iter()\` gets an **iterator** from it, and \`next()\` asks the iterator for the next value. When it runs out, it raises \`StopIteration\`:

~~~
it = iter(["a", "b"])
print(next(it))
print(next(it))
print(next(it, "no more"))
~~~

This is exactly what a \`for\` loop does behind the scenes: it calls \`iter()\` once, then \`next()\` until \`StopIteration\`, which it handles quietly.

An iterator only goes forward, and each value is used up once read. Looping over the same iterator twice gives nothing the second time.`,
    task: `Get an iterator from \`songs\`. Print the first song using \`next()\`, then use a \`for\` loop over the **same iterator** to print the rest in capitals.`,
    starter: `songs = ["intro", "verse", "chorus", "outro"]\n`,
    test: `expect(calls("iter") and calls("next"), "Use iter() and next().")
expect(lines() == ["intro", "VERSE", "CHORUS", "OUTRO"], "It should print intro, then VERSE, CHORUS and OUTRO.")`,
    hints: [
      "it = iter(songs)",
      "print(next(it)) takes the first one.",
      "for song in it: print(song.upper()) continues where next() left off.",
    ],
    solution: `songs = ["intro", "verse", "chorus", "outro"]\nit = iter(songs)\nprint(next(it))\nfor song in it:\n    print(song.upper())\n`,
  },
  {
    id: "11.2", title: "Generators and yield",
    body: `A function that uses \`yield\` is a **generator function**. Calling it doesn't run the body; it returns a generator, an iterator that runs the body a step at a time. Each \`yield\` hands out one value and pauses right there until the next value is asked for:

~~~
def three():
    print("starting")
    yield 1
    yield 2
    yield 3

g = three()
print("made the generator")
print(next(g))
print(list(g))
~~~

Generators are the easiest way to write your own iterators:

~~~
def squares(n):
    for i in range(1, n + 1):
        yield i * i

for s in squares(4):
    print(s)
~~~`,
    task: `Write a generator function \`countdown(n)\` that yields \`n\`, \`n - 1\`, and so on down to 1.`,
    starter: `def countdown(n):\n    \n`,
    test: `import inspect as _i
f = need("countdown", "function")
expect(_i.isgeneratorfunction(f), "Use yield inside countdown, so it's a generator.")
for n in [3, 1, 0, 5]:
    expect(list(f(n)) == list(range(n, 0, -1)), "list(countdown(" + str(n) + ")) should be " + str(list(range(n, 0, -1))) + ".")`,
    hints: [
      "A while loop or range(n, 0, -1) both work.",
      "for i in range(n, 0, -1):",
      "Inside the loop: yield i",
    ],
    solution: `def countdown(n):\n    while n > 0:\n        yield n\n        n -= 1\n`,
  },
  {
    id: "11.3", title: "Endless and lazy",
    body: `Because a generator only makes values when asked, it can go on forever without using up memory. That's called being **lazy**:

~~~
def naturals():
    n = 1
    while True:
        yield n
        n += 1

from itertools import islice
print(list(islice(naturals(), 5)))
~~~

\`islice(iterator, n)\` takes just the first \`n\` values. Never call \`list()\` on an endless generator by itself: it would never finish.

\`itertools.count()\` is a ready-made endless counter, and \`range()\` is lazy too, which is why \`range(10**12)\` costs almost nothing until you loop over it.`,
    task: `Write an endless generator \`evens()\` that yields 0, 2, 4, 6 and so on. Then print the first 5 values as a list, using \`islice\`.`,
    starter: `from itertools import islice\n\ndef evens():\n    \n`,
    test: `import inspect as _i
from itertools import islice as _s
f = need("evens", "function")
expect(_i.isgeneratorfunction(f), "evens should use yield.")
expect(list(_s(f(), 8)) == [0, 2, 4, 6, 8, 10, 12, 14], "evens() should yield 0, 2, 4, 6, ... forever.")
expect(calls("islice"), "Use islice to take the first 5.")
expect(lines() == ["[0, 2, 4, 6, 8]"], "Print the first 5 as a list: [0, 2, 4, 6, 8]")`,
    hints: [
      "Start at n = 0 and loop with while True:",
      "yield n, then n += 2",
      "print(list(islice(evens(), 5)))",
    ],
    solution: `from itertools import islice\n\ndef evens():\n    n = 0\n    while True:\n        yield n\n        n += 2\n\nprint(list(islice(evens(), 5)))\n`,
  },
  {
    id: "11.4", title: "Pipelines",
    body: `Generator expressions can be chained into a **pipeline**, where each step feeds the next and only one value moves through at a time:

~~~
raw = [" 10", "", "# note", "20 ", "x"]
cleaned = (s.strip() for s in raw)
useful = (s for s in cleaned if s and not s.startswith("#"))
numbers = (int(s) for s in useful if s.isdigit())
print(sum(numbers))
~~~

Nothing happens until \`sum()\` starts pulling values. This style handles huge inputs, like a log file with millions of lines, without loading everything into memory.`,
    task: `\`lines_in\` holds raw text lines. Using generator expressions, strip each line, skip blank lines and lines starting with \`#\`, turn the rest into integers, and print their sum.`,
    starter: `lines_in = ["  5", "# header", "", "12 ", "   ", "3", "# 100"]\n`,
    test: `expect(uses("GeneratorExp"), "Use generator expressions: (... for ... in ...)")
expect(lines() == ["20"], "It should print 20.")`,
    hints: [
      "Step 1: stripped = (s.strip() for s in lines_in)",
      "Step 2: kept = (s for s in stripped if s and not s.startswith(\"#\"))",
      "Step 3: print(sum(int(s) for s in kept))",
    ],
    solution: `lines_in = ["  5", "# header", "", "12 ", "   ", "3", "# 100"]\nstripped = (s.strip() for s in lines_in)\nkept = (s for s in stripped if s and not s.startswith("#"))\nprint(sum(int(s) for s in kept))\n`,
  },
  {
    id: "11.5", title: "Closures",
    body: `A function can be defined inside another function. The inner function remembers the variables around it, even after the outer function has finished. That's a **closure**:

~~~
def make_multiplier(factor):
    def multiply(x):
        return x * factor
    return multiply

double = make_multiplier(2)
triple = make_multiplier(3)
print(double(5), triple(5))
~~~

To **change** a remembered variable (not just read it), the inner function declares it \`nonlocal\`:

~~~
def make_total():
    total = 0
    def add(x):
        nonlocal total
        total += x
        return total
    return add

add = make_total()
add(5)
print(add(10))
~~~`,
    task: `Write \`make_counter()\`. It returns a function that, each time it's called, returns the next number: 1, then 2, then 3, and so on. Each counter keeps its own count.`,
    starter: `def make_counter():\n    count = 0\n    \n`,
    test: `m = need("make_counter", "function")
a = m(); b = m()
expect(callable(a), "make_counter() should return a function.")
expect([a(), a(), a()] == [1, 2, 3], "Calling the counter three times should give 1, 2, 3.")
expect(b() == 1, "A second counter should start again at 1.")
expect("global" not in src, "Use nonlocal, not global.")`,
    hints: [
      "Define a function inside make_counter, and return it (without brackets).",
      "Inside the inner function: nonlocal count, then count += 1",
      "The inner function returns count. make_counter ends with: return counter",
    ],
    solution: `def make_counter():\n    count = 0\n    def counter():\n        nonlocal count\n        count += 1\n        return count\n    return counter\n`,
  },
  {
    id: "11.6", title: "Decorators",
    body: `A **decorator** is a function that takes a function and returns a new one, usually wrapping extra behavior around it. Writing \`@name\` above a \`def\` applies it:

~~~
import functools

def announce(func):
    @functools.wraps(func)
    def wrapper(*args, **kwargs):
        print("calling", func.__name__)
        return func(*args, **kwargs)
    return wrapper

@announce
def add(a, b):
    return a + b

print(add(2, 3))
print(add.__name__)
~~~

\`@announce\` above \`add\` means the same as \`add = announce(add)\` after it. \`*args, **kwargs\` let the wrapper accept any arguments and pass them on. \`functools.wraps\` copies the original's name and docstring onto the wrapper.`,
    task: `Write a decorator \`shout\` for functions that return text. The decorated function should return the original text in capitals with \`!\` added at the end. Then apply it to \`greet\` with \`@shout\`.`,
    starter: `def shout(func):\n    \n\n\ndef greet(name):\n    return f"hello, {name}"\n`,
    test: `s = need("shout", "function"); g = need("greet", "function")
expect(g("ada") == "HELLO, ADA!", "greet(\\"ada\\") should return 'HELLO, ADA!'. Put @shout above def greet.")
f = s(lambda a, b="x": a + b)
expect(f("ab", b="c") == "ABC!", "The wrapper should pass on any arguments: use *args and **kwargs.")`,
    hints: [
      "Inside shout, define wrapper(*args, **kwargs) and return wrapper.",
      "In the wrapper: return func(*args, **kwargs).upper() + \"!\"",
      "Put @shout on the line right above def greet(name):",
    ],
    solution: `import functools\n\ndef shout(func):\n    @functools.wraps(func)\n    def wrapper(*args, **kwargs):\n        return func(*args, **kwargs).upper() + "!"\n    return wrapper\n\n@shout\ndef greet(name):\n    return f"hello, {name}"\n`,
  },
  {
    id: "11.7", title: "Properties",
    body: `\`@property\` is a built-in decorator that turns a method into something that reads like an attribute. It's good for values worked out from other data:

~~~
class Circle:
    def __init__(self, radius):
        self.radius = radius

    @property
    def diameter(self):
        return self.radius * 2

c = Circle(3)
print(c.diameter)     # no brackets
c.radius = 10
print(c.diameter)
~~~

A property can also have a **setter**, which runs when the attribute is assigned. That's a good place to check values:

~~~
class Account:
    def __init__(self):
        self._balance = 0

    @property
    def balance(self):
        return self._balance

    @balance.setter
    def balance(self, value):
        if value < 0:
            raise ValueError("balance can't be negative")
        self._balance = value

a = Account()
a.balance = 50
print(a.balance)
~~~

A leading underscore, like \`_balance\`, is the convention for "internal, don't touch from outside".`,
    task: `Give \`Temperature\` a property \`fahrenheit\` that returns \`celsius * 9 / 5 + 32\`, and a setter that converts a Fahrenheit value back and stores it in \`celsius\`.`,
    starter: `class Temperature:\n    def __init__(self, celsius):\n        self.celsius = celsius\n`,
    test: `T = need("Temperature", "class")
expect(isinstance(T.__dict__.get("fahrenheit"), property), "Make fahrenheit a property with @property.")
t = T(100)
expect(t.fahrenheit == 212, "Temperature(100).fahrenheit should be 212.")
t.celsius = 0
expect(t.fahrenheit == 32, "After setting celsius to 0, fahrenheit should be 32.")
try:
    t.fahrenheit = 212
except AttributeError:
    expect(False, "Add a setter with @fahrenheit.setter.")
expect(abs(t.celsius - 100) < 1e-9, "Setting fahrenheit to 212 should make celsius 100.")`,
    hints: [
      "@property above def fahrenheit(self): return self.celsius * 9 / 5 + 32",
      "The setter has the same name: @fahrenheit.setter above def fahrenheit(self, value):",
      "In the setter: self.celsius = (value - 32) * 5 / 9",
    ],
    solution: `class Temperature:\n    def __init__(self, celsius):\n        self.celsius = celsius\n\n    @property\n    def fahrenheit(self):\n        return self.celsius * 9 / 5 + 32\n\n    @fahrenheit.setter\n    def fahrenheit(self, value):\n        self.celsius = (value - 32) * 5 / 9\n`,
  },
  {
    id: "11.8", title: "Challenge: endless primes", boss: true,
    body: `A **prime** is a whole number above 1 that can only be divided evenly by 1 and itself: 2, 3, 5, 7, 11, 13 and so on.

To test a number \`n\`, it's enough to try divisors from 2 up to the square root of \`n\`: if \`n\` had a bigger divisor, it would also have a matching smaller one.

~~~
n = 91
print(any(n % d == 0 for d in range(2, int(n ** 0.5) + 1)))
~~~

\`next()\` with a generator expression finds the first match in an endless stream: \`next(x for x in stream if test(x))\`.`,
    task: `Write an endless generator \`primes()\` that yields 2, 3, 5, 7, 11 and so on. Then print the first 10 primes as a list, and on the next line the first prime greater than 1000.`,
    starter: `from itertools import islice\n\ndef primes():\n    \n`,
    test: `import inspect as _i
from itertools import islice as _s
f = need("primes", "function")
expect(_i.isgeneratorfunction(f), "primes should be a generator that uses yield.")
want = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97]
expect(list(_s(f(), 25)) == want, "The first primes should be " + str(want[:10]) + " and so on.")
expect(lines() == [str(want[:10]), "1009"], "Print the first 10 primes as a list, then 1009.")`,
    hints: [
      "Count upward from 2 forever with while True, and yield each n that's prime.",
      "n is prime when not any(n % d == 0 for d in range(2, int(n ** 0.5) + 1)).",
      "print(list(islice(primes(), 10))) and print(next(p for p in primes() if p > 1000))",
    ],
    solution: `from itertools import islice\n\ndef primes():\n    n = 2\n    while True:\n        if not any(n % d == 0 for d in range(2, int(n ** 0.5) + 1)):\n            yield n\n        n += 1\n\nprint(list(islice(primes(), 10)))\nprint(next(p for p in primes() if p > 1000))\n`,
  },
  ],
},
{
  id: "c12", title: "Advanced Python", blurb: "Type hints, context managers, recursion, algorithms, testing, a final project.",
  lessons: [
  {
    id: "12.1", title: "Type hints",
    body: `**Type hints** note what types a function expects and returns. Python doesn't enforce them when the code runs, but editors and checking tools (like mypy) use them to catch mistakes, and they make code easier to read:

~~~
def greet(name: str, times: int = 1) -> str:
    return ("Hi " + name + ". ") * times

print(greet("Ada", 2))
print(greet.__annotations__)
~~~

Some common forms:

- \`list[int]\`: a list of ints. \`dict[str, float]\`: a dictionary from strings to floats.
- \`int | None\`: an int or None (this \`|\` form needs Python 3.10 or newer).
- Variables can be annotated too: \`count: int = 0\`.`,
    task: `Add type hints to \`average\`: \`numbers\` is a list of floats, and the function returns a float.`,
    starter: `def average(numbers):\n    return sum(numbers) / len(numbers)\n`,
    test: `import typing as _t
f = need("average", "function")
h = _t.get_type_hints(f)
expect(h.get("numbers") == list[float], "numbers should be hinted as list[float].")
expect(h.get("return") is float, "The return type should be float: -> float")
expect(f([1.0, 2.0]) == 1.5, "The function should still work.")`,
    hints: [
      "Hints go after the parameter name with a colon, and after the brackets with an arrow.",
      "numbers: list[float]",
      "def average(numbers: list[float]) -> float:",
    ],
    solution: `def average(numbers: list[float]) -> float:\n    return sum(numbers) / len(numbers)\n`,
  },
  {
    id: "12.2", title: "Context managers",
    body: `You've used \`with open(...)\`. Anything that works with \`with\` is a **context manager**: it sets something up at the start of the block and cleans up at the end, even if an error happens.

The easiest way to write one is a generator decorated with \`contextlib.contextmanager\`. The code before \`yield\` runs at the start, and the code after it at the end:

~~~
from contextlib import contextmanager

@contextmanager
def section(title):
    print("== " + title + " ==")
    try:
        yield
    finally:
        print("== end ==")

with section("Report"):
    print("all good")
~~~

The \`try\`/\`finally\` makes sure the end runs even if the block raises an error. Classes can be context managers too, by defining \`__enter__\` and \`__exit__\`.`,
    task: `Write a context manager \`tag(name)\` that prints \`<name>\` before the block and \`</name>\` after it, even if the block raises an error. Then use it to print \`Hello\` inside a \`p\` tag.`,
    starter: `from contextlib import contextmanager\n\n`,
    test: `t = need("tag", "function")
def use():
    with t("div"):
        print("x")
printed, _ = capture(use)
expect(printed.split() == ["<div>", "x", "</div>"], "with tag(\\"div\\"): print(\\"x\\") should print <div>, x, </div>.")
def boom():
    with t("i"):
        raise ValueError("oops")
import io as _io, sys as _sys
_b = _io.StringIO(); _old = _sys.stdout; _sys.stdout = _b
try:
    boom()
except ValueError:
    pass
finally:
    _sys.stdout = _old
expect(_b.getvalue().split() == ["<i>", "</i>"], "The closing tag should print even if the block raises an error. Use try / finally around the yield.")
expect(lines() == ["<p>", "Hello", "</p>"], "Your program should print <p>, Hello, </p>.")`,
    hints: [
      "@contextmanager above def tag(name):",
      "print(f\"<{name}>\"), then try: yield and finally: print(f\"</{name}>\")",
      "with tag(\"p\"): print(\"Hello\")",
    ],
    solution: `from contextlib import contextmanager\n\n@contextmanager\ndef tag(name):\n    print(f"<{name}>")\n    try:\n        yield\n    finally:\n        print(f"</{name}>")\n\nwith tag("p"):\n    print("Hello")\n`,
  },
  {
    id: "12.3", title: "Recursion",
    body: `A **recursive** function calls itself on a smaller piece of the problem. It needs a **base case**, a simple case it answers directly, or it would never stop:

~~~
def factorial(n):
    if n <= 1:          # base case
        return 1
    return n * factorial(n - 1)

print(factorial(5))
~~~

Recursion shines for nested structures, like lists inside lists. \`isinstance(x, list)\` is True when \`x\` is a list:

~~~
def total(items):
    result = 0
    for x in items:
        if isinstance(x, list):
            result += total(x)
        else:
            result += x
    return result

print(total([1, [2, 3], [4, [5]]]))
~~~

Python limits how deep calls can go (the default limit is 1000), and raises \`RecursionError\` beyond that. For simple counting, a loop is usually better.`,
    task: `Write a recursive \`flatten(items)\` that takes a list that may contain lists (at any depth) and returns one flat list of all the values, in order.`,
    starter: `def flatten(items):\n    \n`,
    test: `f = need("flatten", "function")
import ast as _a
body = [n for n in _a.walk(_a.parse(src)) if isinstance(n, _a.FunctionDef) and n.name == "flatten"]
expect(body and any(isinstance(x, _a.Call) and getattr(x.func, "id", "") == "flatten" for x in _a.walk(body[0])), "flatten should call itself.")
for v, want in [([1, [2, 3], [4, [5, [6]]]], [1, 2, 3, 4, 5, 6]), ([], []), ([[[]]], []), (["a", ["b"]], ["a", "b"]), ([1, 2], [1, 2])]:
    expect(f(v) == want, "flatten(" + str(v) + ") should return " + str(want) + ".")`,
    hints: [
      "Start with result = [] and loop over items.",
      "If an item is a list, add everything from flatten(item): result.extend(flatten(item)).",
      "Otherwise result.append(item). Return result at the end.",
    ],
    solution: `def flatten(items):\n    result = []\n    for x in items:\n        if isinstance(x, list):\n            result.extend(flatten(x))\n        else:\n            result.append(x)\n    return result\n`,
  },
  {
    id: "12.4", title: "Binary search",
    body: `How fast an algorithm is matters once data gets big. Searching a list item by item, as \`in\` and \`index()\` do on a list, takes up to one step per item. For a **sorted** list there's a much faster way: **binary search**.

Look at the middle item. If it's the target, done. If the target is smaller, it can only be in the left half; if bigger, the right half. Each step throws away half the list, so a million items take about 20 steps.

~~~
# The most halvings binary search can need for a million items:
steps = 0
size = 1_000_000
while size > 0:
    size //= 2
    steps += 1
print(steps)
~~~

(Underscores in numbers like \`1_000_000\` are just for readability.)`,
    task: `Write \`binary_search(items, target)\` for a sorted list. Return the index of \`target\`, or \`-1\` if it isn't there. Don't use \`in\`, \`index()\` or a loop over every item: keep a \`low\` and \`high\` range and halve it.`,
    starter: `def binary_search(items, target):\n    low = 0\n    high = len(items) - 1\n    \n`,
    test: `f = need("binary_search", "function")
expect(not calls("index"), "Don't use index().")
expect(uses("While") or "binary_search(" in src.split("def binary_search", 1)[-1], "Use a while loop that halves the range.")
import ast as _a
fn = [n for n in _a.walk(_a.parse(src)) if isinstance(n, _a.FunctionDef) and n.name == "binary_search"][0]
expect(not any(isinstance(n, _a.For) for n in _a.walk(fn)), "Don't loop over every item. Halve the range instead.")
data = list(range(0, 2000, 2))
for t in [0, 2, 998, 1998, 1000]:
    expect(f(data, t) == t // 2, "Searching for " + str(t) + " should give index " + str(t // 2) + ".")
for t in [-1, 3, 1999, 5000]:
    expect(f(data, t) == -1, "Searching for " + str(t) + " (not there) should give -1.")
expect(f([], 5) == -1 and f([7], 7) == 0, "Handle an empty list and a list of one item.")`,
    hints: [
      "Loop while low <= high, and look at mid = (low + high) // 2.",
      "If items[mid] == target, return mid. If items[mid] < target, set low = mid + 1. Otherwise high = mid - 1.",
      "After the loop ends without finding it, return -1.",
    ],
    solution: `def binary_search(items, target):\n    low = 0\n    high = len(items) - 1\n    while low <= high:\n        mid = (low + high) // 2\n        if items[mid] == target:\n            return mid\n        if items[mid] < target:\n            low = mid + 1\n        else:\n            high = mid - 1\n    return -1\n`,
  },
  {
    id: "12.5", title: "Choosing the right structure",
    body: `The same task can be fast or slow depending on the data structure. Checking \`x in some_list\` looks through the list item by item. Checking \`x in some_set\` (or a dictionary's keys) jumps almost straight to the answer using a **hash**, however big it is.

~~~
import time
items = list(range(20000))
as_set = set(items)

start = time.perf_counter()
for i in range(1000):
    19999 in items
list_time = time.perf_counter() - start

start = time.perf_counter()
for i in range(1000):
    19999 in as_set
set_time = time.perf_counter() - start

print("set is faster:", set_time < list_time)
~~~

A rule of thumb: if you keep asking "have I seen this?", use a set; if you look things up by a key, use a dictionary.`,
    task: `Write \`first_repeat(items)\` that returns the first item that appears for a second time while reading left to right, or \`None\` if nothing repeats. Use a set of items seen so far, so it stays fast on long lists.`,
    starter: `def first_repeat(items):\n    \n`,
    test: `f = need("first_repeat", "function")
expect(calls("set") or uses("Set"), "Keep the items you've seen in a set.")
for v, want in [([3, 1, 4, 1, 5, 3], 1), (["a", "b", "a"], "a"), ([1, 2, 3], None), ([], None), ([7, 7], 7)]:
    expect(f(v) == want, "first_repeat(" + str(v) + ") should return " + str(want) + ".")
big = list(range(200000)) + [199999]
expect(f(big) == 199999, "It should handle a long list quickly.")`,
    hints: [
      "Start with seen = set() and loop over items.",
      "If the item is already in seen, return it. Otherwise seen.add(item).",
      "After the loop, return None.",
    ],
    solution: `def first_repeat(items):\n    seen = set()\n    for item in items:\n        if item in seen:\n            return item\n        seen.add(item)\n    return None\n`,
  },
  {
    id: "12.6", title: "Testing with unittest",
    body: `Professional code comes with **automated tests**: small functions that check the real code and can be re-run after every change. The \`unittest\` module is built in. You write a class based on \`unittest.TestCase\`, and each method whose name starts with \`test\` is one test:

~~~
import unittest

def add(a, b):
    return a + b

class TestAdd(unittest.TestCase):
    def test_small(self):
        self.assertEqual(add(2, 2), 4)

    def test_negative(self):
        self.assertEqual(add(-1, 1), 0)

suite = unittest.defaultTestLoader.loadTestsFromTestCase(TestAdd)
unittest.TextTestRunner(verbosity=2).run(suite)
~~~

Useful checks include \`assertEqual\`, \`assertTrue\`, \`assertFalse\`, \`assertIn\`, and \`assertRaises\` for expected errors. In a normal \`.py\` file you'd end with \`unittest.main()\`, which finds and runs every test in the file. Here, the last two lines run the tests directly, because code in this game doesn't run as a separate file. Many projects use the \`pytest\` package instead, which lets tests be plain functions with \`assert\`.`,
    task: `Write a \`TestCase\` class called \`TestPalindrome\` with at least 3 test methods for \`is_palindrome\`. Good tests check both True and False answers, and the case-insensitive and space-ignoring rules. Your tests should pass on the given function and catch a broken one.`,
    starter: `import unittest\n\ndef is_palindrome(text):\n    """True if text reads the same backwards, ignoring case and spaces."""\n    cleaned = text.replace(" ", "").lower()\n    return cleaned == cleaned[::-1]\n\n`,
    test: `import unittest as _u, io as _io
T = need("TestPalindrome", "class")
expect(isinstance(T, type) and issubclass(T, _u.TestCase), "TestPalindrome should be based on unittest.TestCase.")
names = [n for n in dir(T) if n.startswith("test")]
expect(len(names) >= 3, "Write at least 3 test methods, each named test_something.")
def run_tests():
    r = _u.TextTestRunner(stream=_io.StringIO(), verbosity=0).run(_u.defaultTestLoader.loadTestsFromTestCase(T))
    return r.wasSuccessful()
good = ns["is_palindrome"]
expect(run_tests(), "Your tests should all pass on the given is_palindrome.")
caught = 0
for broken in [lambda t: True, lambda t: False, lambda t: t == t[::-1], lambda t: t.lower() == t.lower()[::-1]]:
    ns["is_palindrome"] = broken
    if not run_tests():
        caught += 1
ns["is_palindrome"] = good
expect(caught == 4, "Your tests missed some broken versions (" + str(caught) + " of 4 caught). Test a False answer, a mixed-case palindrome like 'Racecar', and one with spaces like 'nurses run'.")`,
    hints: [
      "class TestPalindrome(unittest.TestCase): with methods like def test_simple(self):",
      "self.assertTrue(is_palindrome(\"level\")) and self.assertFalse(is_palindrome(\"python\"))",
      "Also test the rules: self.assertTrue(is_palindrome(\"Racecar\")) and self.assertTrue(is_palindrome(\"nurses run\"))",
    ],
    solution: `import unittest\n\ndef is_palindrome(text):\n    """True if text reads the same backwards, ignoring case and spaces."""\n    cleaned = text.replace(" ", "").lower()\n    return cleaned == cleaned[::-1]\n\nclass TestPalindrome(unittest.TestCase):\n    def test_simple(self):\n        self.assertTrue(is_palindrome("level"))\n\n    def test_not_palindrome(self):\n        self.assertFalse(is_palindrome("python"))\n\n    def test_ignores_case(self):\n        self.assertTrue(is_palindrome("Racecar"))\n\n    def test_ignores_spaces(self):\n        self.assertTrue(is_palindrome("nurses run"))\n\nsuite = unittest.defaultTestLoader.loadTestsFromTestCase(TestPalindrome)\nunittest.TextTestRunner(verbosity=2).run(suite)\n`,
  },
  {
    id: "12.7", title: "Organizing a program",
    body: `As programs grow, they're split into **modules**: each \`.py\` file is a module that other files can \`import\`. A folder of modules, usually with an \`__init__.py\` file, is a **package**. Extra packages from the internet are installed with \`pip\`, like \`pip install requests\`.

Every module has a \`__name__\`. When a file is run directly, its \`__name__\` is \`"__main__"\`; when it's imported, it's the module's name. So this common pattern runs \`main()\` only when the file is run, not when another file imports it:

~~~
def main():
    print("Running the program")

if __name__ == "__main__":
    main()
~~~

Keeping the top level of a file to definitions, and starting everything from \`main()\`, makes code easier to import, test and reuse.`,
    task: `Reorganize this script: move its code into a function \`main()\`, and call \`main()\` only under \`if __name__ == "__main__":\`. It should still print the same thing.`,
    starter: `names = ["ada", "grace", "alan"]\nfor name in names:\n    print(name.title())\n`,
    test: `need("main", "function")
import ast as _a
tree = _a.parse(src)
top = [n for n in tree.body if not isinstance(n, (_a.FunctionDef, _a.Import, _a.ImportFrom, _a.ClassDef))]
expect(len(top) == 1 and isinstance(top[0], _a.If) and "__name__" in _a.unparse(top[0].test) and "__main__" in _a.unparse(top[0].test), "Outside the function, the only code should be: if __name__ == \\"__main__\\": main()")
expect(lines() == ["Ada", "Grace", "Alan"], "It should still print Ada, Grace and Alan.")`,
    hints: [
      "def main(): and indent the existing lines under it.",
      "At the bottom, not indented: if __name__ == \"__main__\":",
      "Under that, indented: main()",
    ],
    solution: `def main():\n    names = ["ada", "grace", "alan"]\n    for name in names:\n        print(name.title())\n\nif __name__ == "__main__":\n    main()\n`,
  },
  {
    id: "12.8", title: "Final project: to-do manager", boss: true,
    body: `This last challenge pulls the whole course together: a class to hold the data, a command loop reading input, string parsing, error handling and sorting.

Plan before you type. A good shape is:

- A \`Task\` (a dataclass works well) with an id, a priority, the text, and whether it's done.
- A \`TodoList\` class with methods for adding, completing and listing.
- A \`main()\` loop that reads commands and calls those methods.

\`str.partition\` is handy for commands: it splits at the first match and always gives three parts.

~~~
print("add 2 buy milk".partition(" "))
print("list".partition(" "))
~~~

Take your time. Use Run with your own Input lines to try it as you build.`,
    task: `Read commands until \`quit\`. Tasks get ids 1, 2, 3 and so on, in the order they're added.

- \`add P text\`: add a task with priority P (a whole number) and print \`Added #1\` (with its id). If P isn't a whole number or the text is missing, print \`Unknown command\`.
- \`done N\`: mark task N done and print \`Done #N\`. If there's no unfinished task N, print \`No task #N\`. If N isn't a whole number, print \`Unknown command\`.
- \`list\`: print each unfinished task as \`#1 [2] buy milk\`, lowest priority number first, then by id. If there are none, print \`Nothing to do\`.
- Anything else: print \`Unknown command\`.`,
    starter: `from dataclasses import dataclass\n\n\ndef main():\n    while True:\n        command = input("> ")\n        if command == "quit":\n            break\n\n\nif __name__ == "__main__":\n    main()\n`,
    inputs: ["add 2 buy milk", "add 1 call mom", "add 2 water plants", "list", "done 1", "done 9", "list", "quit"],
    test: `def ref(ins):
    tasks = {}; nid = 1; out = []
    for c in ins:
        if c == "quit": break
        word, _, rest = c.partition(" ")
        if word == "add":
            p, _, text = rest.partition(" ")
            try:
                p = int(p)
            except ValueError:
                out.append("Unknown command"); continue
            if not text.strip():
                out.append("Unknown command"); continue
            tasks[nid] = [p, text, False]; out.append("Added #" + str(nid)); nid += 1
        elif word == "done":
            try:
                n = int(rest)
            except ValueError:
                out.append("Unknown command"); continue
            if n in tasks and not tasks[n][2]:
                tasks[n][2] = True; out.append("Done #" + str(n))
            else:
                out.append("No task #" + str(n))
        elif c == "list":
            open_ = sorted((t[0], i, t[1]) for i, t in tasks.items() if not t[2])
            out += ["#" + str(i) + " [" + str(p) + "] " + text for p, i, text in open_] or ["Nothing to do"]
        else:
            out.append("Unknown command")
    return out
cases = [
  ["add 2 buy milk", "add 1 call mom", "add 2 water plants", "list", "done 1", "done 9", "list", "quit"],
  ["list", "quit"],
  ["add x oops", "add 3", "hello", "add 1 a", "done 1", "done 1", "list", "quit"],
  ["add 5 later", "add 1 now", "add 5 also later", "done 2", "list", "quit"],
]
for ins in cases:
    want = ref(ins)
    got = lines(run(ins))
    expect(got == want, "With " + " | ".join(ins) + " it should print " + " / ".join(want) + ". Yours: " + (" / ".join(got) or "nothing"))`,
    hints: [
      "Split each command with word, _, rest = command.partition(\" \"). For add, split rest the same way into priority and text.",
      "Store tasks in a dictionary keyed by id, with a counter for the next id. Wrap int() in try / except ValueError for bad numbers.",
      "For list: sorted(..., key=lambda t: (t.priority, t.id)) over the tasks that aren't done.",
    ],
    solution: `from dataclasses import dataclass


@dataclass
class Task:
    id: int
    priority: int
    text: str
    done: bool = False


class TodoList:
    def __init__(self):
        self.tasks = {}
        self.next_id = 1

    def add(self, priority, text):
        task = Task(self.next_id, priority, text)
        self.tasks[task.id] = task
        self.next_id += 1
        return task.id

    def complete(self, task_id):
        task = self.tasks.get(task_id)
        if task is None or task.done:
            return False
        task.done = True
        return True

    def pending(self):
        open_tasks = [t for t in self.tasks.values() if not t.done]
        return sorted(open_tasks, key=lambda t: (t.priority, t.id))


def main():
    todo = TodoList()
    while True:
        command = input("> ")
        if command == "quit":
            break
        word, _, rest = command.partition(" ")
        if word == "add":
            priority, _, text = rest.partition(" ")
            try:
                priority = int(priority)
            except ValueError:
                print("Unknown command")
                continue
            if not text.strip():
                print("Unknown command")
                continue
            print(f"Added #{todo.add(priority, text)}")
        elif word == "done":
            try:
                task_id = int(rest)
            except ValueError:
                print("Unknown command")
                continue
            if todo.complete(task_id):
                print(f"Done #{task_id}")
            else:
                print(f"No task #{task_id}")
        elif command == "list":
            tasks = todo.pending()
            if not tasks:
                print("Nothing to do")
            for t in tasks:
                print(f"#{t.id} [{t.priority}] {t.text}")
        else:
            print("Unknown command")


if __name__ == "__main__":
    main()
`,
  },
  ],
},
];
