export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="flex min-h-dvh items-center justify-center px-4 pt-(--safe-top) pb-(--safe-bottom)">
      <div className="w-full max-w-sm">{children}</div>
    </main>
  );
}
