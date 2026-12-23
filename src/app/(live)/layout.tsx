/** Bare layout for phone screens (play, check-in) and projector screens: no site header/footer. */
export default function LiveLayout({ children }: LayoutProps<"/">) {
  return <div className="flex min-h-screen flex-1 flex-col">{children}</div>;
}
