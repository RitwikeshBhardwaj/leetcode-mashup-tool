// src/app/api/leetcode/route.js
import { NextResponse } from 'next/server';

export async function POST(request) {
  try {
    const body = await request.json();
    const { query, variables = {} } = body;

    if (!query) {
      return NextResponse.json({ 
        errors: [{ message: 'Missing GraphQL query' }] 
      }, { status: 400 });
    }

    console.log('📡 LeetCode GraphQL Request');
    console.log('Query preview:', query.substring(0, 80) + '...');

    // Add delay to avoid rate limiting
    await new Promise(resolve => setTimeout(resolve, 500));

    const response = await fetch('https://leetcode.com/graphql', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Referer': 'https://leetcode.com/',
        'Accept': 'application/json',
        'Accept-Language': 'en-US,en;q=0.9',
        'Origin': 'https://leetcode.com',
        'Connection': 'keep-alive',
        'Sec-Fetch-Dest': 'empty',
        'Sec-Fetch-Mode': 'cors',
        'Sec-Fetch-Site': 'same-origin',
      },
      body: JSON.stringify({ 
        query: query.trim(),
        variables: variables 
      }),
    });

    console.log('✅ Response Status:', response.status);

    const responseText = await response.text();
    
    let data;
    try {
      data = JSON.parse(responseText);
    } catch (e) {
      console.error('❌ Failed to parse JSON response');
      console.error('Response:', responseText.substring(0, 500));
      return NextResponse.json({ 
        errors: [{ message: 'Invalid JSON response from LeetCode' }] 
      }, { status: 500 });
    }

    // Log the response structure for debugging
    if (data.data?.matchedUser) {
      console.log('📊 matchedUser found');
      console.log('   - recentSubmissionList length:', data.data.matchedUser.recentSubmissionList?.length || 0);
      if (data.data.matchedUser.recentSubmissionList) {
        const accepted = data.data.matchedUser.recentSubmissionList.filter(s => s.statusDisplay === 'Accepted');
        console.log('   - Accepted submissions:', accepted.length);
      }
    }

    // Return the response as-is, including any GraphQL errors
    if (data.errors) {
      console.log('⚠️ GraphQL Errors:', data.errors.map(e => e.message).join(', '));
    } else {
      console.log('✓ Data retrieved successfully');
    }

    return NextResponse.json(data);

  } catch (error) {
    console.error('❌ Server Error:', error.message);
    console.error('Stack:', error.stack);
    return NextResponse.json({ 
      errors: [{ 
        message: error.message || 'Failed to connect to LeetCode. The API might be temporarily unavailable. Please try again in a moment.'
      }]
    }, { status: 500 });
  }
}

