// src/app/api/leetcode/route.ts
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const { query, variables } = await request.json();

    const response = await fetch('https://leetcode.com/graphql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, variables }),
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch from LeetCode API with status ${response.status}`);
    }

    const data = await response.json();
    return NextResponse.json(data);

  } catch (error) {
    console.error(error);
    // Ensure error is an instance of Error to access the message property safely
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
    return NextResponse.json({ errors: [{ message: errorMessage }] }, { status: 500 });
  }
}