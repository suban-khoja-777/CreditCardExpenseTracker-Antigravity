import { ExpenseProvider } from "@/context/ExpenseProvider";
import { ExpenseAppShell } from "@/components/ExpenseAppShell";

export default function HomePage() {
  return (
    <ExpenseProvider>
      <ExpenseAppShell />
    </ExpenseProvider>
  );
}
