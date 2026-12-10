import { redirect } from 'next/navigation';

// Admin and regular users share a single login page. Kept as a redirect so old
// links/bookmarks to /admin/login still work.
export default function AdminLoginPage() {
  redirect('/auth/signin?callback=/admin');
}
