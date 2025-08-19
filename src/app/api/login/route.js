import { cookies } from 'next/headers'
import { NextResponse } from 'next/server';
import {v4 as uuidv4} from 'uuid';

export async function POST(request) {
    const { username, password } = await request.json();

    if (!username || !password) {
        return NextResponse.json({ message: "Username and password are required", status: 400 });
    }

    if (username === "admin" && password === "admin") {
        // Generate a unique session ID and set it in the cookie
        const sessionId = uuidv4();
        const cookieStore  = await cookies();
        const response = NextResponse.json({ message: "Login successful", status: 200 });
        cookieStore.set("section", `${sessionId}`, {maxAge : 60 * 60 * 3}); // 1 hour
        return response;
    }
    else {
        return NextResponse.json({ message: "Invalid username or password", status: 404 });
    }
}