import Link from 'next/link';
import { BarChart3, Users, FileText, Settings } from 'lucide-react';

const items = [
  { href: '/overview', label: 'Overview', icon: BarChart3 },
  { href: '/customers', label: 'Customers', icon: Users },
  { href: '/invoices', label: 'Invoices', icon: FileText },
  { href: '/settings', label: 'Settings', icon: Settings },
];

export function Sidebar() {
  return (
    <nav className="w-56 border-r p-4">
      <p className="mb-6 font-semibold">Recurra</p>
      {items.map(({ href, label, icon: Icon }) => (
        <Link key={href} href={href} className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm">
          <Icon className="h-4 w-4" /> {label}
        </Link>
      ))}
    </nav>
  );
}
