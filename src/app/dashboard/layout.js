import DashboardLayout from "@/components/DashboardLayout";
import QueryProvider from "@/components/QueryProvider";

export default function Layout({ children }) {
  return (
    <QueryProvider>
      <DashboardLayout>{children}</DashboardLayout>
    </QueryProvider>
  );
}
