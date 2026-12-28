import {
  CodingChallenge,
  QuizQuestion,
} from '../types';

export const HERO_BANNER_IMAGE = '/src/assets/images/hero_kaushlify_1798382678843.jpg';
export const ABOUT_PRISM_IMAGE = '/src/assets/images/about_blind_hiring_1798382680281.jpg';
export const ASSESSABLE_SKILLS = [
  'React',
  'JavaScript',
  'Python',
  'SQL',
  'Java',
  'C++',
  'Machine Learning',
  'Web Development',
] as const;

export const QUIZ_BANK: QuizQuestion[] = [
  // React
  {
    id: 'q_r1',
    skill: 'React',
    question: 'Why should list items in React use a stable unique key prop rather than the array index when items can reorder?',
    options: [
      'It prevents unnecessary CSS reflows in browsers',
      'It lets React accurately preserve component identity and state during reconciliation',
      'It automatically memoizes event handlers',
      'It enables server-side rendering without hydration',
    ],
    correctIndex: 1,
    explanation: 'Stable keys let React match elements across renders so stateful rows do not swap or reset incorrectly.',
  },
  {
    id: 'q_r2',
    skill: 'React',
    question: 'Which hook is specifically designed to synchronize a component with an external system such as a subscription or DOM API?',
    options: ['useMemo', 'useRef', 'useEffect', 'useId'],
    correctIndex: 2,
    explanation: 'useEffect runs after commit and handles setup/cleanup for external systems.',
  },
  {
    id: 'q_r3',
    skill: 'React',
    question: 'What happens if you mutate state directly inside a React component instead of calling the setter function?',
    options: [
      'React throws a build-time TypeScript error every time',
      'React may skip re-rendering because the object reference did not change',
      'The browser automatically reloads the page',
      'State resets to its initial value on every render',
    ],
    correctIndex: 1,
    explanation: 'React uses Object.is reference checks; immutable updates signal state changes reliably.',
  },
  // JavaScript
  {
    id: 'q_j1',
    skill: 'JavaScript',
    question: 'Which statement accurately describes a JavaScript closure?',
    options: [
      'A class method that cannot be overridden',
      'A function bundled together with references to its lexical surrounding scope',
      'A synchronous replacement for Promises',
      'An object sealed with Object.freeze()',
    ],
    correctIndex: 1,
    explanation: 'Closures retain access to variables from their defining lexical scope even after the outer function returns.',
  },
  {
    id: 'q_j2',
    skill: 'JavaScript',
    question: 'What does Promise.all([p1, p2]) do when p1 resolves and p2 rejects?',
    options: [
      'Waits for both and returns [result1, null]',
      'Immediately rejects with p2’s rejection reason',
      'Retries p2 automatically once',
      'Resolves with only p1’s value',
    ],
    correctIndex: 1,
    explanation: 'Promise.all fails fast when any input promise rejects; use Promise.allSettled to inspect all outcomes.',
  },
  {
    id: 'q_j3',
    skill: 'JavaScript',
    question: 'Which array method returns a new array without mutating the original array?',
    options: ['splice()', 'sort()', 'filter()', 'push()'],
    correctIndex: 2,
    explanation: 'filter() produces a shallow copy containing elements passing the predicate without mutating the source.',
  },
  // Python
  {
    id: 'q_p1',
    skill: 'Python',
    question: 'Why are mutable default arguments like def add(item, target=[]): considered a bug in Python?',
    options: [
      'Python forbids lists in function signatures',
      'The default list is created once at function definition and shared across calls',
      'It slows down list iteration significantly',
      'It raises a MemoryError on exit',
    ],
    correctIndex: 1,
    explanation: 'Use target=None and initialize a fresh list inside the function body.',
  },
  {
    id: 'q_p2',
    skill: 'Python',
    question: 'Which data structure gives O(1) average-time membership lookups?',
    options: ['list', 'tuple', 'set', 'deque'],
    correctIndex: 2,
    explanation: 'Python sets are hash tables supporting average O(1) lookup.',
  },
  {
    id: 'q_p3',
    skill: 'Python',
    question: 'What does a generator function using yield return when called?',
    options: ['A sorted list', 'A lazy iterator generating values on demand', 'A dictionary of values', 'None immediately'],
    correctIndex: 1,
    explanation: 'Generators compute each item lazily, minimizing memory usage for large streams.',
  },
  // SQL
  {
    id: 'q_s1',
    skill: 'SQL',
    question: 'Which clause filters grouped aggregate results after GROUP BY is applied?',
    options: ['WHERE', 'HAVING', 'ORDER BY', 'DISTINCT'],
    correctIndex: 1,
    explanation: 'WHERE filters individual rows before grouping; HAVING filters groups after aggregation.',
  },
  {
    id: 'q_s2',
    skill: 'SQL',
    question: 'What does a LEFT JOIN return compared to an INNER JOIN?',
    options: [
      'Only rows matching in both tables',
      'All rows from the left table, with NULLs where no match exists on the right',
      'Only unmatched rows from the right table',
      'A Cartesian product of both tables',
    ],
    correctIndex: 1,
    explanation: 'LEFT JOIN preserves all rows from the left relation even without a matching right row.',
  },
  {
    id: 'q_s3',
    skill: 'SQL',
    question: 'Which technique best protects against SQL injection in backend queries?',
    options: [
      'Removing spaces from input strings',
      'Parameterized queries / prepared statements',
      'Base64-encoding the entire SQL query',
      'Using SELECT * instead of column names',
    ],
    correctIndex: 1,
    explanation: 'Prepared statements separate SQL structure from untrusted parameter values.',
  },
  // Java
  {
    id: 'q_jv1',
    skill: 'Java',
    question: 'Which contract must hold when overriding equals() in Java?',
    options: [
      'Objects equal under equals() must return the same hashCode()',
      'equals() must always return true for subclasses',
      'hashCode() must always be unique globally',
      'toString() must return JSON',
    ],
    correctIndex: 0,
    explanation: 'Hash-based collections like HashMap rely on equal objects sharing the same hashCode.',
  },
  {
    id: 'q_jv2',
    skill: 'Java',
    question: 'Which modifier guarantees a field cannot be reassigned after construction?',
    options: ['static', 'volatile', 'final', 'transient'],
    correctIndex: 2,
    explanation: 'final prevents reassignment of the reference or primitive value.',
  },
  {
    id: 'q_jv3',
    skill: 'Java',
    question: 'What is the primary benefit of programming to an interface (e.g., List) instead of a concrete class (ArrayList)?',
    options: [
      'Faster CPU clock speed',
      'Loose coupling so implementations can be swapped without changing callers',
      'Automatic database persistence',
      'Eliminates null pointers',
    ],
    correctIndex: 1,
    explanation: 'Programming to interfaces decouples contract consumers from specific implementations.',
  },
  // C++
  {
    id: 'q_cpp1',
    skill: 'C++',
    question: 'What does RAII (Resource Acquisition Is Initialization) ensure in modern C++?',
    options: [
      'Global variables are thread-safe automatically',
      'Resources are tied to object lifetimes and released deterministically by destructors',
      'Pointers never point to heap memory',
      'Compilation finishes without linking',
    ],
    correctIndex: 1,
    explanation: 'RAII prevents memory and handle leaks even when exceptions unwind the stack.',
  },
  {
    id: 'q_cpp2',
    skill: 'C++',
    question: 'Which smart pointer expresses exclusive ownership with zero reference-counting overhead?',
    options: ['std::shared_ptr', 'std::weak_ptr', 'std::unique_ptr', 'std::auto_ptr'],
    correctIndex: 2,
    explanation: 'std::unique_ptr enforces single ownership and moves cleanly without ref-count atomics.',
  },
  {
    id: 'q_cpp3',
    skill: 'C++',
    question: 'What is the time complexity of looking up a key in std::map?',
    options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
    correctIndex: 1,
    explanation: 'std::map is implemented as a balanced binary search tree (typically red-black tree).',
  },
  // Machine Learning
  {
    id: 'q_ml1',
    skill: 'Machine Learning',
    question: 'Why must feature scaling or preprocessing be fit ONLY on the training split?',
    options: [
      'To reduce GPU memory usage',
      'To prevent data leakage from validation/test distributions into training',
      'Because test sets cannot contain numeric values',
      'To double the dataset size',
    ],
    correctIndex: 1,
    explanation: 'Fitting scalers on the full dataset leaks test statistics and yields overly optimistic evaluation scores.',
  },
  {
    id: 'q_ml2',
    skill: 'Machine Learning',
    question: 'When a dataset is severely imbalanced (e.g., 2% positive class), which metric is more informative than raw accuracy?',
    options: ['Training loss alone', 'Precision-Recall / F1 Score', 'File size', 'Epoch count'],
    correctIndex: 1,
    explanation: 'Accuracy can be 98% by predicting the majority class only; F1/PR curves capture positive-class performance.',
  },
  {
    id: 'q_ml3',
    skill: 'Machine Learning',
    question: 'What does high training accuracy paired with low validation accuracy indicate?',
    options: ['Underfitting', 'Overfitting', 'Perfect calibration', 'Vanishing learning rate'],
    correctIndex: 1,
    explanation: 'The model memorized training noise instead of generalizing to unseen examples.',
  },
  // Web Development
  {
    id: 'q_w1',
    skill: 'Web Development',
    question: 'Which HTTP status code indicates a request succeeded and created a new resource?',
    options: ['200 OK', '201 Created', '304 Not Modified', '409 Conflict'],
    correctIndex: 1,
    explanation: '201 Created signals successful creation of a new resource.',
  },
  {
    id: 'q_w2',
    skill: 'Web Development',
    question: 'Why should interactive controls use native <button> elements instead of clickable <div> tags?',
    options: [
      'Divs cannot hold text in HTML5',
      'Native buttons provide built-in keyboard focus, Enter/Space activation, and screen reader semantics',
      'Buttons load faster over HTTP/2',
      'Divs do not support Tailwind CSS',
    ],
    correctIndex: 1,
    explanation: 'Semantic HTML ensures accessibility and predictable keyboard interactions out of the box.',
  },
  {
    id: 'q_w3',
    skill: 'Web Development',
    question: 'What does setting SameSite=Lax on session cookies help mitigate?',
    options: ['SQL injection', 'Cross-Site Request Forgery (CSRF)', 'DNS poisoning', 'CSS specificity conflicts'],
    correctIndex: 1,
    explanation: 'SameSite restricts cookies from being sent on arbitrary cross-site state-changing requests.',
  },
];

export const CODING_CHALLENGES: Record<string, CodingChallenge> = {
  React: {
    skill: 'React',
    title: 'Implement a Debounced Skill Filter Hook',
    prompt: 'Write a reusable React hook `useFilteredSkills(skills, query)` using `useMemo` that filters skills case-insensitively and returns only matching entries.',
    starterCode: `function useFilteredSkills(skills, query) {\n  // Use useMemo to filter skills by query\n  return skills;\n}`,
    expectedKeywords: ['useMemo', 'filter', 'toLowerCase', 'includes'],
    sampleTestCases: [
      { input: '(["React", "SQL"], "re")', expected: '["React"]' },
      { input: '(["Python", "Java"], "")', expected: '["Python", "Java"]' },
    ],
  },
  JavaScript: {
    skill: 'JavaScript',
    title: 'Compute Weighted Skill Score',
    prompt: 'Implement `computeScore(scores, weights)` returning a rounded 0–100 score from matching arrays using `reduce`.',
    starterCode: `function computeScore(scores, weights) {\n  // Return weighted average rounded to integer\n}`,
    expectedKeywords: ['reduce', 'Math.round', 'return'],
    sampleTestCases: [
      { input: '([80, 90], [0.4, 0.6])', expected: '86' },
      { input: '([100, 50], [0.5, 0.5])', expected: '75' },
    ],
  },
  Python: {
    skill: 'Python',
    title: 'Normalize & Match Candidate Skills',
    prompt: 'Write `matched_skills(candidate, required)` that returns the sorted intersection of both lists, ignoring case and extra whitespace.',
    starterCode: `def matched_skills(candidate, required):\n    # Return normalized intersection\n    pass`,
    expectedKeywords: ['lower', 'strip', 'set', 'return'],
    sampleTestCases: [
      { input: '([" Python ", "SQL"], ["python", "AI"])', expected: '["python"]' },
    ],
  },
  SQL: {
    skill: 'SQL',
    title: 'Find Top Shortlisted Roles',
    prompt: 'Write a SQL query selecting `job_id` and `COUNT(*) AS shortlisted_count` from `applications` where `status = \'shortlisted\'`, grouped by `job_id` and ordered descending.',
    starterCode: `SELECT job_id, COUNT(*) AS shortlisted_count\nFROM applications\n-- Add WHERE, GROUP BY, ORDER BY\n;`,
    expectedKeywords: ['WHERE', 'GROUP BY', 'ORDER BY', 'DESC'],
    sampleTestCases: [
      { input: 'applications table (3 shortlisted for job_1)', expected: 'job_1 | 3' },
    ],
  },
  Java: {
    skill: 'Java',
    title: 'Filter Verified Skills',
    prompt: 'Write a method returning only skills whose status equals `"verified"` using a Java Stream or loop.',
    starterCode: `List<String> getVerified(List<Skill> skills) {\n    // Filter where status is "verified"\n}`,
    expectedKeywords: ['verified', 'return', 'filter'],
    sampleTestCases: [
      { input: '[React:verified, Python:self-declared]', expected: '["React"]' },
    ],
  },
  'C++': {
    skill: 'C++',
    title: 'Average Assessment Score',
    prompt: 'Implement `double averageScore(const std::vector<int>& scores)` guarding against an empty vector to avoid division by zero.',
    starterCode: `double averageScore(const std::vector<int>& scores) {\n  // Guard empty vector and sum scores\n}`,
    expectedKeywords: ['empty', 'return', 'size'],
    sampleTestCases: [
      { input: '{80, 90, 100}', expected: '90.0' },
      { input: '{}', expected: '0.0' },
    ],
  },
  'Machine Learning': {
    skill: 'Machine Learning',
    title: 'Calculate Precision & Recall',
    prompt: 'Write `f1_score(tp, fp, fn)` computing precision, recall, and harmonic mean with safe zero checks.',
    starterCode: `def f1_score(tp, fp, fn):\n    # Compute precision, recall and F1\n    pass`,
    expectedKeywords: ['precision', 'recall', 'if', 'return'],
    sampleTestCases: [
      { input: '(8, 2, 2)', expected: '0.8' },
    ],
  },
  'Web Development': {
    skill: 'Web Development',
    title: 'Accessible Button Markup',
    prompt: 'Return a semantic HTML `<button>` snippet containing `type="button"`, `aria-label`, and an accessible text label.',
    starterCode: `function renderActionButton(label) {\n  return \`<!-- Return semantic button -->\`;\n}`,
    expectedKeywords: ['button', 'type="button"', 'aria-label'],
    sampleTestCases: [
      { input: '"Reveal Identity"', expected: '<button type="button" aria-label="Reveal Identity">...' },
    ],
  },
};
