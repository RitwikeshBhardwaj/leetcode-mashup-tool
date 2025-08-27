// src/app/page.tsx
"use client";

import { useState } from 'react';

// TypeScript types for our data
interface Problem {
  title: string;
  titleSlug: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
}

export default function Home() {
  const [username, setUsername] = useState('');
  const [difficulty, setDifficulty] = useState<'Easy' | 'Medium' | 'Hard'>('Easy');
  const [unsolvedProblems, setUnsolvedProblems] = useState<Problem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false); // To track if a search has been made

  const handleGenerate = async () => {
    setIsLoading(true);
    setError(null);
    setUnsolvedProblems([]);
    setHasSearched(true); // A search has been initiated

    // This helper now calls OUR backend, not LeetCode's directly
    const fetchFromOurAPI = async (query: string, variables: object) => {
      const response = await fetch('/api/leetcode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, variables }),
      });
      if (!response.ok) {
        throw new Error('Our server failed to connect to LeetCode.');
      }
      return response.json();
    };

    const ALL_PROBLEMS_QUERY = `query allQuestions { allQuestions { title titleSlug difficulty } }`;
    const USER_SOLVED_QUERY = `query userProblemsSolved($username: String!) { matchedUser(username: $username) { submitStats: submitStatsGlobal { acSubmissionNum { submissions } } } }`;

    try {
      const [allProblemsData, userSolvedData] = await Promise.all([
        fetchFromOurAPI(ALL_PROBLEMS_QUERY, {}),
        fetchFromOurAPI(USER_SOLVED_QUERY, { username })
      ]);

      if (userSolvedData.errors || !userSolvedData.data.matchedUser) {
        throw new Error('User not found. Please check the username.');
      }
      if (allProblemsData.errors) {
        throw new Error('Could not fetch the problem list from LeetCode.');
      }
      
      const solvedSubmissions = userSolvedData.data.matchedUser.submitStats.acSubmissionNum.flatMap((stat: any) => stat.submissions);
      const solvedSlugs = new Set(solvedSubmissions.map((sub: string) => JSON.parse(sub).title_slug));

      const allProblems: Problem[] = allProblemsData.data.allQuestions;
      const unsolved = allProblems.filter(problem => 
        !solvedSlugs.has(problem.titleSlug) && problem.difficulty === difficulty
      );

      setUnsolvedProblems(unsolved);

    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main style={{ fontFamily: 'Arial, sans-serif', color:'#333', maxWidth: '800px', margin: '40px auto', padding: '2rem', background: '#f9f9f9', borderRadius: '8px', boxShadow: '0 4px 8px rgba(0,0,0,0.1)' }}>
      <h1 style={{ textAlign: 'center', color: '#333' }}>LeetCode Unsolved Problem Finder</h1>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem', alignItems: 'center' }}>
        <div style={{ flexGrow: 1, minWidth: '200px' }}>
          <label htmlFor="username-input" style={{ display: 'none' }}>LeetCode Username</label>
          <input
            id="username-input"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Enter LeetCode Username"
            style={{ width: '100%', padding: '10px', boxSizing: 'border-box', borderRadius: '4px', border: '1px solid #ccc' }}
            onKeyUp={(e) => e.key === 'Enter' && handleGenerate()}
          />
        </div>
        <div>
          <label htmlFor="difficulty-select" style={{ display: 'none' }}>Difficulty</label>
          <select id="difficulty-select" value={difficulty} onChange={(e) => setDifficulty(e.target.value as 'Easy' | 'Medium' | 'Hard')} style={{ padding: '10px', borderRadius: '4px', border: '1px solid #ccc' }}>
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </select>
        </div>
        <button onClick={handleGenerate} disabled={isLoading} style={{ padding: '10px 20px', background: isLoading ? '#ccc' : '#007bff', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
          {isLoading ? 'Loading...' : 'Generate'}
        </button>
      </div>

      {hasSearched && (
        <div>
          <h2 style={{ borderBottom: '2px solid #eee', paddingBottom: '10px' }}>Results</h2>
          {isLoading && <p>Fetching data...</p>}
          {error && <p style={{ color: 'red', textAlign: 'center' }}>{error}</p>}
          {!isLoading && !error && unsolvedProblems.length === 0 && (
            <p>No unsolved problems found for this criteria. The user may have solved them all!</p>
          )}
          <ul style={{ listStyle: 'none', padding: 0 }}>
            {unsolvedProblems.map((problem, index) => (
              <li key={problem.titleSlug} style={{ padding: '10px', background: index % 2 === 0 ? '#fff' : '#f9f9f9', borderRadius: '4px' }}>
                <a href={`https://leetcode.com/problems/${problem.titleSlug}`} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none', color: '#007bff' }}>
                  {problem.title}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </main>
  );
}