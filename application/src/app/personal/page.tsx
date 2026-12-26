import { redirect } from 'next/navigation';

export default function PersonalRedirectPage() {
  redirect('/projects#personal');
}
