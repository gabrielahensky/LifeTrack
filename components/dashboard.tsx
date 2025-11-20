"use client"

import { useState, useEffect } from "react"
import { TrendingDown, Wallet, Eye, EyeOff } from "lucide-react"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts"
import { createClient } from "@/lib/supabase/client"

export default function Dashboard() {
  const [mounted, setMounted] = useState(false)
  const [currency, setCurrency] = useState("IDR")
  const [budget, setBudget] = useState<number>(0)
  const [expenses, setExpenses] = useState<any[]>([])
  const [income, setIncome] = useState<any[]>([])
  const [showBalance, setShowBalance] = useState(true)
  const [loading, setLoading] = useState(true)

  const supabase = createClient()
  const [fullName, setFullName] = useState("")

  useEffect(() => {
    const loadData = async () => {
      setLoading(true)
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser()
        if (!user) return

        // Load profile settings
        const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single()

        if (profile) {
          setCurrency(profile.currency || "IDR")
          setBudget(profile.monthly_budget || 0)
          setFullName(profile.full_name || "")
        }

        // Load expenses
        const { data: expensesData } = await supabase
          .from("expenses")
          .select("*")
          .eq("user_id", user.id)
          .order("date", { ascending: false })

        setExpenses(expensesData || [])

        // Load income
        const { data: incomeData } = await supabase
          .from("income")
          .select("*")
          .eq("user_id", user.id)
          .order("date", { ascending: false })

        setIncome(incomeData || [])
      } catch (error) {
        console.error("Error loading dashboard data:", error)
      } finally {
        setLoading(false)
        setMounted(true)
      }
    }

    loadData()
  }, [supabase])

  if (!mounted || loading) return null

  const totalIncome = income.reduce((sum, item) => sum + Number.parseFloat(item.amount), 0)
  const totalExpenses = expenses.reduce((sum, item) => sum + Number.parseFloat(item.amount), 0)
  const balance = totalIncome - totalExpenses
  const budgetRemaining = budget - totalExpenses

  // Group expenses by category for chart
  const expensesByCategory = expenses.reduce((acc, expense) => {
    const existing = acc.find((e) => e.category === expense.category)
    if (existing) {
      existing.amount += Number.parseFloat(expense.amount)
    } else {
      acc.push({ category: expense.category, amount: Number.parseFloat(expense.amount) })
    }
    return acc
  }, [])

  const recentTransactions = [
    ...expenses.map((e) => ({ ...e, type: "expense" })),
    ...income.map((i) => ({ ...i, type: "income" })),
  ]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 5)

  const categoryColors: Record<string, string> = {
    food: "bg-yellow-100 text-yellow-700",
    rent: "bg-blue-100 text-blue-700",
    bills: "bg-purple-100 text-purple-700",
    transport: "bg-green-100 text-green-700",
    shopping: "bg-pink-100 text-pink-700",
    health: "bg-red-100 text-red-700",
    entertainment: "bg-orange-100 text-orange-700",
    others: "bg-gray-100 text-gray-700",
    income: "bg-primary/10 text-primary",
  }

  return (
    <div className="max-w-screen-md mx-auto p-4 space-y-6">
      <div className="pt-6 px-2">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground mb-2">
              {new Date().toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}
            </p>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-cyan-600 bg-clip-text text-transparent">
              Hello, {fullName || "User"}!
            </h1>
          </div>
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-teal-300 to-cyan-300" />
        </div>
      </div>

      <div className="px-2">
        <div className="glass-card glass-card-dark rounded-3xl p-6 soft-shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-muted-foreground font-medium">Remaining Balance</p>
            <button
              onClick={() => setShowBalance(!showBalance)}
              className="text-muted-foreground hover:text-foreground transition-colors p-1"
            >
              {showBalance ? <Eye size={18} /> : <EyeOff size={18} />}
            </button>
          </div>
          <h2 className="text-4xl font-bold text-foreground mb-6">
            {showBalance ? `${balance.toLocaleString()} ${currency}` : "••••••"}
          </h2>

          <div className="flex gap-3">
            <div className="flex-1 bg-green-50/50 rounded-2xl p-3 text-center">
              <p className="text-xs text-muted-foreground font-medium mb-1">INCOME</p>
              <p className="text-lg font-bold text-green-600">+{totalIncome.toLocaleString()}</p>
            </div>
            <div className="flex-1 bg-red-50/50 rounded-2xl p-3 text-center">
              <p className="text-xs text-muted-foreground font-medium mb-1">EXPENSES</p>
              <p className="text-lg font-bold text-red-600">-{totalExpenses.toLocaleString()}</p>
            </div>
          </div>
        </div>
      </div>

      {budget > 0 && (
        <div className="px-2">
          <div className="glass-card glass-card-dark rounded-3xl p-5 soft-shadow">
            <div className="flex items-center justify-between mb-4">
              <p className="font-semibold text-foreground">Monthly Budget</p>
              <p className="text-sm font-bold text-primary">{((totalExpenses / budget) * 100).toFixed(0)}%</p>
            </div>
            <div className="w-full h-3 bg-muted rounded-full overflow-hidden">
              <div
                className={`h-full transition-all rounded-full ${
                  totalExpenses > budget
                    ? "bg-gradient-to-r from-red-500 to-red-600"
                    : "bg-gradient-to-r from-teal-500 to-cyan-500"
                }`}
                style={{ width: `${Math.min((totalExpenses / budget) * 100, 100)}%` }}
              />
            </div>
            <div className="flex justify-between mt-3 text-xs text-muted-foreground">
              <span>
                Spent: {totalExpenses.toLocaleString()} {currency}
              </span>
              <span>
                Left: {Math.max(budgetRemaining, 0).toLocaleString()} {currency}
              </span>
            </div>
          </div>
        </div>
      )}

      {expensesByCategory.length > 0 && (
        <div className="px-2">
          <div className="glass-card glass-card-dark rounded-3xl p-5 soft-shadow">
            <h3 className="font-semibold text-foreground mb-4">Spending by Category</h3>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={expensesByCategory}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="category" stroke="var(--color-muted-foreground)" />
                <YAxis stroke="var(--color-muted-foreground)" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--color-card)",
                    border: "1px solid var(--color-border)",
                    borderRadius: "12px",
                  }}
                  formatter={(value) => [`${value.toLocaleString()} ${currency}`, "Amount"]}
                />
                <Bar dataKey="amount" fill="url(#gradientBar)" radius={[8, 8, 0, 0]} />
                <defs>
                  <linearGradient id="gradientBar" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--color-primary)" />
                    <stop offset="100%" stopColor="rgb(34, 197, 94)" />
                  </linearGradient>
                </defs>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {recentTransactions.length > 0 ? (
        <div className="px-2">
          <div className="glass-card glass-card-dark rounded-3xl p-5 soft-shadow">
            <h3 className="font-semibold text-foreground mb-4">Recent Activity</h3>
            <div className="space-y-2">
              {recentTransactions.map((transaction, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-3 rounded-2xl hover:bg-secondary/50 transition-colors"
                >
                  <div className="flex items-center gap-3 flex-1">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                        transaction.type === "income"
                          ? "bg-green-100 text-green-600"
                          : categoryColors[transaction.category]?.split(" ").slice(0, 2).join(" ") || "bg-gray-100"
                      }`}
                    >
                      {transaction.type === "income" ? (
                        <TrendingDown size={18} />
                      ) : (
                        <span className="text-xs font-bold">{transaction.category.slice(0, 1).toUpperCase()}</span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-foreground truncate">
                        {transaction.description || "Transaction"}
                      </p>
                      <p className="text-xs text-muted-foreground">{new Date(transaction.date).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <p
                    className={`font-bold text-sm flex-shrink-0 ml-2 ${
                      transaction.type === "income" ? "text-green-600" : "text-foreground"
                    }`}
                  >
                    {transaction.type === "income" ? "+" : "-"}
                    {Number.parseFloat(transaction.amount).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="px-2">
          <div className="glass-card glass-card-dark rounded-3xl p-8 soft-shadow text-center">
            <Wallet size={32} className="mx-auto mb-3 text-muted-foreground opacity-50" />
            <p className="text-muted-foreground font-medium mb-1">No transactions yet</p>
            <p className="text-xs text-muted-foreground">Start by adding income or expenses</p>
          </div>
        </div>
      )}
    </div>
  )
}
