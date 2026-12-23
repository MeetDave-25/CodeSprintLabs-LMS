import { requireStaff } from "@/lib/auth";

export const metadata = { title: { default: "Admin", template: "%s · Admin · CodeSprint Labs" } };

/** Admin pages share the app shell; the sidebar switches to admin navigation under /admin. */
export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  await requireStaff();
  return <div className="app-page animate-fade-up">{children}</div>;
}
