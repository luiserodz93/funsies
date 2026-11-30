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

Order matters. Here 120 is also above 65, but it stops at the first match, \`Way too fast\`.`,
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

Python also treats some values as False in an \`if\`: an empty string \`""\`, the number \`0\`, and \`None\`. Everything else counts as True. So \`if word:\` means "if word isn't empty".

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
{ id: "c4", title: "Strings in depth", blurb: "Indexing, slicing, string methods, formatting.", soon: true, lessons: [] },
{ id: "c5", title: "Collections", blurb: "Lists, tuples, dictionaries and sets.", soon: true, lessons: [] },
{ id: "c6", title: "Functions", blurb: "def, parameters, return, scope, *args and lambda.", soon: true, lessons: [] },
{ id: "c7", title: "Errors", blurb: "Reading tracebacks, try and except, raising errors.", soon: true, lessons: [] },
{ id: "c8", title: "Pythonic code", blurb: "Comprehensions, enumerate, zip, sorting and unpacking.", soon: true, lessons: [] },
{ id: "c9", title: "Objects", blurb: "Classes, methods, inheritance, dunder methods, dataclasses.", soon: true, lessons: [] },
{ id: "c10", title: "The standard library", blurb: "import, math, random, collections, itertools, datetime, json.", soon: true, lessons: [] },
{ id: "c11", title: "Iterators and generators", blurb: "yield, generator expressions, closures, decorators.", soon: true, lessons: [] },
{ id: "c12", title: "Advanced Python", blurb: "Type hints, context managers, recursion, testing, a final project.", soon: true, lessons: [] },
];
