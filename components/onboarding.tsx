"use client"

import { useState } from "react"
import { ChevronRight, CheckCircle2, Sparkles } from "lucide-react"

interface OnboardingProps {
  onComplete: () => void
}

export default function Onboarding({ onComplete }: OnboardingProps) {
  const [step, setStep] = useState(0)
  const [formData, setFormData] = useState({
    currency: "IDR",
    monthlyBudget: "",
    language: "English",
  })

  const steps = [
    {
      title: "Welcome to LifeTrack",
      description: "Your personal finance companion for smarter spending and mindful purchases",
      subtitle: "Track daily expenses • Control impulse buying • Build better habits",
    },
    {
      title: "Set Your Currency",
      description: "Choose your preferred currency for all transactions",
    },
    {
      title: "Monthly Budget",
      description: "Set your target monthly budget (optional, you can adjust this later)",
    },
    {
      title: "You're All Set!",
      description: "Start tracking your finances and building mindful spending habits",
    },
  ]

  const handleNext = () => {
    if (step < steps.length - 1) {
      setStep(step + 1)
    } else {
      localStorage.setItem("lifetrack-onboarded", "true")
      localStorage.setItem("lifetrack-currency", formData.currency)
      localStorage.setItem("lifetrack-budget", formData.monthlyBudget)
      onComplete()
    }
  }

  const handleSkip = () => {
    localStorage.setItem("lifetrack-onboarded", "true")
    onComplete()
  }

  const renderStepContent = () => {
    switch (step) {
      case 0:
        return (
          <div className="text-center space-y-6">
            <div className="flex justify-center">
              <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-teal-400 to-cyan-400 flex items-center justify-center soft-shadow-lg">
                <Sparkles size={40} className="text-white" />
              </div>
            </div>
            <div className="space-y-3">
              <h2 className="text-3xl font-bold text-foreground">{steps[step].title}</h2>
              <p className="text-muted-foreground leading-relaxed">{steps[step].subtitle}</p>
              <div className="space-y-2 pt-2">
                {["Track daily expenses", "Control impulse buying", "Build better habits"].map((feature, i) => (
                  <div key={i} className="flex items-center justify-center gap-2 text-sm">
                    <div className="w-5 h-5 rounded-full bg-green-100 flex items-center justify-center">
                      <CheckCircle2 size={14} className="text-green-600" />
                    </div>
                    <span className="text-foreground">{feature}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )

      case 1:
        return (
          <div className="space-y-4">
            <div>
              <h2 className="text-2xl font-bold text-foreground mb-2">{steps[step].title}</h2>
              <p className="text-muted-foreground">{steps[step].description}</p>
            </div>
            <div className="space-y-2 pt-2">
              {["IDR", "USD", "EUR", "GBP", "JPY", "SGD"].map((currency) => (
                <button
                  key={currency}
                  onClick={() => setFormData({ ...formData, currency })}
                  className={`w-full p-4 rounded-2xl border-2 transition-all font-semibold ${
                    formData.currency === currency
                      ? "glass-card glass-card-dark border-primary bg-primary/5 text-primary soft-shadow"
                      : "border-border bg-secondary hover:border-primary/50 hover:bg-muted text-foreground"
                  }`}
                >
                  {currency}
                </button>
              ))}
            </div>
          </div>
        )

      case 2:
        return (
          <div className="space-y-4">
            <div>
              <h2 className="text-2xl font-bold text-foreground mb-2">{steps[step].title}</h2>
              <p className="text-muted-foreground">{steps[step].description}</p>
            </div>
            <div className="pt-2">
              <input
                type="number"
                placeholder="Enter your monthly budget"
                value={formData.monthlyBudget}
                onChange={(e) => setFormData({ ...formData, monthlyBudget: e.target.value })}
                className="w-full px-4 py-3 rounded-2xl border-2 border-border bg-secondary text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all"
              />
              <p className="text-xs text-muted-foreground mt-2">You can always change this later in settings</p>
            </div>
          </div>
        )

      case 3:
        return (
          <div className="text-center space-y-6">
            <div className="flex justify-center">
              <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-green-400 to-teal-400 flex items-center justify-center soft-shadow-lg">
                <CheckCircle2 size={40} className="text-white" />
              </div>
            </div>
            <div className="space-y-2">
              <h2 className="text-3xl font-bold text-foreground">{steps[step].title}</h2>
              <p className="text-muted-foreground leading-relaxed">{steps[step].description}</p>
            </div>
          </div>
        )

      default:
        return null
    }
  }

  return (
    <div className="min-h-screen bg-gradient-mint-teal flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="flex gap-2 mb-12">
          {steps.map((_, index) => (
            <div
              key={index}
              className={`flex-1 h-1.5 rounded-full transition-all ${
                index <= step ? "bg-gradient-to-r from-teal-500 to-cyan-500" : "bg-border"
              }`}
            />
          ))}
        </div>

        {/* Step content */}
        {renderStepContent()}

        {/* Actions */}
        <div className="mt-12 flex gap-3">
          {step > 0 && (
            <button
              onClick={() => setStep(step - 1)}
              className="flex-1 px-4 py-3 rounded-full border-2 border-border text-foreground hover:bg-secondary transition-colors font-semibold"
            >
              Back
            </button>
          )}
          {step < steps.length - 1 && (
            <button
              onClick={handleSkip}
              className="px-4 py-3 rounded-full text-muted-foreground hover:text-foreground transition-colors font-semibold"
            >
              Skip
            </button>
          )}
          <button
            onClick={handleNext}
            className="flex-1 px-4 py-3 rounded-full bg-gradient-mint-button text-white hover:shadow-lg transition-all font-semibold flex items-center justify-center gap-2 soft-shadow"
          >
            {step === steps.length - 1 ? "Get Started" : "Next"}
            {step < steps.length - 1 && <ChevronRight size={20} />}
          </button>
        </div>
      </div>
    </div>
  )
}
