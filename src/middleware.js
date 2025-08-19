import { NextResponse } from 'next/server';
import { cookies } from 'next/headers'

export async function middleware(request) {
    const cookieStore = await cookies()
    const section = cookieStore.get('section')
    console.log('section', section)
    if (!section) {
        return NextResponse.redirect(new URL('/', request.url))
    }

    NextResponse.next()
}

export const config = {
    matcher : ['/files/:path*', '/home/:path*']
}