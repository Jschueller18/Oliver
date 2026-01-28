### **Project Requirements Document (PRD): "Oliver’s Minecraft Spelling Adventure"**

**Target User:** Oliver (4th Grade Student)
**Goal:** Practice 4th-grade spelling and vocabulary through gamification.
**Core Theme:** Minecraft (2D Side-Scroller style).

---

### **1. Functional Overview**

The application is a 2D side-scrolling "infinite runner" style game where the player controls "Steve" moving from left to right. The primary objective is to travel as far as possible (scoring by distance) while overcoming obstacles (Walls and Mobs) by correctly spelling words based on definitions.

### **2. Game Loop & Mechanics**

#### **A. Movement & Scoring**

* **Perspective:** 2D Side-View (similar to Terraria or Mario).
* **Character:** "Steve" holding a Diamond Pickaxe.
* **Movement:** The character moves horizontally to the right. The screen scrolls with the character.
* **Scoring:** Score increases based on distance traveled (e.g., +1 point per 10 pixels moved).
* **Win/Loss:** The game has no "end" (infinite generation). The game ends only when Player HP reaches 0.

#### **B. Player Stats**

* **Health:** 5 Hearts (Red).
* **Damage Logic:** Losing a heart occurs *only* when misspelling a word during a Mob encounter.
* **UI Display:** Hearts are displayed in the top-left corner. Score is displayed in the top-right.

---

### **3. Encounter Types**

The game generates two types of obstacles at random intervals. When an obstacle is encountered, player movement stops, and the **Spelling Interface** triggers.

#### **Type 1: The Wall (Mining)**

* **Visual:** A vertical column of 5 "Brick" blocks blocking the path.
* **Interaction:** The player must "mine" a tunnel to pass.
* **Cost:** 1 Word = 1 Brick destroyed.
* **Pass Condition:** The player must spell **2 words correctly** to destroy the bottom two bricks, creating a gap to walk through.
* **Failure Consequence:** No penalty. If the user misspells or skips, the brick remains. They simply try another word until the path is clear.

#### **Type 2: The Mob (Combat)**

* **Visuals:** Randomly selected from: Creeper, Skeleton, Zombie, Enderman.
* **Mob Stats:**
* **HP:** 3 Hit Points (requires 3 correct words to defeat).
* **Visual:** A small life bar above the mob's head shows its remaining HP.


* **Interaction:**
* **Correct Spelling:** The mob takes 1 damage (HP bar decreases). Steve swings the pickaxe.
* **Incorrect Spelling:** The mob attacks Steve. Player loses **1 Heart**.


* **Defeat Condition:** When Mob HP = 0, the mob disappears/dies, and Steve continues running.

---

### **4. The Spelling Interface**

This UI element appears only when an obstacle is hit.

* **Location:** Center or bottom-center of the screen.
* **Components:**
1. **Hint (Top):** Displays the *definition* of the target word (e.g., "To receive something willingly").
2. **First Letter Hint (Left):** Displays the first letter of the target word static (e.g., "A...").
3. **Input Field (Right):** An active text box where the user types the rest of the word.


* **Feedback:**
* Visual cue (Green text/Checkmark) for correct answers.
* Visual cue (Red text/Shake) for incorrect answers.



---

### **5. Data Structure (Word Bank)**

The system must include a dictionary of at least 20 common 4th-grade level words.

* *Format:* `{ "Word": "Definition" }`
* *Examples for Seed Data:*
* "Accept": "To receive something willingly."
* "Weather": "The state of the atmosphere."
* "Beginning": "The start of something."
* "Believe": "To accept something as true."
* "Calendar": "A chart showing the days, weeks, and months of a year."



---

### **6. Technical Implementation Guidelines (For the LLM)**

* **Language:** Python (using `pygame`) OR JavaScript (HTML5 Canvas). *Select whichever is most robust for local execution.*
* **Assets:** Use simple colored rectangles (placeholders) if image files are not provided, but write the code to easily swap them for images (e.g., `steve.png`, `creeper.png`) if the user adds them to the folder later.
* *Steve:* Blue Rectangle
* *Mob:* Green/Gray Rectangle
* *Brick:* Brown Square


* **Input Handling:** Capture keyboard text input for the spelling bar. Capture Arrow Keys (Right) for movement (unless auto-run is implemented).

---

### **7. Success Criteria**

1. Game launches locally without complex installation (e.g., single Python script or `index.html`).
2. Steve stops at walls/mobs.
3. Spelling "Calendar" correctly destroys a brick or damages a zombie.
4. Misspelling against a zombie reduces Player Hearts.
5. Game Over screen appears when Hearts == 0.

---

**Next Step:** Copy and paste the text above directly into your chat with Gemini Pro inside Cursor. It contains all the logic required for the model to one-shot the code generation. Would you like me to also generate a list of 20 specific 4th-grade words and definitions to paste along with it?