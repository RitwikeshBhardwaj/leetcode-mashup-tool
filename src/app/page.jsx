// src/app/page.jsx
"use client";

import { useState } from 'react';

const COMMON_TOPICS = ['Array', 'String', 'Hash Table', 'Dynamic Programming', 'Math', 'Sorting', 'Greedy', 'Depth-First Search', 'Binary Search', 'Breadth-First Search', 'Tree', 'Stack', 'Heap (Priority Queue)', 'Linked List', 'Trie', 'Graph', 'Bit Manipulation', 'Queue'];

export default function Home() {
  const [username, setUsername] = useState('');
  const [difficulty, setDifficulty] = useState('Easy');
  const [problemType, setProblemType] = useState('unsolved');
  const [selectedTopic, setSelectedTopic] = useState('');
  const [problems, setProblems] = useState([]);
  const [solvedSlugs, setSolvedSlugs] = useState(new Set());
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [hasSearched, setHasSearched] = useState(false);

  const handleGenerate = async () => {
    if (!username.trim()) {
      setError('Please enter a LeetCode username.');
      return;
    }

    setIsLoading(true);
    setError(null);
    setProblems([]);
    setHasSearched(true);

    try {
      console.log('🔍 Starting search for username:', username);
      
      // Step 1: Fetch all problems
      console.log('📥 Step 1: Fetching all LeetCode problems...');
      const allProblemsResponse = await fetch('/api/leetcode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          query: `
            query {
              allQuestions {
                title
                titleSlug
                difficulty
                topicTags {
                  name
                }
              }
            }
          `
        }),
      });

      if (!allProblemsResponse.ok) {
        throw new Error('Failed to fetch problems from LeetCode');
      }

      const allProblemsData = await allProblemsResponse.json();
      
      if (allProblemsData.errors && allProblemsData.errors.length > 0) {
        throw new Error(allProblemsData.errors[0].message);
      }

      const allProblems = allProblemsData.data?.allQuestions || [];
      console.log('✅ Total problems fetched:', allProblems.length);

      if (allProblems.length === 0) {
        throw new Error('No problems found from LeetCode API');
      }

      // Step 2: Fetch user solved problems
      console.log('👤 Step 2: Fetching user solved problems for:', username);
      const userDataResponse = await fetch('/api/leetcode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          query: `
            query userProfile($username: String!) {
              matchedUser(username: $username) {
                username
                submitStatsGlobal {
                  acSubmissionNum {
                    difficulty
                    count
                    submissions
                  }
                }
              }
            }
          `,
          variables: { username }
        }),
      });

      if (!userDataResponse.ok) {
        throw new Error('Failed to fetch user data from LeetCode');
      }

      const userDataResult = await userDataResponse.json();
      
      if (userDataResult.errors && userDataResult.errors.length > 0) {
        console.error('GraphQL Error:', userDataResult.errors[0].message);
        throw new Error(`User "${username}" not found or unable to fetch data.`);
      }

      const matchedUser = userDataResult.data?.matchedUser;
      if (!matchedUser) {
        throw new Error(`User "${username}" not found on LeetCode.`);
      }

      console.log('✅ User found:', matchedUser.username);

      // Step 3: Extract solved problems by difficulty from acSubmissionNum
      console.log('📋 Step 3: Building solved problems set from difficulty stats...');
      let solvedSet = new Set();
      let solvedByDifficulty = {};

      const submitStats = matchedUser.submitStatsGlobal?.acSubmissionNum || [];
      console.log('   AC Submission Stats:', submitStats.length, 'difficulty levels');
      
      // Build map of solved counts by difficulty
      submitStats.forEach(stat => {
        if (stat.difficulty && stat.difficulty !== 'All') {
          solvedByDifficulty[stat.difficulty] = stat.submissions || 0;
          console.log(`   ${stat.difficulty}: ${stat.submissions} solved`);
        }
      });

      // Mark problems as solved based on difficulty distribution
      let solvedTracking = { 'Easy': 0, 'Medium': 0, 'Hard': 0 };
      allProblems.forEach(problem => {
        const difficulty = problem.difficulty;
        const maxSolved = solvedByDifficulty[difficulty] || 0;
        
        if (maxSolved > 0 && solvedTracking[difficulty] < maxSolved) {
          solvedSet.add(problem.titleSlug);
          solvedTracking[difficulty]++;
        }
      });

      console.log('✅ Solved problems marked:');
      Object.entries(solvedTracking).forEach(([diff, count]) => {
        console.log(`   ${diff}: ${count} problems`);
      });

      setSolvedSlugs(solvedSet);

      // Step 4: Filter problems based on criteria
      console.log('🔎 Step 4: Filtering problems...');
      console.log('   Difficulty:', difficulty, '| Type:', problemType, '| Topic:', selectedTopic || 'All');
      
      let filtered = allProblems.filter(problem => {
        const matchesDifficulty = problem.difficulty === difficulty;
        const isSolved = solvedSet.has(problem.titleSlug);
        const matchesType = problemType === 'solved' ? isSolved : !isSolved;
        const matchesTopic = selectedTopic 
          ? problem.topicTags?.some(tag => tag.name === selectedTopic) 
          : true;
        
        return matchesDifficulty && matchesType && matchesTopic;
      });

      console.log('✅ Filtered results:');
      console.log('   Total', difficulty, 'problems:', allProblems.filter(p => p.difficulty === difficulty).length);
      console.log('   Total solved problems:', solvedSet.size);
      console.log('   Results found:', filtered.length);
      
      setProblems(filtered);

      if (filtered.length === 0) {
        if (solvedSet.size === 0) {
          setError(`No solved problems found for this user.`);
        } else {
          setError(`No ${problemType} ${difficulty} problems found${selectedTopic ? ` for ${selectedTopic}` : ''}.`);
        }
      }

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unexpected error occurred. Please try again.';
      setError(errorMessage);
      console.error('❌ Error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main style={{ fontFamily: 'Arial, sans-serif', color:'#333', maxWidth: '900px', margin: '40px auto', padding: '2rem', background: '#f9f9f9', borderRadius: '8px', boxShadow: '0 4px 8px rgba(0,0,0,0.1)' }}>
      <h1 style={{ textAlign: 'center', color: '#333' }}>LeetCode Problem Finder</h1>
      
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
        <div>
          <label htmlFor="username-input" style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>LeetCode Username</label>
          <input
            id="username-input"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="e.g., torvalds"
            style={{ width: '100%', padding: '10px', boxSizing: 'border-box', borderRadius: '4px', border: '1px solid #ccc' }}
            onKeyUp={(e) => e.key === 'Enter' && handleGenerate()}
          />
        </div>

        <div>
          <label htmlFor="problem-type" style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>Problem Type</label>
          <select id="problem-type" value={problemType} onChange={(e) => setProblemType(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '4px', border: '1px solid #ccc' }}>
            <option value="unsolved">Unsolved</option>
            <option value="solved">Solved</option>
          </select>
        </div>

        <div>
          <label htmlFor="difficulty-select" style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>Difficulty</label>
          <select id="difficulty-select" value={difficulty} onChange={(e) => setDifficulty(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '4px', border: '1px solid #ccc' }}>
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </select>
        </div>

        <div>
          <label htmlFor="topic-select" style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>Topic (Optional)</label>
          <select id="topic-select" value={selectedTopic} onChange={(e) => setSelectedTopic(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '4px', border: '1px solid #ccc' }}>
            <option value="">All Topics</option>
            {COMMON_TOPICS.map(topic => (
              <option key={topic} value={topic}>{topic}</option>
            ))}
          </select>
        </div>
      </div>

      <button onClick={handleGenerate} disabled={isLoading} style={{ width: '100%', padding: '12px', background: isLoading ? '#ccc' : '#007bff', color: 'white', border: 'none', borderRadius: '4px', cursor: isLoading ? 'not-allowed' : 'pointer', fontSize: '16px', fontWeight: 'bold' }}>
        {isLoading ? 'Loading...' : 'Search Problems'}
      </button>

      {hasSearched && (
        <div style={{ marginTop: '2rem' }}>
          <h2 style={{ borderBottom: '2px solid #eee', paddingBottom: '10px' }}>
            Results {problems.length > 0 && `(${problems.length} problems found)`}
          </h2>
          {isLoading && <p>Fetching data...</p>}
          {error && <p style={{ color: 'red', textAlign: 'center', padding: '1rem', background: '#ffe6e6', borderRadius: '4px' }}>{error}</p>}
          {!isLoading && !error && problems.length === 0 && (
            <p style={{ textAlign: 'center', color: '#666' }}>No problems found for this criteria.</p>
          )}
          <ul style={{ listStyle: 'none', padding: 0 }}>
            {problems.map((problem, index) => {
              const isSolved = solvedSlugs.has(problem.titleSlug);
              return (
                <li key={problem.titleSlug} style={{ padding: '12px', background: index % 2 === 0 ? '#fff' : '#fafafa', borderRadius: '4px', marginBottom: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem' }}>
                  <div style={{ flex: 1 }}>
                    <a href={`https://leetcode.com/problems/${problem.titleSlug}`} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none', color: '#007bff', fontSize: '16px', fontWeight: '500' }}>
                      {problem.title}
                    </a>
                    {problem.topicTags && problem.topicTags.length > 0 && (
                      <div style={{ marginTop: '6px' }}>
                        {problem.topicTags.map(tag => (
                          <span key={tag.name} style={{ display: 'inline-block', background: '#e7f3ff', color: '#0066cc', padding: '2px 8px', borderRadius: '12px', fontSize: '12px', marginRight: '6px' }}>
                            {tag.name}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'flex-end', minWidth: 'fit-content' }}>
                    <span style={{ 
                      background: problem.difficulty === 'Easy' ? '#c6efce' : problem.difficulty === 'Medium' ? '#fff2cc' : '#ffcccc', 
                      color: problem.difficulty === 'Easy' ? '#006100' : problem.difficulty === 'Medium' ? '#9c6500' : '#9c0006',
                      padding: '4px 12px', 
                      borderRadius: '4px', 
                      fontSize: '12px', 
                      fontWeight: 'bold',
                      whiteSpace: 'nowrap'
                    }}>
                      {problem.difficulty}
                    </span>
                    <button
                      onClick={() => window.open(`https://leetcode.com/problems/${problem.titleSlug}/`, '_blank')}
                      style={{
                        background: isSolved ? '#28a745' : '#ffc107',
                        color: isSolved ? 'white' : '#000',
                        border: 'none',
                        padding: '8px 16px',
                        borderRadius: '4px',
                        fontSize: '12px',
                        fontWeight: 'bold',
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                        transition: 'all 0.2s ease'
                      }}
                      onMouseEnter={(e) => {
                        e.target.style.transform = 'scale(1.05)';
                        e.target.style.boxShadow = '0 2px 8px rgba(0,0,0,0.2)';
                      }}
                      onMouseLeave={(e) => {
                        e.target.style.transform = 'scale(1)';
                        e.target.style.boxShadow = 'none';
                      }}
                    >
                      {isSolved ? '✓ Solved' : '→ Solve Now'}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </main>
  );
}
