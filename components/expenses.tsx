"use client"

import { useState, useEffect } from "react"
import { Plus, X, ArrowUp, ArrowDown } from "lucide-react"

interface Transaction {
  id: string
  type: "expense" | "income"
  category: string
  amount: number
  note: string
  date: string
}

export default function Expenses() {
  const [mounted, setMounted] = useState(false)
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [currency, setCurrency] = useState("IDR")
  const [showForm, setShowForm] = useState(false)
  const [filterType, setFilterType] = useState<"all" | "expense" | "income">("all")
  const [formData, setFormData] = useState({
    type: "expense" as "expense" | "income",
    category: "food",
    amount: "",
    note: "",
    date: new Date().toISOString().split("T")[0],
  })

  const expenseCategories = ["food", "rent", "bills", "transport", "shopping", "health", "entertainment", "others"]
  const incomeCategories = ["salary", "freelance", "investment", "gift", "others"]

  useEffect(() => {
    const savedCurrency = localStorage.getItem("lifetrack-currency") || "IDR"
    const savedExpenses = localStorage.getItem("lifetrack-expenses")
    const savedIncome = localStorage.getItem("lifetrack-income")

    setCurrency(savedCurrency)
    const expenses = savedExpenses ? JSON.parse(savedExpenses) : []
    const income = savedIncome ? JSON.parse(savedIncome) : []
    setTransactions([...expenses, ...income])
    setMounted(true)
  }, [])

  if (!mounted) return null

  const handleAddTransaction = () => {
    if (!formData.amount || !formData.note) {
      alert("Please fill in all fields")
      return
    }

    const newTransaction: Transaction = {
      id: Date.now().toString(),
      type: formData.type,
      category: formData.category,
      amount: Number.parseFloat(formData.amount),
      note: formData.note,
      date: formData.date,
    }

    const updatedTransactions = [...transactions, newTransaction]
    setTransactions(updatedTransactions)

    const expenses = updatedTransactions.filter((t) => t.type === "expense")
    const income = updatedTransactions.filter((t) => t.type === "income")
    localStorage.setItem("lifetrack-expenses", JSON.stringify(expenses))
    localStorage.setItem("lifetrack-income", JSON.stringify(income))

    setFormData({
      type: "expense",
      category: "food",
      amount: "",
      note: "",
      date: new Date().toISOString().split("T")[0],
    })
    setShowForm(false)
  }

  const handleDeleteTransaction = (id: string) => {
    const updatedTransactions = transactions.filter((t) => t.id !== id)
    setTransactions(updatedTransactions)

    const expenses = updatedTransactions.filter((t) => t.type === "expense")
    const income = updatedTransactions.filter((t) => t.type === "income")
    localStorage.setItem("lifetrack-expenses", JSON.stringify(expenses))
    localStorage.setItem("lifetrack-income", JSON.stringify(income))
  }

  const filteredTransactions = transactions
    .filter((t) => filterType === "all" || t.type === filterType)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

  const categoryColors: Record<string, string> = {
    food: "bg-yellow-100 text-yellow-700",
    rent: "bg-blue-100 text-blue-700",
    bills: "bg-purple-100 text-purple-700",
    transport: "bg-green-100 text-green-700",
    shopping: "bg-pink-100 text-pink-700",
    health: "bg-red-100 text-red-700",
    entertainment: "bg-orange-100 text-orange-700",
    salary: "bg-green-100 text-green-700",
    freelance: "bg-green-100 text-green-700",
    investment: "bg-green-100 text-green-700",
    gift: "bg-green-100 text-green-700",
    others: "bg-gray-100 text-gray-700",
  }

  return (
    <div className="max-w-screen-md mx-auto p-4 space-y-6">
      {/* Premium header */}
      <div className="pt-6 px-2">
        <h1 className="text-3xl font-bold text-foreground mb-1">Transactions</h1>
        <p className="text-muted-foreground">Track your income and spending</p>
      </div>

      <div className="px-2 flex gap-2 overflow-x-auto pb-2">
        {["all", "expense", "income"].map((type) => (
          <button
            key={type}
            onClick={() => setFilterType(type as any)}
            className={`px-5 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition-all ${
              filterType === type
                ? "bg-gradient-mint-button text-white soft-shadow"
                : "bg-secondary text-foreground hover:bg-muted border border-border"
            }`}
          >
            {type.charAt(0).toUpperCase() + type.slice(1)}
          </button>
        ))}
      </div>

      {showForm && (
        <div className="px-2">
          <div className="glass-card glass-card-dark rounded-3xl p-5 soft-shadow-lg space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg text-foreground">Add Transaction</h3>
              <button
                onClick={() => setShowForm(false)}
                className="text-muted-foreground hover:text-foreground transition-colors p-1"
              >
                <X size={20} />
              </button>
            </div>

            {/* Type selection */}
            <div className="flex gap-2">
              {["expense", "income"].map((type) => (
                <button
                  key={type}
                  onClick={() => {
                    setFormData({
                      ...formData,
                      type: type as "expense" | "income",
                      category: type === "income" ? "salary" : "food",
                    })
                  }}
                  className={`flex-1 px-4 py-3 rounded-2xl text-sm font-semibold transition-all flex items-center justify-center gap-2 ${
                    formData.type === type
                      ? "bg-gradient-mint-button text-white soft-shadow"
                      : "bg-secondary text-foreground hover:bg-muted"
                  }`}
                >
                  {type === "expense" ? <ArrowUp size={16} /> : <ArrowDown size={16} />}
                  {type.charAt(0).toUpperCase() + type.slice(1)}
                </button>
              ))}
            </div>

            {/* Category selection */}
            <div>
              <label className="block text-sm font-semibold text-foreground mb-2">Category</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full px-4 py-3 rounded-2xl border-2 border-border bg-secondary text-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all"
              >
                {(formData.type === "income" ? incomeCategories : expenseCategories).map((cat) => (
                  <option key={cat} value={cat}>
                    {cat.charAt(0).toUpperCase() + cat.slice(1)}
                  </option>
                ))}
              </select>
            </div>

            {/* Amount */}
            <div>
              <label className="block text-sm font-semibold text-foreground mb-2">Amount ({currency})</label>
              <input
                type="number"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                placeholder="0"
                className="w-full px-4 py-3 rounded-2xl border-2 border-border bg-secondary text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all"
              />
            </div>

            {/* Date */}
            <div>
              <label className="block text-sm font-semibold text-foreground mb-2">Date</label>
              <input
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                className="w-full px-4 py-3 rounded-2xl border-2 border-border bg-secondary text-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all"
              />
            </div>

            {/* Note */}
            <div>
              <label className="block text-sm font-semibold text-foreground mb-2">Note</label>
              <input
                type="text"
                value={formData.note}
                onChange={(e) => setFormData({ ...formData, note: e.target.value })}
                placeholder="e.g., Lunch, Monthly rent"
                className="w-full px-4 py-3 rounded-2xl border-2 border-border bg-secondary text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all"
              />
            </div>

            {/* Submit button */}
            <button
              onClick={handleAddTransaction}
              className="w-full px-4 py-3 rounded-full bg-gradient-mint-button text-white hover:shadow-lg transition-all font-semibold soft-shadow flex items-center justify-center gap-2"
            >
              <Plus size={20} />
              Add Transaction
            </button>
          </div>
        </div>
      )}

      {/* Add button */}
      {!showForm && (
        <div className="px-2">
          <button
            onClick={() => setShowForm(true)}
            className="w-full px-4 py-3 rounded-full bg-gradient-mint-button text-white hover:shadow-lg transition-all font-semibold flex items-center justify-center gap-2 soft-shadow"
          >
            <Plus size={20} />
            Add Transaction
          </button>
        </div>
      )}

      {filteredTransactions.length > 0 ? (
        <div className="px-2 space-y-2">
          {filteredTransactions.map((transaction) => (
            <div
              key={transaction.id}
              className="glass-card glass-card-dark rounded-2xl p-4 soft-shadow flex items-center justify-between group hover:bg-secondary/30 transition-all"
            >
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <div
                  className={`w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0 ${
                    transaction.type === "income"
                      ? "bg-gradient-to-br from-green-200 to-green-300 text-green-700"
                      : categoryColors[transaction.category]?.split(" ").slice(0, 2).join(" ") ||
                        "bg-gray-100 text-gray-700"
                  }`}
                >
                  {transaction.type === "income" ? (
                    <ArrowDown size={20} />
                  ) : (
                    <span className="text-xs font-bold">{transaction.category.slice(0, 1).toUpperCase()}</span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-foreground truncate">{transaction.note}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <span
                      className={`px-2 py-1 rounded-lg text-xs font-medium ${
                        categoryColors[transaction.category] || categoryColors.others
                      }`}
                    >
                      {transaction.category.charAt(0).toUpperCase() + transaction.category.slice(1)}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {new Date(transaction.date).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-4 ml-2">
                <p
                  className={`font-bold text-lg flex-shrink-0 ${
                    transaction.type === "income" ? "text-green-600" : "text-foreground"
                  }`}
                >
                  {transaction.type === "income" ? "+" : "-"}
                  {transaction.amount.toLocaleString()}
                </p>
                <button
                  onClick={() => handleDeleteTransaction(transaction.id)}
                  className="text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-all p-1"
                >
                  <X size={18} />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="px-2">
          <div className="glass-card glass-card-dark rounded-3xl p-8 soft-shadow text-center">
            <ArrowUp size={32} className="mx-auto mb-3 text-muted-foreground opacity-50" />
            <p className="text-muted-foreground font-semibold mb-1">No transactions yet</p>
            <p className="text-sm text-muted-foreground">Add your first {filterType} to get started</p>
          </div>
        </div>
      )}
    </div>
  )
}
