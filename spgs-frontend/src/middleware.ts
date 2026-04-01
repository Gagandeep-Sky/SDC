import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  // Check if the user has our "admin_session" cookie
  const isAdmin = request.cookies.get('admin_session');

  // If they are trying to access the dashboard WITHOUT being an admin...
  if (request.nextUrl.pathname.startsWith('/dashboard')) {
    if (!isAdmin) {
      // Redirect them to the login page
      return NextResponse.redirect(new URL('/login', request.url));
    }
  }

  return NextResponse.next();
}

// This tells Next.js exactly which folders to protect
export const config = {
  matcher: ['/dashboard/:path*'],
};