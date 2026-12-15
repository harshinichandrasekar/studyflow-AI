import { addDays } from "./dates.js";
import { uid } from "./utils.js";

/** Realistic sample assignments with deadlines relative to today. All start unfinished. */
export function buildDemoAssignments(today) {
  const items = [
    ["Binary Search Tree Implementation", "Data Structures", 2, "hard", 5, "Implement insert, delete and in-order traversal in Java. Include unit tests."],
    ["Integration Techniques Problem Set", "Calculus II", 3, "medium", 3, "Problems 4.1 to 4.6: substitution, by parts, partial fractions."],
    ["Lab Report: Esterification", "Organic Chemistry", 3, "hard", 4, "Results, discussion and error analysis. Use the lab notebook data from Week 9."],
    ["Cold War Causes Essay", "World History", 6, "medium", 6, "1,500 words. At least four primary sources, Chicago style."],
    ["Memory & Learning Reading Response", "Psychology", 8, "easy", 1.5, "Chapters 6 and 7, one-page reflection."],
    ["Brand Strategy Case Study", "Marketing", 11, "medium", 4, "Group project. My part: competitor analysis slides."],
    ["Graph Algorithms Quiz Prep", "Data Structures", 14, "medium", 3, "BFS, DFS, Dijkstra. Redo the practice problems."],
    ["Final Research Proposal", "Psychology", 20, "hard", 8, "Literature review, hypothesis and method section. 2,500 words."],
  ];
  const now = new Date().toISOString();
  return items.map(([title, subject, due, difficulty, hours, notes]) => ({
    id: uid("as"),
    title,
    subject,
    dueDate: addDays(today, due),
    difficulty,
    estimatedHours: hours,
    notes,
    completed: false,
    completedAt: null,
    createdAt: now,
    updatedAt: now,
    demo: true,
  }));
}
